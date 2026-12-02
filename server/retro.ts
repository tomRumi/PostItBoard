import { nanoid } from 'nanoid';
import { funkyName } from '../shared/names';
import { CARD_MAX_LENGTH, COLORS, DEFAULT_TIMER_SECONDS } from '../shared/types';
import type { ActionPoint, ActionPointSort, Card, Color, Column, ColumnSort, Retro, RetroView } from '../shared/types';

export class MethodError extends Error {}
const fail = (msg: string): never => { throw new MethodError(msg); };

export function newRetro(): Retro {
  const now = Date.now();
  return {
    id: nanoid(21),
    name: '',
    createdAt: now,
    hiddenVoting: false,
    voteLimits: { perRetro: null, perColumn: null, perCard: null },
    cardCreators: { show: true, alwaysVisible: false, alwaysExpanded: false },
    managers: [],
    moderationManagersOnly: false,
    readinessAsked: false,
    readyUsers: [],
    locked: false,
    timer: { running: false, secondsToGo: DEFAULT_TIMER_SECONDS, endsAt: null, initial: DEFAULT_TIMER_SECONDS },
    participants: {},
    columns: [{ id: nanoid(12), name: '', description: '', position: 1, sort: 'manual' }],
    cards: [],
    actionPoints: [],
    actionPointSort: 'none',
  };
}

const str = (v: unknown, max = 2000): string => (typeof v === 'string' ? v.slice(0, max) : fail('Invalid text'));
const color = (v: unknown): Color => (COLORS.includes(v as Color) ? (v as Color) : fail('Invalid colour'));
const limit = (v: unknown): number | null => (v === null || v === '' || v === undefined ? null : Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : fail('Invalid vote limit'));
const total = (c: Card) => Object.values(c.userVotes).reduce((a, b) => a + b, 0);

/** Methods anyone may call even when moderation is restricted. */
const OPEN = new Set(['join', 'rename', 'setMyColor', 'createCard', 'updateCard', 'deleteCard', 'restoreCard', 'publishCard', 'publishAll', 'moveCard', 'groupCards', 'ungroupCard', 'renameGroup', 'vote', 'unvote', 'toggleReady', 'claim', 'createActionPoint', 'updateActionPoint', 'deleteActionPoint', 'moveActionPoint']);

export class RetroRoom {
  private trash = new Map<string, { card: Card; parentId: string | null; at: number }>();
  constructor(public retro: Retro) {}

  // ---------- helpers ----------
  private column(id: unknown): Column {
    return this.retro.columns.find((c) => c.id === id) ?? fail('Column not found');
  }
  private find(id: unknown): { card: Card; parent: Card | null } {
    for (const c of this.retro.cards) {
      if (c.id === id) return { card: c, parent: null };
      for (const k of c.children ?? []) if (k.id === id) return { card: k, parent: c };
    }
    return fail('Card not found');
  }
  private canModerate(user: string) {
    const r = this.retro;
    return !r.moderationManagersOnly || r.managers.length === 0 || r.managers.includes(user);
  }
  private canEditCard(user: string, card: Card) {
    return card.authorId === user || this.canModerate(user);
  }
  private nextPos(list: { position: number }[]) {
    return list.reduce((m, x) => Math.max(m, x.position), 0) + 1;
  }
  private name(user: string) {
    return this.retro.participants[user]?.name ?? 'Anonymous user';
  }
  private votesBy(user: string, cards = this.retro.cards) {
    return cards.reduce((n, c) => n + (c.userVotes[user] ?? 0), 0);
  }

  join(user: string) {
    const p = this.retro.participants[user];
    if (p) { p.online = true; p.lastSeen = Date.now(); return; }
    const names = Object.values(this.retro.participants).map((x) => x.name);
    const used = Object.values(this.retro.participants).map((x) => x.color);
    const free = COLORS.filter((c) => !used.includes(c));
    this.retro.participants[user] = { name: funkyName(names), color: (free.length ? free : COLORS)[Math.floor(Math.random() * (free.length || COLORS.length))], online: true, lastSeen: Date.now() };
  }

