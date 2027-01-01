import { Hono, type Context } from 'hono';
import type { MenuItemRequest, UiResponse } from '@devvit/web/shared';

export class ConfigureRulesMenu {
  public static createRouter(): Hono {
    const router = new Hono();
    router.post('/configure-rules', ConfigureRulesMenu.handleConfigureRules);
    return router;
  }

  private static async handleConfigureRules(context: Context): Promise<Response> {
    await context.req.json<MenuItemRequest>();
    return context.json<UiResponse>({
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
  }
}

export const menu = ConfigureRulesMenu.createRouter();
