const INVALID_RULE_BASE_MESSAGE = 'Invalid rule';
const INVALID_RULE_DETAILS = {
  MISSING_IDENTIFIER: 'a non-empty identifier is required',
  MISSING_DISPLAY_NAME: 'a non-empty display name is required',
  MISSING_MATCH_ACTION: 'at least one match action is required',
  MISSING_TRIGGER: 'at least one trigger is required',
  MISSING_EXPRESSION: 'a non-empty expression is required',
  INVALID_REGULAR_EXPRESSION: 'the regular expression is invalid',
  MISSING_LANGUAGE: 'a non-empty language is required',
  UNSUPPORTED_POST_FIELD: 'a supported post field is required',
  UNSUPPORTED_TRIGGER: 'a supported trigger is required',
} as const;

export class InvalidRuleError extends Error {
  private constructor(detail: string) {
    super(`${INVALID_RULE_BASE_MESSAGE}: ${detail}`);
  }

  public static createForMissingIdentifier(): InvalidRuleError {
    return new InvalidRuleError(INVALID_RULE_DETAILS.MISSING_IDENTIFIER);
  }

  public static createForMissingDisplayName(): InvalidRuleError {
    return new InvalidRuleError(INVALID_RULE_DETAILS.MISSING_DISPLAY_NAME);
  }

  public static createForMissingMatchAction(): InvalidRuleError {
    return new InvalidRuleError(INVALID_RULE_DETAILS.MISSING_MATCH_ACTION);
  }

  public static createForMissingTrigger(): InvalidRuleError {
    return new InvalidRuleError(INVALID_RULE_DETAILS.MISSING_TRIGGER);
  }

  public static createForMissingExpression(): InvalidRuleError {
    return new InvalidRuleError(INVALID_RULE_DETAILS.MISSING_EXPRESSION);
  }

  public static createForInvalidRegularExpression(): InvalidRuleError {
    return new InvalidRuleError(INVALID_RULE_DETAILS.INVALID_REGULAR_EXPRESSION);
  }

  public static createForMissingLanguage(): InvalidRuleError {
    return new InvalidRuleError(INVALID_RULE_DETAILS.MISSING_LANGUAGE);
  }

  public static createForUnsupportedPostField(): InvalidRuleError {
    return new InvalidRuleError(INVALID_RULE_DETAILS.UNSUPPORTED_POST_FIELD);
  }

  public static createForUnsupportedTrigger(): InvalidRuleError {
    return new InvalidRuleError(INVALID_RULE_DETAILS.UNSUPPORTED_TRIGGER);
  }
}
