# PostItBoard

PostItBoard is a browser-based post-it board **used for online training purposes**. It mimics the behaviour of an offline, in-person session with post-its on a whiteboard: each participant writes notes privately, then sticks them on the shared board, groups similar ones, dot-votes, and agrees on action points.

PostItBoard is a **clone of the free [retrotool.io](https://retrotool.io/) online tool**. It reproduces the free-tier feature set (without templates) as a self-hosted, single-executable app that also runs fully offline on a local network (e.g. a training room).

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
- Run: only the `postitboard` executable. No Node, database server or internet needed.

## Run it (training room or anywhere)
1. Download the executable for your OS from the latest CI build (`postitboard`, `postitboard.exe`).
2. Start it: `./postitboard` (options: `--port 3000`, `--host 0.0.0.0`, `--data ./postitboard.db`).
3. Open the printed address, click **Create a new board**, and share the link (Share button).
   Participants on the same network join with no login and get a funky name they can change.

Boards are saved in `postitboard.db` next to the executable. No internet connection is needed. When the environment variable `DATA_DIR` is set (SiteGround Node.js hosting sets it to a folder that survives redeploys), the file is `$DATA_DIR/postitboard.db` instead; `--data` overrides both.

## Develop
```bash
pnpm install
pnpm dev          # build client + server, run on http://localhost:3000
pnpm dev:client   # optional: Vite hot reload on :5173 (proxies to :3000)
pnpm test         # unit tests (Vitest)
pnpm build && pnpm sea   # single executable for this OS -> dist/postitboard
pnpm e2e          # browser tests (Playwright) against the executable
```

## Shipping a change
Work on a branch and open a pull request. CI (typecheck, unit tests, build, executable, Playwright on Linux) runs on Linux, macOS and Windows. `main` only accepts a pull request whose three builds are green and up to date with `main`; nobody can push to it directly. Pull requests are set to auto-merge, so a green PR merges by itself, and SiteGround deploys `main` to https://board.tamaslab.hu within seconds.

## Status
v1: the free retrotool.io feature set, without templates. v2 idea: a drawing board.

## License
See [LICENSE](LICENSE). No retrotool.io code, branding or assets are used; only its behaviour is reproduced.