  leave(user: string) {
    const p = this.retro.participants[user];
    if (p) { p.online = false; p.lastSeen = Date.now(); }
  }

  /** Runs one method. Returns a value for the caller; throws MethodError on refusal. */
  call(user: string, m: string, a: Record<string, unknown>): unknown {
    const r = this.retro;
    if (!r.participants[user]) fail('Join the retro first');
    if (r.locked && m !== 'unlock') fail('This retrospective is locked');
    if (!OPEN.has(m) && !this.canModerate(user)) fail('Only the facilitator can do this');
    const fn = (this as unknown as Record<string, (u: string, a: Record<string, unknown>) => unknown>)['m_' + m];
    if (typeof fn !== 'function') fail(`Unknown method ${m}`);
    return fn.call(this, user, a ?? {});
  }

  assertCanRemove(user: string) {
    if (this.retro.locked) fail('This retrospective is locked');
    if (!this.canModerate(user)) fail('Only the facilitator can do this');
  }

  // ---------- participants ----------
  m_rename(u: string, a: Record<string, unknown>) {
    const name = str(a.name, 40).trim() || fail('Name cannot be empty');
    this.retro.participants[u].name = name;
    const rename = (c: Card) => { if (c.authorId === u) c.authorName = name; c.children?.forEach(rename); };
    this.retro.cards.forEach(rename);
  }
  m_setMyColor(u: string, a: Record<string, unknown>) { this.retro.participants[u].color = color(a.color); }
  m_claim(u: string) {
    if (this.retro.managers.length && !this.retro.managers.includes(u)) fail('This retrospective is already claimed');
    if (!this.retro.managers.includes(u)) this.retro.managers.push(u);
  }
  m_setModerationManagersOnly(u: string, a: Record<string, unknown>) {
    if (!this.retro.managers.includes(u)) fail('Claim the retrospective first');
    this.retro.moderationManagersOnly = !!a.value;
  }
  m_setReadinessAsked(_u: string, a: Record<string, unknown>) { this.retro.readinessAsked = !!a.value; this.retro.readyUsers = []; }
  m_resetReadiness() { this.retro.readyUsers = []; }
  m_toggleReady(u: string) {
    const r = this.retro;
    if (!r.readinessAsked) fail('Readiness is not being asked for');
    r.readyUsers = r.readyUsers.includes(u) ? r.readyUsers.filter((x) => x !== u) : [...r.readyUsers, u];
  }
  m_setCardCreators(_u: string, a: Record<string, unknown>) {
    const cc = this.retro.cardCreators;
    for (const k of ['show', 'alwaysVisible', 'alwaysExpanded'] as const) if (typeof a[k] === 'boolean') cc[k] = a[k] as boolean;
  }

  // ---------- retro ----------
  m_setName(_u: string, a: Record<string, unknown>) { this.retro.name = str(a.name, 120); }
  m_lock() { this.retro.locked = true; }
  m_unlock(u: string) { if (!this.canModerate(u)) fail('Only the facilitator can do this'); this.retro.locked = false; }

  // ---------- columns ----------
  m_createColumn() {
    const col: Column = { id: nanoid(12), name: '', description: '', position: this.nextPos(this.retro.columns), sort: 'manual' };
    this.retro.columns.push(col);
    return col.id;
  }
  m_updateColumn(_u: string, a: Record<string, unknown>) {
    const col = this.column(a.id);
    if (a.name !== undefined) col.name = str(a.name, 120);
    if (a.description !== undefined) col.description = str(a.description, 500);
    if (a.sort !== undefined) col.sort = (['manual', 'votes', 'author', 'color'].includes(a.sort as string) ? a.sort : fail('Invalid sort')) as ColumnSort;
  }
  m_deleteColumn(_u: string, a: Record<string, unknown>) {
    const col = this.column(a.id);
    this.retro.columns = this.retro.columns.filter((c) => c !== col);
    this.retro.cards = this.retro.cards.filter((c) => c.columnId !== col.id);
  }
  m_reorderColumns(_u: string, a: Record<string, unknown>) {
    const ids = Array.isArray(a.ids) ? (a.ids as string[]) : fail('Invalid order');
    if (ids.length !== this.retro.columns.length) fail('Invalid order');
    ids.forEach((id, i) => { this.column(id).position = i + 1; });
  }

