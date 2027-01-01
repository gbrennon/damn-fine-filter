import { serve } from '@hono/node-server';
import { createServer, getServerPort } from '@devvit/web/server';
import { Hono } from 'hono';
import { analyze } from './routes/analyze.ts';
import { forms } from './routes/forms.ts';
import { menu } from './routes/menu.ts';
import { rules } from './routes/rules.ts';
import { triggers } from './routes/triggers.ts';

export class DamnFineFilterPresentation {
  public readonly app: Hono;

  public constructor() {
    this.app = new Hono();
    this.registerRoutes();
  }

  public start(): void {
    serve({
      fetch: this.app.fetch,
      createServer,
      port: getServerPort(),
    });
  }

  private registerRoutes(): void {
    this.app.get('/health', (context) => context.json({ status: 'ok' }));
    this.app.route('/api/analyze', analyze);
    this.app.route('/api/rules', rules);
    this.app.route('/api/triggers', triggers);
    this.app.route('/api/menu', menu);
    this.app.route('/api/forms', forms);
    this.app.route('/internal/triggers', triggers);
    this.app.route('/internal/menu', menu);
    this.app.route('/internal/forms', forms);
  }
}
