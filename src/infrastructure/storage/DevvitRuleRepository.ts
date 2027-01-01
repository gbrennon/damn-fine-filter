import { redis } from '@devvit/web/server';
import { RuleRepositoryPort } from '../../application/ports/RuleRepositoryPort.ts';
import { MatchAction } from '../../domain/matches/MatchAction.ts';
import { LanguageAwareExpression } from '../../domain/rules/LanguageAwareExpression.ts';
import { PostField } from '../../domain/rules/PostField.ts';
import { Rule } from '../../domain/rules/Rule.ts';
import { RuleActivation } from '../../domain/rules/RuleActivation.ts';
import { RuleIdentity } from '../../domain/rules/RuleIdentity.ts';
import { RuleTrigger } from '../../domain/rules/RuleTrigger.ts';

const keyFor = (subredditName: string): string => `damn-fine-filter:rules:${subredditName.toLowerCase()}`;

export type StoredRule = {
  identity: { identifier: string; displayName: string };
  activation: { isEnabled: boolean; enabledTriggers: string[] };
  expression: {
    expressionText: string;
    authoredLanguage: string;
    targetLanguage: string;
    shouldTranslateWhenLanguageDiffers: boolean;
  };
  postField: string;
  matchActions: { type: string; config: Record<string, string> }[];
};

export class DevvitRuleRepository extends RuleRepositoryPort {
  public async readEnabledRules(subredditName: string): Promise<readonly Rule[]> {
    const rules = await this.readStoredRules(subredditName);
    return rules
      .filter((rule) => rule.activation.isEnabled)
      .map((rule) => DevvitRuleRepository.toDomainRule(rule));
  }

  public async readStoredRules(subredditName: string): Promise<readonly StoredRule[]> {
    const stored = await redis.get(keyFor(subredditName));
    if (stored === undefined) {
      return [];
    }

    return JSON.parse(stored) as StoredRule[];
  }

  public async saveRules(subredditName: string, rules: readonly Rule[]): Promise<void> {
    const storedRules = rules.map((rule) => ({
      identity: rule.identity,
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
      matchActions: rule.matchActions.map((action) => ({
        type: action.type,
        config: { ...action.config },
      })),
    }));

    await this.saveStoredRules(subredditName, storedRules);
  }

  public async saveStoredRules(subredditName: string, rules: readonly StoredRule[]): Promise<void> {
    await redis.set(keyFor(subredditName), JSON.stringify(rules));
  }

  public async deleteStoredRule(subredditName: string, identifier: string): Promise<void> {
    const rules = await this.readStoredRules(subredditName);
    await this.saveStoredRules(
      subredditName,
      rules.filter((rule) => rule.identity.identifier !== identifier),
    );
  }

  private static toDomainRule(stored: StoredRule): Rule {
    const actions = stored.matchActions.map((action) => {
      if (action.type === 'report') return MatchAction.createReportAction(action.config.reason ?? '');
      if (action.type === 'flair') return MatchAction.createFlairAction(action.config.flairId ?? '');
      if (action.type === 'remove') return MatchAction.createRemoveAction(action.config.reason ?? '');
      return MatchAction.createLockAction(action.config.reason ?? '');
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
