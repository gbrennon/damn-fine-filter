import { MatchedRuleDto } from './MatchedRuleDto.ts';

export class AnalyzePostResponseDto {
  public readonly postId!: string;
  public readonly matchedRules!: readonly MatchedRuleDto[];

  public static create(
    postId: string,
    matchedRules: readonly MatchedRuleDto[],
  ): AnalyzePostResponseDto {
    const response = Object.create(AnalyzePostResponseDto.prototype) as AnalyzePostResponseDto;
    Object.assign(response, { postId, matchedRules: [...matchedRules] });
    return response;
  }
}
