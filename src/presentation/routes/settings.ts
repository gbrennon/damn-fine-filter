import { Hono, type Context } from 'hono';
import type { SettingsValidationRequest, SettingsValidationResponse } from '@devvit/web/shared';

export class SettingsValidationRoute {
  public static createRouter(): Hono {
    const router = new Hono();
    router.post('/validate-rules', SettingsValidationRoute.handleValidateRules);
    return router;
  }

  private static async handleValidateRules(context: Context): Promise<Response> {
    const request = await context.req.json<SettingsValidationRequest<string>>();
    if (request.value === undefined || request.value.trim() === '') {
      return context.json<SettingsValidationResponse>({
        success: false,
        error: 'Rules JSON is required.',
      });
    }

    try {
      const parsed = JSON.parse(request.value) as unknown;
      if (!Array.isArray(parsed)) {
        return context.json<SettingsValidationResponse>({
          success: false,
          error: 'Rules JSON must be an array.',
        });
      }
    } catch {
      return context.json<SettingsValidationResponse>({
        success: false,
        error: 'Rules JSON must be valid JSON.',
      });
    }

    return context.json<SettingsValidationResponse>({ success: true });
  }
}

export const settings = SettingsValidationRoute.createRouter();
