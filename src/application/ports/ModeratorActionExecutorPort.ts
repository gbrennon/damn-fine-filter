import { MatchAction } from '../../domain/matches/MatchAction.ts';

export abstract class ModeratorActionExecutorPort {
  public abstract executeAction(postId: string, action: MatchAction): Promise<void>;
}
