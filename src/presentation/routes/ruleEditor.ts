import { randomUUID } from 'node:crypto';
import { Hono } from 'hono';
import type { MenuItemRequest, UiResponse } from '@devvit/web/shared';
import { reddit, redis } from '@devvit/web/server';
import type { FormField, FormFieldGroup } from '@devvit/shared-types/shared/form.js';
import { isT5, type T5 } from '@devvit/shared-types/tid.js';
import type { StoredRule } from '../../infrastructure/storage/DevvitRuleRepository.ts';
import { DevvitRuleRepository } from '../../infrastructure/storage/DevvitRuleRepository.ts';
import { MatchAction } from '../../domain/matches/MatchAction.ts';
import { LanguageAwareExpression } from '../../domain/rules/LanguageAwareExpression.ts';
import { PostField } from '../../domain/rules/PostField.ts';
import { Rule } from '../../domain/rules/Rule.ts';
import { RuleActivation } from '../../domain/rules/RuleActivation.ts';
import { RuleIdentity } from '../../domain/rules/RuleIdentity.ts';
import { RuleTrigger } from '../../domain/rules/RuleTrigger.ts';

const TOKEN_PREFIX = 'damn-fine-filter:rule-editor-workflow:';
const TOKEN_EXPIRATION_MS = 10 * 60 * 1000;
const FORM_NAME = 'configureRules';
const GROUP_FIELDS = [
  'identifier',
  'displayName',
  'expressionText',
  'authoredLanguage',
  'targetLanguage',
  'shouldTranslateWhenLanguageDiffers',
  'postField',
  'triggers',
  'isEnabled',
  'actionType',
  'actionReason',
  'flairId',
  'remove',
] as const;
type GroupField = (typeof GROUP_FIELDS)[number];
type ActionField = 'actionType' | 'actionReason' | 'flairId';
const ACTION_FIELDS: readonly ActionField[] = ['actionType', 'actionReason', 'flairId'];
type FormData = Record<string, string | boolean | string[]>;

export interface RuleEditorRepository {
  readStoredRules(subredditName: string): Promise<readonly StoredRule[]>;
  saveStoredRules(subredditName: string, rules: readonly StoredRule[]): Promise<void>;
}

export interface SubredditResolver {
  resolve(targetId: string): Promise<string | undefined>;
}

export interface WorkflowTokenStore {
  create(subredditName: string): Promise<string>;
  resolve(token: string): Promise<string | undefined>;
}

export interface RuleEditorLogger {
  error(message: string, error?: unknown): void;
}

export class DevvitSubredditResolver implements SubredditResolver {
  public async resolve(targetId: string): Promise<string | undefined> {
    if (!isT5(targetId)) return undefined;
    const subreddit = await reddit.getSubredditById(targetId as T5);
    return subreddit?.name;
  }
}

export class RedisWorkflowTokenStore implements WorkflowTokenStore {
  public async create(subredditName: string): Promise<string> {
    const token = randomUUID();
    await redis.set(`${TOKEN_PREFIX}${token}`, subredditName, {
      expiration: new Date(Date.now() + TOKEN_EXPIRATION_MS),
    });
    return token;
  }

  public async resolve(token: string): Promise<string | undefined> {
    return redis.get(`${TOKEN_PREFIX}${token}`);
  }
}

export class RuleEditorRoute {
  public readonly menu: Hono;
  public readonly forms: Hono;

  public constructor(
    private readonly repository: RuleEditorRepository,
    private readonly subredditResolver: SubredditResolver,
    private readonly tokenStore: WorkflowTokenStore,
    private readonly logger: RuleEditorLogger,
  ) {
    this.menu = new Hono();
    this.forms = new Hono();
    this.menu.post('/configure-rules', async (context) => {
      const request = await context.req.json<MenuItemRequest>();
      return context.json<UiResponse>(await this.openEditor(request));
    });
    this.forms.post('/configure-rules-submit', async (context) => {
      const values = await context.req.json<Record<string, unknown>>();
      return context.json<UiResponse>(await this.saveEditor(values));
    });
  }

