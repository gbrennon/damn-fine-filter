import type { MatchAction } from '../matches/MatchAction.ts';
import type { MatchResult } from '../matches/MatchResult.ts';
import type { PostContent } from '../posts/PostContent.ts';
import type { PostField } from './PostField.ts';
import type { RuleTrigger } from './RuleTrigger.ts';

export interface RuleProperties {
  readonly id: string;
  readonly name: string;
  readonly enabled: boolean;
  readonly pattern: string;
  readonly postField: PostField;
  readonly regexLanguage: string;
  readonly targetLanguage: string;
  readonly translateWhenLanguageDiffers: boolean;
  readonly triggers: readonly RuleTrigger[];
  readonly actions: readonly MatchAction[];
}

export class Rule {
  private readonly expression: RegExp;
  private readonly properties: RuleProperties;

  public constructor(properties: RuleProperties) {
    this.properties = properties;

    if (properties.actions.length === 0) {
      throw new Error('A rule requires at least one action');
    }

    if (properties.triggers.length === 0) {
      throw new Error('A rule requires at least one trigger');
    }

    try {
      this.expression = new RegExp(properties.pattern, 'gi');
    } catch {
      throw new Error('Invalid regular expression');
    }
  }

  public matches(post: PostContent, trigger: RuleTrigger): MatchResult | null {
    if (!this.properties.enabled || !this.properties.triggers.includes(trigger)) {
      return null;
    }

    const content = this.selectContent(post);
    this.expression.lastIndex = 0;
    const match = this.expression.exec(content);

    if (match === null) {
      return null;
    }

    return {
      ruleId: this.properties.id,
      ruleName: this.properties.name,
      postId: post.postId,
      subredditName: post.subredditName,
      postField: this.properties.postField,
      matchedText: match[0],
      actions: this.properties.actions,
    };
  }

  private selectContent(post: PostContent): string {
    if (this.properties.postField === 'title') {
      return post.title;
    }

    if (this.properties.postField === 'body') {
      return post.body;
    }

    return `${post.title}\n${post.body}`;
  }
}
