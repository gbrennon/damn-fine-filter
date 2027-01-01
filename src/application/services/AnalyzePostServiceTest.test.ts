import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { AnalyzePostRequestDto } from '../dtos/AnalyzePostRequestDto.ts';
import { AnalyzePostService } from './AnalyzePostService.ts';
import { StubLanguageDetector } from '../testing/StubLanguageDetector.ts';
import { StubModeratorActionExecutor } from '../testing/StubModeratorActionExecutor.ts';
import { StubPostReader } from '../testing/StubPostReader.ts';
import { StubRuleRepository } from '../testing/StubRuleRepository.ts';
import { StubTranslator } from '../testing/StubTranslator.ts';
import { InvalidRuleError } from '../../domain/errors/InvalidRuleError.ts';
import { MatchAction } from '../../domain/matches/MatchAction.ts';
import { PostContent } from '../../domain/posts/PostContent.ts';
import { LanguageAwareExpression } from '../../domain/rules/LanguageAwareExpression.ts';
import { PostField } from '../../domain/rules/PostField.ts';
import { Rule } from '../../domain/rules/Rule.ts';
import { RuleActivation } from '../../domain/rules/RuleActivation.ts';
import { RuleIdentity } from '../../domain/rules/RuleIdentity.ts';
import { RuleTrigger } from '../../domain/rules/RuleTrigger.ts';

interface ServiceContext {
  readonly service: AnalyzePostService;
  readonly postReader: StubPostReader;
  readonly ruleRepository: StubRuleRepository;
  readonly languageDetector: StubLanguageDetector;
  readonly translator: StubTranslator;
  readonly executor: StubModeratorActionExecutor;
}

class AnalyzePostServiceTest {
  public static registerTests(): void {
    AnalyzePostServiceTest.registerStubConstructionTest();
    AnalyzePostServiceTest.registerMatchingTests();
    AnalyzePostServiceTest.registerEmptyAndNoMatchTests();
    AnalyzePostServiceTest.registerTranslationTests();
    AnalyzePostServiceTest.registerInvalidTriggerTest();
  }

  private static registerStubConstructionTest(): void {
    void test('supports direct construction of application stubs', () => {
      assert.ok(new StubLanguageDetector() instanceof StubLanguageDetector);
      assert.ok(new StubModeratorActionExecutor() instanceof StubModeratorActionExecutor);
      assert.ok(new StubPostReader() instanceof StubPostReader);
      assert.ok(new StubRuleRepository() instanceof StubRuleRepository);
      assert.ok(new StubTranslator() instanceof StubTranslator);
    });
  }

  private static registerMatchingTests(): void {
    void test('returns ordered matches and executes ordered actions', async () => {
      const post = PostContent.create('t3_example', 'example', 'Suspicious title', 'Body');
      const firstActions = [
        MatchAction.createReportAction('review'),
        MatchAction.createFlairAction('needs-review'),
      ];
      const secondAction = MatchAction.createRemoveAction('remove');
      const firstRule = AnalyzePostServiceTest.createRule(
        'rule-1',
        'First rule',
        'suspicious',
        firstActions,
      );
      const secondRule = AnalyzePostServiceTest.createRule(
        'rule-2',
        'Second rule',
        'title',
        [secondAction],
      );
      const context = AnalyzePostServiceTest.createContext(post, [firstRule, secondRule], 'en');

      const request = AnalyzePostRequestDto.create('t3_example', 'example', 'new');
      const response = await context.service.execute(request);

      assert.deepEqual(context.postReader.readRequests, [request.postId]);
      assert.deepEqual(context.ruleRepository.readRequests, [request.subredditName]);
      assert.deepEqual(context.languageDetector.detectedPosts, [post]);
      assert.equal(response.postId, request.postId);
      assert.deepEqual(
        response.matchedRules.map((match) => ({
          identifier: match.ruleIdentifier,
          displayName: match.ruleDisplayName,
          matchedText: match.matchedText,
          actions: match.actions,
        })),
        [
          {
            identifier: 'rule-1',
            displayName: 'First rule',
            matchedText: 'Suspicious',
            actions: [
              { type: 'report', config: { reason: 'review' } },
              { type: 'flair', config: { flairId: 'needs-review' } },
            ],
          },
          {
            identifier: 'rule-2',
            displayName: 'Second rule',
            matchedText: 'title',
            actions: [{ type: 'remove', config: { reason: 'remove' } }],
          },
        ],
      );
      assert.deepEqual(context.executor.executedActions, [
        { postId: post.postId, action: firstActions[0] },
        { postId: post.postId, action: firstActions[1] },
        { postId: post.postId, action: secondAction },
      ]);
    });
  }

