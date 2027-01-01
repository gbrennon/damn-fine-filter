import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { MatchAction } from './MatchAction.ts';

class MatchActionTest {
  public static registerTests(): void {
    void test('supports direct class construction', () => {
      assert.ok(new MatchAction() instanceof MatchAction);
    });

    void test('creates a report action with its reason', () => {
      const action = MatchAction.createReportAction('reason');

      assert.ok(action instanceof MatchAction);
      assert.equal(action.type, 'report');
      assert.deepEqual(action.config, { reason: 'reason' });
    });

    void test('creates a flair action with its flair identifier', () => {
      const action = MatchAction.createFlairAction('flair-1');

      assert.ok(action instanceof MatchAction);
      assert.equal(action.type, 'flair');
      assert.deepEqual(action.config, { flairId: 'flair-1' });
    });

    void test('creates a remove action with its reason', () => {
      const action = MatchAction.createRemoveAction('reason');

      assert.ok(action instanceof MatchAction);
      assert.equal(action.type, 'remove');
      assert.deepEqual(action.config, { reason: 'reason' });
    });

    void test('creates a lock action with its reason', () => {
      const action = MatchAction.createLockAction('reason');

      assert.ok(action instanceof MatchAction);
      assert.equal(action.type, 'lock');
      assert.deepEqual(action.config, { reason: 'reason' });
    });
  }
}

MatchActionTest.registerTests();
