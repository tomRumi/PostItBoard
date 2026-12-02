export const COLORS = ['teal', 'green', 'yellow', 'orange', 'red', 'violet', 'blue'] as const;
export type Color = (typeof COLORS)[number];
export const CARD_MAX_LENGTH = 140;
export const DEFAULT_TIMER_SECONDS = 300;

export type ColumnSort = 'manual' | 'votes' | 'author' | 'color';
export type ActionPointSort = 'none' | 'created' | 'due' | 'assignee';

export interface Participant {
  name: string;
  color: Color;
  online: boolean;
  lastSeen: number;
}

export interface Column {
  id: string;
  name: string;
  description: string;
  position: number;
  sort: ColumnSort;
}

export interface Card {
  id: string;
  type: 'card' | 'group';
  columnId: string;
  authorId: string;
  authorName: string;
  text: string; // for a group: the group title
  color: Color;
  isPrivate: boolean;
  publishedAt: number | null;
  position: number;
  createdAt: number;
  /** userId -> number of votes; filtered to own votes when voting is secret */
  userVotes: Record<string, number>;
  /** total votes; null when hidden by secret voting */
  score: number | null;
  children?: Card[]; // only for groups
}

export interface ActionPoint {
  id: string;
  content: string;
  assignee: string;
  dueDate: string; // yyyy-mm-dd or ''
  completed: boolean;
  position: number;
  createdAt: number;
}

export interface VoteLimits {
  perRetro: number | null;
  perColumn: number | null;
  perCard: number | null;
}

export interface Timer {
  running: boolean;
  secondsToGo: number; // remaining when paused / at start
  endsAt: number | null; // epoch ms when running
  initial: number;
}

export interface Retro {
  id: string;
  name: string;
  createdAt: number;
  hiddenVoting: boolean;
  voteLimits: VoteLimits;
  cardCreators: { show: boolean; alwaysVisible: boolean; alwaysExpanded: boolean };
  managers: string[];
  moderationManagersOnly: boolean;
  readinessAsked: boolean;
  readyUsers: string[];
  locked: boolean;
  timer: Timer;
  participants: Record<string, Participant>;
  columns: Column[];
  cards: Card[];
  actionPoints: ActionPoint[];
  actionPointSort: ActionPointSort;
}

/** What one client receives: the retro as that user may see it. */
export interface RetroView extends Retro {
  me: string;
  serverNow: number;
}

export type ClientMessage =
  | { t: 'join'; retroId: string; userId: string }
  | { t: 'call'; id: number; m: string; a: Record<string, unknown> };

export type ServerMessage =
  | { t: 'state'; retro: RetroView }
  | { t: 'result'; id: number; ok: boolean; error?: string; value?: unknown }
  | { t: 'removed' }
  | { t: 'notFound' };
