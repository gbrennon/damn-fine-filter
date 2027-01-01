import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { PostContent } from './PostContent.ts';

class PostContentTest {
  public static registerTests(): void {
    void test('supports direct class construction', () => {
      assert.ok(new PostContent() instanceof PostContent);
    });

    void test('creates post content from Reddit post fields', () => {
      const content = PostContent.create(
        't3_example',
        'example',
        'Title',
        'Body',
      );

      assert.ok(content instanceof PostContent);
      assert.equal(content.postId, 't3_example');
      assert.equal(content.subredditName, 'example');
      assert.equal(content.title, 'Title');
      assert.equal(content.body, 'Body');
    });
  }
}

PostContentTest.registerTests();