  private async openEditor(request: MenuItemRequest): Promise<UiResponse> {
    try {
      const subredditName = await this.subredditResolver.resolve(request.targetId);
      if (subredditName === undefined) {
        return { showToast: 'Unable to resolve the selected subreddit.' };
      }

      const rules = await this.repository.readStoredRules(subredditName);
      const token = await this.tokenStore.create(subredditName);
      return this.buildFormResponse(token, rules);
    } catch (error) {
      this.logger.error('Unable to open the rule editor.', error);
      return { showToast: 'Unable to open the rule editor.' };
    }
  }

  private async saveEditor(values: Record<string, unknown>): Promise<UiResponse> {
    try {
      const fields = RuleEditorRoute.parseFields(values);
      if (fields === undefined) {
        return { showToast: 'Invalid or expired rule editor token.' };
      }

      const subredditName = await this.tokenStore.resolve(fields.token);
      if (subredditName === undefined) {
        return { showToast: 'Invalid or expired rule editor token.' };
      }

      const existingRules = await this.repository.readStoredRules(subredditName);
      const rules = RuleEditorRoute.parseRules(fields.groups, existingRules.length);
      await this.repository.saveStoredRules(subredditName, rules);
      return {
        showToast: {
          text: `Saved ${rules.length} rule${rules.length === 1 ? '' : 's'}.`,
          appearance: 'success',
        },
      };
    } catch (error) {
      this.logger.error('Unable to save rule editor values.', error);
      return { showToast: 'Invalid rule values. No rules were saved.' };
    }
  }

  private buildFormResponse(token: string, rules: readonly StoredRule[]): UiResponse {
    const groups: FormFieldGroup[] = [];
    const data: FormData = {};
    rules.forEach((rule, index) => {
      const group = RuleEditorRoute.buildRuleGroup(token, index, rule, data);
      groups.push(group);
    });
    groups.push(RuleEditorRoute.buildRuleGroup(token, rules.length, undefined, data));

    return {
      showForm: {
        name: FORM_NAME,
        form: {
          title: 'Configure Damn Fine Filter rules',
          description: 'Edit existing rules or add a new rule. Removed rules are saved together with edits.',
          acceptLabel: 'Save rules',
          cancelLabel: 'Cancel',
          fields: groups,
        },
        data,
      },
    };
  }

  private static buildRuleGroup(
    token: string,
    index: number,
    rule: StoredRule | undefined,
    data: FormData,
  ): FormFieldGroup {
    const prefix = `rule_${token}_${index}_`;
    const actions = rule?.matchActions.length ? rule.matchActions : [undefined];
    const defaults: Record<Exclude<GroupField, ActionField>, string | boolean | string[]> = {
      identifier: rule?.identity.identifier ?? '',
      displayName: rule?.identity.displayName ?? '',
      expressionText: rule?.expression.expressionText ?? '',
      authoredLanguage: rule?.expression.authoredLanguage ?? 'en',
      targetLanguage: rule?.expression.targetLanguage ?? 'en',
      shouldTranslateWhenLanguageDiffers: rule?.expression.shouldTranslateWhenLanguageDiffers ?? false,
      postField: [rule?.postField ?? 'title'],
      triggers: rule?.activation.enabledTriggers ?? ['new'],
      isEnabled: rule?.activation.isEnabled ?? true,
      remove: false,
    };

    const fields: FormField[] = [];
    GROUP_FIELDS.filter((field): field is Exclude<GroupField, ActionField> => !ACTION_FIELDS.includes(field as ActionField)).forEach(
      (field) => {
        const name = `${prefix}${field}`;
        data[name] = defaults[field];
        fields.push(RuleEditorRoute.createField(name, field, rule === undefined));
      },
    );

    actions.forEach((action, actionIndex) => {
      ACTION_FIELDS.forEach((field) => {
        const fieldName = actionIndex === 0 ? field : `${field}_${actionIndex}`;
        const name = `${prefix}${fieldName}`;
        data[name] =
          field === 'actionType'
            ? [action?.type ?? 'report']
            : field === 'actionReason'
              ? action?.config.reason ?? ''
              : action?.config.flairId ?? '';
        fields.push(RuleEditorRoute.createField(name, field, rule === undefined));
      });
    });

    return {
      type: 'group',
      label: rule === undefined ? 'Add a rule' : `Rule ${index + 1}`,
      fields,
    };
  }

