import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { PostContent } from '../../domain/posts/PostContent.ts';
import { StubTranslatorAdapter } from './StubTranslatorAdapter.ts';

class StubTranslatorAdapterTest {
  public static registerTests(): void {
    void test('returns the original post with the initial translation stub', async () => {
      const translator = new StubTranslatorAdapter();
      const post = PostContent.create('t3_example', 'example', 'Title', 'Body');

      const translatedPost = await translator.translatePost(post, 'en', 'de');

      assert.equal(translatedPost, post);
    });
  }
}

StubTranslatorAdapterTest.registerTests();
