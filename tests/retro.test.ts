import { describe, expect, it } from 'vitest';
import { RetroRoom, newRetro } from '../server/retro';
import { exportConfluence, exportMarkdown, DEFAULT_EXPORT_OPTIONS } from '../shared/export';

function setup() {
  const room = new RetroRoom(newRetro());
  room.join('a');
  room.join('b');
  const col = room.retro.columns[0].id;
  return { room, col };
}

describe('RetroRoom', () => {
  it('gives each participant a funky, renamable name', () => {
    const { room } = setup();
    expect(room.retro.participants.a.name).toMatch(/^\w+ \w+/);
    room.call('a', 'rename', { name: 'Tom' });
    expect(room.retro.participants.a.name).toBe('Tom');
  });

  it('keeps private cards private until published', () => {
    const { room, col } = setup();
    const id = room.call('a', 'createCard', { columnId: col, text: 'hello' }) as string;
    expect(room.view('b').cards).toHaveLength(0);
    expect(room.view('a').cards).toHaveLength(1);
    room.call('a', 'publishCard', { id });
    expect(room.view('b').cards[0].text).toBe('hello');
  });

  it('enforces vote limits and hides votes in secret voting', () => {
    const { room, col } = setup();
    const id = room.call('a', 'createCard', { columnId: col, text: 'x' }) as string;
    room.call('a', 'publishCard', { id });
    room.call('a', 'configureVoting', { perCard: 2, hiddenVoting: true });
    room.call('b', 'vote', { id });
    room.call('b', 'vote', { id });
    expect(() => room.call('b', 'vote', { id })).toThrow(/Max 2/);
    room.call('a', 'vote', { id });
    const v = room.view('a').cards[0];
    expect(v.score).toBeNull();
    expect(v.userVotes).toEqual({ a: 1 });
  });

  it('groups cards and dissolves a group of one', () => {
    const { room, col } = setup();
    const x = room.call('a', 'createCard', { columnId: col, text: 'x' }) as string;
    const y = room.call('a', 'createCard', { columnId: col, text: 'y' }) as string;
    room.call('a', 'publishAll', { columnId: col });
    const g = room.call('a', 'groupCards', { id: y, targetId: x }) as string;
    expect(room.retro.cards).toHaveLength(1);
    expect(room.retro.cards[0].id).toBe(g);
    expect(room.retro.cards[0].children).toHaveLength(2);
    room.call('a', 'ungroupCard', { id: y });
    expect(room.retro.cards.map((c) => c.type)).toEqual(['card', 'card']);
  });

  it('restricts moderation to the facilitator when asked', () => {
    const { room } = setup();
    room.call('a', 'claim', {});
    room.call('a', 'setModerationManagersOnly', { value: true });
    expect(() => room.call('b', 'createColumn', {})).toThrow(/facilitator/);
    expect(() => room.call('b', 'claim', {})).toThrow(/already claimed/);
  });

  it('blocks changes while locked', () => {
    const { room, col } = setup();
    room.call('a', 'lock', {});
    expect(() => room.call('b', 'createCard', { columnId: col, text: 'x' })).toThrow(/locked/);
    room.call('a', 'unlock', {});
  });

  it('undoes a deleted card', () => {
    const { room, col } = setup();
    const id = room.call('a', 'createCard', { columnId: col, text: 'x' }) as string;
    room.call('a', 'deleteCard', { id });
    expect(room.retro.cards).toHaveLength(0);
    room.call('a', 'restoreCard', { id });
    expect(room.retro.cards).toHaveLength(1);
  });

  it('runs the timer', () => {
    const { room } = setup();
    room.call('a', 'setTimer', { seconds: 225 });
    room.call('a', 'startTimer', {});
    expect(room.retro.timer.running).toBe(true);
    expect(room.tick(Date.now() + 226_000)).toBe(true);
    expect(room.retro.timer.secondsToGo).toBe(0);
    room.call('a', 'resetTimer', {});
    expect(room.retro.timer.secondsToGo).toBe(225);
  });
});

describe('export', () => {
  it('matches the retrotool.io simple markdown layout', () => {
    const { room, col } = setup();
    room.call('a', 'rename', { name: 'Adorable Jaguar' });
    room.call('a', 'updateColumn', { id: col, name: 'Went well' });
    room.call('a', 'createColumn', {});
    const id = room.call('a', 'createCard', { columnId: col, text: 'Pairing' }) as string;
    room.call('a', 'publishCard', { id });
    room.call('b', 'vote', { id });
    room.call('b', 'vote', { id });
    room.call('a', 'createActionPoint', { content: 'Keep pairing' });
    room.retro.createdAt = new Date(2026, 11, 2).getTime();
    const md = exportMarkdown(room.view('a'), DEFAULT_EXPORT_OPTIONS);
    expect(md).toBe('# 02/12/2026 - Untitled board\n\n\n## Went well\n* Adorable Jaguar: Pairing (+2)\n\n## Action points\n* Keep pairing\n');
    const cf = exportConfluence(room.view('a'), { ...DEFAULT_EXPORT_OPTIONS, columnDescriptions: true });
    expect(cf).toContain('h1. 02/12/2026 \\- Untitled board');
    expect(cf).toContain('||Went well||\n||(no column description)||\n|Adorable Jaguar: Pairing (+2)|');
  });
});
