import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { DamnFineFilterPresentation } from './DamnFineFilterPresentation.ts';

class DamnFineFilterPresentationTest {
  public static registerTests(): void {
    void test('registers the health endpoint', async () => {
      const presentation = new DamnFineFilterPresentation();

      const response = await presentation.app.fetch(new Request('http://localhost/health'));

      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { status: 'ok' });
    });

    void test('accepts a JSON rule array through the settings validator', async () => {
      const presentation = new DamnFineFilterPresentation();

      const response = await presentation.app.fetch(
        new Request('http://localhost/internal/settings/validate-rules', {
          method: 'POST',
          body: JSON.stringify({ value: '[]', isEditing: true }),
          headers: { 'content-type': 'application/json' },
        }),
      );

      assert.deepEqual(await response.json(), { success: true });
    });

    void test('rejects invalid rules JSON through the settings validator', async () => {
      const presentation = new DamnFineFilterPresentation();

      const response = await presentation.app.fetch(
        new Request('http://localhost/internal/settings/validate-rules', {
          method: 'POST',
          body: JSON.stringify({ value: '{invalid', isEditing: false }),
          headers: { 'content-type': 'application/json' },
        }),
      );

      assert.deepEqual(await response.json(), {
        success: false,
        error: 'Rules JSON must be valid JSON.',
      });
    });
  }
}

DamnFineFilterPresentationTest.registerTests();
