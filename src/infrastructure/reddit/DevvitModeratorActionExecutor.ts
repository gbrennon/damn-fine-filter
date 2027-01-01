import { reddit } from '@devvit/web/server';
import type { T3 } from '@devvit/shared-types/tid.js';
import { ModeratorActionExecutorPort } from '../../application/ports/ModeratorActionExecutorPort.ts';
import { MatchAction } from '../../domain/matches/MatchAction.ts';

export class DevvitModeratorActionExecutor extends ModeratorActionExecutorPort {
  public async executeAction(postId: string, action: MatchAction): Promise<void> {
    const post = await reddit.getPostById(postId as T3);

    if (action.type === 'report') {
      await reddit.report(post, { reason: action.config.reason ?? '' });
      return;
    }

    if (action.type === 'flair') {
      await reddit.setPostFlair({
        subredditName: post.subredditName,
        postId: post.id,
        flairTemplateId: action.config.flairId ?? '',
      });
      return;
    }

    if (action.type === 'remove') {
      await post.remove(false);
      return;
    }

    if (action.type === 'lock') {
      await post.lock();
    }
  }
}
