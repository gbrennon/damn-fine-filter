import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { OnAppUpgradeRequest } from '@devvit/web/shared';
import { DamnFineFilterPresentation } from './DamnFineFilterPresentation.ts';
import { handleAppUpgrade } from './routes/triggers.ts';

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
    void test('handles an app-upgrade trigger without a subreddit', async () => {
      const presentation = new DamnFineFilterPresentation();

      const response = await presentation.app.fetch(
        new Request('http://localhost/internal/triggers/app-upgrade', {
          method: 'POST',
          body: JSON.stringify({}),
          headers: { 'content-type': 'application/json' },
        }),
      );

      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), {});
    });
    void test('does not migrate when app-upgrade settings cannot be read', async () => {
      const migrationRequests: { subredditName: string | undefined; rulesJson: string | undefined }[] = [];
      const loggerMessages: string[] = [];
      const migration = {
        migrate: async (subredditName: string | undefined, rulesJson: string | undefined): Promise<void> => {
          migrationRequests.push({ subredditName, rulesJson });
        },
      };
      const settingsClient = {
        get: async <T>(): Promise<T | undefined> => {
          throw new Error('Settings unavailable');
        },
      };

      await handleAppUpgrade(
        { subreddit: { name: 'Example' } } as OnAppUpgradeRequest,
        migration,
        settingsClient,
        {
          error: (message: string): void => {
            loggerMessages.push(message);
          },
        },
      );

      assert.deepEqual(migrationRequests, []);
      assert.equal(loggerMessages.length, 1);
      assert.match(loggerMessages[0] ?? '', /Example/);
    });
  }
}

DamnFineFilterPresentationTest.registerTests();
