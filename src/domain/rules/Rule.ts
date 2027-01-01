import { InvalidRuleError } from '../errors/InvalidRuleError.ts';
import type { MatchAction } from '../matches/MatchAction.ts';
import type { MatchResult } from '../matches/MatchResult.ts';
import type { PostContent } from '../posts/PostContent.ts';
import { POST_FIELDS, type ContentSelection } from './PostField.ts';
import type { RuleActivation, RuleTrigger } from './RuleTrigger.ts';

const REGULAR_EXPRESSION_FLAGS = 'gi';
const RULE_ERROR_MESSAGES = {
  EMPTY_IDENTIFIER: 'A rule requires a non-empty identifier',
  EMPTY_DISPLAY_NAME: 'A rule requires a non-empty display name',
  EMPTY_LANGUAGE: 'A rule requires a non-empty language code',
  INVALID_REGULAR_EXPRESSION: 'Invalid regular expression',
  MISSING_MATCH_ACTION: 'A rule requires at least one match action',
  MISSING_TRIGGER: 'A rule requires at least one trigger',
} as const;

type RuleIdentifier = string & { readonly __ruleIdentifier: unique symbol };
type RuleDisplayName = string & { readonly __ruleDisplayName: unique symbol };
type LanguageCode = string & { readonly __languageCode: unique symbol };
type RegularExpressionText = string & { readonly __regularExpressionText: unique symbol };

export interface RuleIdentity {
  readonly identifier: string;
  readonly displayName: string;
}

export interface LanguageAwareExpression {
  readonly expressionText: string;
  readonly authoredLanguage: string;
}

export interface TranslationPolicy {
  readonly targetLanguage: string;
  readonly shouldTranslateWhenLanguageDiffers: boolean;
}

export interface ContentMatchingDefinition {
  readonly languageAwareExpression: LanguageAwareExpression;
  readonly contentSelection: ContentSelection;
  readonly translationPolicy: TranslationPolicy;
}

export class Rule {
  private readonly ruleIdentifier!: RuleIdentifier;
  private readonly ruleDisplayName!: RuleDisplayName;
  private readonly ruleActivation!: RuleActivation;
  private readonly contentMatchingDefinition!: ContentMatchingDefinition;
  private readonly matchActions!: readonly MatchAction[];
  private readonly regularExpression!: RegExp;

  public static create(
    ruleIdentity: RuleIdentity,
    ruleActivation: RuleActivation,
    contentMatchingDefinition: ContentMatchingDefinition,
    matchActions: readonly MatchAction[],
  ): Rule {
    Rule.ensureRuleHasMatchActions(matchActions);
    Rule.ensureRuleHasTriggers(ruleActivation);

    const rule = Object.create(Rule.prototype) as Rule;
    const validatedContentDefinition = Rule.createContentMatchingDefinition(
      contentMatchingDefinition,
    );

    Object.assign(rule, {
      ruleIdentifier: Rule.createValidatedIdentifier(ruleIdentity.identifier),
      ruleDisplayName: Rule.createValidatedDisplayName(ruleIdentity.displayName),
      ruleActivation: Rule.createRuleActivation(ruleActivation),
      contentMatchingDefinition: validatedContentDefinition,
      matchActions: [...matchActions],
      regularExpression: Rule.createRegularExpression(
        validatedContentDefinition.languageAwareExpression.expressionText,
      ),
    });

    return rule;
  }

  public matchPostContent(post: PostContent, trigger: RuleTrigger): MatchResult | null {
    if (!this.ruleActivation.isEnabled || !this.ruleActivation.enabledTriggers.includes(trigger)) {
      return null;
    }

    const selectedContent = this.selectPostFieldContent(post);
    this.regularExpression.lastIndex = 0;
    const match = this.regularExpression.exec(selectedContent);

    if (match === null) {
      return null;
    }

    return {
      ruleIdentifier: this.ruleIdentifier,
      ruleDisplayName: this.ruleDisplayName,
      postId: post.postId,
      subredditName: post.subredditName,
      postField: this.contentMatchingDefinition.contentSelection.postField,
      matchedText: match[0],
      actions: this.matchActions,
    };
  }

  private selectPostFieldContent(post: PostContent): string {
    const postField = this.contentMatchingDefinition.contentSelection.postField;

    if (postField === POST_FIELDS.TITLE) {
      return post.title;
    }

    if (postField === POST_FIELDS.BODY) {
      return post.body;
    }

    return `${post.title}\n${post.body}`;
  }

  private static createContentMatchingDefinition(
    definition: ContentMatchingDefinition,
  ): ContentMatchingDefinition {
    const expressionText = Rule.createValidatedExpressionText(
      definition.languageAwareExpression.expressionText,
    );
    const authoredLanguage = Rule.createValidatedLanguage(
      definition.languageAwareExpression.authoredLanguage,
    );
    const targetLanguage = Rule.createValidatedLanguage(definition.translationPolicy.targetLanguage);

    return {
      languageAwareExpression: { expressionText, authoredLanguage },
      contentSelection: { postField: definition.contentSelection.postField },
      translationPolicy: {
        targetLanguage,
        shouldTranslateWhenLanguageDiffers:
          definition.translationPolicy.shouldTranslateWhenLanguageDiffers,
      },
    };
  }

  private static createRuleActivation(activation: RuleActivation): RuleActivation {
    return {
      isEnabled: activation.isEnabled,
      enabledTriggers: [...activation.enabledTriggers],
    };
  }

  private static createValidatedIdentifier(value: string): RuleIdentifier {
    return Rule.createValidatedText(value, RULE_ERROR_MESSAGES.EMPTY_IDENTIFIER) as RuleIdentifier;
  }

  private static createValidatedDisplayName(value: string): RuleDisplayName {
    return Rule.createValidatedText(value, RULE_ERROR_MESSAGES.EMPTY_DISPLAY_NAME) as RuleDisplayName;
  }

  private static createValidatedExpressionText(value: string): RegularExpressionText {
    return Rule.createValidatedText(
      value,
      RULE_ERROR_MESSAGES.INVALID_REGULAR_EXPRESSION,
    ) as RegularExpressionText;
  }

  private static createValidatedText(value: string, errorMessage: string): string {
    if (value.trim() === '') {
      throw new InvalidRuleError(errorMessage);
    }

    return value;
  }

  private static createValidatedLanguage(value: string): LanguageCode {
    return Rule.createValidatedText(value, RULE_ERROR_MESSAGES.EMPTY_LANGUAGE) as LanguageCode;
  }

  private static createRegularExpression(value: string): RegExp {
    try {
      return new RegExp(value, REGULAR_EXPRESSION_FLAGS);
    } catch {
      throw new InvalidRuleError(RULE_ERROR_MESSAGES.INVALID_REGULAR_EXPRESSION);
    }
  }

  private static ensureRuleHasMatchActions(actions: readonly MatchAction[]): void {
    if (actions.length === 0) {
      throw new InvalidRuleError(RULE_ERROR_MESSAGES.MISSING_MATCH_ACTION);
    }
  }

  private static ensureRuleHasTriggers(activation: RuleActivation): void {
    if (activation.enabledTriggers.length === 0) {
      throw new InvalidRuleError(RULE_ERROR_MESSAGES.MISSING_TRIGGER);
    }
  }
}
