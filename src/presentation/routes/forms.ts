import { Hono, type Context } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import type { FormField } from '@devvit/shared-types/shared/form.js';

export class ConfigureRulesForm {
  private static readonly MAX_RULES = 20;

  public static createRouter(): Hono {
    const router = new Hono();
    router.post('/configure-rule-count', ConfigureRulesForm.handleRuleCount);
    router.post('/configure-rules-submit', ConfigureRulesForm.handleRulesSubmit);
    return router;
  }

  private static async handleRuleCount(context: Context): Promise<Response> {
    const values = await context.req.json<{ ruleCount?: number }>();
    const ruleCount = ConfigureRulesForm.parseRuleCount(values.ruleCount);
    if (ruleCount === undefined) {
      return context.json<UiResponse>({
        showToast: `Choose a whole number of rules from 0 to ${ConfigureRulesForm.MAX_RULES}.`,
      });
    }

    return context.json<UiResponse>({
      showForm: {
        name: 'configureRules',
        form: {
          title: 'Configure Damn Fine Filter rules',
          description: `Define ${ruleCount} rule(s). This PR renders the form; rule persistence is unchanged.`,
          acceptLabel: 'Review rules',
          cancelLabel: 'Cancel',
          fields: ConfigureRulesForm.createRuleFields(ruleCount),
        },
      },
    });
  }

  private static async handleRulesSubmit(context: Context): Promise<Response> {
    await context.req.json<Record<string, unknown>>();
    return context.json<UiResponse>({ showToast: 'Rules form rendered successfully. Saving is outside this PR.' });
  }

  private static parseRuleCount(value: unknown): number | undefined {
    if (
      typeof value !== 'number' ||
      !Number.isInteger(value) ||
      value < 0 ||
      value > ConfigureRulesForm.MAX_RULES
    ) {
      return undefined;
    }
    return value;
  }

  private static createRuleFields(ruleCount: number): FormField[] {
    return Array.from({ length: ruleCount }, (_, index) => ({
      type: 'group' as const,
      label: `Rule ${index + 1}`,
      fields: [
        ConfigureRulesForm.ruleField(index, 'identifier', {
          type: 'string',
          name: '',
          label: 'Identifier',
          required: true,
        }),
        ConfigureRulesForm.ruleField(index, 'displayName', {
          type: 'string',
          name: '',
          label: 'Display name',
          required: true,
        }),
        ConfigureRulesForm.ruleField(index, 'expressionText', {
          type: 'paragraph',
          name: '',
          label: 'Expression or prediction',
          required: true,
          helpText: 'Describe the expression or prediction that marks a post as suspect.',
        }),
        ConfigureRulesForm.ruleField(index, 'authoredLanguage', {
          type: 'string',
          name: '',
          label: 'Authored language',
          required: true,
        }),
        ConfigureRulesForm.ruleField(index, 'targetLanguage', {
          type: 'string',
          name: '',
          label: 'Target language',
          required: true,
        }),
        ConfigureRulesForm.ruleField(index, 'shouldTranslateWhenLanguageDiffers', {
          type: 'boolean',
          name: '',
          label: 'Translate when language differs',
        }),
        ConfigureRulesForm.ruleField(index, 'postField', {
          type: 'select',
          name: '',
          label: 'Post field',
          options: [
            { label: 'Title', value: 'title' },
            { label: 'Body', value: 'body' },
            { label: 'Title and body', value: 'title-and-body' },
          ],
        }),
        ConfigureRulesForm.ruleField(index, 'enabledTriggers', {
          type: 'select',
          name: '',
          label: 'Triggers',
          options: [
            { label: 'New posts', value: 'new' },
            { label: 'Edited posts', value: 'edited' },
            { label: 'Manual analysis', value: 'manual' },
          ],
        }),
        ConfigureRulesForm.ruleField(index, 'isEnabled', {
          type: 'boolean',
          name: '',
          label: 'Enabled',
        }),
        ConfigureRulesForm.ruleField(index, 'reactionType', {
          type: 'select',
          name: '',
          label: 'Reaction',
          options: [
            { label: 'Report', value: 'report' },
            { label: 'Remove', value: 'remove' },
            { label: 'Lock', value: 'lock' },
            { label: 'Flair', value: 'flair' },
          ],
        }),
        ConfigureRulesForm.ruleField(index, 'reactionReason', {
          type: 'string',
          name: '',
          label: 'Reaction reason',
        }),
        ConfigureRulesForm.ruleField(index, 'flairId', {
          type: 'string',
          name: '',
          label: 'Flair ID (for flair reactions)',
        }),
      ],
    }));
  }

  private static ruleField(
    index: number,
    suffix: string,
    field: Exclude<FormField, { type: 'group' }>,
  ): Exclude<FormField, { type: 'group' }> {
    return { ...field, name: `rule_${index}_${suffix}` };
  }
}

export const forms = ConfigureRulesForm.createRouter();
