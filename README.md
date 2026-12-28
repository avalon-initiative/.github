# .github

Org-wide defaults for every repository under `avalon-initiative`.

The initiative supports open-source software broadly. PYN, Avalon
Protocol and other projects live here, independent of each other. The defaults
below apply to all of them.

## What lives here

- `profile/README.md` — the org's public profile page.
- Repository labels are managed natively via org Settings → Repository →
  General → Repository labels, not by a file in this repo.
- `.github/workflows/*.yml` — reusable (`workflow_call`) workflows that other
  repos call into rather than reimplementing:
  - `claim-issue.yml` — comment `/claim` on an unassigned issue to self-assign it (where the repo has a
    `status: ready` label, only issues carrying it).
  - `claim-check.yml` — PR check: the author must be assigned every issue the PR closes.
  - `stale-claim-check.yml` — pings quiet claims and unassigns them after a grace period (not while the assignee
    has a non-draft pull request for the issue, updated in the last 30 days), and moves the project cards to In Progress, Ready or Backlog to match (needs `PROJECT_TOKEN`).
  - `pr-format-lint.yml` — PR title/commit format check.
  - `welcome.yml` — first-issue / first-PR greeting.
  - `add-to-project.yml` — adds newly opened issues to the organization roadmap
    project (needs the organization secret `PROJECT_TOKEN`; skips with a notice
    when it is not set).
  - `announce-release.yml` — posts a published release to the Discord releases channel. Called as the last job of a
    release workflow, in public repos only (needs the repository secret `DISCORD_RELEASE_WEBHOOK`; skips with a notice
    when it is not set). The repository variable `DISCORD_RELEASE_ROLE` names a role ID to mention.
  - `dependabot-security-title.yml` — retitles security-driven Dependabot PRs.
  - `stale.yml` — marks inactive issues/PRs `stale` and closes them after a
    grace period, exempting `status: blocked` and `decision`.
- `.github/workflows/thank-contributors.yml` — run by hand after a release cycle to thank contributors on Discord
  ([docs/thank-contributors.md](docs/thank-contributors.md)).
- `examples/caller-workflows/` — copy-paste starting points for wiring the
  reusable workflows above into an individual repo's `.github/workflows/`.
- `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `SUPPORT.md`,
  `.github/ISSUE_TEMPLATE/`, `.github/PULL_REQUEST_TEMPLATE.md` — community
  health files, inherited by every repo in the org that doesn't define its own.
  Repos should normally not carry copies.

## Adding a new repo

1. Copy the files from `examples/caller-workflows/` into the new repo's
   `.github/workflows/`.
   The `add-to-project.yml` caller needs the organization secret `PROJECT_TOKEN`
   (the project allows only one native auto-add workflow, which is set to
   `avalon-protocol`).
   Copy the `announce` job of `announce-release.yml` into the repo's release workflow, not the file itself.
2. Add the per-repo files GitHub does not inherit: `LICENSE` (Apache-2.0),
   `.github/CODEOWNERS`, `.github/dependabot.yml`.
3. Override an inherited community file only when the repo genuinely needs its
   own version.

Reusable workflows are pinned to `@main`, so a change here applies to every
repo that calls them.

## Branch ruleset

`rulesets/default-protections.json` is the standard default-branch ruleset.
Rulesets need a public repo (or a paid plan), so apply it once a repo qualifies:

```bash
gh api -X POST repos/avalon-initiative/<repo>/rulesets --input rulesets/default-protections.json
```

Turn Actions on first: the required checks come from the caller workflows,
and their reported names are `call / title-lint` and `call / claim`.
