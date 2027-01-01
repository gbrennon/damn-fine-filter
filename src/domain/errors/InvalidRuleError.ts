const INVALID_RULE_BASE_MESSAGE = 'Invalid rule';

export class InvalidRuleError extends Error {
  public constructor(detail: string) {
    super(`${INVALID_RULE_BASE_MESSAGE}: ${detail}`);
  }
}
