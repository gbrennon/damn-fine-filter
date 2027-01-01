import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { forms } from './forms.ts';

void test('renders one rule group per requested rule count', async () => {
  const response = await forms.fetch(
    new Request('http://localhost/configure-rule-count', {
      method: 'POST',
      body: JSON.stringify({ ruleCount: 2 }),
      headers: { 'content-type': 'application/json' },
    }),
  );
  const payload = (await response.json()) as {
    showForm: { name: string; form: { fields: { type: string; fields?: { name: string }[] }[] } };
  };

  assert.equal(response.status, 200);
  assert.equal(payload.showForm.name, 'configureRules');
  assert.equal(payload.showForm.form.fields.length, 2);
  assert.deepEqual(
    payload.showForm.form.fields[1]?.fields?.map((field) => field.name),
    [
      'rule_1_identifier',
      'rule_1_displayName',
      'rule_1_expressionText',
      'rule_1_authoredLanguage',
      'rule_1_targetLanguage',
      'rule_1_shouldTranslateWhenLanguageDiffers',
      'rule_1_postField',
      'rule_1_enabledTriggers',
      'rule_1_isEnabled',
      'rule_1_reactionType',
      'rule_1_reactionReason',
      'rule_1_flairId',
    ],
  );
});

void test('rejects a rule count outside the supported range', async () => {
  const response = await forms.fetch(
    new Request('http://localhost/configure-rule-count', {
      method: 'POST',
      body: JSON.stringify({ ruleCount: 21 }),
      headers: { 'content-type': 'application/json' },
    }),
  );

  assert.deepEqual(await response.json(), {
    showToast: 'Choose a whole number of rules from 0 to 20.',
  });
});
