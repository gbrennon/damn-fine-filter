import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { InvalidRuleError } from './InvalidRuleError.ts';

class InvalidRuleErrorTest {
  public static registerTests(): void {
    void test('creates an error with the missing identifier message', () => {
      const error = InvalidRuleError.createForMissingIdentifier();

      assert.equal(error.message, 'Invalid rule: a non-empty identifier is required');
      assert.ok(error instanceof InvalidRuleError);
    });

    void test('creates an error with the missing display name message', () => {
      const error = InvalidRuleError.createForMissingDisplayName();

      assert.equal(error.message, 'Invalid rule: a non-empty display name is required');
    });

    void test('creates an error with the missing action message', () => {
      const error = InvalidRuleError.createForMissingMatchAction();

      assert.equal(error.message, 'Invalid rule: at least one match action is required');
    });

    void test('creates an error with the missing trigger message', () => {
      const error = InvalidRuleError.createForMissingTrigger();

      assert.equal(error.message, 'Invalid rule: at least one trigger is required');
    });

    void test('creates an error with the invalid expression message', () => {
      const error = InvalidRuleError.createForInvalidRegularExpression();

      assert.equal(error.message, 'Invalid rule: the regular expression is invalid');
    });

    void test('creates an error with the missing language message', () => {
      const error = InvalidRuleError.createForMissingLanguage();

      assert.equal(error.message, 'Invalid rule: a non-empty language is required');
    });
    void test('creates an error with the missing expression message', () => {
      const error = InvalidRuleError.createForMissingExpression();

      assert.equal(error.message, 'Invalid rule: a non-empty expression is required');
    });


    void test('creates an error with the unsupported field message', () => {
      const error = InvalidRuleError.createForUnsupportedPostField();

      assert.equal(error.message, 'Invalid rule: a supported post field is required');
    });

    void test('creates an error with the unsupported trigger message', () => {
      const error = InvalidRuleError.createForUnsupportedTrigger();

      assert.equal(error.message, 'Invalid rule: a supported trigger is required');
    });
  }
}

InvalidRuleErrorTest.registerTests();
