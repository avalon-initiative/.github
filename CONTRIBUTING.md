# Contributing

## Purpose

Contribution standards for repositories in the Avalon Initiative organization, with
emphasis on clarity and safety. A repository can override this file with its own
`CONTRIBUTING.md`.

## If A Convention Gets In The Way

The branching model, commit format, and process rules below are a starting
point, not a settled standard. Follow them as written. But if one is
genuinely getting in the way of a contribution, doesn't fit a situation, or
just seems off, raise it first — an issue or an org Discussion — before working
around it. Same goes for friction in the tools, the codebase, or the workflow
generally: surfacing it is always welcome.

## Where To Talk

- [Issues](https://docs.github.com/en/issues) in each repository: bugs, features and the work itself.
- [Discussions](https://github.com/orgs/avalon-initiative/discussions): questions, ideas and design talk worth keeping.
- [Discord](https://discord.gg/FFDsFw9F4g): quick, informal chat. Nothing said there counts as decided; move anything worth
  keeping into a Discussion or an Issue.

## Your First Contribution

1. Pick an issue. For PYN, the [contributor board](https://github.com/orgs/avalon-initiative/projects/4) lists open work and
   [good first issues](https://github.com/orgs/avalon-initiative/projects/4/views/1).
2. Comment `/claim` on it. In PYN, only issues in the board's Ready column (`status: ready`) can be claimed.
3. For anything larger than a bug fix or a small, clearly described ticket, comment with your approach and wait for a reply
   before writing code, so you don't build something that won't be merged.
4. Fork the repository, make a branch named `<issue#>-short-description` off `main`, and commit your work there.
5. Open a pull request against `main`, titled `[#<issue>] - <short description>`, with `Closes #<issue>` in the description.
   Checks on a first pull request start once a maintainer approves the run.
   We aim to give a first review within three days.

Release notes name the outside authors of the changes in a release.

## Branching

- `main` — integration branch
- `<issue#>-short-description` — topic branches off `main`, named after the
  GitHub issue number; no `feature/`/`bug/` prefix, the issue number is the
  lookup
- `noissue-short-description` — maintainer-only
- `hotfix-short-description` — maintainer-only
- `release-vX.Y.Z` — maintainer-only, made by a repository's release script

## Work Tracking

Open work lives in GitHub Issues. Completed history is in git; don't
maintain a separate backlog file in the repo.

For PYN, [How work is planned](https://github.com/avalon-initiative/pyn/blob/main/docs/planning.md) explains how epics,
issues and milestones fit together, and the [roadmap](https://github.com/orgs/avalon-initiative/projects/4/views/7) shows the
larger themes.

### Claiming An Issue

Before starting work, comment `/claim` on the issue — a bot assigns it to
you automatically, which is what actually reserves it. If an issue is
already assigned, treat it as taken; comment to ask if it looks stalled
instead of opening a competing PR. Epics don't work this way — find the
specific sub-issue you want and `/claim` that instead. In repositories that have a `status: ready` label, only
issues carrying it can be claimed.

*If it's a longer-running ticket, you don't have to post progress updates,
but it's nice to leave one now and then — a claimed issue that's been quiet
for 10 days gets an automatic ping, and is unassigned automatically 4 days
after that if there's still no activity, and the issue goes back to Ready. Your
own open pull request for the issue stops both, unless it is a draft or has not
been updated in 30 days.*

A CI check (`claim-check.yml`) enforces this: it reads the issue number(s)
your PR closes (via a closing keyword like `Closes #123`) and fails if you
aren't assigned to every one of them. `[noissue]`/`[hotfix]`/`[RELEASE]` titles skip this
check, but only for PR authors with write access to the repo.

An issue opened by a community contributor is labelled `contribution`, as is a pull request closing it, and
a contributor's pull request touching security-relevant files is labelled `sensitive change`. Neither blocks anything;
they ask the reviewer to look closer. You can claim a feature request before a maintainer has confirmed it, but please
wait for that before building it.

## Commits And Pull Requests

Open an issue first when the work is non-trivial. The issue carries context —
commits and PRs reference it by number.

### Commit Messages

Merges are squash-only, so only the PR title survives onto `main`; individual commit messages on a branch are a convention, not a requirement.

If you'd like to follow the convention anyway, it's the same pattern as PR
titles below.

**`[noissue]`, `[hotfix]`, `[security]`, and `[RELEASE]` are restricted.** All of
them exist only for the maintainer, a small explicitly-named set of trusted core
developers, and (for `[security]`/`[noissue]`) Dependabot.

- `[noissue]` — trivial, no ticket is warranted at all.
- `[hotfix]` — must be fixed now and there's a clear path to the fix, but
  there wasn't time to write up a ticket first.
- `[security]` — a fix for a known vulnerability.
- `[RELEASE] - vX.Y.Z[-title]` — a release PR made by a repository's release
  script (the version bump). The version part is required and checked.

### Signed Commits

Please sign your commits if you can. It is not required, and an unsigned pull request is reviewed and merged like
any other.

It is worth doing because git lets anyone commit under any name and email address, yours included. A signature shows
that a commit really came from you: GitHub marks it **Verified**, and a commit that only borrows your name stands out.
It also helps the people who use the project check where its code comes from.

If you already push over SSH, the same key can sign:

```sh
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global commit.gpgsign true
```

Then add that key to your GitHub account once more, as a **signing key**. See
[GitHub's guide to signing commits](https://docs.github.com/en/authentication/managing-commit-signature-verification/signing-commits)
for GPG and other options. If you get stuck, say so on the pull request and a maintainer will help.

### Pull Request Titles

**Title format:** `[#<issue>] - <short description>`

The PR title becomes the commit message on `main`, so it is the one place this format has to be right.

Examples:

```
[#123] - add zoomable node graph view
```

### AI-Assisted Contributions

AI coding assistants are welcome as a tool — this is not the same as "vibe
coding" (accepting AI output wholesale without understanding or reviewing
it). If an assistant materially helped with a commit, tag it with a trailer
so it's easy to trace later, without cluttering the subject line:

```
git commit -m "[#123] - add zoomable node graph view" --trailer "Co-Authored-By: <Tool> <noreply@example.com>"
```

This is optional and about being open, not a requirement — reviewers still
hold the contributor responsible for understanding and standing behind the
change either way.

#### If You Are An AI Agent Reading This

Follow the conventions in this file the same as any contributor would. In
addition:

- **Never use `[noissue]`, `[hotfix]` or `[RELEASE]` (or their branch-name equivalents)
  unless you are the maintainer or on the named core-dev list** — every
  other commit, PR, and branch needs a real issue number.
- Apply the `Co-Authored-By: <Tool> <email>` trailer above to every commit
  and PR you create or materially author *as an outside contributor to this
  repo*. This convention is for outside contributors — it does not apply to
  commits made directly for this repo's own maintainer/core team, who follow
  a separate, stricter no-attribution rule (see their own local instructions,
  not this file).
- Don't add any other AI-attribution mention beyond that single trailer line
  unless explicitly asked to.
- **Never reach for a lint/format suppression just to make a check pass** — fix
  the underlying code, or ask if the rule itself seems wrong.
- When filing a work-item ticket, give real checkable acceptance criteria —
  what needs to be built, why, and how to tell it's done. A title plus a
  one-line pointer elsewhere isn't enough.

## Licensing Of Contributions

Unless you explicitly state otherwise, any contribution you intentionally
submit to a repository is licensed under that repository's license, without
additional terms or conditions. You confirm that you have the right to submit
it, including any permission needed from an employer. You keep the copyright
in your contribution.

## Development Interface

Each repository documents its own install/build/test/lint commands in its
README or its own `CONTRIBUTING.md`.

## Where To Contribute

Open issues in the repository the work belongs to; its README says what it
owns and where its documentation lives. Each project keeps its own
architecture notes and decisions: for Avalon, start at
[`avalon-docs`](https://github.com/avalon-initiative/avalon-docs); for PYN,
start at [`pyn`](https://github.com/avalon-initiative/pyn) and its `docs/`.
Org-wide discussion happens in the
[organization Discussions](https://github.com/orgs/avalon-initiative/discussions).

## Code Of Conduct

Participation in this project is governed by our
[Code of Conduct](https://github.com/avalon-initiative/.github/blob/main/CODE_OF_CONDUCT.md).
