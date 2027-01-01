import { InvalidRuleError } from '../errors/InvalidRuleError.ts';

export class RuleIdentity {
  public readonly identifier!: string;
  public readonly displayName!: string;

  public static create(identifier: string, displayName: string): RuleIdentity {
    RuleIdentity.ensureNonEmptyText(identifier, 'a non-empty identifier is required');
    RuleIdentity.ensureNonEmptyText(displayName, 'a non-empty display name is required');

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
