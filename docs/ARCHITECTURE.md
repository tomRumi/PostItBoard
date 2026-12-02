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

  DB[("SQLite file<br/>retros, columns, cards,<br/>votes, action points")]

  UI -- "HTTP: create/join retro, export" --> Static
  Store <-- "WebSocket: method calls + live updates" --> WS
  Rules <--> DB
  Timer <--> DB
  Export --> DB
```

## Realtime protocol (mirrors retrotool's DDP pattern)
- Client → server: `{"t":"call","id":1,"m":"createCard","args":{...}}` → `{"t":"result","id":1}`
- Client → server: `{"t":"sub","retroId":"..."}`; server pushes `added` / `changed` / `removed` per table.
- Private cards are only sent to their author; hidden votes only to the voter until voting is revealed.

## Data model (SQLite)
- `retro(id /* nanoid(21), used in URL */, name, hidden_voting, presentation_mode, require_names, readiness_asked, locked, moderation_owner_only, show_authors, authors_always_visible, authors_always_expanded, max_votes_retro, max_votes_column, max_votes_card, timer_running, timer_seconds, timer_started_at, created_at)`
- `participant(id, retro_id, user_id, name /* adjective+animal, renamable */, is_anonymous, card_color, ready, is_manager, last_seen)`
- `column(id, retro_id, name, description, position, sort_by_votes)`
- `card(id, retro_id, column_id, author_id, text, color /* teal|green|yellow|orange|red|violet|blue */, is_private, published_at, position, group_id, type)`
- `vote(card_id, user_id, count)`
- `action_point(id, retro_id, content, assignee, due_date, completed, position)`

## Deployment
- Training room / offline: run `postitonline` on one laptop; participants open `http://<laptop-ip>:3000`.
- Hosted: run the same executable on a server behind a TLS reverse proxy.