  // ---------- cards ----------
  m_createCard(u: string, a: Record<string, unknown>) {
    const col = this.column(a.columnId);
    const text = str(a.text, CARD_MAX_LENGTH).trim() || fail('Card is empty');
    const card: Card = {
      id: nanoid(12), type: 'card', columnId: col.id, authorId: u, authorName: this.name(u), text,
      color: a.color ? color(a.color) : this.retro.participants[u].color,
      isPrivate: true, publishedAt: null, position: this.nextPos(this.retro.cards), createdAt: Date.now(), userVotes: {}, score: 0,
    };
    this.retro.cards.push(card);
    return card.id;
  }
  m_updateCard(u: string, a: Record<string, unknown>) {
    const { card } = this.find(a.id);
    if (!this.canEditCard(u, card)) fail('You can only edit your own cards');
    if (a.text !== undefined) card.text = str(a.text, CARD_MAX_LENGTH).trim() || fail('Card is empty');
    if (a.color !== undefined) card.color = color(a.color);
  }
  m_renameGroup(_u: string, a: Record<string, unknown>) {
    const { card } = this.find(a.id);
    if (card.type !== 'group') fail('Not a group');
    card.text = str(a.text, CARD_MAX_LENGTH).trim() || fail('Title is empty');
  }
  m_deleteCard(u: string, a: Record<string, unknown>) {
    const { card, parent } = this.find(a.id);
    if (!this.canEditCard(u, card)) fail('You can only delete your own cards');
    if (parent) this.detach(card, parent);
    else this.retro.cards = this.retro.cards.filter((c) => c !== card);
    this.trash.set(card.id, { card, parentId: null, at: Date.now() });
    for (const [id, t] of this.trash) if (Date.now() - t.at > 60_000) this.trash.delete(id);
  }
  m_restoreCard(_u: string, a: Record<string, unknown>) {
    const t = this.trash.get(a.id as string) ?? fail('Nothing to undo');
    this.trash.delete(t.card.id);
    if (!this.retro.columns.some((c) => c.id === t.card.columnId)) fail('The column no longer exists');
    this.retro.cards.push(t.card);
  }
  m_publishCard(u: string, a: Record<string, unknown>) {
    const { card } = this.find(a.id);
    if (card.authorId !== u) fail('You can only publish your own cards');
    if (a.columnId) card.columnId = this.column(a.columnId).id;
    card.isPrivate = false;
    card.publishedAt = Date.now();
    card.position = this.nextPos(this.retro.cards);
  }
  m_publishAll(u: string, a: Record<string, unknown>) {
    const col = this.column(a.columnId);
    for (const c of this.retro.cards) if (c.columnId === col.id && c.authorId === u && c.isPrivate) {
      c.isPrivate = false; c.publishedAt = Date.now(); c.position = this.nextPos(this.retro.cards);
    }
  }
  /** Move a public card (or a card out of a group) to a column, optionally before another card. */
  m_moveCard(u: string, a: Record<string, unknown>) {
    const { card, parent } = this.find(a.id);
    if (card.isPrivate && card.authorId !== u) fail('Card not found');
    const col = this.column(a.columnId);
    if (parent) { this.detach(card, parent); this.retro.cards.push(card); }
    card.columnId = col.id;
    card.children?.forEach((k) => (k.columnId = col.id));
    if (a.beforeId) {
      const list = this.retro.cards.filter((c) => c.columnId === col.id && c !== card && !c.isPrivate).sort((x, y) => x.position - y.position);
      const idx = list.findIndex((c) => c.id === a.beforeId);
      if (idx >= 0) {
        list.splice(idx, 0, card);
        list.forEach((c, i) => (c.position = i + 1));
      }
    } else card.position = this.nextPos(this.retro.cards);
    if (card.isPrivate && a.publish) { card.isPrivate = false; card.publishedAt = Date.now(); }
  }
  /** Drop card `id` onto card `targetId`: stack them into a group (or merge groups). */
  m_groupCards(u: string, a: Record<string, unknown>) {
    if (a.id === a.targetId) fail('Cannot group a card with itself');
    const src = this.find(a.id);
    const dst = this.find(a.targetId);
    if (dst.parent) fail('Drop onto the group instead');
    if (src.card.isPrivate && src.card.authorId !== u) fail('Card not found');
    if (dst.card.isPrivate) fail('Publish the card first');
    if (src.parent) this.detach(src.card, src.parent);
    else this.retro.cards = this.retro.cards.filter((c) => c !== src.card);
    if (src.card.isPrivate) { src.card.isPrivate = false; src.card.publishedAt = Date.now(); }
    let group = dst.card;
    if (group.type !== 'group') {
      const first = group;
      group = { ...first, id: nanoid(12), type: 'group', userVotes: {}, score: 0, children: [first] };
      this.retro.cards = this.retro.cards.map((c) => (c === first ? group : c));
    }
    const incoming = src.card.type === 'group' ? src.card.children ?? [] : [src.card];
    // Votes follow the stack: the group carries the votes of everything dropped into it.
    const absorb = (c: Card) => {
      for (const [k, v] of Object.entries(c.userVotes)) group.userVotes[k] = (group.userVotes[k] ?? 0) + v;
      c.userVotes = {}; c.score = 0;
    };
    if (group.children!.length === 1 && group.children![0] === dst.card) absorb(dst.card);
    absorb(src.card);
    for (const k of incoming) { k.columnId = group.columnId; group.children!.push(k); }
    group.score = total(group);
    return group.id;
  }
  m_ungroupCard(_u: string, a: Record<string, unknown>) {
    const { card, parent } = this.find(a.id);
    if (!parent) return fail('Card is not in a group');
    this.detach(card, parent);
    card.position = this.nextPos(this.retro.cards);
    this.retro.cards.push(card);
  }
  /** Remove a child from its group; a group left with one card dissolves into that card. */
  private detach(card: Card, group: Card) {
    group.children = group.children!.filter((k) => k !== card);
    if (group.children.length === 1) {
      const last = group.children[0];
      last.position = group.position;
      for (const [k, v] of Object.entries(group.userVotes)) last.userVotes[k] = (last.userVotes[k] ?? 0) + v;
      last.score = total(last);
      this.retro.cards = this.retro.cards.map((c) => (c === group ? last : c));
    }
  }

