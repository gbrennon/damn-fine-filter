import { LanguageDetectorPort } from '../ports/LanguageDetectorPort.ts';
import { PostContent } from '../../domain/posts/PostContent.ts';

export class StubLanguageDetector extends LanguageDetectorPort {
  public readonly detectedPosts!: readonly PostContent[];
  private readonly language!: string;

  public static create(language: string): StubLanguageDetector {
    const detector = Object.create(StubLanguageDetector.prototype) as StubLanguageDetector;
    Object.assign(detector, { language, detectedPosts: [] });
    return detector;
  }

  public async detectLanguage(post: PostContent): Promise<string> {
    (this.detectedPosts as PostContent[]).push(post);
    return this.language;
  }
}
