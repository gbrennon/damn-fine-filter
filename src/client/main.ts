import {
  addAction,
  addRule,
  createEditorState,
  removeAction,
  removeRule,
  serializedRules,
  type EditorState,
  type StoredAction,
  type StoredRule,
} from './rulesEditor.ts';

const root = document.querySelector<HTMLElement>('#app');
if (root === null) throw new Error('Editor root element is missing.');

let state: EditorState = createEditorState();
const status = (message: string, isError = false): void => {
  const element = document.querySelector<HTMLElement>('#status');
  if (element === null) return;
  element.textContent = message;
  element.dataset.error = String(isError);
};

const escapeHtml = (value: string): string =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const checked = (value: boolean): string => (value ? ' checked' : '');
const selected = (value: string, expected: string): string => (value === expected ? ' selected' : '');

const actionConfig = (action: StoredAction): string => {
  if (action.type === 'flair') {
    return `<label>Flair ID<input data-action-field value="${escapeHtml(action.config.flairId ?? '')}" /></label>`;
  }
  return `<label>Reason<input data-action-field value="${escapeHtml(action.config.reason ?? '')}" /></label>`;
};

const renderAction = (ruleIndex: number, action: StoredAction, actionIndex: number): string => `
  <div class="action-row">
    <select data-action-type="${ruleIndex}:${actionIndex}" aria-label="Action type">
      <option value="report"${selected(action.type, 'report')}>Report</option>
      <option value="flair"${selected(action.type, 'flair')}>Flair</option>
      <option value="remove"${selected(action.type, 'remove')}>Remove</option>
      <option value="lock"${selected(action.type, 'lock')}>Lock</option>
    </select>
    <div data-action-config="${ruleIndex}:${actionIndex}">${actionConfig(action)}</div>
    <button type="button" data-remove-action="${ruleIndex}:${actionIndex}">Remove action</button>
  </div>
`;

const renderRule = (rule: StoredRule, ruleIndex: number): string => `
  <fieldset class="rule-card">
    <legend>Rule ${ruleIndex + 1}</legend>
    <button type="button" data-remove-rule="${ruleIndex}">Remove rule</button>
    <div class="grid">
      <label>Identifier<input required data-path="rules.${ruleIndex}.identity.identifier" value="${escapeHtml(rule.identity.identifier)}" /></label>
      <label>Display name<input required data-path="rules.${ruleIndex}.identity.displayName" value="${escapeHtml(rule.identity.displayName)}" /></label>
      <label class="wide">Expression<textarea required data-path="rules.${ruleIndex}.expression.expressionText">${escapeHtml(rule.expression.expressionText)}</textarea></label>
      <label>Authored language<input required data-path="rules.${ruleIndex}.expression.authoredLanguage" value="${escapeHtml(rule.expression.authoredLanguage)}" /></label>
      <label>Target language<input required data-path="rules.${ruleIndex}.expression.targetLanguage" value="${escapeHtml(rule.expression.targetLanguage)}" /></label>
      <label>Post field<select data-path="rules.${ruleIndex}.postField">
        <option value="title"${selected(rule.postField, 'title')}>Title</option>
        <option value="body"${selected(rule.postField, 'body')}>Body</option>
        <option value="title-and-body"${selected(rule.postField, 'title-and-body')}>Title and body</option>
      </select></label>
      <label class="checkbox"><input type="checkbox" data-path="rules.${ruleIndex}.activation.isEnabled"${checked(rule.activation.isEnabled)} /> Enabled</label>
      <label class="checkbox"><input type="checkbox" data-path="rules.${ruleIndex}.expression.shouldTranslateWhenLanguageDiffers"${checked(rule.expression.shouldTranslateWhenLanguageDiffers)} /> Translate language differences</label>
    </div>
    <fieldset>
      <legend>Triggers</legend>
      <label class="checkbox"><input type="checkbox" data-trigger="${ruleIndex}:new"${checked(rule.activation.enabledTriggers.includes('new'))} /> New posts</label>
      <label class="checkbox"><input type="checkbox" data-trigger="${ruleIndex}:edited"${checked(rule.activation.enabledTriggers.includes('edited'))} /> Edited posts</label>
    </fieldset>
    <fieldset>
      <legend>Actions</legend>
      ${rule.matchActions.map((action, actionIndex) => renderAction(ruleIndex, action, actionIndex)).join('')}
      <button type="button" data-add-action="${ruleIndex}">Add action</button>
    </fieldset>
  </fieldset>
`;

