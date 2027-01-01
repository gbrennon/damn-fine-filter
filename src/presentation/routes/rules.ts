import { Hono } from 'hono';
import { DevvitRuleRepository, type StoredRule } from '../../infrastructure/storage/DevvitRuleRepository.ts';

export const rules = new Hono();
const repository = new DevvitRuleRepository();

rules.get('/:subredditName', async (context) => {
  const subredditName = context.req.param('subredditName');
  return context.json(await repository.readEnabledRules(subredditName));
});

rules.post('/:subredditName', async (context) => {
  const subredditName = context.req.param('subredditName');
  const body = await context.req.json<{ rules: StoredRule[] }>();
  await repository.saveStoredRules(subredditName, body.rules);
  return context.json({ status: 'saved', count: body.rules.length });
});
