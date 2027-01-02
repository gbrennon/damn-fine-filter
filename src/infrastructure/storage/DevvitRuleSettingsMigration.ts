import { MatchAction } from '../../domain/matches/MatchAction.ts';
import { LanguageAwareExpression } from '../../domain/rules/LanguageAwareExpression.ts';
import { PostField } from '../../domain/rules/PostField.ts';
import { Rule } from '../../domain/rules/Rule.ts';
import { RuleActivation } from '../../domain/rules/RuleActivation.ts';
import { RuleIdentity } from '../../domain/rules/RuleIdentity.ts';
import { RuleTrigger } from '../../domain/rules/RuleTrigger.ts';
import type { StoredRule } from './DevvitRuleRepository.ts';

export const initializationMarkerKeyFor = (subredditName: string): string =>
  `damn-fine-filter:rules-settings-migration:${subredditName.toLowerCase()}`;

export interface RuleSettingsMigrationRepository {
  readStoredRules(subredditName: string): Promise<unknown>;
  saveStoredRules(subredditName: string, rules: readonly StoredRule[]): Promise<void>;
}

export interface RuleSettingsMigrationMarkerStore {
  hasMarker(subredditName: string): Promise<boolean>;
  setMarker(subredditName: string): Promise<void>;
}

export interface RuleSettingsMigrationLogger {
  error(message: string, error?: unknown): void;
}

export class DevvitRuleSettingsMigration {
  public constructor(
    private readonly repository: RuleSettingsMigrationRepository,
    private readonly markerStore: RuleSettingsMigrationMarkerStore,
    private readonly logger: RuleSettingsMigrationLogger = console,
  ) {}

  public async migrate(subredditName: string | undefined, rulesJson: string | undefined): Promise<void> {
    if (subredditName === undefined || subredditName.trim() === '') {
      this.logger.error('Cannot migrate rules settings because the upgrade has no subreddit.');
      return;
    }

    if (await this.skipWhenAlreadyInitialized(subredditName)) {
      return;
    }

    const existingRules = await this.readExistingRules(subredditName);
    if (existingRules === undefined) {
      return;
    }

    if (existingRules.length > 0) {
      await this.markInitialized(subredditName);
      return;
    }

    const rules = await this.parseConfiguredRules(subredditName, rulesJson);
    if (rules === undefined) {
      return;
    }

    if (rules.length > 0) {
      try {
        await this.repository.saveStoredRules(subredditName, rules);
      } catch (error) {
        this.logMigrationFailure(subredditName, error);
        return;
      }
    }

    await this.markInitialized(subredditName);
  }

  private async skipWhenAlreadyInitialized(subredditName: string): Promise<boolean> {
    try {
      return await this.markerStore.hasMarker(subredditName);
    } catch (error) {
      this.logger.error(
        `Failed to check the rules settings migration marker for subreddit "${subredditName}".`,
        error,
      );
      return true;
    }
  }

  private async readExistingRules(subredditName: string): Promise<readonly StoredRule[] | undefined> {
    let existingRules: unknown;
    try {
      existingRules = await this.repository.readStoredRules(subredditName);
      if (!Array.isArray(existingRules)) {
        throw new Error('Stored rules must contain a JSON array.');
      }

      DevvitRuleSettingsMigration.validateRules(existingRules);
      return existingRules;
    } catch (error) {
      this.logMigrationFailure(subredditName, error);
      return undefined;
    }
  }

  private async parseConfiguredRules(
    subredditName: string,
    rulesJson: string | undefined,
  ): Promise<readonly StoredRule[] | undefined> {
    try {
      const rules = DevvitRuleSettingsMigration.parseRules(rulesJson);
      DevvitRuleSettingsMigration.validateRules(rules);
      return rules;
    } catch (error) {
      this.logMigrationFailure(subredditName, error);
      await this.markInitialized(subredditName);
      return undefined;
    }
  }

