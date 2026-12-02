import { DatabaseSync } from 'node:sqlite';
import type { Retro } from '../shared/types';

/** One SQLite file; each retro is stored as a JSON document. */
export class Store {
  private db: DatabaseSync;
  private timers = new Map<string, NodeJS.Timeout>();

  constructor(file: string) {
    this.db = new DatabaseSync(file);
    this.db.exec(`PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS retro (id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at INTEGER NOT NULL);`);
  }

  load(id: string): Retro | null {
    const row = this.db.prepare('SELECT data FROM retro WHERE id = ?').get(id) as { data: string } | undefined;
    return row ? (JSON.parse(row.data) as Retro) : null;
  }

  saveNow(r: Retro) {
    this.db
      .prepare('INSERT INTO retro (id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at')
      .run(r.id, JSON.stringify(r), Date.now());
  }

  /** Debounced save so bursts of edits cost one write. */
  save(r: Retro) {
    clearTimeout(this.timers.get(r.id));
    this.timers.set(r.id, setTimeout(() => { this.timers.delete(r.id); this.saveNow(r); }, 300));
  }

  delete(id: string) {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
    this.db.prepare('DELETE FROM retro WHERE id = ?').run(id);
  }

  close() { this.db.close(); }
}
