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

Moderators can choose **Configure Damn Fine Filter rules** from the subreddit menu. The app opens a custom post editor where they can:

- Add or remove rules.
- Configure identifiers, expressions, languages, post fields, enabled triggers, and enabled state.
- Add or remove report, remove, lock, and flair actions.
- Save the complete rule set to the current subreddit.

The editor intentionally keeps the first release dynamic and simple: rules and actions are edited in the custom post, while the server persists the complete `StoredRule[]` array in Redis. Access is restricted to subreddit moderators, and each request is scoped to the current subreddit context.

## Runtime behavior

- Post-submit and post-update Devvit triggers analyze enabled rules automatically.
- Rules are stored per subreddit in Devvit Redis.
- The current language detector and translator are deterministic MVP stubs; translation integration is intentionally isolated behind application ports.
- All external Reddit and Redis access lives in infrastructure adapters.

## Architecture

The code is organized as:

- `src/domain`: validated rule concepts and matching behavior.
- `src/application`: use cases, DTOs, and inbound/outbound ports.
- `src/infrastructure`: Devvit Reddit, Redis, language, and action adapters.
- `src/presentation`: Hono routes and Devvit endpoint composition.

`src/index.ts` is only the application entrypoint; it delegates HTTP setup to `DamnFineFilterPresentation`.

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
