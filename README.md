# PostItOnline

PostItOnline is a browser-based post-it board **used for online training purposes**. It mimics the behaviour of an offline, in-person session with post-its on a whiteboard: each participant writes notes privately, then sticks them on the shared board, groups similar ones, dot-votes, and agrees on action points.

PostItOnline is a **clone of the free [retrotool.io](https://retrotool.io/) online tool**. It reproduces the free-tier feature set (without templates) as a self-hosted, single-executable app that also runs fully offline on a local network (e.g. a training room).

## Docs
- [docs/RETROTOOL-ASSESSMENT.md](docs/RETROTOOL-ASSESSMENT.md): what retrotool.io actually does, observed directly
- [docs/PLAN.md](docs/PLAN.md): scope, milestones, tech stack
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): architecture diagram, data model, realtime protocol

## Tech stack
| Layer | Choice |
|---|---|
| Language | TypeScript (client and server) |
| Frontend | React 18 + Vite, HTML5 drag-and-drop |
| Realtime | WebSocket (`ws`): server-authoritative methods + live subscriptions |
| Backend | Node.js 22 LTS + Fastify |
| Storage | SQLite via built-in `node:sqlite` (no native addons) |
| Distribution | **One self-contained executable** per OS (Node.js Single Executable Applications) |
| Tests | Vitest, Playwright |

## Binaries
- Build: `node` 22 LTS, `pnpm`, `git`, `postject` (injects the app into the Node binary)
- Run: only the `postitonline` executable. No Node, database server or internet needed.

## Status
Planning.

## License
See [LICENSE](LICENSE). No retrotool.io code, branding or assets are used; only its behaviour is reproduced.
