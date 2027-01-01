import { AnalyzePostPort } from '../ports/AnalyzePostPort.ts';
import { LanguageDetectorPort } from '../ports/LanguageDetectorPort.ts';
import { ModeratorActionExecutorPort } from '../ports/ModeratorActionExecutorPort.ts';
import { PostReaderPort } from '../ports/PostReaderPort.ts';
import { RuleRepositoryPort } from '../ports/RuleRepositoryPort.ts';
import { TranslatorPort } from '../ports/TranslatorPort.ts';
import { AnalyzePostRequestDto } from '../dtos/AnalyzePostRequestDto.ts';
import { AnalyzePostResponseDto } from '../dtos/AnalyzePostResponseDto.ts';
import { MatchedRuleDto } from '../dtos/MatchedRuleDto.ts';
import { RuleTrigger } from '../../domain/rules/RuleTrigger.ts';

export class AnalyzePostService extends AnalyzePostPort {
  public constructor(
    private readonly ruleRepository: RuleRepositoryPort,
    private readonly postReader: PostReaderPort,
    private readonly languageDetector: LanguageDetectorPort,
    private readonly translator: TranslatorPort,
    private readonly actionExecutor: ModeratorActionExecutorPort,
  ) {
    super();
  }

  public async execute(request: AnalyzePostRequestDto): Promise<AnalyzePostResponseDto> {
    const post = await this.postReader.readPost(request.postId);
    const rules = await this.ruleRepository.readEnabledRules(request.subredditName);
    const detectedLanguage = await this.languageDetector.detectLanguage(post);
    const trigger = RuleTrigger.create(request.trigger);
    const matches: MatchedRuleDto[] = [];

    for (const rule of rules) {
      const content = rule.shouldTranslatePost(detectedLanguage)
        ? await this.translator.translatePost(
            post,
            detectedLanguage,
            rule.getTargetLanguage(),
          )
        : post;
      const match = rule.matchPostContent(content, trigger);

      if (match === null) {
        continue;
      }

      for (const action of match.actions) {
        await this.actionExecutor.executeAction(post.postId, action);
      }

      matches.push(
        MatchedRuleDto.create(
          match.ruleIdentifier,
          match.ruleDisplayName,
          match.matchedText,
          match.actions.map((action) => ({
            type: action.type,
            config: action.config,
          })),
        ),
      );
    }

    return AnalyzePostResponseDto.create(post.postId, matches);
  }
}
