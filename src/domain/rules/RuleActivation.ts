import { InvalidRuleError } from '../errors/InvalidRuleError.ts';
import type { RuleTrigger } from './RuleTrigger.ts';

export class RuleActivation {
  public readonly isEnabled!: boolean;
  public readonly enabledTriggers!: readonly RuleTrigger[];

  public static create(
    isEnabled: boolean,
    enabledTriggers: readonly RuleTrigger[],
  ): RuleActivation {
    if (enabledTriggers.length === 0) {
      throw new InvalidRuleError('at least one trigger is required');
    }

    const activation = Object.create(RuleActivation.prototype) as RuleActivation;
    Object.assign(activation, { isEnabled, enabledTriggers: [...enabledTriggers] });
    return activation;
  }
}
