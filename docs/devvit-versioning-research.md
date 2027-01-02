# Devvit versioning and release automation

Devvit keeps the uploaded app version separate from the version in
`package.json`. `devvit upload` ignores `package.json`'s version, asks Reddit for
the latest uploaded version, and otherwise applies a patch bump. Use
`devvit upload --version <version>` when the uploaded version must match the
repository version; `--version` and `--bump` are mutually exclusive.

`devvit.json` has no app `version` property in the official
`config-file.v1.json` schema. Its `$schema` property identifies the config
schema; it is not a release version. The release version belongs in
`package.json` and in the Devvit CLI `--version` argument. Workflows live in
`.forgejo/workflows` and run on Codeberg's `codeberg-small` hosted runner. The
small runner provides 2 CPUs, 4 GB RAM, and a 5-minute runtime limit, which fits
the install, test, build, and upload jobs better than the tiny runner. Enable
Actions under the repository's **Settings -> Units -> Overview** before merging.
Codeberg's hosted runners are subject to its public-repository, free/libre
licensing, fair-use, and runtime-limit rules.

## Release process

1. Create a branch named `release/vX.Y.Z` and set both package files to `X.Y.Z`.
2. Open a pull request into `main`. `ci.yml` runs typecheck, lint, unit tests,
   and the build. Release branches also fail when the branch version differs
   from `package.json`.
3. Same-repository pull requests run `devvit whoami` as a read-only token
   preflight. Fork pull requests skip this secret-backed check.
4. After a release pull request merges, CI validates the version again and runs
   `npm run deploy -- --version X.Y.Z`, which uploads that exact version.
5. After a successful upload, CI adds a dated entry to `CHANGELOG.md` and
   commits it to `main`.

The CLI is pinned as the project's `devvit` devDependency so CI uses the same
binary as local development. The `DEVVIT_TOKEN` repository secret contains the
JSON token created by `devvit login`. The release job is triggered only by a
merged release-branch pull request, not by arbitrary pushes to `main`.

The workflow uses `devvit upload`, which creates an uploaded app version. It
does not run `devvit publish`, which is the separate App Directory review
submission flow.

## Codeberg secret setup

Run the login flow locally and copy the complete token JSON:

```bash
npx devvit login --copy-paste
cat ~/.devvit/token
```

In the Codeberg repository, open **Settings -> Actions -> Secrets -> New
secret**, set the name to `DEVVIT_TOKEN`, and paste the token as the value.
Never commit the token or print it in workflow logs.

Sources:

- [Devvit CLI](https://developers.reddit.com/docs/guides/tools/devvit_cli)
- [Devvit config schema](https://developers.reddit.com/schema/config-file.v1.json)
- [Devvit upload version behavior](https://developers.reddit.com/apps/ai-declaration/)
- [Devvit CI token example](https://developers.reddit.com/apps/trustsignal-rd)
- [Codeberg Actions](https://docs.codeberg.org/ci/actions/)
- [Codeberg hosted runner table](https://codeberg.org/actions/meta)