  private logMigrationFailure(subredditName: string, error: unknown): void {
    this.logger.error(`Failed to migrate rules settings for subreddit "${subredditName}".`, error);
  }

  private async markInitialized(subredditName: string): Promise<void> {
    try {
      await this.markerStore.setMarker(subredditName);
    } catch (error) {
      this.logger.error(
        `Failed to set the rules settings migration marker for subreddit "${subredditName}".`,
        error,
      );
    }
  }

  private static parseRules(rulesJson: string | undefined): readonly unknown[] {
    if (rulesJson === undefined || rulesJson.trim() === '') {
      return [];
    }

    const parsed: unknown = JSON.parse(rulesJson);
    if (!Array.isArray(parsed)) {
      throw new Error('Rules settings must contain a JSON array.');
    }

    return parsed;
  }

  private static validateRules(rules: readonly unknown[]): asserts rules is readonly StoredRule[] {
    rules.forEach((storedRule) => {
      DevvitRuleSettingsMigration.ensureStoredRuleShape(storedRule);
      DevvitRuleSettingsMigration.toDomainRule(storedRule);
    });
  }

  private static ensureStoredRuleShape(stored: unknown): asserts stored is StoredRule {
    if (!DevvitRuleSettingsMigration.isRecord(stored)) {
      throw new Error('Stored rule must be an object.');
    }

    const identity = stored.identity;
    const activation = stored.activation;
    const expression = stored.expression;
    const actions = stored.matchActions;
    if (
      !DevvitRuleSettingsMigration.isRecord(identity) ||
      typeof identity.identifier !== 'string' ||
      typeof identity.displayName !== 'string' ||
      !DevvitRuleSettingsMigration.isRecord(activation) ||
      typeof activation.isEnabled !== 'boolean' ||
      !Array.isArray(activation.enabledTriggers) ||
      !activation.enabledTriggers.every((trigger) => typeof trigger === 'string') ||
      !DevvitRuleSettingsMigration.isRecord(expression) ||
      typeof expression.expressionText !== 'string' ||
      typeof expression.authoredLanguage !== 'string' ||
      typeof expression.targetLanguage !== 'string' ||
      typeof expression.shouldTranslateWhenLanguageDiffers !== 'boolean' ||
      typeof stored.postField !== 'string' ||
      !Array.isArray(actions) ||
      !actions.every((action) => DevvitRuleSettingsMigration.isStoredAction(action))
    ) {
      throw new Error('Stored rule has an invalid shape.');
    }
  }

  private static isStoredAction(action: unknown): action is StoredRule['matchActions'][number] {
    if (!DevvitRuleSettingsMigration.isRecord(action) || typeof action.type !== 'string') {
      return false;
    }

    return (
      DevvitRuleSettingsMigration.isRecord(action.config) &&
      Object.values(action.config).every((value) => typeof value === 'string')
    );
  }

  private static isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  private static toDomainRule(stored: StoredRule): Rule {
    const actions = stored.matchActions.map((action) => {
      if (action.type === 'report') return MatchAction.createReportAction(action.config.reason ?? '');
      if (action.type === 'flair') return MatchAction.createFlairAction(action.config.flairId ?? '');
      if (action.type === 'remove') return MatchAction.createRemoveAction(action.config.reason ?? '');
      if (action.type === 'lock') return MatchAction.createLockAction(action.config.reason ?? '');
      throw new Error(`Unknown match action type "${action.type}".`);
    });

    return Rule.create(
      RuleIdentity.create(stored.identity.identifier, stored.identity.displayName),
      RuleActivation.create(
        stored.activation.isEnabled,
        stored.activation.enabledTriggers.map((trigger) => RuleTrigger.create(trigger)),
      ),
      LanguageAwareExpression.create(
        stored.expression.expressionText,
        stored.expression.authoredLanguage,
        stored.expression.targetLanguage,
        stored.expression.shouldTranslateWhenLanguageDiffers,
      ),
      PostField.create(stored.postField),
      actions,
    );
  }
}
