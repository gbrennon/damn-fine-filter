import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { InvalidRuleError } from '../errors/InvalidRuleError.ts';
import { MatchAction } from '../matches/MatchAction.ts';
import { MatchResult } from '../matches/MatchResult.ts';
import { PostField } from './PostField.ts';
import { Rule } from './Rule.ts';
import { RuleActivation } from './RuleActivation.ts';
import { RuleIdentity } from './RuleIdentity.ts';
import { RuleTrigger } from './RuleTrigger.ts';
import type { PostContent } from '../posts/PostContent.ts';

const reportAction = MatchAction.createReportAction('suspect content');
const post: PostContent = {
  postId: 't3_example',
  subredditName: 'example',
  title: 'Suspicious title',
  body: 'Normal body',
};

class RuleTest {
  public static registerTests(): void {
    RuleTest.registerMatchingTests();
    RuleTest.registerValidationTests();
  }

  private static registerMatchingTests(): void {
    void test('matches selected title content for an enabled trigger', () => {
      const rule = RuleTest.createRule();

      const result = rule.matchPostContent(post, RuleTrigger.NEW_POST);

      assert.equal(result?.ruleIdentifier, 'rule-1');
      assert.equal(result?.matchedText, 'Suspicious');
      assert.ok(result instanceof MatchResult);
    });

    void test('does not match when the rule is disabled', () => {
      const rule = RuleTest.createRule(false);

      const result = rule.matchPostContent(post, RuleTrigger.NEW_POST);

      assert.equal(result, null);
    });

    void test('does not match when the trigger is not enabled', () => {
      const rule = RuleTest.createRule(true, RuleTrigger.EDITED_POST);

      const result = rule.matchPostContent(post, RuleTrigger.NEW_POST);

      assert.equal(result, null);
    });

    void test('matches combined title and body content', () => {
      const rule = RuleTest.createRule(true, RuleTrigger.NEW_POST, PostField.TITLE_AND_BODY, 'body');

      const result = rule.matchPostContent(post, RuleTrigger.NEW_POST);

      assert.equal(result?.matchedText, 'body');
    });
  }

  private static registerValidationTests(): void {
    void test('rejects an invalid regular expression', () => {
      assert.throws(
        () => RuleTest.createRule(true, RuleTrigger.NEW_POST, PostField.TITLE, '['),
        InvalidRuleError,
      );
    });

    void test('rejects a rule without actions', () => {
      assert.throws(
        () => RuleTest.createRule(true, RuleTrigger.NEW_POST, PostField.TITLE, 'suspicious', []),
        InvalidRuleError,
      );
    });

    void test('adds the invalid rule base message to the validation detail', () => {
      let error: InvalidRuleError | undefined;

      try {
        RuleTest.createRule(true, RuleTrigger.NEW_POST, PostField.TITLE, 'suspicious', []);
      } catch (caught) {
        if (caught instanceof InvalidRuleError) {
          error = caught;
        } else {
          throw caught;
        }
      }

      assert.ok(error);
      assert.equal(error.message, 'Invalid rule: at least one match action is required');
    });
  }

  private static createRule(
    isEnabled = true,
    trigger = RuleTrigger.NEW_POST,
    postField = PostField.TITLE,
    expressionText = 'suspicious',
    actions: readonly MatchAction[] = [reportAction],
  ): Rule {
    return Rule.create(
      RuleIdentity.create('rule-1', 'Suspicious title'),
      RuleActivation.create(isEnabled, [trigger]),
      {
        expressionText,
        authoredLanguage: 'en',
        targetLanguage: 'en',
        shouldTranslateWhenLanguageDiffers: true,
      },
      postField,
      actions,
    );
  }
}

RuleTest.registerTests();
