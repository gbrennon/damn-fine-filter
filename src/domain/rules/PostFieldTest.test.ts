import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { InvalidRuleError } from '../errors/InvalidRuleError.ts';
import { PostField } from './PostField.ts';

class PostFieldTest {
  public static registerTests(): void {
    void test('supports direct class construction', () => {
      assert.ok(new PostField() instanceof PostField);
    });

    void test('creates a title field', () => {
      const field = PostField.create('title');

      assert.ok(field.matchesField(PostField.TITLE));
    });
    void test('creates every supported field value', () => {
      const body = PostField.create('body');
      const titleAndBody = PostField.create('title-and-body');

      assert.equal(PostField.TITLE.value, 'title');
      assert.equal(body.value, 'body');
      assert.equal(titleAndBody.value, 'title-and-body');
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
