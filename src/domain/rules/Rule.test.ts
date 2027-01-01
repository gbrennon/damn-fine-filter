import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { Rule } from './Rule.ts';
import type { PostContent } from '../posts/PostContent.ts';
import type { MatchAction } from '../matches/MatchAction.ts';

const reportAction: MatchAction = {
  type: 'report',
  config: { reason: 'suspect content' },
};

const post: PostContent = {
  postId: 't3_example',
  subredditName: 'example',
  title: 'Suspicious title',
  body: 'Normal body',
};

function createRule(overrides: Partial<ConstructorParameters<typeof Rule>[0]> = {}): Rule {
  return new Rule({
    id: 'rule-1',
    name: 'Suspicious title',
    enabled: true,
    pattern: 'suspicious',
    postField: 'title',
    regexLanguage: 'en',
    targetLanguage: 'en',
    translateWhenLanguageDiffers: true,
    triggers: ['new'],
    actions: [reportAction],
    ...overrides,
  });
}

void test('matches selected title content for an enabled trigger', () => {
  const rule = createRule();

  const result = rule.matches(post, 'new');

  assert.equal(result?.ruleId, 'rule-1');
  assert.equal(result?.matchedText, 'Suspicious');
});

void test('does not match when the rule is disabled', () => {
  const rule = createRule({ enabled: false });

  const result = rule.matches(post, 'new');

  assert.equal(result, null);
});

void test('does not match when the trigger is not enabled', () => {
  const rule = createRule({ triggers: ['edited'] });

  const result = rule.matches(post, 'new');

  assert.equal(result, null);
});

void test('matches combined title and body content', () => {
  const rule = createRule({ postField: 'title-and-body', pattern: 'body' });

  const result = rule.matches(post, 'new');

  assert.equal(result?.matchedText, 'body');
});

void test('rejects an invalid regular expression', () => {
  assert.throws(
    () => createRule({ pattern: '[' }),
    /invalid regular expression/i,
  );
});

void test('rejects a rule without actions', () => {
  assert.throws(
    () => createRule({ actions: [] }),
    /at least one action/i,
  );
});
