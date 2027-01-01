import { PostReaderPort } from '../ports/PostReaderPort.ts';
import { PostContent } from '../../domain/posts/PostContent.ts';

export class StubPostReader extends PostReaderPort {
  public readonly readRequests!: readonly string[];
  private readonly post!: PostContent;

  public static create(post: PostContent): StubPostReader {
    const reader = Object.create(StubPostReader.prototype) as StubPostReader;
    Object.assign(reader, { post, readRequests: [] });
    return reader;
  }

  public async readPost(postId: string): Promise<PostContent> {
    (this.readRequests as string[]).push(postId);
    return this.post;
  }
}
