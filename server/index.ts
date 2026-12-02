import './quiet';
import Fastify from 'fastify';
import websocket from '@fastify/websocket';
import { networkInterfaces } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import type { WebSocket } from 'ws';
import { Store } from './store';
import { MethodError, RetroRoom, newRetro } from './retro';
import { assetReader, contentType } from './assets';
import type { ClientMessage, ServerMessage } from '../shared/types';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

import { createRequire } from 'node:module';

let isSea = false;
try { isSea = (createRequire(import.meta.url ?? __filename)('node:sea') as { isSea(): boolean }).isSea(); } catch { /* not a SEA */ }
const baseDir = isSea ? dirname(process.execPath) : process.cwd();
const port = Number(arg('port') ?? process.env.PORT ?? 3000);
const host = arg('host') ?? process.env.HOST ?? '0.0.0.0';
// --data wins; on hosting that provides a persistent DATA_DIR (SiteGround Node.js), the board file lives there.
const dataFile = resolve(arg('data') ?? join(process.env.DATA_DIR ?? baseDir, 'postitboard.db'));
mkdirSync(dirname(dataFile), { recursive: true });

const store = new Store(dataFile);
const rooms = new Map<string, RetroRoom>();
const sockets = new Map<string, Set<{ ws: WebSocket; user: string }>>();
const readAsset = assetReader(resolve(baseDir, 'dist/client'));

function room(id: string): RetroRoom | null {
  let r = rooms.get(id);
  if (!r) {
    const data = store.load(id);
    if (!data) return null;
    for (const p of Object.values(data.participants)) p.online = false;
    r = new RetroRoom(data);
    rooms.set(id, r);
  }
  return r;
}

const send = (ws: WebSocket, msg: ServerMessage) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(msg));

function broadcast(id: string) {
  const r = rooms.get(id);
  if (!r) return;
  for (const c of sockets.get(id) ?? []) send(c.ws, { t: 'state', retro: r.view(c.user) });
}

const app = Fastify({ logger: false, bodyLimit: 1024 * 64 });

async function main() {
await app.register(websocket, { options: { maxPayload: 64 * 1024 } });

app.post('/api/retros', async () => {
  const r = newRetro();
  store.saveNow(r);
  return { id: r.id };
});

app.get('/ws', { websocket: true }, (ws: WebSocket) => {
  let retroId: string | null = null;
  let user = '';
  let entry: { ws: WebSocket; user: string } | null = null;

  ws.on('message', (raw) => {
    let msg: ClientMessage;
    try { msg = JSON.parse(String(raw)); } catch { return; }
    if (msg.t === 'join') {
      if (retroId || typeof msg.retroId !== 'string' || typeof msg.userId !== 'string' || msg.userId.length > 64) return;
      const r = room(msg.retroId);
      if (!r) return send(ws, { t: 'notFound' });
      retroId = msg.retroId; user = msg.userId;
      entry = { ws, user };
      if (!sockets.has(retroId)) sockets.set(retroId, new Set());
      sockets.get(retroId)!.add(entry);
      r.join(user);
      store.save(r.retro);
      return broadcast(retroId);
    }
    if (msg.t === 'call') {
      const r = retroId ? rooms.get(retroId) : null;
      if (!r || !retroId) return send(ws, { t: 'result', id: msg.id, ok: false, error: 'Not joined' });
      if (msg.m === 'removeRetro') {
        try { r.assertCanRemove(user); } catch (e) { return send(ws, { t: 'result', id: msg.id, ok: false, error: (e as Error).message }); }
        const id = retroId;
        store.delete(id);
        rooms.delete(id);
        for (const c of sockets.get(id) ?? []) { send(c.ws, { t: 'removed' }); c.ws.close(); }
        sockets.delete(id);
        return;
      }
      try {
        const value = r.call(user, msg.m, msg.a);
        send(ws, { t: 'result', id: msg.id, ok: true, value });
        store.save(r.retro);
        broadcast(retroId);
      } catch (e) {
        if (!(e instanceof MethodError)) console.error(e);
        send(ws, { t: 'result', id: msg.id, ok: false, error: e instanceof MethodError ? e.message : 'Something went wrong' });
      }
    }
  });

  ws.on('close', () => {
    if (!retroId || !entry) return;
    const set = sockets.get(retroId);
    set?.delete(entry);
    const r = rooms.get(retroId);
    if (r && ![...(set ?? [])].some((c) => c.user === user)) {
      r.leave(user);
      store.save(r.retro);
      broadcast(retroId);
    }
    if (set && set.size === 0) {
      sockets.delete(retroId);
      if (r) store.saveNow(r.retro);
      rooms.delete(retroId);
    }
  });
});

// Timer tick: finish running timers and tell everyone.
setInterval(() => {
  const now = Date.now();
  for (const [id, r] of rooms) if (r.tick(now)) { store.save(r.retro); broadcast(id); }
}, 250);

// Static client (single-page app): any unknown path serves index.html.
app.get('/*', async (req, reply) => {
  const path = decodeURIComponent((req.params as { '*': string })['*'] ?? '');
  const file = path && !path.includes('..') ? readAsset('/' + path) : null;
  if (file) return reply.type(contentType(path)).header('cache-control', path.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'no-cache').send(file);
  const index = readAsset('/index.html');
  if (!index) return reply.code(500).send('Client build missing. Run: pnpm build');
  return reply.type('text/html; charset=utf-8').header('cache-control', 'no-cache').send(index);
});

const shutdown = () => {
  for (const r of rooms.values()) store.saveNow(r.retro);
  store.close();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

await app.listen({ port, host });
const urls = Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => `http://${i!.address}:${port}`);
console.log(`PostItBoard is running.\n  This computer:  http://localhost:${port}\n${urls.map((u) => `  Participants:   ${u}`).join('\n')}\n  Data file:      ${dataFile}\nPress Ctrl+C to stop.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
