import type { Card, ColumnSort } from './types';
import { COLORS } from './types';

export function sortCards(cards: Card[], sort: ColumnSort): Card[] {
  const list = [...cards];
  const byPos = (a: Card, b: Card) => a.position - b.position;
  switch (sort) {
    case 'votes':
      return list.sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || byPos(a, b));
    case 'author':
      return list.sort((a, b) => a.authorName.localeCompare(b.authorName) || byPos(a, b));
    case 'color':
      return list.sort((a, b) => COLORS.indexOf(a.color) - COLORS.indexOf(b.color) || byPos(a, b));
    default:
      return list.sort(byPos);
  }
}
