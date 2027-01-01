import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { StoredRule } from '../../infrastructure/storage/DevvitRuleRepository.ts';
import { createRulesRouter } from './rules.ts';

const rule = (identifier: string): StoredRule => ({
  identity: { identifier, displayName: identifier },
  activation: { isEnabled: true, enabledTriggers: ['post-submit'] },
  expression: {
    expressionText: 'contains spam',
    authoredLanguage: 'en',
    targetLanguage: 'en',
    shouldTranslateWhenLanguageDiffers: false,
  },
  postField: 'title',
  matchActions: [{ type: 'report', config: { reason: 'review' } }],
});

const createHarness = (authorized = true) => {
  let storedRules: StoredRule[] = [rule('initial')];
  const repositoryCalls: string[] = [];
  const router = createRulesRouter({
    repository: {
      readStoredRules: async (subredditName) => {
        repositoryCalls.push(`read:${subredditName}`);
        return storedRules;
      },
      saveStoredRules: async (subredditName, rules) => {
        repositoryCalls.push(`save:${subredditName}`);
        storedRules = [...rules];
      },
      deleteStoredRule: async (subredditName, identifier) => {
        repositoryCalls.push(`delete:${subredditName}:${identifier}`);
        storedRules = storedRules.filter((storedRule) => storedRule.identity.identifier !== identifier);
      },
    },
    getRequestContext: () => ({ subredditName: 'example', username: 'moderator' }),
    authorize: async () => authorized,
  });
  return { router, getRules: () => storedRules, getRepositoryCalls: () => repositoryCalls };
};

void test('requires moderator authorization before reading rules', async () => {
  const { router, getRepositoryCalls } = createHarness(false);

  const response = await router.fetch(new Request('http://localhost/'));

  assert.equal(response.status, 403);
  assert.deepEqual(getRepositoryCalls(), []);
});

void test('reads and replaces rules for the request subreddit', async () => {
  const { router, getRules, getRepositoryCalls } = createHarness();

  const readResponse = await router.fetch(new Request('http://localhost/'));
  const saveResponse = await router.fetch(
    new Request('http://localhost/', {
      method: 'POST',
      body: JSON.stringify({ rules: [rule('replacement')] }),
      headers: { 'content-type': 'application/json' },
    }),
  );

  assert.deepEqual(await readResponse.json(), [rule('initial')]);
  assert.deepEqual(await saveResponse.json(), { status: 'saved', count: 1 });
  assert.deepEqual(getRules(), [rule('replacement')]);
  assert.deepEqual(getRepositoryCalls(), ['read:example', 'save:example']);
});

void test('rejects a malformed rule payload without writing', async () => {
  const { router, getRepositoryCalls } = createHarness();

  const response = await router.fetch(
    new Request('http://localhost/', {
      method: 'POST',
      body: JSON.stringify({ rules: 'not-an-array' }),
      headers: { 'content-type': 'application/json' },
    }),
  );

  assert.equal(response.status, 400);
  assert.deepEqual(getRepositoryCalls(), []);
});

void test('deletes one rule by identifier in the request subreddit', async () => {
  const { router, getRules, getRepositoryCalls } = createHarness();

  const response = await router.fetch(new Request('http://localhost/initial', { method: 'DELETE' }));

  assert.equal(response.status, 200);
  assert.deepEqual(getRules(), []);
  assert.deepEqual(getRepositoryCalls(), ['delete:example:initial']);
});
