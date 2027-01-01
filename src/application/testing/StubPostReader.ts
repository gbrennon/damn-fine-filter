import { PostReaderPort } from '../ports/PostReaderPort.ts';
import { PostContent } from '../../domain/posts/PostContent.ts';

export class StubPostReader extends PostReaderPort {
  private readonly post!: PostContent;

  public static create(post: PostContent): StubPostReader {
    const reader = Object.create(StubPostReader.prototype) as StubPostReader;
    Object.assign(reader, { post });
    return reader;
  }

  public async readPost(_postId: string): Promise<PostContent> {
    return this.post;
  }
}
