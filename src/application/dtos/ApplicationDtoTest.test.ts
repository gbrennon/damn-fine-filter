import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { AnalyzePostRequestDto } from './AnalyzePostRequestDto.ts';
import { AnalyzePostResponseDto } from './AnalyzePostResponseDto.ts';
import { MatchedRuleDto } from './MatchedRuleDto.ts';

class ApplicationDtoTest {
  public static registerTests(): void {
    void test('creates an analyze request from primitive values', () => {
      const request = AnalyzePostRequestDto.create('t3_example', 'example', 'new');

      assert.equal(request.postId, 't3_example');
      assert.equal(request.subredditName, 'example');
      assert.equal(request.trigger, 'new');
    });

    void test('creates a matched rule DTO from primitive values', () => {
      const match = MatchedRuleDto.create(
        'rule-1',
        'Suspicious content',
        'suspect text',
        [{ type: 'report', config: { reason: 'review' } }],
      );

      assert.equal(match.ruleIdentifier, 'rule-1');
      assert.equal(match.ruleDisplayName, 'Suspicious content');
      assert.equal(match.matchedText, 'suspect text');
      assert.deepEqual(match.actions, [{ type: 'report', config: { reason: 'review' } }]);
    });

    void test('creates an analyze response from a post id and matches', () => {
      const match = MatchedRuleDto.create('rule-1', 'Name', 'text', []);
      const response = AnalyzePostResponseDto.create('t3_example', [match]);

      assert.equal(response.postId, 't3_example');
      assert.deepEqual(response.matchedRules, [match]);
    });
  }
}

ApplicationDtoTest.registerTests();
