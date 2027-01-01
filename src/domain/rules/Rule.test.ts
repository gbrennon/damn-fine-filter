import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { Rule } from './Rule.ts';
import { POST_FIELDS } from './PostField.ts';
import { RULE_TRIGGERS } from './RuleTrigger.ts';
import { ACTION_TYPES, type MatchAction } from '../matches/MatchAction.ts';
import type { PostContent } from '../posts/PostContent.ts';

const reportAction: MatchAction = {
  type: ACTION_TYPES.REPORT,
  config: { reason: 'suspect content' },
};

const post: PostContent = {
  postId: 't3_example',
  subredditName: 'example',
  title: 'Suspicious title',
  body: 'Normal body',
};

function createRule(overrides: Partial<Parameters<typeof Rule.create>[0]> = {}): Rule {
  return Rule.create({
    ruleIdentifier: 'rule-1',
    ruleDisplayName: 'Suspicious title',
    isEnabled: true,
    regularExpressionPattern: 'suspicious',
    postField: POST_FIELDS.TITLE,
    regularExpressionLanguage: 'en',
    translationTargetLanguage: 'en',
    shouldTranslateWhenLanguageDiffers: true,
    enabledTriggers: [RULE_TRIGGERS.NEW_POST],
    matchActions: [reportAction],
    ...overrides,
  });
}

void test('matches selected title content for an enabled trigger', () => {
  const rule = createRule();

  const result = rule.matchPostContent(post, RULE_TRIGGERS.NEW_POST);

  assert.equal(result?.ruleId, 'rule-1');
  assert.equal(result?.matchedText, 'Suspicious');
});

void test('does not match when the rule is disabled', () => {
  const rule = createRule({ isEnabled: false });

  const result = rule.matchPostContent(post, RULE_TRIGGERS.NEW_POST);

  assert.equal(result, null);
});

void test('does not match when the trigger is not enabled', () => {
  const rule = createRule({ enabledTriggers: [RULE_TRIGGERS.EDITED_POST] });

  const result = rule.matchPostContent(post, RULE_TRIGGERS.NEW_POST);

  assert.equal(result, null);
});

void test('matches combined title and body content', () => {
  const rule = createRule({
    postField: POST_FIELDS.TITLE_AND_BODY,
    regularExpressionPattern: 'body',
  });

  const result = rule.matchPostContent(post, RULE_TRIGGERS.NEW_POST);

  assert.equal(result?.matchedText, 'body');
});

void test('rejects an invalid regular expression', () => {
  assert.throws(
    () => createRule({ regularExpressionPattern: '[' }),
    /invalid regular expression/i,
  );
});

void test('rejects a rule without actions', () => {
  assert.throws(
    () => createRule({ matchActions: [] }),
    /at least one action/i,
  );
});