  private static createField(name: string, field: GroupField, isNew: boolean): FormField {
    if (field === 'shouldTranslateWhenLanguageDiffers' || field === 'isEnabled' || field === 'remove') {
      return { name, label: RuleEditorRoute.labelFor(field), type: 'boolean' };
    }
    if (field === 'triggers') {
      return {
        name,
        label: RuleEditorRoute.labelFor(field),
        type: 'select',
        multiSelect: true,
        options: [
          { label: 'New post', value: 'new' },
          { label: 'Edited post', value: 'edited' },
          { label: 'Manual analysis', value: 'manual' },
        ],
      };
    }
    if (field === 'postField') {
      return {
        name,
        label: RuleEditorRoute.labelFor(field),
        type: 'select',
        options: [
          { label: 'Title', value: 'title' },
          { label: 'Body', value: 'body' },
          { label: 'Title and body', value: 'title-and-body' },
        ],
      };
    }
    if (field === 'actionType') {
      return {
        name,
        label: RuleEditorRoute.labelFor(field),
        type: 'select',
        options: [
          { label: 'Report', value: 'report' },
          { label: 'Remove', value: 'remove' },
          { label: 'Lock', value: 'lock' },
          { label: 'Flair', value: 'flair' },
        ],
      };
    }
    return {
      name,
      label: RuleEditorRoute.labelFor(field),
      type: field === 'actionReason' ? 'paragraph' : 'string',
      required: !isNew && ['identifier', 'displayName', 'expressionText', 'authoredLanguage', 'targetLanguage'].includes(field),
    };
  }

  private static labelFor(field: GroupField): string {
    const labels: Record<GroupField, string> = {
      identifier: 'Identifier',
      displayName: 'Display name',
      expressionText: 'Expression',
      authoredLanguage: 'Authored language',
      targetLanguage: 'Target language',
      shouldTranslateWhenLanguageDiffers: 'Translate when language differs',
      postField: 'Post field',
      triggers: 'Triggers',
      isEnabled: 'Enabled',
      actionType: 'Action type',
      actionReason: 'Action reason',
      flairId: 'Flair ID',
      remove: 'Remove this rule',
    };
    return labels[field];
  }

  private static parseFields(
    values: Record<string, unknown>,
  ): { token: string; groups: Map<number, Record<string, unknown>> } | undefined {
    const groups = new Map<number, Record<string, unknown>>();
    let token: string | undefined;
    for (const [name, value] of Object.entries(values)) {
      const match = /^rule_([A-Za-z0-9-]+)_(\d+)_([A-Za-z]+(?:_\d+)?)$/.exec(name);
      if (match === null) return undefined;
      const fieldToken = match[1];
      const indexText = match[2];
      const fieldName = match[3];
      if (fieldToken === undefined || indexText === undefined || fieldName === undefined) return undefined;
      if (!RuleEditorRoute.isKnownField(fieldName)) return undefined;
      if (token === undefined) token = fieldToken;
      if (token !== fieldToken) return undefined;
      const index = Number(indexText);
      if (!Number.isSafeInteger(index) || index < 0) return undefined;
      const group = groups.get(index) ?? {};
      group[fieldName] = value;
      groups.set(index, group);
    }
    if (token === undefined || groups.size === 0) return undefined;
    return { token, groups };
  }

