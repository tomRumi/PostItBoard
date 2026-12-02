# retrotool.io assessment (observed 2026-12-02)

Method: opened https://retrotool.io, https://retrotool.io/features and a free "playroom" board in a browser. Inspected network requests and the running client (Meteor collections, subscriptions, method names, document shapes). The REA reverse-engineering toolkit (local `Code/REA`) is available for deeper analysis if needed.

## Observed tech stack
- Board app: **Meteor 2.9.0** (`Meteor.release`), **React** UI (`react-meteor-data`, React fiber on DOM), **TypeScript**.
- Realtime: Meteor **DDP over WebSocket**; data held client-side in Minimongo.
- Server data: MongoDB with `megawebmaster:redis-oplog` (Redis) for live updates.
- Marketing site: Remix build (`/build/entry.client-*.js`, `/build/routes/index-*.js`).
- Drag and drop: native HTML5 `draggable`.
- Other packages seen: accounts-password, accounts-google, ddp-rate-limiter, synced-cron, browser-policy.

## Board model (actual document shapes)
- `rooms` (= a retrospective): `name`, `hiddenVoting`, `presentationMode`, `requireNames`, `readinessIsAskedFor`, `readyUsers[]`, `managersList[]`, `cardCreators{show, alwaysVisible, alwaysExpanded}`, `votesLimit{maxVotesInRetrospective, maxVotesPerColumn, maxVotesPerCard}`, `timerIsOn`, `timerSecondsToGo` (default 300), `participantNames{userId:{userName, isAnonymous}}`, `userCardColor{userId:color}`, `isPrivate`, `isPremium`.
- `boards` (= columns): `roomId`, `name`, `description`, `position`.
- `cards`: `roomId`, `boardId`, `description`, `color`, `authorName`, `isPrivate`, `publishedAt`, `position`, `score`, `userVotes{}`, `type` (`card` | group), `inGroup`.
- `actionPoints`: `roomId`, `content`, `assignee`, `completed`, `position`, due date.
- `timer`: `running`, `secondsToGo`. `participants`: `roomId`, `userId`.
- Anonymous users get generated names (e.g. "Adorable Jaguar").

## Exact behaviour of the core flows
- **Create:** `/new-retrospective` offers templates or "Start with a blank board", then "Create Retro". No login.
- **Unique URL:** each retro lives at `https://retrotool.io/<21-char id>` (e.g. `EWnbVqwjM0fdW_ds7qZul`, URL-safe alphabet, nanoid-style). Anyone with the link joins; "Share" copies it.
- **Funky names:** on join each anonymous user gets an adjective + animal name (e.g. "Adorable Jaguar"), stored per retro in `participantNames{userId:{userName,isAnonymous}}`. Generated server-side (not found in the client bundle). Editable via the pencil icon in the Participants panel; marked "(you)".
- **Card colours:** 7 pastel colours, one default per user (Options → Change default card colour): teal `rgb(189,239,226)`, green `rgb(224,252,197)`, yellow `rgb(255,235,194)`, orange `rgb(255,215,194)`, red `rgb(252,197,207)`, violet `rgb(227,201,247)`, blue `rgb(190,212,239)`.
- **Export:** Markdown, "Simple markdown" or "Confluence Server". Toggles: retro creation date, export date, column descriptions, expand groups, author names, votes. "Copy to clipboard" or "Save as file". Observed output:
  ```
  # 02/12/2026 - Retrospective

  ## <column name>
  * <author>: <card text>

  ## Action points
  * <assignee>: <action point>
  ```
- **Column menu:** sort (Manual, Votes, Author, Color), change background (paid), delete column.
- **Action point sort:** None, Created date, Due date, Assignee.

## Free features (in scope for PostItOnline, except templates)
- Create a retro with no login; unique shareable URL.
- Templates: **excluded** (Tom, 2026-12-02). Blank board only.
- Retro topic/name; add, rename, describe, reorder, delete columns; single-column view.
- Per column: **Private Section** (only the author sees it) and **Public Section**; drag a card up to publish, or "Publish all".
- Cards: type + Enter to save, emoji (`:rocket:`), colours, default card colour per user, edit, delete with undo.
- Grouping: drop a card on another to stack; merge groups, remove from group.
- Dot voting; secret (hidden) voting; limits per retro / per column / per card; remove all votes; sort column by votes.
- Show card authors (toggle, always visible, always expanded).
- Action points panel: content, assignee, due date, complete, reorder.
- Timer (default 5:00, type `3:45` to set), start/pause/reset, sound at end.
- Participants list; ask users for readiness; claim retro; disable moderation for others; presentation view; lock (read-only); remove retro.
- Export: Markdown (simple or Confluence), options: creation date, export date, column descriptions, expand groups, author names, votes; copy or save as file.

## Paid features (not planned)
- Card images/GIFs, column backgrounds (upload, Unsplash), required names, private invite-only and encrypted retros, teams, retro history, team action points, accounts/billing.
