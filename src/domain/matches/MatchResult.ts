import { PostContent } from '../posts/PostContent.ts';
import { MatchAction } from './MatchAction.ts';
import { PostField } from '../rules/PostField.ts';
import { RuleIdentity } from '../rules/RuleIdentity.ts';

export class MatchResult {
  public readonly ruleIdentifier!: string;
  public readonly ruleDisplayName!: string;
  public readonly post!: PostContent;
  public readonly postField!: PostField;
  public readonly matchedText!: string;
  public readonly actions!: readonly MatchAction[];

  public static create(
    ruleIdentity: RuleIdentity,
    post: PostContent,
    postField: PostField,
    matchedText: string,
    actions: readonly MatchAction[],
  ): MatchResult {
    const result = Object.create(MatchResult.prototype) as MatchResult;
    Object.assign(result, {
      ruleIdentifier: ruleIdentity.identifier,
      ruleDisplayName: ruleIdentity.displayName,
      post,
      postField,
      matchedText,
      actions: [...actions],
    });
    return result;
  }
}
