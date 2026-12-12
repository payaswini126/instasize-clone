import type { FilterPreset, Format } from '../../server/src/shared/catalog';
import type { Recipe } from './types';

export type Project = {
  id: number; name: string; source: string | null; hasUpload: boolean; thumb: string | null; recipe: Recipe;
  formatId: string; filterId: string; bytesIn: number; bytesOut: number; demo: boolean; createdAt: string;
};
export type Stats = {
  edits: number; bytesIn: number; bytesOut: number; bytesSaved: number; savedPct: number;
  byFormat: { id: string; n: number; label: string; platform: string }[]; byFilter: { id: string; n: number; name: string }[];
};

function workspace(): string {
  try {
    let id = localStorage.getItem('fitsy-ws');
    if (!id) { id = 'ws-' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem('fitsy-ws', id); }
    return id;
  } catch { return 'public'; }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, { ...init, headers: { 'content-type': 'application/json', 'x-workspace': workspace(), ...(init.headers || {}) } });
  const data = await res.json().catch(() => ({ error: 'Server returned no JSON' }));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

export const api = {
  formats: () => call<{ formats: Format[] }>('/api/formats'),
  filters: () => call<{ filters: FilterPreset[] }>('/api/filters'),
  suggest: (w: number, h: number) => call<{ ratio: number; suggestions: (Format & { score: number })[] }>(`/api/formats/suggest?w=${w}&h=${h}`),
  projects: () => call<{ projects: Project[] }>('/api/projects'),
  project: (id: number) => call<{ project: Project }>(`/api/projects/${id}`),
  save: (body: { name: string; source: string; thumb: string | null; recipe: Recipe; bytesIn: number; bytesOut: number }) =>
    call<{ project: Project }>('/api/projects', { method: 'POST', body: JSON.stringify(body) }),
  rename: (id: number, name: string) => call<{ ok: true }>(`/api/projects/${id}`, { method: 'PATCH', body: JSON.stringify({ name }) }),
  remove: (id: number) => call<{ ok: true }>(`/api/projects/${id}`, { method: 'DELETE' }),
  stats: () => call<Stats>('/api/stats'),
};

export const fmtBytes = (b: number) => (b >= 1_000_000 ? `${(b / 1_000_000).toFixed(2)} MB` : `${Math.max(1, Math.round(b / 1000))} KB`);
