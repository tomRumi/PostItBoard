# PostItOnline: Architecture

```mermaid
flowchart LR
  subgraph Browsers["Browsers (facilitator + participants)"]
    UI["React UI (Vite build)<br/>columns, private/public sections,<br/>cards, groups, votes, timer,<br/>action points, export"]
    Store["Client store<br/>(live copy of the retro)"]
    UI <--> Store
  end

  subgraph Exe["postitonline executable (Node.js 22 SEA)"]
    Static["Fastify<br/>embedded client assets + REST"]
    WS["WebSocket hub<br/>subscriptions per retro"]
    Methods["Method handlers<br/>createCard, publish, group,<br/>vote, setTimer, actionPoint…"]
    Rules["Rules<br/>vote limits, hidden voting,<br/>moderation, lock, readiness"]
    Timer["Timer service"]
    Export["Markdown export<br/>(simple / Confluence)"]
    WS --> Methods --> Rules
    Methods --> Timer
    Static --> Export
  end

  DB[("SQLite file<br/>one JSON document per board")]

  UI -- "HTTP: create/join retro, export" --> Static
  Store <-- "WebSocket: method calls + live updates" --> WS
  Rules <--> DB
  Timer <--> DB
  Export --> DB
```

## Realtime protocol (mirrors retrotool's DDP pattern, simplified)
- Client → server: `{"t":"join","retroId","userId"}` once, then `{"t":"call","id":1,"m":"createCard","a":{...}}`.
- Server → client: `{"t":"result","id":1,"ok":true}` or `ok:false` with an error message.
- After every change the server pushes `{"t":"state","retro":{...}}`, the whole board as that user may see it:
  private cards only reach their author; with secret voting, only your own votes are sent and totals are hidden.
- `userId` is a random id kept in the browser's localStorage, so a refresh keeps your name and private cards.

## Data model
Each board is one JSON document in SQLite (`retro(id, data, updated_at)`), written 300 ms after the last change.
Types are in [`shared/types.ts`](../shared/types.ts):
- `Retro`: name, createdAt, hiddenVoting, voteLimits {perRetro, perColumn, perCard}, cardCreators {show, alwaysVisible, alwaysExpanded}, managers, moderationManagersOnly, readinessAsked, readyUsers, locked, timer, participants, columns, cards, actionPoints, actionPointSort.
- `Participant`: name (adjective + animal, renamable), default colour, online.
- `Column`: name, description, position, sort (manual | votes | author | color).
- `Card`: type (card | group), columnId, author, text (≤140 chars), colour (teal | green | yellow | orange | red | violet | blue), isPrivate, position, userVotes; a group holds `children` and carries the votes.
- `ActionPoint`: content, assignee, dueDate, completed, position.

## Code layout
- `server/`: Fastify + WebSocket hub (`index.ts`), board rules (`retro.ts`), SQLite store (`store.ts`), embedded client files (`assets.ts`).
- `client/`: React UI (board, columns, cards, panels, dialogs).
- `shared/`: types, export (Markdown/Confluence), sorting, funky names.
- `scripts/build-sea.mjs`: packs server + client into one executable.

## Deployment
- Training room / offline: run `postitonline` on one laptop; participants open `http://<laptop-ip>:3000`.
- Hosted: run the same executable on a server behind a TLS reverse proxy.
