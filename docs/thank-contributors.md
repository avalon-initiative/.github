# Thanking contributors

The **Thank contributors** workflow (Actions tab of this repository) posts one Discord message for a release cycle. It
covers `pyn`, `pyn-web`, `pyn-common-ui`, `pyn-extensions` and `pyn-docs`, never a private repository.

## Run it

1. After every release of the cycle is tagged, in all the repositories, and announced, run the workflow with `post` off.
2. Read the message and the ranges in the job summary.
3. Run it again with the same inputs and `post` on. Each posting run posts again, so post once.

Posting needs Actions turned on for this repository and the secret `DISCORD_RELEASE_WEBHOOK` set on it.

## What is included

- A cycle starts at `since`. Left empty, that is the last successful run that posted without `ranges`, so a release
  that trails PYN's is not counted again. Before any such run, it is the previous PYN version (a hotfix is not a version
  of its own). A date means the start of that day (UTC).
- A release tagged after a post, on a commit older than the post, is not picked up; name it in `ranges`.
- For each line of release tags (`v*`, or `<extension>-v*` in `pyn-extensions`) with a release after `since`, the range
  runs from its last release before then to its newest. A first release starts at the repository's previous release of
  any line. Lines with no new release are skipped.
- In `pyn-extensions`, a pull request counts for an extension when it changes that extension's directory or `shared/`.
  A `shared/`-only change that was already out before the cycle is not counted again.
- `ranges` replaces the range of the lines it names: `family=base..head`, where a family is a repository name or an
  extension (`vscode`, `godot`, `unreal`, `unity`, `blender`). Any tag, branch or commit works.
- Someone whose first merged pull request in a repository is in the range is welcomed there; everyone else in range is
  thanked. Bots and maintainers are left out. Only pull request authors are counted, not co-authors.

## Locally

```bash
node scripts/test-thank-contributors.mjs
GITHUB_TOKEN=$(gh auth token) SINCE=2026-12-13 node scripts/thank-contributors.mjs
```
