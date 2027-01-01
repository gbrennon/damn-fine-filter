import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { DamnFineFilterPresentation } from './DamnFineFilterPresentation.ts';
import { createMenu } from './routes/menu.ts';

class DamnFineFilterPresentationTest {
  public static registerTests(): void {
    void test('registers the health endpoint', async () => {
      const presentation = new DamnFineFilterPresentation();

      const response = await presentation.app.fetch(new Request('http://localhost/health'));

      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { status: 'ok' });
    });

    void test('navigates to the custom rules editor post from the menu', async () => {
      const expectedPost = { id: 'post-1' };
      const menu = createMenu(async () => expectedPost as never);

      const response = await menu.fetch(
        new Request('http://localhost/configure-rules', {
          method: 'POST',
          body: '{}',
          headers: { 'content-type': 'application/json' },
        }),
      );

      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { navigateTo: expectedPost });
    });
  }
}

DamnFineFilterPresentationTest.registerTests();
