import { TranslatorPort } from '../../application/ports/TranslatorPort.ts';
import { PostContent } from '../../domain/posts/PostContent.ts';

export class StubTranslatorAdapter extends TranslatorPort {
  public async translatePost(
    post: PostContent,
    _sourceLanguage: string,
    _targetLanguage: string,
  ): Promise<PostContent> {
    return post;
  }
}
