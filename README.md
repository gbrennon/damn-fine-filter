# Post Warden

Post Warden detects configurable regex matches in Reddit posts and executes moderator actions.

Moderators use the **Configure Post Warden rules** subreddit menu item. Paste a JSON array such as:

```json
[
  {
    "identity": { "identifier": "spam", "displayName": "Spam phrase" },
    "activation": { "isEnabled": true, "enabledTriggers": ["new", "edited"] },
    "expression": {
      "expressionText": "buy now",
      "authoredLanguage": "en",
      "targetLanguage": "en",
      "shouldTranslateWhenLanguageDiffers": false
    },
    "postField": "title-and-body",
    "matchActions": [
      { "type": "report", "config": { "reason": "Suspected spam" } },
      { "type": "remove", "config": { "reason": "Suspected spam" } }
    ]
  }
]
```

Post submit and edit triggers analyze enabled rules. Manual analysis is available through `POST /api/analyze` with `postId`, `subredditName`, and an optional `trigger`.
