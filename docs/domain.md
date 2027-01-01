# Domain layer

The domain layer represents the problem space of suspect-post detection. It defines what a post, rule, match, trigger, and moderator reaction mean, along with the invariants that make those concepts valid.

Source: `src/domain/`

## Modules

### `errors/`

Names the domain failures that explain invalid rule definitions and invalid domain operations. These errors express product-level meaning rather than HTTP status codes or provider failures.

### `posts/`

Represents the identity and textual content of a post under evaluation. This is the domain view of post content used by matching and action coordination.

### `rules/`

Represents detection policy:

- `RuleIdentity` gives a rule a stable identifier and human-facing name.
- `RuleActivation` describes whether the rule is enabled and which triggers may activate it.
- `RuleTrigger` names the events that can invoke a rule.
- `LanguageAwareExpression` represents the expression and language/translation policy used during evaluation.
- `PostField` identifies which portion of a post a rule inspects.
- `Rule` combines those policy concepts and determines whether a post matches.

### `matches/`

Represents evaluation outcomes and moderator reactions:

- `MatchAction` describes what should happen when a rule matches.
- `MatchResult` carries the matched rule, post, selected field, matched text, and ordered reactions.

## Ownership boundary

The domain owns validation, invariants, field selection, trigger compatibility, matching semantics, and the meaning of a reaction. It does not know how rules are stored, how Reddit is called, or how an HTTP request is shaped.

[Previous: Architecture overview](architecture.md) · [Documentation index](README.md) · [Next: Application layer](application.md)

[Back to the README](../README.md)
