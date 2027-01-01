import { TranslatorPort } from '../ports/TranslatorPort.ts';
import { PostContent } from '../../domain/posts/PostContent.ts';

export class StubTranslator extends TranslatorPort {
  public readonly translationRequests!: readonly {
    readonly sourceLanguage: string;
    readonly targetLanguage: string;
  }[];
  private readonly translatedPost!: PostContent;

  public static create(translatedPost: PostContent): StubTranslator {
    const translator = Object.create(StubTranslator.prototype) as StubTranslator;
    Object.assign(translator, { translatedPost, translationRequests: [] });
    return translator;
  }

  public async translatePost(
    _post: PostContent,
    sourceLanguage: string,
    targetLanguage: string,
  ): Promise<PostContent> {
    (this.translationRequests as { sourceLanguage: string; targetLanguage: string }[]).push({
      sourceLanguage,
      targetLanguage,
    });
    return this.translatedPost;
  }
}
