import { reddit } from '@devvit/web/server';
import type { T3 } from '@devvit/shared-types/tid.js';
import { PostReaderPort } from '../../application/ports/PostReaderPort.ts';
import { PostContent } from '../../domain/posts/PostContent.ts';

export class DevvitPostReader extends PostReaderPort {
  public async readPost(postId: string): Promise<PostContent> {
    const post = await reddit.getPostById(postId as T3);

    return PostContent.create(postId, post.subredditName ?? '', post.title ?? '', post.body ?? '');
  }
}
