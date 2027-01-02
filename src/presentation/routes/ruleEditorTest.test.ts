import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { FormField, FormFieldGroup } from '@devvit/shared-types/shared/form.js';
import type { StoredRule } from '../../infrastructure/storage/DevvitRuleRepository.ts';
import { RuleEditorRoute, type RuleEditorRepository, type SubredditResolver, type WorkflowTokenStore } from './ruleEditor.ts';

const storedRule = (identifier: string, displayName: string): StoredRule => ({
  identity: { identifier, displayName },
  activation: { isEnabled: true, enabledTriggers: ['new'] },
  expression: {
    expressionText: 'spam',
    authoredLanguage: 'en',
    targetLanguage: 'en',
    shouldTranslateWhenLanguageDiffers: false,
  },
  postField: 'title',
  matchActions: [
    { type: 'report', config: { reason: 'Review this' } },
    { type: 'flair', config: { flairId: 'needs-review' } },
  ],
});

class FakeRepository implements RuleEditorRepository {
  public readonly reads: string[] = [];
  public readonly saves: { subredditName: string; rules: readonly StoredRule[] }[] = [];
  public rules: readonly StoredRule[] = [];

  public async readStoredRules(subredditName: string): Promise<readonly StoredRule[]> {
    this.reads.push(subredditName);
    return this.rules;
  }

  public async saveStoredRules(subredditName: string, rules: readonly StoredRule[]): Promise<void> {
    this.saves.push({ subredditName, rules });
  }
}

class FakeResolver implements SubredditResolver {
  public readonly targetIds: string[] = [];
  public name: string | undefined = 'example';

  public async resolve(targetId: string): Promise<string | undefined> {
    this.targetIds.push(targetId);
    return this.name;
  }
}

class FakeTokenStore implements WorkflowTokenStore {
  public readonly created: string[] = [];
  public readonly values = new Map<string, string>();
  public nextToken = 'token-1';

  public async create(subredditName: string): Promise<string> {
    this.created.push(subredditName);
    this.values.set(this.nextToken, subredditName);
    return this.nextToken;
  }

  public async resolve(token: string): Promise<string | undefined> {
    return this.values.get(token);
  }
}

const createRoute = (repository: FakeRepository, resolver = new FakeResolver(), tokenStore = new FakeTokenStore()) => {
  const route = new RuleEditorRoute(repository, resolver, tokenStore, { error: () => undefined });
  return { route, resolver, tokenStore };
};

const request = (body: unknown, path = '/configure-rules'): Request =>
  new Request(`http://localhost${path}`, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  });

const groups = (response: { showForm?: { form: { fields: FormField[] }; data?: Record<string, unknown> } }): FormFieldGroup[] =>
  (response.showForm?.form.fields ?? []).filter((field): field is FormFieldGroup => field.type === 'group');

const fieldsBySuffix = (group: FormFieldGroup): Record<string, string> =>
  Object.fromEntries(
    group.fields
      .filter((field): field is Exclude<FormField, FormFieldGroup> => field.type !== 'group')
      .map((field) => [field.name.split('_').at(-1) ?? '', field.name]),
  );

const requiredFieldName = (names: Record<string, string>, field: string): string => {
  const name = names[field];
  assert.ok(name);
  return name;
};

void test('opens one blank add group when no rules exist', async () => {
  const repository = new FakeRepository();
  const { route } = createRoute(repository);
  const response = await route.menu.fetch(request({ location: 'subreddit', targetId: 't5_1' }));
  const payload = (await response.json()) as { showForm: { form: { fields: FormField[] }; data: Record<string, unknown> } };

  assert.equal(response.status, 200);
  assert.equal(groups(payload).length, 1);
  assert.equal(repository.reads[0], 'example');
  assert.equal(Object.values(payload.showForm.data).includes(''), true);
});

void test('prepopulates exact values for existing rules and includes an add group', async () => {
  const repository = new FakeRepository();
  repository.rules = [storedRule('rule-a', 'Rule A')];
  const { route } = createRoute(repository);
  const response = await route.menu.fetch(request({ location: 'subreddit', targetId: 't5_1' }));
  const payload = (await response.json()) as { showForm: { form: { fields: FormField[] }; data: Record<string, unknown> } };
  const existing = groups(payload)[0];
  assert.ok(existing);
  const names = fieldsBySuffix(existing);

  assert.equal(groups(payload).length, 2);
  assert.equal(payload.showForm.data[requiredFieldName(names, 'identifier')], 'rule-a');
  assert.equal(payload.showForm.data[requiredFieldName(names, 'displayName')], 'Rule A');
  assert.equal(payload.showForm.data[requiredFieldName(names, 'expressionText')], 'spam');
  assert.deepEqual(payload.showForm.data[requiredFieldName(names, 'triggers')], ['new']);
  assert.deepEqual(payload.showForm.data[requiredFieldName(names, 'postField')], ['title']);
  assert.deepEqual(payload.showForm.data[requiredFieldName(names, 'actionType')], ['report']);
  assert.equal(payload.showForm.data[requiredFieldName(names, 'actionReason')], 'Review this');
  assert.deepEqual(payload.showForm.data[`${requiredFieldName(names, 'actionType')}_1`], ['flair']);
  assert.equal(payload.showForm.data[`${requiredFieldName(names, 'flairId')}_1`], 'needs-review');
});

