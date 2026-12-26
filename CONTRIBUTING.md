# Contributing

## Setup

```bash
npm install
```

## Before sending a PR

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run check:package
```

CI runs all of these on every push and PR, and also tests against
OpenTelemetry JS SDK 2.x, so keep them green locally first.

## Adding a new attribute

1. Add the attribute key to `src/semconv.ts`, copied from
   `@opentelemetry/semantic-conventions`.
2. Map the Railway env var to it in `ENV_ATTRIBUTES` (or a standalone `if` in
   `detect`, for attributes with a fixed value) in `src/detector.ts`.
3. Update the tests in `test/detector.test.ts`.
4. Add a row to the attributes table in `README.md`.
5. Add an entry under `## [Unreleased]` in `CHANGELOG.md`.

## Releasing

1. Move the `## [Unreleased]` entries in `CHANGELOG.md` under a new version
   heading, set the same `version` in `package.json`, and run `npm install` to
   update the lockfile.
2. Commit, tag, and publish:

```bash
git commit -am "chore: release v<version>"
git tag v<version>
git push origin main --tags
npm publish
```
