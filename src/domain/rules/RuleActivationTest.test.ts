import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { InvalidRuleError } from '../errors/InvalidRuleError.ts';
import { RuleActivation } from './RuleActivation.ts';
import { RuleTrigger } from './RuleTrigger.ts';

class RuleActivationTest {
  public static registerTests(): void {
    void test('creates an enabled activation with its triggers', () => {
      const activation = RuleActivation.create(true, [RuleTrigger.NEW_POST]);

      assert.equal(activation.isEnabled, true);
      assert.deepEqual(activation.enabledTriggers, [RuleTrigger.NEW_POST]);
    });

    void test('rejects an activation without triggers', () => {
      assert.throws(() => RuleActivation.create(true, []), InvalidRuleError);
    });
  }
}

RuleActivationTest.registerTests();