  private static parseRules(
    submittedGroups: Map<number, Record<string, unknown>>,
    existingCount: number,
  ): StoredRule[] {
    const expectedCount = existingCount + 1;
    const indexes = [...submittedGroups.keys()].sort((left, right) => left - right);
    if (indexes.length !== expectedCount || indexes.some((index, position) => index !== position)) {
      throw new Error('Unexpected rule groups');
    }

    const rules: StoredRule[] = [];
    indexes.forEach((index) => {
      const group = submittedGroups.get(index);
      if (group === undefined || !RuleEditorRoute.hasCompleteGroup(group)) {
        throw new Error('Incomplete rule group');
      }
      if (RuleEditorRoute.booleanValue(group.remove, 'remove')) {
        if (index >= existingCount) throw new Error('Cannot remove an add group');
        return;
      }
      if (index === existingCount && RuleEditorRoute.isBlankGroup(group)) return;
      rules.push(RuleEditorRoute.toStoredRule(group));
    });
    return rules;
  }

  private static hasCompleteGroup(group: Record<string, unknown>): boolean {
    const requiredFields = GROUP_FIELDS.filter((field) => !ACTION_FIELDS.includes(field as ActionField));
    if (requiredFields.some((field) => !(field in group))) return false;
    const actionIndexes = RuleEditorRoute.actionFieldIndexes(group);
    return (
      actionIndexes.length > 0 &&
      actionIndexes[0] === 0 &&
      actionIndexes.every((index, position) => index === position) &&
      actionIndexes.every((index) =>
        ACTION_FIELDS.every((field) => `${field}${index === 0 ? '' : `_${index}`}` in group),
      )
    );
  }

  private static isBlankGroup(group: Record<string, unknown>): boolean {
    const fieldsAreBlank = ['identifier', 'displayName', 'expressionText'].every((field) => {
      const value = group[field];
      return typeof value === 'string' && value.trim() === '';
    });
    if (!fieldsAreBlank) return false;

    return RuleEditorRoute.actionFieldIndexes(group).every((index) => {
      const suffix = index === 0 ? '' : `_${index}`;
      const rawType = group[`actionType${suffix}`];
      const type =
        Array.isArray(rawType) && rawType.length === 0
          ? ''
          : RuleEditorRoute.singleSelectValue(rawType, `actionType${suffix}`);
      const reason = RuleEditorRoute.stringValue(group[`actionReason${suffix}`], `actionReason${suffix}`);
      const flairId = RuleEditorRoute.stringValue(group[`flairId${suffix}`], `flairId${suffix}`);
      return (type === '' || type === 'report') && reason.trim() === '' && flairId.trim() === '';
    });
  }

