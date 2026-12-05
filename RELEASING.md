# Releasing

## How a release happens

1. Bump `version` in `package.json` (semver: a new feature is a minor version).
   A prerelease version (for example `2.2.0-beta.0`) is published under the
   `next` dist-tag, any other version under `latest`.
2. Add an entry for that version at the top of `CHANGELOG.md`.
3. Merge to `main`.

Then, without anything else to do by hand:

- CI on the source repository runs the tests (`pnpm build`, `pnpm test`), pushes
  `main` to the public GitHub repository `bapp-open/sdk-js` (never forced) and,
  if the tag `v<version>` does not exist there yet, creates it on that commit.
- On GitHub, the workflow `.github/workflows/publish.yml` runs on every push to
  `main`. If that exact version is not on npm yet, it builds, tests and runs
  `npm publish` with npm trusted publishing (no token); npm adds the provenance
  statement. If the version is already on npm, the workflow ends without
  publishing.

A merge that does not change `version` is mirrored to GitHub but publishes nothing.
The workflow can also be started by hand (Actions -> Publish to npm -> Run workflow),
for example to retry a failed publish.

## One-time setup

On the source repository (CI/CD variables):

- `GITHUB_SSH_PRIVATE_KEY_B64`: the base64 of an SSH private key that may push to
  `git@github.com:bapp-open/sdk-js.git` (for example a deploy key with write
  access on that repository), on a single line so that it can be masked:
  `base64 -w0 key` on Linux, `base64 -i key | tr -d '\n'` on macOS. Mark it
  masked and protected, and protect `main`. Without it the mirror job stops with
  an error that names this variable.

On npmjs.com (package `@bapp/auto-api-client`):

- Settings -> Trusted publishing -> GitHub Actions, with organization `bapp-open`,
  repository `sdk-js`, workflow filename `publish.yml` (no environment).
- A newly added trusted publisher must complete its first publish within 2 days,
  or it expires and has to be added again. So add it shortly before merging the
  first release, or after the merge and then re-run the workflow by hand.
- Trusted publishing works only on GitHub-hosted runners, with npm CLI 11.5.1 or
  newer and Node 22.14.0 or newer; the workflow takes care of both.
- `repository.url` in `package.json` must stay
  `git+https://github.com/bapp-open/sdk-js.git`, or npm refuses the publish.

## When something fails

- The mirror job pushes `main` without force. If it is rejected because GitHub's
  `main` has commits the source repository does not have, nothing is published
  until the two match again: bring those commits into the source repository and
  merge to `main` again. A pipeline for an older commit
  that GitHub already contains pushes nothing and succeeds.
- If `npm publish` fails with E404, E401 or ENEEDAUTH, the trusted publisher on
  npmjs.com is missing, expired or does not match (`bapp-open`, `sdk-js`,
  `publish.yml`). Fix it, then re-run the workflow.
