# Damn Fine Filter

Damn Fine Filter is an open-source Reddit Devvit moderator app for detecting suspicious posts and coordinating moderator reactions. Its code is organized by responsibility: product meaning, application workflows, outside-world capabilities, and external entrypoints are documented separately.

## Read the architecture

Read these documents in order:

1. [Documentation index](docs/README.md) — the ordered architecture reading path.
2. [Architecture overview](docs/architecture.md) — dependency direction and layer boundaries.
3. [Domain layer](docs/domain.md) — rules, posts, matches, reactions, and domain errors.
4. [Application layer](docs/application.md) — use cases, ports, DTOs, and test collaborators.
5. [Infrastructure layer](docs/infrastructure.md) — Reddit, storage, and language capabilities.
6. [Presentation layer](docs/presentation.md) — routes, events, dynamic rule editing, and composition.

These documents describe what each module represents. They are intentionally independent of a particular UI or transport implementation.

## Development

```bash
npm install
npm run test:unit
npm run test:types
npm run lint
npm run build
```

The Devvit app slug is `damn-fine-filter`.

## License

Released under the [BSD-3-Clause License](LICENSE).
