import { serve } from '@hono/node-server';
import { createServer, getServerPort } from '@devvit/web/server';
import { Hono } from 'hono';
import { analyze } from './routes/analyze.ts';
import { rules } from './routes/rules.ts';
import { triggers } from './routes/triggers.ts';

export const app = new Hono();

app.get('/health', (context) => context.json({ status: 'ok' }));
app.route('/api/analyze', analyze);
app.route('/api/rules', rules);
app.route('/api/triggers', triggers);

serve({
  fetch: app.fetch,
  createServer,
  port: getServerPort(),
});
