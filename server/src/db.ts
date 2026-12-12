import { createRequire } from 'node:module';
import type { DatabaseSync as DatabaseSyncT } from 'node:sqlite';
import { defaultRecipe, type Recipe } from './recipe.js';

// Loaded via require so bundlers keep the `node:` prefix of this builtin.
const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as typeof import('node:sqlite');

let db: DatabaseSyncT | null = null;

/** Node's built-in SQLite, stored in /tmp (the only writable path on Vercel). */
export function getDb(): DatabaseSyncT {
  if (db) return db;
  db = new DatabaseSync(process.env.SQLITE_FILE || '/tmp/fitsy.db');
  db.exec(`
    CREATE TABLE IF NOT EXISTS workspaces (ws TEXT PRIMARY KEY, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT, ws TEXT NOT NULL, name TEXT NOT NULL, source TEXT NOT NULL, thumb TEXT,
      recipe TEXT NOT NULL, format_id TEXT NOT NULL, filter_id TEXT NOT NULL, bytes_in INTEGER NOT NULL, bytes_out INTEGER NOT NULL,
      demo INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS projects_ws ON projects(ws, id);
  `);
  return db;
}

type Seed = { name: string; source: string; recipe: Recipe; bytesIn: number; bytesOut: number; ago: number };

/** Four ready-made edits so the gallery is never empty. Byte counts are illustrative demo values. */
const SEEDS: Seed[] = [
  { name: 'Golden hour, portrait post', source: 'demo:sunset', bytesIn: 2_480_000, bytesOut: 312_000, ago: 3,
    recipe: defaultRecipe({ formatId: 'ig-portrait', filterId: 'mango', border: { kind: 'color', color: '#FFF4E6', color2: '#C6B8FF', padding: 7, radius: 4 } }) },
  { name: 'Citrus story with blur frame', source: 'demo:citrus', bytesIn: 1_960_000, bytesOut: 268_000, ago: 2,
    recipe: defaultRecipe({ formatId: 'ig-story', filterId: 'neon', border: { kind: 'blur', color: '#FFFFFF', color2: '#C6B8FF', padding: 10, radius: 6 } }) },
  { name: 'Hills banner for LinkedIn', source: 'demo:hills', bytesIn: 3_150_000, bytesOut: 205_000, ago: 1,
    recipe: defaultRecipe({ formatId: 'li-post', fit: 'fill', filterId: 'monsoon', border: { kind: 'color', color: '#2A1638', color2: '#C6B8FF', padding: 0, radius: 0 }, export: { type: 'image/webp', quality: 0.8, scale: 1 } }) },
  { name: 'Confetti square, gradient border', source: 'demo:confetti', bytesIn: 1_420_000, bytesOut: 188_000, ago: 0,
    recipe: defaultRecipe({ formatId: 'ig-square', filterId: 'bubble', border: { kind: 'gradient', color: '#FFB27A', color2: '#C6B8FF', padding: 9, radius: 10 } }) },
];

export function ensureWorkspace(ws: string) {
  const d = getDb();
  const row = d.prepare('SELECT ws FROM workspaces WHERE ws = ?').get(ws);
  if (row) return;
  d.prepare('INSERT INTO workspaces (ws, created_at) VALUES (?, ?)').run(ws, new Date().toISOString());
  const ins = d.prepare(`INSERT INTO projects (ws, name, source, thumb, recipe, format_id, filter_id, bytes_in, bytes_out, demo, created_at)
    VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, 1, ?)`);
  for (const s of SEEDS) {
    const at = new Date(Date.now() - s.ago * 86_400_000 - 3_600_000).toISOString();
    ins.run(ws, s.name, s.source, JSON.stringify(s.recipe), s.recipe.formatId, s.recipe.filterId, s.bytesIn, s.bytesOut, at);
  }
}
