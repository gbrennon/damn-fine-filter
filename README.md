# Damn Fine Filter

Damn Fine Filter is a Reddit Devvit moderator app for detecting suspicious posts with configurable regular expressions.

## Goal

Moderators often need to identify recurring spam, scam, harassment, or policy-violation patterns without maintaining a large Automoderator ruleset. Damn Fine Filter provides a focused workflow:

1. A moderator configures detection rules for a subreddit.
2. The app analyzes newly submitted and edited posts.
3. Each rule can inspect the title, body, or both fields.
4. Matching rules execute the moderator-selected actions, such as reporting, removing, locking, or flairing a post.
5. Moderators can manually analyze a post through the HTTP API.

The app is designed to help moderators triage suspect content. It does not replace moderator judgment, and rules should be tested carefully before enabling destructive actions.

## Configure rules

Moderators select **Configure Damn Fine Filter rules** from the subreddit menu and first choose the number of rules to define. The app then renders one native rule group per requested rule.

Each rule group includes:

- Identifier, display name, and expression or prediction text.
- Authored and target languages plus translation behavior.
- Title, body, or title-and-body post field.
- Enabled state and new/edited/manual triggers.
- A moderator-selected reaction: report, remove, lock, or flair, with reason/flair fields.

The current PR focuses on rendering the dynamic native form. Rule persistence and analyzer behavior remain unchanged.

## Runtime behavior

- Post-submit and post-update Devvit triggers analyze enabled rules automatically.
- Rules are stored per subreddit in Devvit Redis.
- The current language detector and translator are deterministic MVP stubs; translation integration is intentionally isolated behind application ports.
- All external Reddit and Redis access lives in infrastructure adapters.

## Architecture

The source tree is organized by semantic ownership. The dependency direction points inward toward the domain model:

```mermaid
flowchart LR
  presentation[Presentation<br/>external entrypoints] --> application[Application<br/>use cases and ports]
  application --> domain[Domain<br/>problem-space concepts]
  infrastructure[Infrastructure<br/>platform adapters] --> application
  presentation --> infrastructure
```

### Domain layer — problem-space meaning

`src/domain/` defines the concepts and rules that make sense without Reddit, Devvit, HTTP, Redis, or a concrete language provider.

- `errors/` — domain failures that explain why a rule or operation is invalid.
- `posts/` — the content and identity of a post being evaluated.
- `rules/` — detection policy: rule identity, activation, triggers, expressions, language policy, and inspected post fields.
- `matches/` — the result of evaluating a rule and the moderator reaction associated with a match.

The domain layer owns invariants and matching semantics. It is the vocabulary of the product, not a storage or transport format.

### Application layer — use-case coordination

`src/application/` coordinates domain concepts to fulfill application-level requests.

- `ports/` — the capabilities the use cases require from the outside world, such as reading posts and rules, detecting or translating language, and executing moderator reactions.
- `dtos/` — stable input and output shapes for application requests and responses.
- `services/` — use-case workflows that read through ports, evaluate domain rules, and coordinate resulting actions.
- `testing/` — explicit port implementations used to exercise application behavior without external services.

The application layer decides **what** work must happen and in what order. It does not decide **how** Reddit, persistence, or language services provide those capabilities.

### Infrastructure layer — outside-world capabilities

`src/infrastructure/` gives the application ports concrete capabilities for this deployment.

- `reddit/` — reads Reddit posts and performs moderator reactions through Devvit.
- `storage/` — persists and reconstructs configured rules using the app's storage service.
- `language/` — supplies language detection and translation adapters.

Infrastructure is where platform APIs, persistence mechanisms, and provider-specific behavior are translated into the application ports.

### Presentation layer — user and platform entrypoints

`src/presentation/` exposes the application to users and platform events.

- `DamnFineFilterPresentation.ts` — composes the HTTP surface and connects entrypoints to application and infrastructure collaborators.
- `routes/analyze.ts` — accepts a direct analysis request.
- `routes/forms.ts` — presents moderator rule-configuration input.
- `routes/menu.ts` — exposes moderator menu actions.
- `routes/rules.ts` — exposes rule-configuration requests.
- `routes/triggers.ts` — receives Reddit lifecycle events and starts the corresponding use case.

Presentation translates external requests into application inputs and translates application outcomes back into platform responses. It is the delivery boundary, not the owner of rule meaning.

`src/index.ts` is the process entrypoint; it starts the presentation layer.

## Visual identity

Damn Fine Filter uses a Black Lodge-inspired visual identity: a dominant `#FF0000` field with high-contrast black chevrons and warm cream accents. The geometric pattern references the zigzag floor motif without reproducing characters, logos, or text.

Brand assets are in `assets/brand/`:

- `damn-fine-filter-icon-512.png` — 512×512 community icon master.
- `damn-fine-filter-banner-desktop-1072x128.png` — Reddit desktop banner size.
- `damn-fine-filter-banner-mobile-1080x128.png` — Reddit mobile banner size.
- Matching SVG source files are included for future resizing and edits.

Use the PNG files when uploading to Reddit. Keep the icon centered because Reddit may display it as a circle, and keep important banner pattern details away from the edges because banners are cropped differently across clients.

Palette:

| Token | Value | Usage |
| --- | --- | --- |
| Lodge red | `#FF0000` | Primary background |
| Pattern black | `#111111` | Main geometric pattern |
| Warm cream | `#F3E9D2` | Pattern highlights |

## Development

```bash
npm install
npm run test:unit
npm run test:types
npm run lint
npm run build
```

The Devvit app slug is `damn-fine-filter`.
