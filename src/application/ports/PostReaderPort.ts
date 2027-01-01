import { PostContent } from '../../domain/posts/PostContent.ts';

export abstract class PostReaderPort {
  public abstract readPost(postId: string): Promise<PostContent>;
}
