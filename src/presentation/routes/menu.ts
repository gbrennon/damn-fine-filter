import { Hono } from 'hono';
import type { MenuItemRequest, UiResponse } from '@devvit/web/shared';

export const menu = new Hono();

menu.post('/configure-rules', async (context) => {
  await context.req.json<MenuItemRequest>();
  return context.json<UiResponse>({
    showForm: {
      name: 'configureRules',
      form: {
        title: 'Configure Damn Fine Filter rules',
        acceptLabel: 'Save rules',
        cancelLabel: 'Cancel',
        fields: [
          {
            name: 'rulesJson',
            label: 'Rules JSON',
            type: 'paragraph',
            required: true,
            helpText: 'Paste a JSON array of rule definitions. See the app README for the schema.',
          },
        ],
      },
    },
  });
});
