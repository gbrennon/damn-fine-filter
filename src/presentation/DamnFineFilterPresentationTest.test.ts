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

    void test('renders the native rule-count form from the moderator menu', async () => {
      const presentation = new DamnFineFilterPresentation();

      const response = await presentation.app.fetch(
        new Request('http://localhost/internal/menu/configure-rules', {
          method: 'POST',
          body: '{}',
          headers: { 'content-type': 'application/json' },
        }),
      );

      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), {
        showForm: {
          name: 'configureRuleCount',
          form: {
            title: 'Configure Damn Fine Filter rules',
            description: 'Choose how many rules to define. The next form will render that many rule groups.',
            acceptLabel: 'Continue',
            cancelLabel: 'Cancel',
            fields: [
              {
                name: 'ruleCount',
                label: 'Number of rules',
                type: 'number',
                required: true,
                helpText: 'Choose a whole number from 0 to 20.',
              },
            ],
          },
        },
      });
    });
  }
}

DamnFineFilterPresentationTest.registerTests();
