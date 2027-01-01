# Presentation layer

The presentation layer represents the ways users and Reddit platform events enter the application. It translates external requests into application inputs and translates outcomes into platform responses.

Source: `src/presentation/`

## Composition

`DamnFineFilterPresentation.ts` owns the HTTP surface and composition boundary. It connects routes to application services and concrete infrastructure adapters without moving domain meaning into the transport layer.

## Route modules

### `routes/analyze.ts`

Accepts a direct analysis request and presents the application response to the caller.

### `routes/forms.ts`

Represents moderator rule-configuration input and the form-facing response contract.

### `routes/menu.ts`

Represents moderator menu actions that initiate app behavior from Reddit’s moderator interface.

### `routes/rules.ts`

Represents rule-configuration requests at the HTTP boundary.

### `routes/triggers.ts`

Receives Reddit lifecycle events and starts the corresponding application use case with the event’s post and subreddit identity.

## Ownership boundary

Presentation owns transport concerns: routes, request decoding, response encoding, menu/form effects, and event entrypoints. It does not define rule invariants, orchestrate the analysis workflow, or implement Reddit/storage/language capabilities.

[Previous: Infrastructure layer](infrastructure.md) · [Documentation index](README.md) · [Back to: Architecture overview](architecture.md)

[Back to the README](../README.md)
