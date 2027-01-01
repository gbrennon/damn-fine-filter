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

Use the **Configure Damn Fine Filter rules** subreddit menu item and paste a JSON array. Example:

```json
[
  {
    "identity": {
      "identifier": "suspect-link",
      "displayName": "Suspect link phrase"
    },
    "activation": {
      "isEnabled": true,
      "enabledTriggers": ["new", "edited"]
    },
    "expression": {
      "expressionText": "buy now|limited offer",
      "authoredLanguage": "en",
      "targetLanguage": "en",
      "shouldTranslateWhenLanguageDiffers": false
    },
    "postField": "title-and-body",
    "matchActions": [
      {
        "type": "report",
        "config": { "reason": "Possible spam" }
      },
      {
        "type": "remove",
        "config": { "reason": "Possible spam" }
      }
    ]
  }
]
```

Supported triggers are `new`, `edited`, and `manual`. Supported post fields are `title`, `body`, and `title-and-body`. Actions are `report`, `remove`, `lock`, and `flair`.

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

## Development

```bash
npm install
npm run test:unit
npm run test:types
npm run lint
npm run build
```

The Devvit app slug is `damn-fine-filter`.
