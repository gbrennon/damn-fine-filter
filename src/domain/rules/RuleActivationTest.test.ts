import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { InvalidRuleError } from '../errors/InvalidRuleError.ts';
import { RuleActivation } from './RuleActivation.ts';
import { RuleTrigger } from './RuleTrigger.ts';

class RuleActivationTest {
  public static registerTests(): void {
    void test('supports direct class construction', () => {
      assert.ok(new RuleActivation() instanceof RuleActivation);
    });

    void test('creates an enabled activation with its triggers', () => {
      const activation = RuleActivation.create(true, [RuleTrigger.NEW_POST]);

      assert.equal(activation.isEnabled, true);
      assert.deepEqual(activation.enabledTriggers, [RuleTrigger.NEW_POST]);
    });

    void test('rejects an activation without triggers', () => {
      assert.throws(() => RuleActivation.create(true, []), InvalidRuleError);
    });
    void test('creates a disabled activation with an edited-post trigger', () => {
      const activation = RuleActivation.create(false, [RuleTrigger.EDITED_POST]);

      assert.equal(activation.isEnabled, false);
      assert.deepEqual(activation.enabledTriggers, [RuleTrigger.EDITED_POST]);
    });

    void test('creates an activation with multiple triggers in configured order', () => {
      const activation = RuleActivation.create(true, [
        RuleTrigger.NEW_POST,
        RuleTrigger.EDITED_POST,
        RuleTrigger.MANUAL_ANALYSIS,
      ]);

      assert.deepEqual(activation.enabledTriggers, [
        RuleTrigger.NEW_POST,
        RuleTrigger.EDITED_POST,
        RuleTrigger.MANUAL_ANALYSIS,
      ]);
    });

    void test('copies the trigger list during activation construction', () => {
      const triggers = [RuleTrigger.NEW_POST];
      const activation = RuleActivation.create(true, triggers);

      triggers.push(RuleTrigger.MANUAL_ANALYSIS);

      assert.deepEqual(activation.enabledTriggers, [RuleTrigger.NEW_POST]);
    });

  }
}

RuleActivationTest.registerTests();
