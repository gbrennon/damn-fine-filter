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
import { PostContent } from '../posts/PostContent.ts';
import { LanguageAwareExpression } from './LanguageAwareExpression.ts';

const reportAction = MatchAction.createReportAction('suspect content');
const post = PostContent.create(
  't3_example',
  'example',
  'Suspicious title',
  'Normal body',
);

class RuleTest {
  public static registerTests(): void {
    RuleTest.registerPrimaryMatchingTests();
    RuleTest.registerFieldMatchingTests();
    RuleTest.registerTriggerMatchingTests();
    RuleTest.registerValidationTests();
    RuleTest.registerLanguageTests();
  }

  private static registerPrimaryMatchingTests(): void {
    void test('supports direct class construction', () => {
      assert.ok(new Rule() instanceof Rule);
    });

    void test('matches selected title content for an enabled trigger', () => {
      const rule = RuleTest.createRule();

      const result = rule.matchPostContent(post, RuleTrigger.NEW_POST);

      assert.equal(result?.ruleIdentifier, 'rule-1');
      assert.equal(result?.ruleDisplayName, 'Suspicious title');
      assert.equal(result?.post, post);
      assert.equal(result?.postField, PostField.TITLE);
      assert.equal(result?.matchedText, 'Suspicious');
      assert.deepEqual(result?.actions, [reportAction]);
      assert.ok(result instanceof MatchResult);
    });

    void test('returns null for a valid expression that does not match', () => {
      const rule = RuleTest.createRule(true, RuleTrigger.NEW_POST, PostField.TITLE, 'missing');

      assert.equal(rule.matchPostContent(post, RuleTrigger.NEW_POST), null);
    });

    void test('resets global regular-expression state before matching again', () => {
      const rule = RuleTest.createRule();
      const firstResult = rule.matchPostContent(post, RuleTrigger.NEW_POST);

      rule.expression.regularExpression.lastIndex = 3;
      const secondResult = rule.matchPostContent(post, RuleTrigger.NEW_POST);

      assert.equal(firstResult?.matchedText, 'Suspicious');
      assert.equal(secondResult?.matchedText, 'Suspicious');
    });
  }

  private static registerFieldMatchingTests(): void {
    void test('matches an expression found only in the post body', () => {
      const rule = RuleTest.createRule(true, RuleTrigger.NEW_POST, PostField.BODY, 'Normal');

      const result = rule.matchPostContent(post, RuleTrigger.NEW_POST);

      assert.equal(result?.postField, PostField.BODY);
      assert.equal(result?.matchedText, 'Normal');
    });

    void test('does not inspect the body for a title-only rule', () => {
      const rule = RuleTest.createRule(true, RuleTrigger.NEW_POST, PostField.TITLE, 'Normal');

      const result = rule.matchPostContent(post, RuleTrigger.NEW_POST);

      assert.equal(result, null);
    });

    void test('does not inspect the title for a body-only rule', () => {
      const rule = RuleTest.createRule(true, RuleTrigger.NEW_POST, PostField.BODY, 'Suspicious');

      const result = rule.matchPostContent(post, RuleTrigger.NEW_POST);

      assert.equal(result, null);
    });

    void test('matches title and body with the newline boundary', () => {
      const rule = RuleTest.createRule(
        true,
        RuleTrigger.NEW_POST,
        PostField.TITLE_AND_BODY,
        'title\\nNormal',
      );

      const result = rule.matchPostContent(post, RuleTrigger.NEW_POST);

      assert.equal(result?.postField, PostField.TITLE_AND_BODY);
      assert.equal(result?.matchedText, 'title\nNormal');
    });
  }

  private static registerTriggerMatchingTests(): void {
    void test('matches a rule configured for manual analysis', () => {
      const rule = RuleTest.createRule(true, RuleTrigger.MANUAL_ANALYSIS);

      const result = rule.matchPostContent(post, RuleTrigger.MANUAL_ANALYSIS);

      assert.equal(result?.matchedText, 'Suspicious');
    });

    void test('matches one enabled trigger in a multi-trigger rule', () => {
      const rule = Rule.create(
        RuleIdentity.create('rule-1', 'Suspicious title'),
        RuleActivation.create(true, [RuleTrigger.EDITED_POST, RuleTrigger.MANUAL_ANALYSIS]),
        LanguageAwareExpression.create('suspicious', 'en', 'en', false),
        PostField.TITLE,
        [reportAction],
      );

      assert.equal(rule.matchPostContent(post, RuleTrigger.NEW_POST), null);
      assert.equal(
        rule.matchPostContent(post, RuleTrigger.MANUAL_ANALYSIS)?.matchedText,
        'Suspicious',
      );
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

    void test('creates a missing action error with its internal message', () => {
      const error = InvalidRuleError.createForMissingMatchAction();

      assert.equal(error.message, 'Invalid rule: at least one match action is required');
    });
  }

  private static registerLanguageTests(): void {
    void test('reports translation requirements from its language-aware expression', () => {
      const rule = RuleTest.createRule();

      assert.equal(rule.shouldTranslatePost('de'), true);
      assert.equal(rule.shouldTranslatePost('en'), false);
      assert.equal(rule.getTargetLanguage(), 'en');
    });

    void test('does not translate when translation policy is disabled', () => {
      const rule = Rule.create(
        RuleIdentity.create('rule-1', 'Suspicious title'),
        RuleActivation.create(true, [RuleTrigger.NEW_POST]),
        LanguageAwareExpression.create('suspicious', 'en', 'de', false),
        PostField.TITLE,
        [reportAction],
      );

      assert.equal(rule.shouldTranslatePost('en'), false);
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
      LanguageAwareExpression.create(expressionText, 'en', 'en', true),
      postField,
      actions,
    );
  }
}

RuleTest.registerTests();