  // ---------- voting ----------
  m_vote(u: string, a: Record<string, unknown>) {
    const { card, parent } = this.find(a.id);
    if (parent) fail('Vote on the group');
    if (card.isPrivate) fail('Publish the card first');
    const L = this.retro.voteLimits;
    const pub = this.retro.cards.filter((c) => !c.isPrivate);
    if (L.perRetro && this.votesBy(u, pub) >= L.perRetro) fail(`You have used all ${L.perRetro} votes`);
    if (L.perColumn && this.votesBy(u, pub.filter((c) => c.columnId === card.columnId)) >= L.perColumn) fail(`You have used all ${L.perColumn} votes in this column`);
    if (L.perCard && (card.userVotes[u] ?? 0) >= L.perCard) fail(`Max ${L.perCard} votes per card`);
    card.userVotes[u] = (card.userVotes[u] ?? 0) + 1;
    card.score = total(card);
  }
  m_unvote(u: string, a: Record<string, unknown>) {
    const { card } = this.find(a.id);
    delete card.userVotes[u];
    card.score = total(card);
  }
  m_configureVoting(_u: string, a: Record<string, unknown>) {
    const r = this.retro;
    if (a.hiddenVoting !== undefined) r.hiddenVoting = !!a.hiddenVoting;
    if ('perRetro' in a) r.voteLimits.perRetro = limit(a.perRetro);
    if ('perColumn' in a) r.voteLimits.perColumn = limit(a.perColumn);
    if ('perCard' in a) r.voteLimits.perCard = limit(a.perCard);
  }
  m_resetVotes() {
    for (const c of this.retro.cards) { c.userVotes = {}; c.score = 0; }
  }

