# Application layer

The application layer represents the work the product performs. It coordinates domain concepts to fulfill use cases while remaining independent of Reddit, Redis, HTTP, and concrete language providers.

Source: `src/application/`

## Modules

### `ports/`

Defines capabilities required from outside the application:

- Read the post being analyzed.
- Read configured rules.
- Detect the language of post content.
- Translate content when policy requires it.
- Execute moderator reactions.

Ports are contracts owned by the application. They state what the workflow needs without prescribing how another layer supplies it.

### `dtos/`

Defines stable request and response shapes for application boundaries. DTOs carry primitive or transport-neutral data into and out of use cases without exposing infrastructure objects.

### `services/`

Coordinates use cases. The analysis service obtains the post and rules through ports, asks the domain to evaluate rules, applies language policy, builds response data, and sends ordered reactions through the action port.

Services own orchestration and sequencing. They do not own rule invariants or provider-specific API calls.

### `testing/`

Contains explicit port implementations used to exercise application behavior without external systems. These collaborators make use-case tests deterministic while preserving the same contracts used by production adapters.

## Ownership boundary

The application layer decides what must happen and in what order. Domain modules decide what a valid rule or match means; infrastructure decides how external capabilities work; presentation decides how users and platform events enter the use case.

[Previous: Domain layer](domain.md) · [Documentation index](README.md) · [Next: Infrastructure layer](infrastructure.md)

[Back to the README](../README.md)
