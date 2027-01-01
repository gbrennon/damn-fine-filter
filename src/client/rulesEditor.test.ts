import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  addAction,
  addRule,
  createEditorState,
  newRule,
  removeAction,
  removeRule,
  serializedRules,
} from './rulesEditor.ts';

void test('adds and removes rules without mutating the source rules', () => {
  const original = [newRule(0)];
  const state = createEditorState(original);

  addRule(state);
  removeRule(state, 0);

  assert.equal(state.rules.length, 1);
  assert.equal(state.rules[0]?.identity.identifier, 'rule-2');
  assert.equal(original.length, 1);
  assert.notEqual(state.rules[0], original[0]);
});

void test('adds and removes actions on the selected rule', () => {
  const state = createEditorState([newRule(0)]);

  addAction(state, 0, 'flair');
  removeAction(state, 0, 0);

  assert.deepEqual(state.rules[0]?.matchActions, [{ type: 'flair', config: { flairId: '' } }]);
});

void test('does not reuse generated identifiers after a rule is removed', () => {
  const state = createEditorState([newRule(0), newRule(1)]);

  removeRule(state, 0);
  addRule(state);

  assert.equal(state.rules[1]?.identity.identifier, 'rule-3');
});

void test('preserves domain trigger and post-field values while loading and saving', () => {
  const source = newRule(0);
  source.activation.enabledTriggers = ['edited'];
  source.postField = 'title-and-body';

  const saved = serializedRules(createEditorState([source]))[0];

  assert.equal(saved?.activation.enabledTriggers[0], 'edited');
  assert.equal(saved?.postField, 'title-and-body');
});

void test('serializes a copy of the current editor state', () => {
  const state = createEditorState([newRule(0)]);
  state.rules[0]!.identity.identifier = 'updated';

  const saved = serializedRules(state);
  saved[0]!.identity.identifier = 'changed-after-save';

  assert.equal(state.rules[0]?.identity.identifier, 'updated');
});
