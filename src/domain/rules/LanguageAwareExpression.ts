import { InvalidRuleError } from '../errors/InvalidRuleError.ts';

const REGULAR_EXPRESSION_FLAGS = 'gi';

export class LanguageAwareExpression {
  public readonly expressionText!: string;
  public readonly authoredLanguage!: string;
  public readonly targetLanguage!: string;
  public readonly shouldTranslateWhenLanguageDiffers!: boolean;
  public readonly regularExpression!: RegExp;

  public static create(
    expressionText: string,
    authoredLanguage: string,
    targetLanguage: string,
    shouldTranslateWhenLanguageDiffers: boolean,
  ): LanguageAwareExpression {
    if (expressionText.trim() === '') {
      throw InvalidRuleError.createForMissingExpression();
    }

    LanguageAwareExpression.ensureNonEmptyLanguage(authoredLanguage);
    LanguageAwareExpression.ensureNonEmptyLanguage(targetLanguage);

    let regularExpression: RegExp;
    try {
      regularExpression = new RegExp(expressionText, REGULAR_EXPRESSION_FLAGS);
    } catch {
      throw InvalidRuleError.createForInvalidRegularExpression();
    }

    const expression = Object.create(LanguageAwareExpression.prototype) as LanguageAwareExpression;
    Object.assign(expression, {
      expressionText,
      authoredLanguage,
      targetLanguage,
      shouldTranslateWhenLanguageDiffers,
      regularExpression,
    });
    return expression;
  }

  private static ensureNonEmptyLanguage(value: string): void {
    if (value.trim() === '') {
      throw InvalidRuleError.createForMissingLanguage();
    }
  }
}
