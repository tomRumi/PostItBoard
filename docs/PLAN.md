# PostItOnline: Project plan

## Goal
Reproduce retrotool.io's free feature set, **except templates**, as a self-hosted single executable for online training sessions that mimic in-person post-it and whiteboard work. Behaviour reference: [RETROTOOL-ASSESSMENT.md](RETROTOOL-ASSESSMENT.md).

## Scope
In:
- Blank board, joined by a unique URL with no login.
- Auto-generated adjective + animal names that users can rename.
- 7 sticky colours, a default colour per user, emoji.
- Columns: add, rename, describe, reorder, delete; sort by Manual / Votes / Author / Color; single-column view.
- Private Section per user and column; publish one card or "Publish all".
- Grouping (stack, merge, ungroup), delete with undo.
- Dot voting, secret voting, limits per retro / column / card, remove all votes.
- Show card authors (toggle, always visible, full names).
- Action points: assignee, due date, complete, reorder, sort.
- Timer: default 5:00, type `m:ss`, start / pause / reset, sound.
- Facilitation: claim retro, disable moderation for others, ask for readiness, presentation view, lock (read-only), remove retro.
- Export: Simple Markdown and Confluence formats with the 6 toggles, copy or save as file.

Out: templates, accounts/login, and all of retrotool's paid features (images, backgrounds, required names, private/encrypted retros, teams).

## v2
- Drawing board: a free-form whiteboard canvas next to the columns (pen, shapes, text, eraser), synced live.

## Milestones
| # | Milestone | Deliverable |
|---|---|---|
| M0 | Repo setup | pnpm monorepo (`client`, `server`, `shared`), lint, GitHub Actions CI |
| M1 | Board + join | Blank retro, unique URL, funky names + rename, participants list, columns CRUD + reorder |
| M2 | Stickies | Private/Public sections, publish, 7 colours, emoji, drag between columns, delete + undo |
| M3 | Realtime | WebSocket subscriptions per retro, presence heartbeat |
| M4 | Grouping + voting | Stack/merge/ungroup, dot + secret voting, limits, column sorting |
| M5 | Facilitation | Timer, action points, author display options, readiness, claim, moderation, presentation, lock, remove |
| M6 | Export | Simple Markdown + Confluence with all 6 options |
| M7 | Single executable | Node SEA build for Windows, macOS, Linux; LAN/offline guide |
| M8 | Hardening | Playwright E2E, load test (target ~30 participants per retro), accessibility pass |

## Tech stack
- **Language:** TypeScript 5.x everywhere; shared types in `shared/`.
- **Frontend:** React 18 + Vite (retrotool also uses React), native HTML5 drag-and-drop (as retrotool does).
- **Realtime:** plain WebSocket (`ws`). Server-side "methods" (createCard, vote, setTimer…) plus live subscriptions per retro, the same pattern as retrotool's Meteor/DDP but without Meteor, MongoDB or Redis.
- **Backend:** Node.js 22 LTS + Fastify. It serves the client from inside the executable.
- **Storage:** SQLite via built-in `node:sqlite`. One `.db` file next to the executable.
- **IDs:** `nanoid` (21 chars, like retrotool's retro URLs).
- **Distribution:** one executable per OS via Node.js Single Executable Applications (SEA) + `postject`. No Docker.
- **Testing/CI:** Vitest, Playwright, GitHub Actions (builds the 3 executables).

## Binaries
- Build: `node` 22 LTS, `pnpm`, `git`, `postject`.
- Run: `postitonline` / `postitonline.exe` only.

## Risks
- `node:sqlite` is still experimental in Node 22. Fallback: `sql.js` (WASM).
- Code signing the executable on macOS/Windows training laptops.
- Legal: behaviour only; no retrotool code, branding or assets.