  private static toStoredRule(group: Record<string, unknown>): StoredRule {
    const identifier = RuleEditorRoute.stringValue(group.identifier, 'identifier');
    const displayName = RuleEditorRoute.stringValue(group.displayName, 'displayName');
    const expressionText = RuleEditorRoute.stringValue(group.expressionText, 'expressionText');
    const authoredLanguage = RuleEditorRoute.stringValue(group.authoredLanguage, 'authoredLanguage');
    const targetLanguage = RuleEditorRoute.stringValue(group.targetLanguage, 'targetLanguage');
    const shouldTranslateWhenLanguageDiffers = RuleEditorRoute.booleanValue(
      group.shouldTranslateWhenLanguageDiffers,
      'shouldTranslateWhenLanguageDiffers',
    );
    const postField = RuleEditorRoute.singleSelectValue(group.postField, 'postField');
    const triggers = RuleEditorRoute.stringArrayValue(group.triggers, 'triggers');
    const isEnabled = RuleEditorRoute.booleanValue(group.isEnabled, 'isEnabled');
    const actionIndexes = RuleEditorRoute.actionFieldIndexes(group);
    const actions = actionIndexes.map((index) => {
      const suffix = index === 0 ? '' : `_${index}`;
      return RuleEditorRoute.createAction(
        RuleEditorRoute.singleSelectValue(group[`actionType${suffix}`], `actionType${suffix}`),
        RuleEditorRoute.stringValue(group[`actionReason${suffix}`], `actionReason${suffix}`),
        RuleEditorRoute.stringValue(group[`flairId${suffix}`], `flairId${suffix}`),
      );
    });

    const identity = RuleIdentity.create(identifier, displayName);
    const activation = RuleActivation.create(isEnabled, triggers.map((trigger) => RuleTrigger.create(trigger)));
    const expression = LanguageAwareExpression.create(
      expressionText,
      authoredLanguage,
      targetLanguage,
      shouldTranslateWhenLanguageDiffers,
    );
    const field = PostField.create(postField);
    const rule = Rule.create(identity, activation, expression, field, actions);
    return {
      identity: { identifier: rule.identity.identifier, displayName: rule.identity.displayName },
      activation: {
        isEnabled: rule.activation.isEnabled,
        enabledTriggers: rule.activation.enabledTriggers.map((trigger) => trigger.value),
      },
      expression: {
        expressionText: rule.expression.expressionText,
        authoredLanguage: rule.expression.authoredLanguage,
        targetLanguage: rule.expression.targetLanguage,
        shouldTranslateWhenLanguageDiffers: rule.expression.shouldTranslateWhenLanguageDiffers,
      },
      postField: rule.postField.value,
      matchActions: rule.matchActions.map((matchAction) => ({ type: matchAction.type, config: { ...matchAction.config } })),
    };
  }

  private static createAction(type: string, reason: string, flairId: string): MatchAction {
    if (type === 'report') return MatchAction.createReportAction(reason);
    if (type === 'remove') return MatchAction.createRemoveAction(reason);
    if (type === 'lock') return MatchAction.createLockAction(reason);
    if (type === 'flair') return MatchAction.createFlairAction(flairId);
    throw new Error('Unsupported action type');
  }

  private static stringValue(value: unknown, field: string): string {
    if (typeof value !== 'string') throw new Error(`Invalid ${field}`);
    return value;
  }

  private static booleanValue(value: unknown, field: string): boolean {
    if (typeof value !== 'boolean') throw new Error(`Invalid ${field}`);
    return value;
  }

  private static stringArrayValue(value: unknown, field: string): string[] {
    if (typeof value === 'string') return [value];
    if (!Array.isArray(value) || value.length === 0 || value.some((entry) => typeof entry !== 'string')) {
      throw new Error(`Invalid ${field}`);
    }
    return [...value];
  }

  private static singleSelectValue(value: unknown, field: string): string {
    const values = RuleEditorRoute.stringArrayValue(value, field);
    const first = values[0];
    if (first === undefined) throw new Error(`Invalid ${field}`);
    return first;
  }

  private static actionFieldIndexes(group: Record<string, unknown>): number[] {
    const indexes = new Set<number>();
    for (const key of Object.keys(group)) {
      const match = /^(?:actionType|actionReason|flairId)(?:_(\d+))?$/.exec(key);
      if (match !== null) indexes.add(match[1] === undefined ? 0 : Number(match[1]));
    }
    return [...indexes].sort((left, right) => left - right);
  }

  private static isKnownField(fieldName: string): boolean {
    return GROUP_FIELDS.includes(fieldName as GroupField) || /^(?:actionType|actionReason|flairId)_\d+$/.test(fieldName);
  }
}

export const createDefaultRuleEditorRoute = (): RuleEditorRoute =>
  new RuleEditorRoute(new DevvitRuleRepository(), new DevvitSubredditResolver(), new RedisWorkflowTokenStore(), console);
