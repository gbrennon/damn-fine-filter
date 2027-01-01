import { serve } from '@hono/node-server';
import { createServer, getServerPort } from '@devvit/web/server';
import { Hono } from 'hono';

export const app = new Hono();

app.get('/health', (context) => context.json({ status: 'ok' }));

serve({
  fetch: app.fetch,
  createServer,
  port: getServerPort(),
});
