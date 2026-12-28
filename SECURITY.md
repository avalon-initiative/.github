# Security Policy

## Supported Versions

Security fixes go to released versions as follows. Each repository, and each
extension in `pyn-extensions`, has its own releases.

| Stage | Versions that get security fixes |
| --- | --- |
| Before 1.0 | The newest release only; upgrade to get a fix. |
| From 1.0 | The newest minor release and the one before it. |

There is no long-term support release. Where a repository has no release yet,
fixes go to `main`.

## Reporting a Vulnerability

Please **do not** open a public issue, pull request or discussion for a security
vulnerability.

Report it privately, in either of these ways:

- On GitHub, open the affected repository's **Security** tab and choose
  **Report a vulnerability**, where that button is offered.
- Email **security@pynlab.cloud**. Use this if there is no button, or if you are
  unsure which repository is affected.

Include:

- A description of the vulnerability and its potential impact.
- Steps to reproduce (proof-of-concept code or commands are helpful).
- The version or commit and the deployment configuration you tested against.

## Response Times

We aim to acknowledge a report within 5 business days, and to tell you what we
found and what happens next within 14 days. There is a single maintainer, so at
times a reply may take up to 14 days and reproducing the problem up to 28 days.

## Disclosure

We agree the timing with you. Please keep the details private until a fixed
release is out and the agreed date has passed. We then publish a security
advisory on the affected repository, the release notes name the fix, and you are
credited unless you'd rather not be.

## Safe Harbour

We will not take or support legal action against you for security research done
in good faith under this policy. Test against a server you run yourself or one
you have written permission to test, use only your own accounts and data, do not
disrupt a service, read, change or keep no more of other people's data than is
needed to show the problem, and give us a chance to fix it before you publish.
Research that breaks these rules, or is used to harm, extort or profit at others'
expense, is not covered. This cannot bind third parties or cover their systems.

## Scope

A vulnerability in any repository of this organization is in scope.

**PYN** (`pyn`, `pyn-web`, `pyn-common-ui`, `pyn-extensions`, `pyn-docs`), for
example:

- Getting past authentication, repository roles, or the scope of a token.
- Publishing a change that a lock or the repository's path policy should refuse,
  or taking or releasing someone else's lock without permission.
- Reading a repository, or anything about it, without access.
- Content from a repository or a server that runs code, or writes outside the
  workspace, on a user's machine.
- Script injection or request forgery in the web app or documentation site.

**Avalon**: anything that could let one identity or game act with another's
authority, forge an attestation, or expose data a user hasn't granted.
