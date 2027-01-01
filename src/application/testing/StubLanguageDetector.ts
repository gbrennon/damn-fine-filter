import { LanguageDetectorPort } from '../ports/LanguageDetectorPort.ts';
import { PostContent } from '../../domain/posts/PostContent.ts';

export class StubLanguageDetector extends LanguageDetectorPort {
  private readonly language!: string;

  public static create(language: string): StubLanguageDetector {
    const detector = Object.create(StubLanguageDetector.prototype) as StubLanguageDetector;
    Object.assign(detector, { language });
    return detector;
  }

  public async detectLanguage(_post: PostContent): Promise<string> {
    return this.language;
  }
}
