import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { InvalidRuleError } from '../errors/InvalidRuleError.ts';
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

function createRule(
  identityOverrides: Partial<{ identifier: string; displayName: string }> = {},
  activationOverrides: Partial<{
    isEnabled: boolean;
    enabledTriggers: readonly ('new' | 'edited' | 'manual')[];
  }> = {},
  matchingOverrides: Partial<{
    languageAwareExpression: { expressionText: string; authoredLanguage: string };
    contentSelection: { postField: 'title' | 'body' | 'title-and-body' };
    translationPolicy: {
      targetLanguage: string;
      shouldTranslateWhenLanguageDiffers: boolean;
    };
  }> = {},
  matchActions: readonly MatchAction[] = [reportAction],
): Rule {
  return Rule.create(
    {
      identifier: 'rule-1',
      displayName: 'Suspicious title',
      ...identityOverrides,
    },
    {
      isEnabled: true,
      enabledTriggers: [RULE_TRIGGERS.NEW_POST],
      ...activationOverrides,
    },
    {
      languageAwareExpression: {
        expressionText: 'suspicious',
        authoredLanguage: 'en',
        ...matchingOverrides.languageAwareExpression,
      },
      contentSelection: {
        postField: POST_FIELDS.TITLE,
        ...matchingOverrides.contentSelection,
      },
      translationPolicy: {
        targetLanguage: 'en',
        shouldTranslateWhenLanguageDiffers: true,
        ...matchingOverrides.translationPolicy,
      },
    },
    matchActions,
  );
}

void test('matches selected title content for an enabled trigger', () => {
  const rule = createRule();

  const result = rule.matchPostContent(post, RULE_TRIGGERS.NEW_POST);

  assert.equal(result?.ruleIdentifier, 'rule-1');
  assert.equal(result?.matchedText, 'Suspicious');
});

void test('does not match when the rule is disabled', () => {
  const rule = createRule({}, { isEnabled: false });

  const result = rule.matchPostContent(post, RULE_TRIGGERS.NEW_POST);

  assert.equal(result, null);
});

void test('does not match when the trigger is not enabled', () => {
  const rule = createRule({}, { enabledTriggers: [RULE_TRIGGERS.EDITED_POST] });

  const result = rule.matchPostContent(post, RULE_TRIGGERS.NEW_POST);

  assert.equal(result, null);
});

void test('matches combined title and body content', () => {
  const rule = createRule({}, {}, {
    contentSelection: { postField: POST_FIELDS.TITLE_AND_BODY },
    languageAwareExpression: { expressionText: 'body', authoredLanguage: 'en' },
  });

  const result = rule.matchPostContent(post, RULE_TRIGGERS.NEW_POST);

  assert.equal(result?.matchedText, 'body');
});

void test('rejects an invalid regular expression', () => {
  assert.throws(
    () => createRule(
      {},
      {},
      { languageAwareExpression: { expressionText: '[', authoredLanguage: 'en' } },
    ),
    InvalidRuleError,
  );
});

void test('rejects a rule without actions', () => {
  assert.throws(
    () => createRule({}, {}, {}, []),
    InvalidRuleError,
  );
});
