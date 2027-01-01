import { InvalidRuleError } from '../errors/InvalidRuleError.ts';
import { MatchAction } from '../matches/MatchAction.ts';
import { MatchResult } from '../matches/MatchResult.ts';
import { PostContent } from '../posts/PostContent.ts';
import { LanguageAwareExpression } from './LanguageAwareExpression.ts';
import { PostField } from './PostField.ts';
import { RuleActivation } from './RuleActivation.ts';
import { RuleIdentity } from './RuleIdentity.ts';
import { RuleTrigger } from './RuleTrigger.ts';

export class Rule {
  private readonly identity!: RuleIdentity;
  private readonly activation!: RuleActivation;
  private readonly expression!: LanguageAwareExpression;
  private readonly postField!: PostField;
  private readonly matchActions!: readonly MatchAction[];

  public static create(
    identity: RuleIdentity,
    activation: RuleActivation,
    expression: LanguageAwareExpression,
    postField: PostField,
    matchActions: readonly MatchAction[],
  ): Rule {
    if (matchActions.length === 0) {
      throw InvalidRuleError.createForMissingMatchAction();
    }

    const rule = Object.create(Rule.prototype) as Rule;
    Object.assign(rule, {
      identity,
      activation,
      expression,
      postField,
      matchActions: [...matchActions],
    });
    return rule;
  }

  public matchPostContent(post: PostContent, trigger: RuleTrigger): MatchResult | null {
    if (!this.activation.isEnabled || !this.includesTrigger(trigger)) {
      return null;
    }

    const selectedContent = this.selectPostFieldContent(post);
    this.expression.regularExpression.lastIndex = 0;
    const match = this.expression.regularExpression.exec(selectedContent);

    if (match === null) {
      return null;
    }

    return MatchResult.create(
      this.identity,
      post,
      this.postField,
      match[0],
      this.matchActions,
    );
  }

  public shouldTranslatePost(detectedLanguage: string): boolean {
    return (
      this.expression.shouldTranslateWhenLanguageDiffers &&
      this.expression.targetLanguage !== detectedLanguage
    );
  }

  public getTargetLanguage(): string {
    return this.expression.targetLanguage;
  }

  private includesTrigger(trigger: RuleTrigger): boolean {
    return this.activation.enabledTriggers.some((enabledTrigger) =>
      enabledTrigger.matchesTrigger(trigger),
    );
  }

  private selectPostFieldContent(post: PostContent): string {
    if (this.postField.matchesField(PostField.TITLE)) {
      return post.title;
    }

    if (this.postField.matchesField(PostField.BODY)) {
      return post.body;
    }

    return `${post.title}\n${post.body}`;
  }
}
