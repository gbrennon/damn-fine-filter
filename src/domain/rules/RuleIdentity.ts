import { InvalidRuleError } from '../errors/InvalidRuleError.ts';

export class RuleIdentity {
  public readonly identifier!: string;
  public readonly displayName!: string;

  public static create(identifier: string, displayName: string): RuleIdentity {
    RuleIdentity.ensureNonEmptyText(identifier, 'A rule requires a non-empty identifier');
    RuleIdentity.ensureNonEmptyText(displayName, 'A rule requires a non-empty display name');

    const identity = Object.create(RuleIdentity.prototype) as RuleIdentity;
    Object.assign(identity, { identifier, displayName });
    return identity;
  }

  private static ensureNonEmptyText(value: string, message: string): void {
    if (value.trim() === '') {
      throw new InvalidRuleError(message);
    }
  }
}
