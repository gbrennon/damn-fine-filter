import { PostContent } from '../../domain/posts/PostContent.ts';

export abstract class TranslatorPort {
  public abstract translatePost(
    post: PostContent,
    sourceLanguage: string,
    targetLanguage: string,
  ): Promise<PostContent>;
}
