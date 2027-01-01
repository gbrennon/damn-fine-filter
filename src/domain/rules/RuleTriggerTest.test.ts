import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { InvalidRuleError } from '../errors/InvalidRuleError.ts';
import { RuleTrigger } from './RuleTrigger.ts';

class RuleTriggerTest {
  public static registerTests(): void {
    void test('supports direct class construction', () => {
      assert.ok(new RuleTrigger() instanceof RuleTrigger);
    });

    void test('creates a supported trigger', () => {
      const trigger = RuleTrigger.create('new');

      assert.ok(trigger.matchesTrigger(RuleTrigger.NEW_POST));
    });

    void test('compares different trigger values as different', () => {
      assert.equal(RuleTrigger.NEW_POST.matchesTrigger(RuleTrigger.EDITED_POST), false);
    });
    void test('creates edited-post and manual-analysis triggers', () => {
      const editedPost = RuleTrigger.create('edited');
      const manualAnalysis = RuleTrigger.create('manual');

      assert.equal(editedPost.value, 'edited');
      assert.equal(manualAnalysis.value, 'manual');
      assert.equal(editedPost.matchesTrigger(RuleTrigger.EDITED_POST), true);
      assert.equal(manualAnalysis.matchesTrigger(RuleTrigger.MANUAL_ANALYSIS), true);
    });

    void test('rejects an unsupported trigger', () => {
      assert.throws(() => RuleTrigger.create('deleted'), InvalidRuleError);
    });
  }
}

RuleTriggerTest.registerTests();
