import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { AnalyzePostRequestDto } from '../dtos/AnalyzePostRequestDto.ts';
import { AnalyzePostService } from './AnalyzePostService.ts';
import { StubLanguageDetector } from '../testing/StubLanguageDetector.ts';
import { StubModeratorActionExecutor } from '../testing/StubModeratorActionExecutor.ts';
import { StubPostReader } from '../testing/StubPostReader.ts';
import { StubRuleRepository } from '../testing/StubRuleRepository.ts';
import { StubTranslator } from '../testing/StubTranslator.ts';
import { MatchAction } from '../../domain/matches/MatchAction.ts';
import { PostContent } from '../../domain/posts/PostContent.ts';
import { LanguageAwareExpression } from '../../domain/rules/LanguageAwareExpression.ts';
import { PostField } from '../../domain/rules/PostField.ts';
import { Rule } from '../../domain/rules/Rule.ts';
import { RuleActivation } from '../../domain/rules/RuleActivation.ts';
import { RuleIdentity } from '../../domain/rules/RuleIdentity.ts';
import { RuleTrigger } from '../../domain/rules/RuleTrigger.ts';

class AnalyzePostServiceTest {
  public static registerTests(): void {
    AnalyzePostServiceTest.registerMatchingTest();
    AnalyzePostServiceTest.registerTranslationTest();
  }

  private static registerMatchingTest(): void {
    void test('returns matches and executes every configured action', async () => {
      const post = PostContent.create('t3_example', 'example', 'Suspicious title', 'Body');
      const action = MatchAction.createReportAction('review');
      const rule = Rule.create(
        RuleIdentity.create('rule-1', 'Suspicious content'),
        RuleActivation.create(true, [RuleTrigger.NEW_POST]),
        LanguageAwareExpression.create('suspicious', 'en', 'en', false),
        PostField.TITLE,
        [action],
      );
      const executor = StubModeratorActionExecutor.create();
      const service = AnalyzePostServiceTest.createService(
        post,
        [rule],
        'en',
        StubTranslator.create(post),
        executor,
      );

      const response = await service.execute(
        AnalyzePostRequestDto.create('t3_example', 'example', 'new'),
      );

      assert.equal(response.postId, 't3_example');
      assert.equal(response.matchedRules.length, 1);
      assert.deepEqual(executor.executedActions, [{ postId: 't3_example', action }]);
    });
  }

  private static registerTranslationTest(): void {
    void test('translates before matching when the rule target differs', async () => {
      const post = PostContent.create('t3_example', 'example', 'Original', 'Body');
      const translatedPost = PostContent.create('t3_example', 'example', 'Suspect translation', 'Body');
      const rule = AnalyzePostServiceTest.createRule('suspect', 'de');
      const translator = StubTranslator.create(translatedPost);
      const service = AnalyzePostServiceTest.createService(
        post,
        [rule],
        'en',
        translator,
        StubModeratorActionExecutor.create(),
      );

      const response = await service.execute(
        AnalyzePostRequestDto.create('t3_example', 'example', 'edited'),
      );

      assert.equal(response.matchedRules.length, 1);
      assert.deepEqual(translator.translationRequests, [
        { sourceLanguage: 'en', targetLanguage: 'de' },
      ]);
    });
  }

  private static createService(
    post: PostContent,
    rules: readonly Rule[],
    language: string,
    translator: StubTranslator,
    executor: StubModeratorActionExecutor,
  ): AnalyzePostService {
    return new AnalyzePostService(
      StubRuleRepository.create(rules),
      StubPostReader.create(post),
      StubLanguageDetector.create(language),
      translator,
      executor,
    );
  }

  private static createRule(expressionText: string, targetLanguage: string): Rule {
    return Rule.create(
      RuleIdentity.create('rule-1', 'Suspicious content'),
      RuleActivation.create(true, [RuleTrigger.NEW_POST, RuleTrigger.EDITED_POST]),
      LanguageAwareExpression.create(expressionText, 'en', targetLanguage, true),
      PostField.TITLE,
      [MatchAction.createReportAction('review')],
    );
  }
}

AnalyzePostServiceTest.registerTests();
