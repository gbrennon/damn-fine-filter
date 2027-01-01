import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { MatchAction } from './MatchAction.ts';
import { MatchResult } from './MatchResult.ts';
import { PostField } from '../rules/PostField.ts';
import { RuleIdentity } from '../rules/RuleIdentity.ts';
import { PostContent } from '../posts/PostContent.ts';

class MatchResultTest {
  public static registerTests(): void {
    void test('supports direct class construction', () => {
      assert.ok(new MatchResult() instanceof MatchResult);
    });

    void test('creates a result from the matched rule and post data', () => {
      const identity = RuleIdentity.create('rule-1', 'Suspicious content');
      const post = PostContent.create(
        't3_example',
        'example',
        'Title',
        'Body',
      );
      const actions = [
        MatchAction.createReportAction('reason'),
        MatchAction.createFlairAction('flair-id'),
      ];

      const result = MatchResult.create(identity, post, PostField.TITLE, 'Title', actions);

      assert.equal(result.ruleIdentifier, 'rule-1');
      assert.equal(result.ruleDisplayName, 'Suspicious content');
      assert.equal(result.post, post);
      assert.equal(result.post.postId, 't3_example');
      assert.equal(result.post.subredditName, 'example');
      assert.equal(result.post.title, 'Title');
      assert.equal(result.post.body, 'Body');
      assert.equal(result.postField, PostField.TITLE);
      assert.equal(result.matchedText, 'Title');
      assert.deepEqual(result.actions, actions);
      assert.deepEqual(result.actions.map((action) => action.type), ['report', 'flair']);
      assert.deepEqual(result.actions.map((action) => action.config), [
        { reason: 'reason' },
        { flairId: 'flair-id' },
      ]);
    });

    void test('copies the action list during result construction', () => {
      const identity = RuleIdentity.create('rule-1', 'Suspicious content');
      const post = PostContent.create('t3_example', 'example', 'Title', 'Body');
      const actions = [MatchAction.createReportAction('reason')];

      const result = MatchResult.create(identity, post, PostField.BODY, 'Body', actions);
      actions.push(MatchAction.createRemoveAction('cleanup'));

      assert.deepEqual(result.actions, [actions[0]]);
    });
  }
}

MatchResultTest.registerTests();
