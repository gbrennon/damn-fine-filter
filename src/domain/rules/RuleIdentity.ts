import { InvalidRuleError } from '../errors/InvalidRuleError.ts';

export class RuleIdentity {
  public readonly identifier!: string;
  public readonly displayName!: string;

  public static create(identifier: string, displayName: string): RuleIdentity {
    if (identifier.trim() === '') {
      throw InvalidRuleError.createForMissingIdentifier();
    }

    if (displayName.trim() === '') {
      throw InvalidRuleError.createForMissingDisplayName();
    }

    const identity = Object.create(RuleIdentity.prototype) as RuleIdentity;
    Object.assign(identity, { identifier, displayName });
    return identity;
  }
}
