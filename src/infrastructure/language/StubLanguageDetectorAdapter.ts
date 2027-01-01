import { LanguageDetectorPort } from '../../application/ports/LanguageDetectorPort.ts';
import { PostContent } from '../../domain/posts/PostContent.ts';

export class StubLanguageDetectorAdapter extends LanguageDetectorPort {
  public async detectLanguage(_post: PostContent): Promise<string> {
    return 'en';
  }
}
