export type StoredAction = {
  type: 'report' | 'flair' | 'remove' | 'lock';
  config: Record<string, string>;
};

export type StoredRule = {
  identity: { identifier: string; displayName: string };
  activation: { isEnabled: boolean; enabledTriggers: string[] };
  expression: {
    expressionText: string;
    authoredLanguage: string;
    targetLanguage: string;
    shouldTranslateWhenLanguageDiffers: boolean;
  };
  postField: string;
  matchActions: StoredAction[];
};

export type EditorState = {
  rules: StoredRule[];
};

export const newAction = (type: StoredAction['type'] = 'report'): StoredAction => ({
  type,
  config: type === 'flair' ? { flairId: '' } : { reason: '' },
});

export const newRule = (index: number): StoredRule => ({
  identity: { identifier: `rule-${index + 1}`, displayName: `Rule ${index + 1}` },
  activation: { isEnabled: true, enabledTriggers: ['post-submit'] },
  expression: {
    expressionText: '',
    authoredLanguage: 'en',
    targetLanguage: 'en',
    shouldTranslateWhenLanguageDiffers: false,
  },
  postField: 'title',
  matchActions: [newAction()],
});

export const createEditorState = (rules: readonly StoredRule[] = []): EditorState => ({
  rules: rules.map((rule) => ({
    ...rule,
    identity: { ...rule.identity },
    activation: { ...rule.activation, enabledTriggers: [...rule.activation.enabledTriggers] },
    expression: { ...rule.expression },
    matchActions: rule.matchActions.map((action) => ({ ...action, config: { ...action.config } })),
  })),
});

export const addRule = (state: EditorState): void => {
  const highestGeneratedIdentifier = state.rules.reduce((highest, rule) => {
    const match = /^rule-(\d+)$/.exec(rule.identity.identifier);
    return match === null ? highest : Math.max(highest, Number(match[1]));
  }, 0);
  state.rules.push(newRule(highestGeneratedIdentifier));
};

export const removeRule = (state: EditorState, ruleIndex: number): void => {
  state.rules.splice(ruleIndex, 1);
};

export const addAction = (state: EditorState, ruleIndex: number, type: StoredAction['type'] = 'report'): void => {
  state.rules[ruleIndex]?.matchActions.push(newAction(type));
};

export const removeAction = (state: EditorState, ruleIndex: number, actionIndex: number): void => {
  state.rules[ruleIndex]?.matchActions.splice(actionIndex, 1);
};

export const serializedRules = (state: EditorState): StoredRule[] => createEditorState(state.rules).rules;
