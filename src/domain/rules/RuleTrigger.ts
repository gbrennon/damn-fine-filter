import { InvalidRuleError } from '../errors/InvalidRuleError.ts';

export class RuleTrigger {
  private static readonly NEW_POST_VALUE = 'new';
  private static readonly EDITED_POST_VALUE = 'edited';
  private static readonly MANUAL_ANALYSIS_VALUE = 'manual';

  public static readonly NEW_POST = RuleTrigger.create(RuleTrigger.NEW_POST_VALUE);
  public static readonly EDITED_POST = RuleTrigger.create(RuleTrigger.EDITED_POST_VALUE);
  public static readonly MANUAL_ANALYSIS = RuleTrigger.create(RuleTrigger.MANUAL_ANALYSIS_VALUE);

  public readonly value!: string;

  public static create(value: string): RuleTrigger {
    if (
      value !== RuleTrigger.NEW_POST_VALUE &&
      value !== RuleTrigger.EDITED_POST_VALUE &&
      value !== RuleTrigger.MANUAL_ANALYSIS_VALUE
    ) {
      throw new InvalidRuleError('A rule requires a supported trigger');
    }

    const trigger = Object.create(RuleTrigger.prototype) as RuleTrigger;
    Object.assign(trigger, { value });
    return trigger;
  }

  public matchesTrigger(otherTrigger: RuleTrigger): boolean {
    return this.value === otherTrigger.value;
  }
}
