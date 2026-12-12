import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { ensureWorkspace, getDb } from './db.js';
import { projectInput } from './recipe.js';
import { FILTERS, FORMATS, suggestFormats } from './shared/catalog.js';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '4mb' }));

/** Each browser gets a private demo workspace via the x-workspace header (no sign-up). */
function ws(req: Request): string {
  const raw = String(req.header('x-workspace') || 'public');
  const id = /^[a-zA-Z0-9_-]{4,64}$/.test(raw) ? raw : 'public';
  ensureWorkspace(id);
  return id;
}

type Row = { id: number; name: string; source: string; thumb: string | null; recipe: string; format_id: string; filter_id: string;
  bytes_in: number; bytes_out: number; demo: number; created_at: string };
const toProject = (r: Row, full = false) => ({
  id: r.id, name: r.name, source: full || r.source.startsWith('demo:') ? r.source : null, hasUpload: !r.source.startsWith('demo:'),
  thumb: r.thumb, recipe: JSON.parse(r.recipe), formatId: r.format_id, filterId: r.filter_id,
  bytesIn: r.bytes_in, bytesOut: r.bytes_out, demo: !!r.demo, createdAt: r.created_at,
});

app.get('/api/health', (_req, res) => {
  getDb();
  res.json({ ok: true, service: 'fitsy-api', time: new Date().toISOString() });
});

app.get('/api/formats', (_req, res) => res.json({ formats: FORMATS }));
app.get('/api/filters', (_req, res) => res.json({ filters: FILTERS }));

app.get('/api/formats/suggest', (req, res) => {
  const q = z.object({ w: z.coerce.number().int().min(1).max(20000), h: z.coerce.number().int().min(1).max(20000) }).safeParse(req.query);
  if (!q.success) return res.status(400).json({ error: 'w and h must be positive integers' });
  res.json({ ratio: +(q.data.w / q.data.h).toFixed(3), suggestions: suggestFormats(q.data.w, q.data.h) });
});

app.get('/api/projects', (req, res) => {
  const rows = getDb().prepare('SELECT * FROM projects WHERE ws = ? ORDER BY id DESC LIMIT 60').all(ws(req)) as Row[];
  res.json({ projects: rows.map((r) => toProject(r)) });
});

app.get('/api/projects/:id', (req, res) => {
  const row = getDb().prepare('SELECT * FROM projects WHERE ws = ? AND id = ?').get(ws(req), Number(req.params.id)) as Row | undefined;
  if (!row) return res.status(404).json({ error: 'Project not found' });
  res.json({ project: toProject(row, true) });
});

app.post('/api/projects', (req, res) => {
  const parsed = projectInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid project', issues: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`) });
  const p = parsed.data;
  const id = ws(req);
  const count = (getDb().prepare('SELECT COUNT(*) AS n FROM projects WHERE ws = ?').get(id) as { n: number }).n;
  if (count >= 60) return res.status(409).json({ error: 'Gallery is full (60 edits). Delete one first.' });
  const info = getDb().prepare(`INSERT INTO projects (ws, name, source, thumb, recipe, format_id, filter_id, bytes_in, bytes_out, demo, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`).run(id, p.name, p.source, p.thumb ?? null, JSON.stringify(p.recipe), p.recipe.formatId,
    p.recipe.filterId, p.bytesIn, p.bytesOut, new Date().toISOString());
  const row = getDb().prepare('SELECT * FROM projects WHERE id = ?').get(Number(info.lastInsertRowid)) as Row;
  res.status(201).json({ project: toProject(row) });
});

app.patch('/api/projects/:id', (req, res) => {
  const b = z.object({ name: z.string().trim().min(1).max(60) }).safeParse(req.body);
  if (!b.success) return res.status(400).json({ error: 'name is required (1-60 chars)' });
  const r = getDb().prepare('UPDATE projects SET name = ? WHERE ws = ? AND id = ?').run(b.data.name, ws(req), Number(req.params.id));
  if (!r.changes) return res.status(404).json({ error: 'Project not found' });
  res.json({ ok: true });
});

app.delete('/api/projects/:id', (req, res) => {
  const r = getDb().prepare('DELETE FROM projects WHERE ws = ? AND id = ?').run(ws(req), Number(req.params.id));
  if (!r.changes) return res.status(404).json({ error: 'Project not found' });
  res.json({ ok: true });
});

app.get('/api/stats', (req, res) => {
  const id = ws(req);
  const d = getDb();
  const t = d.prepare('SELECT COUNT(*) AS edits, COALESCE(SUM(bytes_in),0) AS bin, COALESCE(SUM(bytes_out),0) AS bout FROM projects WHERE ws = ?').get(id) as { edits: number; bin: number; bout: number };
  const byFormat = d.prepare('SELECT format_id AS id, COUNT(*) AS n FROM projects WHERE ws = ? GROUP BY format_id ORDER BY n DESC').all(id) as { id: string; n: number }[];
  const byFilter = d.prepare('SELECT filter_id AS id, COUNT(*) AS n FROM projects WHERE ws = ? GROUP BY filter_id ORDER BY n DESC').all(id) as { id: string; n: number }[];
  res.json({
    edits: t.edits, bytesIn: t.bin, bytesOut: t.bout, bytesSaved: Math.max(0, t.bin - t.bout),
    savedPct: t.bin ? Math.round((1 - t.bout / t.bin) * 100) : 0,
    byFormat: byFormat.map((r) => ({ ...r, label: FORMATS.find((f) => f.id === r.id)?.label ?? 'Custom size', platform: FORMATS.find((f) => f.id === r.id)?.platform ?? 'Custom' })),
    byFilter: byFilter.map((r) => ({ ...r, name: FILTERS.find((f) => f.id === r.id)?.name ?? r.id })),
  });
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

app.use((err: Error & { type?: string; status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Photo too large. Fitsy keeps uploads under 4 MB.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

export default app;
