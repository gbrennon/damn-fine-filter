import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { InvalidRuleError } from '../errors/InvalidRuleError.ts';
import { LanguageAwareExpression } from './LanguageAwareExpression.ts';

class LanguageAwareExpressionTest {
  public static registerTests(): void {
    void test('supports direct class construction', () => {
      assert.ok(new LanguageAwareExpression() instanceof LanguageAwareExpression);
    });

    void test('creates an expression with language and translation policy', () => {
      const expression = LanguageAwareExpression.create('suspect', 'en', 'de', true);

      assert.ok(expression instanceof LanguageAwareExpression);
      assert.equal(expression.expressionText, 'suspect');
      assert.equal(expression.authoredLanguage, 'en');
      assert.equal(expression.targetLanguage, 'de');
      assert.equal(expression.shouldTranslateWhenLanguageDiffers, true);
      assert.ok(expression.regularExpression.test('suspect content'));
    });

    void test('accepts a configurable regular-expression pattern', () => {
      const expression = LanguageAwareExpression.create(
        'buy now|limited offer',
        'en',
        'en',
        false,
      );

      assert.equal(expression.expressionText, 'buy now|limited offer');
      assert.ok(expression.regularExpression.test('LIMITED OFFER'));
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
    void test('rejects a whitespace-only expression with the missing expression message', () => {
      assert.throws(
        () => LanguageAwareExpression.create('   ', 'en', 'en', false),
        (error: unknown) =>
          error instanceof InvalidRuleError &&
          error.message === 'Invalid rule: a non-empty expression is required',
      );
    });

    void test('rejects a whitespace-only authored language with the missing language message', () => {
      assert.throws(
        () => LanguageAwareExpression.create('suspect', '   ', 'en', false),
        (error: unknown) =>
          error instanceof InvalidRuleError &&
          error.message === 'Invalid rule: a non-empty language is required',
      );
    });

    void test('rejects a whitespace-only target language with the missing language message', () => {
      assert.throws(
        () => LanguageAwareExpression.create('suspect', 'en', '   ', false),
        (error: unknown) =>
          error instanceof InvalidRuleError &&
          error.message === 'Invalid rule: a non-empty language is required',
      );
    });

  }
}

LanguageAwareExpressionTest.registerTests();