void test('edits existing values, adds a rule, removes an existing rule, and preserves order', async () => {
  const repository = new FakeRepository();
  repository.rules = [storedRule('first', 'First'), storedRule('second', 'Second')];
  const { route } = createRoute(repository);
  const openResponse = await route.menu.fetch(request({ location: 'subreddit', targetId: 't5_1' }));
  const opened = (await openResponse.json()) as { showForm: { form: { fields: FormField[] }; data: Record<string, unknown> } };
  const [first, second, add] = groups(opened);
  assert.ok(first);
  assert.ok(second);
  assert.ok(add);
  const firstNames = fieldsBySuffix(first);
  const secondNames = fieldsBySuffix(second);
  const addNames = fieldsBySuffix(add);
  const values = { ...opened.showForm.data };
  values[requiredFieldName(firstNames, 'displayName')] = 'Edited first';
  values[requiredFieldName(secondNames, 'remove')] = true;
  values[requiredFieldName(addNames, 'identifier')] = 'third';
  values[requiredFieldName(addNames, 'displayName')] = 'Third';
  values[requiredFieldName(addNames, 'expressionText')] = 'new';
  values[requiredFieldName(addNames, 'authoredLanguage')] = 'en';
  values[requiredFieldName(addNames, 'targetLanguage')] = 'de';
  values[requiredFieldName(addNames, 'postField')] = 'body';
  values[requiredFieldName(addNames, 'triggers')] = ['manual'];
  values[requiredFieldName(addNames, 'actionType')] = 'flair';
  values[requiredFieldName(addNames, 'flairId')] = 'flair-template';

  const response = await route.forms.fetch(request(values, '/configure-rules-submit'));
  const payload = (await response.json()) as { showToast: { text: string; appearance?: string } };

  assert.equal(response.status, 200);
  assert.equal(repository.saves.length, 1);
  assert.equal(repository.saves[0]?.subredditName, 'example');
  assert.deepEqual(repository.saves[0]?.rules.map((rule) => rule.identity.identifier), ['first', 'third']);
  assert.equal(repository.saves[0]?.rules[0]?.identity.displayName, 'Edited first');
  assert.equal(repository.saves[0]?.rules[1]?.postField, 'body');
  assert.deepEqual(repository.saves[0]?.rules[1]?.activation.enabledTriggers, ['manual']);
  assert.deepEqual(repository.saves[0]?.rules[1]?.matchActions, [{ type: 'flair', config: { flairId: 'flair-template' } }]);
  assert.match(payload.showToast.text, /2/);
  assert.equal(payload.showToast.appearance, 'success');
});

void test('normalizes array values from single-select fields while preserving selected triggers', async () => {
  const repository = new FakeRepository();
  const { route } = createRoute(repository);
  const openResponse = await route.menu.fetch(request({ location: 'subreddit', targetId: 't5_1' }));
  const opened = (await openResponse.json()) as { showForm: { data: Record<string, unknown>; form: { fields: FormField[] } } };
  const add = groups(opened)[0];
  assert.ok(add);
  const names = fieldsBySuffix(add);
  const values = { ...opened.showForm.data };
  values[requiredFieldName(names, 'identifier')] = 'array-rule';
  values[requiredFieldName(names, 'displayName')] = 'Array rule';
  values[requiredFieldName(names, 'expressionText')] = 'spam';
  values[requiredFieldName(names, 'postField')] = ['body'];
  values[requiredFieldName(names, 'actionType')] = ['remove'];
  values[requiredFieldName(names, 'actionReason')] = 'Remove it';
  values[requiredFieldName(names, 'triggers')] = ['edited', 'manual'];

  await route.forms.fetch(request(values, '/configure-rules-submit'));

  assert.deepEqual(repository.saves[0]?.rules[0]?.postField, 'body');
  assert.deepEqual(repository.saves[0]?.rules[0]?.activation.enabledTriggers, ['edited', 'manual']);
  assert.deepEqual(repository.saves[0]?.rules[0]?.matchActions, [{ type: 'remove', config: { reason: 'Remove it' } }]);
});

void test('saves an existing rule when the untouched add group retains language defaults', async () => {
  const repository = new FakeRepository();
  repository.rules = [storedRule('existing', 'Existing')];
  const { route } = createRoute(repository);
  const openResponse = await route.menu.fetch(request({ location: 'subreddit', targetId: 't5_1' }));
  const opened = (await openResponse.json()) as { showForm: { data: Record<string, unknown> } };

  await route.forms.fetch(request(opened.showForm.data, '/configure-rules-submit'));

  assert.deepEqual(repository.saves[0]?.rules.map((rule) => rule.identity.identifier), ['existing']);
});

