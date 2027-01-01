import { Rule } from '../../domain/rules/Rule.ts';

export abstract class RuleRepositoryPort {
  public abstract readEnabledRules(subredditName: string): Promise<readonly Rule[]>;
}
