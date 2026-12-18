# Avalon Initiative

The Avalon Initiative is a home for open-source software: we build useful,
well-made tools and publish them for everyone. Our main priority right now is
**PYN**, and it is where development time goes.

## PYN: our main priority

**Version control, evolved.** PYN works like git day to day, and adds locks for
the files git cannot merge: art, scenes, models, binaries. Share what can be
merged, lock what can't, in one repository for code and art. It is in alpha,
usable today, and you can host it yourself.

*Merge freely. Lock deliberately.*

Start with the [documentation](https://docs.pynlab.cloud) or the
[pyn repository](https://github.com/avalon-initiative/pyn).

### PYN repositories

| Repository | What it is |
|---|---|
| [pyn](https://github.com/avalon-initiative/pyn) | Version control that merges what can be merged and locks what shouldn't be: git-style collaboration with Perforce-style exclusive checkout. |
| [pyn-web](https://github.com/avalon-initiative/pyn-web) | Web UI for PYN: browse repositories, files and exclusive locks. |
| [pyn-common-ui](https://github.com/avalon-initiative/pyn-common-ui) | The shared Vue 3 component library the PYN web app is built on. |
| [pyn-extensions](https://github.com/avalon-initiative/pyn-extensions) | Editor, engine and content-tool integrations for PYN (VS Code, Godot, Unreal, Unity, Blender), each released on its own cycle. |
| [pyn-docs](https://github.com/avalon-initiative/pyn-docs) | The PYN documentation site: guides, concepts and references, built from each PYN repository's docs and versioned per product. |

## Avalon Protocol

> [!NOTE]
> The initiative has one developer, who cannot build PYN and Avalon Protocol at
> the same time. Avalon is on hold while PYN comes first. Its code stays open
> and available here.

The internet was built to connect people, and has since split into walled
gardens: a separate login, friends list, and history for every app and game.
Avalon Protocol is a step toward bringing that connection back together: an
open, self-hostable identity and social layer where who you are and who you
know belong to you and travel with you, across every game, app, and service
that opts in, without any of them surrendering control of their own world.

### Avalon repositories

| Repository | What it is |
|---|---|
| [avalon-protocol](https://github.com/avalon-initiative/avalon-protocol) | The protocol, the reference server, and conformance vectors. |
| [avalon-sdks](https://github.com/avalon-initiative/avalon-sdks) | Client SDKs for Rust, C#, and TypeScript. |
| [avalon-hub](https://github.com/avalon-initiative/avalon-hub) | The Hub web app and the desktop and mobile app. |
| [avalon-common-ui](https://github.com/avalon-initiative/avalon-common-ui) | The shared component library the Hub is built on. |
| [avalon-bot](https://github.com/avalon-initiative/avalon-bot) | The Discord bot that turns a message into a GitHub issue. |
| [avalon-topology-visualizer](https://github.com/avalon-initiative/avalon-topology-visualizer) | A developer tool that maps the live network of nodes and how they connect. |
| [avalon-ledger-explorer](https://github.com/avalon-initiative/avalon-ledger-explorer) | An independent explorer that verifies tree heads and cosignatures in the browser without trusting the node. |
| [avalon-docs](https://github.com/avalon-initiative/avalon-docs) | The canonical documentation for the Avalon ecosystem: start here to learn Avalon. |

Questions and ideas are welcome in the [community Discord](https://discord.gg/FFDsFw9F4g).
