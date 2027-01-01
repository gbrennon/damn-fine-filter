export const RULE_TRIGGERS = {
  NEW_POST: 'new',
  EDITED_POST: 'edited',
  MANUAL_ANALYSIS: 'manual',
} as const;

export type RuleTrigger = (typeof RULE_TRIGGERS)[keyof typeof RULE_TRIGGERS];
