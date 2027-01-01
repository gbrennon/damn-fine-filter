import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { PostContent } from '../../domain/posts/PostContent.ts';
import { StubLanguageDetectorAdapter } from './StubLanguageDetectorAdapter.ts';

class StubLanguageDetectorAdapterTest {
  public static registerTests(): void {
    void test('detects English with the initial stub', async () => {
      const detector = new StubLanguageDetectorAdapter();
      const post = PostContent.create('t3_example', 'example', 'Title', 'Body');

      const language = await detector.detectLanguage(post);

      assert.equal(language, 'en');
    });
  }
}

StubLanguageDetectorAdapterTest.registerTests();
