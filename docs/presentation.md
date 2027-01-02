# Presentation layer

The presentation layer represents the ways users and Reddit platform events enter the application. It translates external requests into application inputs and translates outcomes into platform responses.

Source: `src/presentation/`

## Composition

`DamnFineFilterPresentation.ts` owns the HTTP surface and composition boundary. It connects routes to application services and concrete infrastructure adapters without moving domain meaning into the transport layer.

## Route modules

### `routes/analyze.ts`

Accepts a direct analysis request and presents the application response to the caller.

### `routes/rules.ts`

Represents rule-configuration requests at the HTTP boundary.

### `routes/ruleEditor.ts`

Opens the moderator subreddit menu form, loads existing Redis rules, and saves
dynamic add/edit/remove changes. The form is the canonical rule configuration
surface; the legacy JSON setting exists only for one-time migration.

### `routes/settings.ts`

Validates the legacy JSON setting during the migration window.

### `routes/triggers.ts`

Receives Reddit lifecycle events and starts the corresponding application use case with the event’s post and subreddit identity.

## Ownership boundary

Presentation owns transport concerns: routes, request decoding, response encoding,
dynamic rule editing, settings validation, and event entrypoints. It does not define rule invariants, orchestrate the analysis workflow, or implement Reddit/storage/language capabilities.

[Previous: Infrastructure layer](infrastructure.md) · [Documentation index](README.md) · [Back to: Architecture overview](architecture.md)

[Back to the README](../README.md)
