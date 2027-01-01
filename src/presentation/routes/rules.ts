import { context } from '@devvit/web/server';
import { Hono, type Context } from 'hono';
import { DevvitRuleRepository, type StoredRule } from '../../infrastructure/storage/DevvitRuleRepository.ts';
import {
  isSubredditModerator,
  type ModeratorRequestContext,
} from '../moderatorAuthorization.ts';

type RulesRepository = Pick<
  DevvitRuleRepository,
  'readStoredRules' | 'saveStoredRules' | 'deleteStoredRule'
>;

type RulesRouterDependencies = {
  repository?: RulesRepository;
  getRequestContext?: () => ModeratorRequestContext;
  authorize?: (requestContext: ModeratorRequestContext) => Promise<boolean>;
};

const currentRequestContext = (): ModeratorRequestContext => ({
  subredditName: context.subredditName,
  username: context.username,
});


export const createRulesRouter = ({
  repository = new DevvitRuleRepository(),
  getRequestContext = currentRequestContext,
  authorize = isSubredditModerator,
}: RulesRouterDependencies = {}): Hono => {
  const router = new Hono();

  const requireModerator = async (routerContext: Context): Promise<ModeratorRequestContext | Response> => {
    const requestContext = getRequestContext();
    if (!(await authorize(requestContext))) {
      return routerContext.json({ error: 'Moderator access required.' }, 403);
    }
    return requestContext;
  };

  router.get('/', async (routerContext) => {
    const authorization = await requireModerator(routerContext);
    if (authorization instanceof Response) return authorization;
    return routerContext.json(await repository.readStoredRules(authorization.subredditName));
  });

  router.post('/', async (routerContext) => {
    const authorization = await requireModerator(routerContext);
    if (authorization instanceof Response) return authorization;

    const body = await routerContext.req.json<{ rules?: StoredRule[] }>();
    if (!Array.isArray(body.rules)) {
      return routerContext.json({ error: 'rules must be an array.' }, 400);
    }

    await repository.saveStoredRules(authorization.subredditName, body.rules);
    return routerContext.json({ status: 'saved', count: body.rules.length });
  });

  router.delete('/:identifier', async (routerContext) => {
    const authorization = await requireModerator(routerContext);
    if (authorization instanceof Response) return authorization;

    await repository.deleteStoredRule(authorization.subredditName, routerContext.req.param('identifier'));
    return routerContext.json({ status: 'deleted' });
  });

  return router;
};

export const rules = createRulesRouter();
