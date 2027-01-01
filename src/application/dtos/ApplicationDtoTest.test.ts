import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { AnalyzePostRequestDto } from './AnalyzePostRequestDto.ts';
import { AnalyzePostResponseDto } from './AnalyzePostResponseDto.ts';
import { MatchedRuleDto } from './MatchedRuleDto.ts';

class ApplicationDtoTest {
  public static registerTests(): void {
    void test('supports direct DTO class construction', () => {
      assert.ok(new AnalyzePostRequestDto() instanceof AnalyzePostRequestDto);
      assert.ok(new MatchedRuleDto() instanceof MatchedRuleDto);
      assert.ok(new AnalyzePostResponseDto() instanceof AnalyzePostResponseDto);
    });

    void test('creates an analyze request from primitive values', () => {
      const request = AnalyzePostRequestDto.create('t3_example', 'example', 'new');

      assert.equal(request.postId, 't3_example');
      assert.equal(request.subredditName, 'example');
      assert.equal(request.trigger, 'new');
    });

    void test('creates a matched rule DTO from primitive values', () => {
      const actions = [{ type: 'report', config: { reason: 'review' } }];
      const match = MatchedRuleDto.create(
        'rule-1',
        'Suspicious content',
        'suspect text',
        actions,
      );

      actions.push({ type: 'remove', config: { reason: 'cleanup' } });

      assert.equal(match.ruleIdentifier, 'rule-1');
      assert.equal(match.ruleDisplayName, 'Suspicious content');
      assert.equal(match.matchedText, 'suspect text');
      assert.deepEqual(match.actions, [{ type: 'report', config: { reason: 'review' } }]);
    });

    void test('copies matched rules during response construction', () => {
      const match = MatchedRuleDto.create('rule-1', 'Name', 'text', []);
      const matchedRules = [match];
      const response = AnalyzePostResponseDto.create('t3_example', matchedRules);
      const secondMatch = MatchedRuleDto.create('rule-2', 'Other', 'other', []);

      matchedRules.push(secondMatch);

      assert.equal(response.postId, 't3_example');
      assert.deepEqual(response.matchedRules, [match]);
    });
  }
}

ApplicationDtoTest.registerTests();
