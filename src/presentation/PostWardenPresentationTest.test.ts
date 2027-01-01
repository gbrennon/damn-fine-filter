import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { PostWardenPresentation } from './PostWardenPresentation.ts';

class PostWardenPresentationTest {
  public static registerTests(): void {
    void test('registers the health endpoint', async () => {
      const presentation = new PostWardenPresentation();

      const response = await presentation.app.fetch(new Request('http://localhost/health'));

      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { status: 'ok' });
    });
  }
}

PostWardenPresentationTest.registerTests();
