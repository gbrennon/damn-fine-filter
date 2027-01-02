# Architecture

Damn Fine Filter separates product meaning from use-case coordination, platform access, and external entrypoints. Each layer has one responsibility and depends inward toward the domain model.

```mermaid
flowchart LR
  presentation[Presentation<br/>external entrypoints] --> application[Application<br/>use cases and ports]
  application --> domain[Domain<br/>problem-space concepts]
  infrastructure[Infrastructure<br/>platform adapters] --> application
  presentation --> infrastructure
```

## Layer map

1. [Domain layer](domain.md) — the language of rules, posts, matches, and domain failures.
2. [Application layer](application.md) — workflows, ports, data transfer shapes, and isolated test collaborators.
3. [Infrastructure layer](infrastructure.md) — Reddit, persistence, language, and other outside-world capabilities.
4. [Presentation layer](presentation.md) — HTTP, Devvit events, dynamic rule editing, and composition boundaries.

## Dependency rule

- The domain layer defines product meaning without platform dependencies.
- The application layer coordinates domain behavior through ports.
- Infrastructure implements the capabilities described by application ports.
- Presentation translates external requests into application inputs and wires concrete infrastructure adapters into the application.

A module belongs in the layer that owns its meaning, not the layer that happens to call it. A rule remains a domain concept even when a form edits it; a Reddit API client remains infrastructure even when a presentation route invokes it.

[Documentation index](README.md) · [Next: Domain layer](domain.md)

[Back to the README](../README.md)
