import { Hono } from 'hono';
import { context } from '@devvit/web/server';
import type { UiResponse } from '@devvit/web/shared';
import { DevvitRuleRepository, type StoredRule } from '../../infrastructure/storage/DevvitRuleRepository.ts';

export const forms = new Hono();
const repository = new DevvitRuleRepository();

type ConfigureRulesValues = { rulesJson?: string };

forms.post('/configure-rules-submit', async (request) => {
  const values = await request.req.json<ConfigureRulesValues>();
  if (typeof values.rulesJson !== 'string' || values.rulesJson.trim() === '') {
    return request.json<UiResponse>({ showToast: 'Rules JSON is required.' });
  }

  try {
    const rules = JSON.parse(values.rulesJson) as StoredRule[];
    await repository.saveStoredRules(context.subredditName, rules);
    return request.json<UiResponse>({ showToast: `Saved ${rules.length} rule(s).` });
  } catch {
    return request.json<UiResponse>({ showToast: 'Rules JSON is invalid.' });
  }
});