  // ---------- timer ----------
  m_setTimer(_u: string, a: Record<string, unknown>) {
    const s = Number(a.seconds);
    if (!Number.isInteger(s) || s < 0 || s > 6000) fail('Invalid time');
    this.retro.timer = { running: false, secondsToGo: s, endsAt: null, initial: s };
  }
  m_startTimer() {
    const t = this.retro.timer;
    if (t.running || t.secondsToGo <= 0) return;
    t.running = true; t.endsAt = Date.now() + t.secondsToGo * 1000;
  }
  m_pauseTimer() {
    const t = this.retro.timer;
    if (!t.running) return;
    t.secondsToGo = Math.max(0, Math.round(((t.endsAt ?? 0) - Date.now()) / 1000));
    t.running = false; t.endsAt = null;
  }
  m_resetTimer() {
    const t = this.retro.timer;
    this.retro.timer = { running: false, secondsToGo: t.initial, endsAt: null, initial: t.initial };
  }
  /** Called by the server tick; returns true when the timer just finished. */
  tick(now: number) {
    const t = this.retro.timer;
    if (t.running && t.endsAt && now >= t.endsAt) { t.running = false; t.endsAt = null; t.secondsToGo = 0; return true; }
    return false;
  }

  // ---------- action points ----------
  private ap(id: unknown): ActionPoint { return this.retro.actionPoints.find((x) => x.id === id) ?? fail('Action point not found'); }
  m_createActionPoint(_u: string, a: Record<string, unknown>) {
    const content = str(a.content ?? '', 1000).trim() || fail('Action point is empty');
    const ap: ActionPoint = { id: nanoid(12), content, assignee: '', dueDate: '', completed: false, position: this.nextPos(this.retro.actionPoints), createdAt: Date.now() };
    this.retro.actionPoints.push(ap);
    return ap.id;
  }
  m_updateActionPoint(_u: string, a: Record<string, unknown>) {
    const ap = this.ap(a.id);
    if (a.content !== undefined) ap.content = str(a.content, 1000).trim() || fail('Action point is empty');
    if (a.assignee !== undefined) ap.assignee = str(a.assignee, 60);
    if (a.dueDate !== undefined) ap.dueDate = /^(\d{4}-\d{2}-\d{2})?$/.test(str(a.dueDate, 10)) ? (a.dueDate as string) : fail('Invalid date');
    if (a.completed !== undefined) ap.completed = !!a.completed;
  }
  m_deleteActionPoint(_u: string, a: Record<string, unknown>) { const ap = this.ap(a.id); this.retro.actionPoints = this.retro.actionPoints.filter((x) => x !== ap); }
  m_moveActionPoint(_u: string, a: Record<string, unknown>) {
    const list = [...this.retro.actionPoints].sort((x, y) => x.position - y.position);
    const i = list.indexOf(this.ap(a.id));
    const j = i + (a.dir === 'up' ? -1 : 1);
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    list.forEach((x, k) => (x.position = k + 1));
  }
  m_sortActionPoints(_u: string, a: Record<string, unknown>) {
    this.retro.actionPointSort = (['none', 'created', 'due', 'assignee'].includes(a.sort as string) ? a.sort : fail('Invalid sort')) as ActionPointSort;
  }

  // ---------- per-user view ----------
  view(user: string): RetroView {
    const r = this.retro;
    const hide = (c: Card): Card => {
      const out = { ...c, children: c.children?.map(hide) };
      if (r.hiddenVoting) { out.userVotes = c.userVotes[user] ? { [user]: c.userVotes[user] } : {}; out.score = null; }
      return out;
    };
    const cards = r.cards.filter((c) => !c.isPrivate || c.authorId === user).map(hide);
    return { ...r, cards, me: user, serverNow: Date.now() };
  }
}
