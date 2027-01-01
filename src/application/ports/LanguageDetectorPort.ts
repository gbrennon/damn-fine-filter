import { PostContent } from '../../domain/posts/PostContent.ts';

export abstract class LanguageDetectorPort {
  public abstract detectLanguage(post: PostContent): Promise<string>;
}