void test('round-trips every configured action in order', async () => {
  const repository = new FakeRepository();
  repository.rules = [
    {
      ...storedRule('multi-action', 'Multi action'),
      matchActions: [
        { type: 'report', config: { reason: 'First' } },
        { type: 'flair', config: { flairId: 'second-flair' } },
        { type: 'lock', config: { reason: 'Third' } },
      ],
    },
  ];
  const { route } = createRoute(repository);
  const openResponse = await route.menu.fetch(request({ location: 'subreddit', targetId: 't5_1' }));
  const opened = (await openResponse.json()) as { showForm: { data: Record<string, unknown> } };

  await route.forms.fetch(request(opened.showForm.data, '/configure-rules-submit'));

  assert.deepEqual(repository.saves[0]?.rules[0]?.matchActions, repository.rules[0]?.matchActions);
});

void test('renders triggers as a multi-select and preserves all enabled triggers through save', async () => {
  const repository = new FakeRepository();
  repository.rules = [
    {
      ...storedRule('multi-trigger', 'Multi trigger'),
      activation: { isEnabled: true, enabledTriggers: ['new', 'edited', 'manual'] },
    },
  ];
  const { route } = createRoute(repository);
  const openResponse = await route.menu.fetch(request({ location: 'subreddit', targetId: 't5_1' }));
  const opened = (await openResponse.json()) as { showForm: { data: Record<string, unknown>; form: { fields: FormField[] } } };
  const group = groups(opened)[0];
  assert.ok(group);
  const triggerField = group.fields.find((field) => field.type === 'select' && field.name.endsWith('_triggers'));
  assert.ok(triggerField);
  assert.equal(triggerField.type, 'select');
  assert.equal(triggerField.multiSelect, true);

  await route.forms.fetch(request(opened.showForm.data, '/configure-rules-submit'));

  assert.deepEqual(repository.saves[0]?.rules[0]?.activation.enabledTriggers, ['new', 'edited', 'manual']);
});

void test('rejects malformed fields without saving', async () => {
  const repository = new FakeRepository();
  const { route } = createRoute(repository);
  const response = await route.forms.fetch(request({ bad_field: 'value' }, '/configure-rules-submit'));

  assert.equal(repository.saves.length, 0);
  assert.match(((await response.json()) as { showToast: string }).showToast, /invalid|expired|token/i);
});

void test('rejects unknown and expired workflow tokens without reading or saving', async () => {
  const repository = new FakeRepository();
  const { route, tokenStore } = createRoute(repository);
  tokenStore.values.clear();
  const response = await route.forms.fetch(request({ 'rule_unknown_0_identifier': 'first' }, '/configure-rules-submit'));

  assert.equal(repository.reads.length, 0);
  assert.equal(repository.saves.length, 0);
  assert.match(((await response.json()) as { showToast: string }).showToast, /invalid|expired|token/i);
});

void test('rejects invalid rule values without saving', async () => {
  const repository = new FakeRepository();
  const { route } = createRoute(repository);
  const openResponse = await route.menu.fetch(request({ location: 'subreddit', targetId: 't5_1' }));
  const opened = (await openResponse.json()) as { showForm: { data: Record<string, unknown> } };
  const expressionField = Object.keys(opened.showForm.data).find((name) => name.endsWith('_expressionText'));
  assert.ok(expressionField);
  const values = { ...opened.showForm.data, [expressionField]: '[' };

  const response = await route.forms.fetch(request(values, '/configure-rules-submit'));

  assert.equal(repository.saves.length, 0);
  assert.match(((await response.json()) as { showToast: string }).showToast, /invalid/i);
});

void test('rejects a token when the subreddit lookup fails without repository access', async () => {
  const repository = new FakeRepository();
  const resolver = new FakeResolver();
  resolver.name = undefined;
  const { route } = createRoute(repository, resolver);
  const response = await route.menu.fetch(request({ location: 'subreddit', targetId: 't5_missing' }));

  assert.equal(repository.reads.length, 0);
  assert.equal(repository.saves.length, 0);
  assert.match(((await response.json()) as { showToast: string }).showToast, /subreddit/i);
});

void test('does not allow submitted values to select a different subreddit', async () => {
  const repository = new FakeRepository();
  const resolver = new FakeResolver();
  const tokenStore = new FakeTokenStore();
  const { route } = createRoute(repository, resolver, tokenStore);
  const openResponse = await route.menu.fetch(request({ location: 'subreddit', targetId: 't5_1' }));
  const opened = (await openResponse.json()) as { showForm: { data: Record<string, unknown> } };
  const tokenField = Object.keys(opened.showForm.data)[0] ?? '';
  const values = { [tokenField.replace('token-1', 'other-token')]: 'value' };
  const response = await route.forms.fetch(request(values, '/configure-rules-submit'));

  assert.equal(repository.saves.length, 0);
  assert.equal(repository.reads.length, 1);
  assert.equal(tokenStore.created[0], 'example');
  assert.match(((await response.json()) as { showToast: string }).showToast, /invalid|expired|token/i);
});
