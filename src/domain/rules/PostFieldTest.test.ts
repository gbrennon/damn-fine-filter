import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { InvalidRuleError } from '../errors/InvalidRuleError.ts';
import { PostField } from './PostField.ts';

class PostFieldTest {
  public static registerTests(): void {
    void test('creates a title field', () => {
      const field = PostField.create('title');

      assert.ok(field.matchesField(PostField.TITLE));
    });

    void test('matches only the same field value', () => {
      assert.equal(PostField.TITLE.matchesField(PostField.BODY), false);
      assert.equal(PostField.TITLE_AND_BODY.matchesField(PostField.TITLE_AND_BODY), true);
    });

    void test('rejects an unsupported field', () => {
      assert.throws(() => PostField.create('comments'), InvalidRuleError);
    });
  }
}

PostFieldTest.registerTests();
