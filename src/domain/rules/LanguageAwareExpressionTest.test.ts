import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { InvalidRuleError } from '../errors/InvalidRuleError.ts';
import { LanguageAwareExpression } from './LanguageAwareExpression.ts';

class LanguageAwareExpressionTest {
  public static registerTests(): void {
    void test('creates an expression with language and translation policy', () => {
      const expression = LanguageAwareExpression.create('suspect', 'en', 'de', true);

      assert.ok(expression instanceof LanguageAwareExpression);
      assert.equal(expression.expressionText, 'suspect');
      assert.equal(expression.authoredLanguage, 'en');
      assert.equal(expression.targetLanguage, 'de');
      assert.equal(expression.shouldTranslateWhenLanguageDiffers, true);
      assert.ok(expression.regularExpression.test('suspect content'));
    });

    void test('rejects an invalid regular expression', () => {
      assert.throws(
        () => LanguageAwareExpression.create('[', 'en', 'en', false),
        InvalidRuleError,
      );
    });

    void test('rejects a missing authored language', () => {
      assert.throws(
        () => LanguageAwareExpression.create('suspect', '', 'en', false),
        InvalidRuleError,
      );
    });
  }
}

LanguageAwareExpressionTest.registerTests();
