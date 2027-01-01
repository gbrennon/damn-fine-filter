import { ModeratorActionExecutorPort } from '../ports/ModeratorActionExecutorPort.ts';
import { MatchAction } from '../../domain/matches/MatchAction.ts';

export class StubModeratorActionExecutor extends ModeratorActionExecutorPort {
  public readonly executedActions!: readonly {
    readonly postId: string;
    readonly action: MatchAction;
  }[];

  public static create(): StubModeratorActionExecutor {
    const executor = Object.create(StubModeratorActionExecutor.prototype) as StubModeratorActionExecutor;
    Object.assign(executor, { executedActions: [] });
    return executor;
  }

  public async executeAction(postId: string, action: MatchAction): Promise<void> {
    (this.executedActions as { postId: string; action: MatchAction }[]).push({ postId, action });
  }
}
