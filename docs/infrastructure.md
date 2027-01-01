# Infrastructure layer

The infrastructure layer represents the application’s connections to the outside world. It translates platform APIs, persistence services, and provider behavior into the capabilities promised by application ports.

Source: `src/infrastructure/`

## Modules

### `reddit/`

Provides Reddit-facing capabilities through Devvit. It represents reading Reddit post content and carrying out moderator reactions after the application identifies a match.

### `storage/`

Represents durable rule configuration. It owns the storage key and serialization boundary used to persist configured rules and reconstruct domain rule objects for application use.

### `language/`

Provides language detection and translation capabilities behind the application’s language ports. Provider-specific behavior stays here so the application can reason in terms of language capabilities rather than a particular service.

## Ownership boundary

Infrastructure owns platform details, persistence representation, provider integration, and external failure translation. It does not own the meaning of a rule or the sequence of the analysis workflow.

[Previous: Application layer](application.md) · [Documentation index](README.md) · [Next: Presentation layer](presentation.md)

[Back to the README](../README.md)
