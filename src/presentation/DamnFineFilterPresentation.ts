import { serve } from '@hono/node-server';
import { createServer, getServerPort } from '@devvit/web/server';
import { Hono } from 'hono';
import { analyze } from './routes/analyze.ts';
import { settings } from './routes/settings.ts';
import { rules } from './routes/rules.ts';
import { triggers } from './routes/triggers.ts';
import { createDefaultRuleEditorRoute } from './routes/ruleEditor.ts';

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
    this.app.route('/internal/triggers', triggers);
    this.app.route('/internal/settings', settings);
    const ruleEditor = createDefaultRuleEditorRoute();
    this.app.route('/internal/menu', ruleEditor.menu);
    this.app.route('/internal/forms', ruleEditor.forms);
  }
}
