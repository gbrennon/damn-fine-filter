import type { MatchAction } from './MatchAction.ts';
import type { PostField } from '../rules/PostField.ts';

export interface MatchResult {
  readonly ruleIdentifier: string;
  readonly ruleDisplayName: string;
  readonly postId: string;
  readonly subredditName: string;
  readonly postField: PostField;
  readonly matchedText: string;
  readonly actions: readonly MatchAction[];
}
