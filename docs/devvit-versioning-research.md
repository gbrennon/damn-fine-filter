# Devvit versioning and release automation

Devvit keeps the uploaded app version separate from the version in
`package.json`. `devvit upload` ignores `package.json`'s version, asks Reddit for
the latest uploaded version, and otherwise applies a patch bump. Use
`devvit upload --version <version>` when the uploaded version must match the
repository version; `--version` and `--bump` are mutually exclusive.

This repository therefore uses a manually triggered GitHub Actions workflow to:

1. bump `package.json` and `package-lock.json` with `npm version`;
2. upload the exact resulting version with `npm run deploy -- --version`;
3. commit the package files back to `main` only after the upload succeeds.

The CLI is pinned as the project's `devvit` devDependency so CI uses the same
binary as local development. The workflow is manual rather than `push`-triggered
so its commit cannot trigger itself repeatedly. It serializes releases and
requires the `DEVVIT_TOKEN` repository secret, containing the token created by
`devvit login`.

Sources:

- [Devvit CLI](https://developers.reddit.com/docs/guides/tools/devvit_cli)
- [Devvit upload version behavior](https://developers.reddit.com/apps/ai-declaration/)
- [Devvit CI token example](https://developers.reddit.com/apps/trustsignal-rd)
