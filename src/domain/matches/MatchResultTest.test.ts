import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { MatchAction } from './MatchAction.ts';
import { MatchResult } from './MatchResult.ts';
import { PostField } from '../rules/PostField.ts';
import { RuleIdentity } from '../rules/RuleIdentity.ts';
import type { PostContent } from '../posts/PostContent.ts';

class MatchResultTest {
  public static registerTests(): void {
    void test('creates a result from the matched rule and post data', () => {
      const identity = RuleIdentity.create('rule-1', 'Suspicious content');
      const post: PostContent = {
        postId: 't3_example',
        subredditName: 'example',
        title: 'Title',
        body: 'Body',
      };
      const action = MatchAction.createReportAction('reason');

      const result = MatchResult.create(identity, post, PostField.TITLE, 'Title', [action]);

      assert.equal(result.ruleIdentifier, 'rule-1');
      assert.equal(result.ruleDisplayName, 'Suspicious content');
      assert.equal(result.postId, 't3_example');
      assert.equal(result.subredditName, 'example');
      assert.equal(result.postField, PostField.TITLE);
      assert.equal(result.matchedText, 'Title');
      assert.deepEqual(result.actions, [action]);
    });
  }
}

MatchResultTest.registerTests();