  private static registerEmptyAndNoMatchTests(): void {
    void test('returns an empty response when the repository has no rules', async () => {
      const post = PostContent.create('t3_example', 'example', 'Title', 'Body');
      const context = AnalyzePostServiceTest.createContext(post, [], 'en');

      const response = await context.service.execute(
        AnalyzePostRequestDto.create('t3_example', 'example', 'new'),
      );

      assert.equal(response.postId, post.postId);
      assert.deepEqual(response.matchedRules, []);
      assert.deepEqual(context.executor.executedActions, []);
      assert.deepEqual(context.translator.translationRequests, []);
    });

    void test('skips nonmatching, disabled, and trigger-incompatible rules', async () => {
      const post = PostContent.create('t3_example', 'example', 'Suspicious title', 'Body');
      const context = AnalyzePostServiceTest.createContext(
        post,
        [
          AnalyzePostServiceTest.createRule('rule-1', 'No match', 'missing', [MatchAction.createReportAction('no-match')]),
          AnalyzePostServiceTest.createRule(
            'rule-2',
            'Disabled',
            'suspicious',
            [MatchAction.createReportAction('disabled')],
            false,
          ),
          AnalyzePostServiceTest.createRule(
            'rule-3',
            'Wrong trigger',
            'suspicious',
            [MatchAction.createReportAction('wrong-trigger')],
            true,
            RuleTrigger.EDITED_POST,
          ),
        ],
        'en',
      );

      const response = await context.service.execute(
        AnalyzePostRequestDto.create('t3_example', 'example', 'new'),
      );

      assert.deepEqual(response.matchedRules, []);
      assert.deepEqual(context.executor.executedActions, []);
    });
  }

  private static registerTranslationTests(): void {
    void test('translates only when policy and target language require it', async () => {
      const post = PostContent.create('t3_example', 'example', 'Original', 'Body');
      const translatedPost = PostContent.create(
        't3_example',
        'example',
        'Suspect translation',
        'Body',
      );
      const firstAction = MatchAction.createReportAction('translated');
      const secondAction = MatchAction.createFlairAction('unchanged');
      const thirdAction = MatchAction.createRemoveAction('same-language');
      const context = AnalyzePostServiceTest.createContext(
        post,
        [
          AnalyzePostServiceTest.createRule(
            'rule-1',
            'Translated rule',
            'suspect',
            [firstAction],
            true,
            RuleTrigger.NEW_POST,
            'de',
            true,
          ),
          AnalyzePostServiceTest.createRule(
            'rule-2',
            'Untranslated rule',
            'original',
            [secondAction],
            true,
            RuleTrigger.NEW_POST,
            'de',
            false,
          ),
          AnalyzePostServiceTest.createRule(
            'rule-3',
            'Detected-language rule',
            'original',
            [thirdAction],
            true,
            RuleTrigger.NEW_POST,
            'fr',
            true,
          ),
        ],
        'fr',
        translatedPost,
      );

      const response = await context.service.execute(
        AnalyzePostRequestDto.create('t3_example', 'example', 'new'),
      );

      assert.deepEqual(context.translator.translationRequests, [
        { post, sourceLanguage: 'fr', targetLanguage: 'de' },
      ]);
      assert.deepEqual(
        response.matchedRules.map((match) => [match.ruleIdentifier, match.matchedText]),
        [
          ['rule-1', 'Suspect'],
          ['rule-2', 'Original'],
          ['rule-3', 'Original'],
        ],
      );
      assert.deepEqual(context.executor.executedActions, [
        { postId: post.postId, action: firstAction },
        { postId: post.postId, action: secondAction },
        { postId: post.postId, action: thirdAction },
      ]);
    });
  }

  private static registerInvalidTriggerTest(): void {
    void test('rejects an unsupported request trigger before executing actions', async () => {
      const post = PostContent.create('t3_example', 'example', 'Suspicious title', 'Body');
      const action = MatchAction.createReportAction('review');
      const context = AnalyzePostServiceTest.createContext(
        post,
        [AnalyzePostServiceTest.createRule('rule-1', 'Rule', 'suspicious', [action])],
        'en',
      );

      await assert.rejects(
        () => context.service.execute(AnalyzePostRequestDto.create('t3_example', 'example', 'deleted')),
        InvalidRuleError,
      );
      assert.deepEqual(context.executor.executedActions, []);
    });
  }

  private static createContext(
    post: PostContent,
    rules: readonly Rule[],
    language: string,
    translatedPost = post,
  ): ServiceContext {
    const ruleRepository = StubRuleRepository.create(rules);
    const postReader = StubPostReader.create(post);
    const languageDetector = StubLanguageDetector.create(language);
    const translator = StubTranslator.create(translatedPost);
    const executor = StubModeratorActionExecutor.create();

    return {
      service: new AnalyzePostService(
        ruleRepository,
        postReader,
        languageDetector,
        translator,
        executor,
      ),
      postReader,
      ruleRepository,
      languageDetector,
      translator,
      executor,
    };
  }

  private static createRule(
    identifier: string,
    displayName: string,
    expressionText: string,
    actions: readonly MatchAction[],
    isEnabled = true,
    trigger = RuleTrigger.NEW_POST,
    targetLanguage = 'en',
    shouldTranslateWhenLanguageDiffers = false,
  ): Rule {
    return Rule.create(
      RuleIdentity.create(identifier, displayName),
      RuleActivation.create(isEnabled, [trigger]),
      LanguageAwareExpression.create(
        expressionText,
        'en',
        targetLanguage,
        shouldTranslateWhenLanguageDiffers,
      ),
      PostField.TITLE,
      actions,
    );
  }
}

AnalyzePostServiceTest.registerTests();
