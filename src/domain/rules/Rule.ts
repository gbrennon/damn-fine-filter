import type { MatchAction } from '../matches/MatchAction.ts';
import type { MatchResult } from '../matches/MatchResult.ts';
import type { PostContent } from '../posts/PostContent.ts';
import { POST_FIELDS, type PostField } from './PostField.ts';
import type { RuleTrigger } from './RuleTrigger.ts';

const REGULAR_EXPRESSION_FLAGS = 'gi';
const RULE_ERROR_MESSAGES = {
  EMPTY_ID: 'A rule requires a non-empty identifier',
  EMPTY_NAME: 'A rule requires a non-empty name',
  EMPTY_LANGUAGE: 'A rule requires a non-empty language code',
  INVALID_PATTERN: 'Invalid regular expression',
  MISSING_ACTION: 'A rule requires at least one action',
  MISSING_TRIGGER: 'A rule requires at least one trigger',
} as const;

type RuleId = string & { readonly __ruleId: unique symbol };
type RuleName = string & { readonly __ruleName: unique symbol };
type LanguageCode = string & { readonly __languageCode: unique symbol };
type RegexPattern = string & { readonly __regexPattern: unique symbol };

export interface RuleCreationProperties {
  readonly ruleIdentifier: string;
  readonly ruleDisplayName: string;
  readonly isEnabled: boolean;
  readonly regularExpressionPattern: string;
  readonly postField: PostField;
  readonly regularExpressionLanguage: string;
  readonly translationTargetLanguage: string;
  readonly shouldTranslateWhenLanguageDiffers: boolean;
  readonly enabledTriggers: readonly RuleTrigger[];
  readonly matchActions: readonly MatchAction[];
}

export class Rule {
  public readonly id!: RuleId;
  public readonly name!: RuleName;
  public readonly enabled!: boolean;
  public readonly pattern!: RegexPattern;
  public readonly postField!: PostField;
  public readonly regexLanguage!: LanguageCode;
  public readonly targetLanguage!: LanguageCode;
  public readonly translateWhenLanguageDiffers!: boolean;
  public readonly triggers!: readonly RuleTrigger[];
  public readonly actions!: readonly MatchAction[];
  private readonly expression!: RegExp;

  public static create(properties: RuleCreationProperties): Rule {
    const actions = [...properties.matchActions];
    const triggers = [...properties.enabledTriggers];

    if (actions.length === 0) {
      throw new Error(RULE_ERROR_MESSAGES.MISSING_ACTION);
    }

    if (triggers.length === 0) {
      throw new Error(RULE_ERROR_MESSAGES.MISSING_TRIGGER);
    }

    const id = Rule.createValidatedIdentifier(properties.ruleIdentifier, RULE_ERROR_MESSAGES.EMPTY_ID);
    const name = Rule.createValidatedIdentifier(properties.ruleDisplayName, RULE_ERROR_MESSAGES.EMPTY_NAME);
    const regexLanguage = Rule.createValidatedLanguage(properties.regularExpressionLanguage);
    const targetLanguage = Rule.createValidatedLanguage(properties.translationTargetLanguage);
    const expression = Rule.createRegularExpression(properties.regularExpressionPattern);
    const rule = Object.create(Rule.prototype) as Rule;

    Object.assign(rule, {
      id,
      name,
      enabled: properties.isEnabled,
      pattern: properties.regularExpressionPattern as RegexPattern,
      postField: properties.postField,
      regexLanguage,
      targetLanguage,
      translateWhenLanguageDiffers: properties.shouldTranslateWhenLanguageDiffers,
      triggers,
      actions,
      expression,
    });

    return rule;
  }

  public matchPostContent(post: PostContent, trigger: RuleTrigger): MatchResult | null {
    if (!this.enabled || !this.triggers.includes(trigger)) {
      return null;
    }

    const selectedContent = this.selectPostFieldContent(post);
    this.expression.lastIndex = 0;
    const match = this.expression.exec(selectedContent);

    if (match === null) {
      return null;
    }

    return {
      ruleId: this.id,
      ruleName: this.name,
      postId: post.postId,
      subredditName: post.subredditName,
      postField: this.postField,
      matchedText: match[0],
      actions: this.actions,
    };
  }

  private selectPostFieldContent(post: PostContent): string {
    if (this.postField === POST_FIELDS.TITLE) {
      return post.title;
    }

    if (this.postField === POST_FIELDS.BODY) {
      return post.body;
    }

    return `${post.title}\n${post.body}`;
  }

  private static createValidatedIdentifier(value: string, errorMessage: string): RuleId & RuleName {
    if (value.trim() === '') {
      throw new Error(errorMessage);
    }

    return value as RuleId & RuleName;
  }

  private static createValidatedLanguage(value: string): LanguageCode {
    if (value.trim() === '') {
      throw new Error(RULE_ERROR_MESSAGES.EMPTY_LANGUAGE);
    }

    return value as LanguageCode;
  }

  private static createRegularExpression(value: string): RegExp {
    try {
      return new RegExp(value, REGULAR_EXPRESSION_FLAGS);
    } catch {
      throw new Error(RULE_ERROR_MESSAGES.INVALID_PATTERN);
    }
  }
}
