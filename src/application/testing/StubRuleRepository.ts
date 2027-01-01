import { RuleRepositoryPort } from '../ports/RuleRepositoryPort.ts';
import { Rule } from '../../domain/rules/Rule.ts';

export class StubRuleRepository extends RuleRepositoryPort {
  public readonly readRequests!: readonly string[];
  private readonly rules!: readonly Rule[];

  public static create(rules: readonly Rule[]): StubRuleRepository {
    const repository = Object.create(StubRuleRepository.prototype) as StubRuleRepository;
    Object.assign(repository, { rules: [...rules], readRequests: [] });
    return repository;
  }

  public async readEnabledRules(subredditName: string): Promise<readonly Rule[]> {
    (this.readRequests as string[]).push(subredditName);
    return this.rules;
  }
}