const render = (): void => {
  root.innerHTML = `
    <main>
      <h1>Damn Fine Filter rules</h1>
      <p>Configure the rules used for suspect-post detection in this subreddit.</p>
      <p id="status" role="status"></p>
      <form id="rules-form">
        <div id="rules-list">${state.rules.map(renderRule).join('')}</div>
        <button type="button" data-add-rule>Add rule</button>
        <button type="submit">Save rules</button>
      </form>
    </main>
  `;
  bindEvents();
};

const setPath = (path: string, value: string | boolean): void => {
  const segments = path.split('.');
  const last = segments.pop();
  if (last === undefined) return;
  let target: unknown = state;
  for (const segment of segments) {
    if (typeof target !== 'object' || target === null || !(segment in target)) return;
    target = target[segment as keyof typeof target];
  }
  if (typeof target === 'object' && target !== null && last in target) {
    (target as Record<string, string | boolean>)[last] = value;
  }
};

const bindEvents = (): void => {
  document.querySelector<HTMLButtonElement>('[data-add-rule]')?.addEventListener('click', () => {
    addRule(state);
    render();
  });

  document.querySelectorAll<HTMLButtonElement>('[data-remove-rule]').forEach((button) => {
    button.addEventListener('click', () => {
      removeRule(state, Number(button.dataset.removeRule));
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-add-action]').forEach((button) => {
    button.addEventListener('click', () => {
      addAction(state, Number(button.dataset.addAction));
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-remove-action]').forEach((button) => {
    button.addEventListener('click', () => {
      const [ruleIndex, actionIndex] = (button.dataset.removeAction ?? '').split(':').map(Number);
      removeAction(state, ruleIndex ?? -1, actionIndex ?? -1);
      render();
    });
  });

  document.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('[data-path]').forEach((input) => {
    input.addEventListener('change', () => {
      if (input.dataset.path === undefined) return;
      setPath(input.dataset.path, input instanceof HTMLInputElement && input.type === 'checkbox' ? input.checked : input.value);
    });
  });

  document.querySelectorAll<HTMLInputElement>('[data-trigger]').forEach((input) => {
    input.addEventListener('change', () => {
      const [ruleIndexText, trigger] = (input.dataset.trigger ?? '').split(':');
      const rule = state.rules[Number(ruleIndexText)];
      if (rule === undefined || trigger === undefined) return;
      rule.activation.enabledTriggers = input.checked
        ? [...new Set([...rule.activation.enabledTriggers, trigger])]
        : rule.activation.enabledTriggers.filter((value) => value !== trigger);
    });
  });

  document.querySelectorAll<HTMLSelectElement>('[data-action-type]').forEach((select) => {
    select.addEventListener('change', () => {
      const [ruleIndexText, actionIndexText] = (select.dataset.actionType ?? '').split(':');
      const action = state.rules[Number(ruleIndexText)]?.matchActions[Number(actionIndexText)];
      if (action === undefined) return;
      action.type = select.value as StoredAction['type'];
      action.config = action.type === 'flair' ? { flairId: '' } : { reason: '' };
      render();
    });
  });

  document.querySelectorAll<HTMLInputElement>('[data-action-field]').forEach((input) => {
    input.addEventListener('change', () => {
      const [ruleIndexText, actionIndexText] = (input.parentElement?.parentElement?.dataset.actionConfig ?? '').split(':');
      const action = state.rules[Number(ruleIndexText)]?.matchActions[Number(actionIndexText)];
      if (action === undefined) return;
      const key = action.type === 'flair' ? 'flairId' : 'reason';
      action.config[key] = input.value;
    });
  });

  document.querySelector<HTMLFormElement>('#rules-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    status('Saving…');
    try {
      const response = await fetch('/api/rules', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ rules: serializedRules(state) }),
      });
      status(response.ok ? 'Rules saved.' : 'Unable to save rules.', !response.ok);
    } catch {
      status('Unable to save rules.', true);
    }
  });
};

const load = async (): Promise<void> => {
  const response = await fetch('/api/rules');
  if (!response.ok) throw new Error('Unable to load rules.');
  state = createEditorState((await response.json()) as StoredRule[]);
  render();
};

void load().catch(() => {
  render();
  status('Unable to load rules. You can create new rules and save them.', true);
});
