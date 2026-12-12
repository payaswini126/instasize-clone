import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { defaultRecipe } from '../src/recipe.js';
import { placePhoto, suggestFormats } from '../src/shared/catalog.js';

const WS = { 'x-workspace': 'test-ws-1' };
const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('layout maths', () => {
  it('fit keeps the whole photo inside the padded box', () => {
    const r = placePhoto({ w: 4000, h: 3000 }, { w: 1080, h: 1350 }, { fit: 'fit', padding: 10, zoom: 1, panX: 0, panY: 0 });
    expect(r.x).toBeCloseTo(108);
    expect(r.w).toBeCloseTo(864);
    expect(r.h).toBeCloseTo(648);
    expect(r.y + r.h / 2).toBeCloseTo(675); // vertically centred
  });
  it('fill covers the canvas and pan slides the crop to an edge', () => {
    const r = placePhoto({ w: 4000, h: 3000 }, { w: 1080, h: 1080 }, { fit: 'fill', padding: 0, zoom: 1, panX: 1, panY: 0 });
    expect(r.h).toBeCloseTo(1080);
    expect(r.w).toBeCloseTo(1440);
    expect(r.x).toBeCloseTo(0); // left edge pinned
  });
  it('suggests the closest aspect ratios first', () => {
    expect(suggestFormats(1080, 1920)[0].id).toBe('ig-story');
    const wide = suggestFormats(1920, 1080)[0];
    expect(wide.w / wide.h).toBeCloseTo(16 / 9, 1);
  });
});

describe('api', () => {
  it('health, formats and filters', async () => {
    expect((await request(app).get('/api/health')).body.ok).toBe(true);
    expect((await request(app).get('/api/formats')).body.formats.length).toBeGreaterThan(6);
    expect((await request(app).get('/api/filters')).body.filters[0].id).toBe('none');
    const s = await request(app).get('/api/formats/suggest?w=3000&h=3000');
    expect(s.body.suggestions[0].w).toBe(s.body.suggestions[0].h);
    expect((await request(app).get('/api/formats/suggest?w=0&h=2')).status).toBe(400);
  });

  it('seeds a demo gallery per workspace', async () => {
    const r = await request(app).get('/api/projects').set(WS);
    expect(r.body.projects).toHaveLength(4);
    expect(r.body.projects.every((p: { demo: boolean }) => p.demo)).toBe(true);
  });

  it('saves, reopens, renames and deletes an edit; stats follow', async () => {
    const before = (await request(app).get('/api/stats').set(WS)).body;
    const body = { name: 'My beach crop', source: tinyPng, thumb: tinyPng, recipe: defaultRecipe({ formatId: 'pin', filterId: 'chai' }), bytesIn: 1_000_000, bytesOut: 150_000 };
    const c = await request(app).post('/api/projects').set(WS).send(body);
    expect(c.status).toBe(201);
    const id = c.body.project.id;
    expect(c.body.project.source).toBeNull(); // uploads are not sent back in the list view
    const one = await request(app).get(`/api/projects/${id}`).set(WS);
    expect(one.body.project.source).toBe(tinyPng);
    expect(one.body.project.recipe.filterId).toBe('chai');
    expect((await request(app).patch(`/api/projects/${id}`).set(WS).send({ name: 'Beach pin' })).body.ok).toBe(true);
    const after = (await request(app).get('/api/stats').set(WS)).body;
    expect(after.edits).toBe(before.edits + 1);
    expect(after.bytesSaved - before.bytesSaved).toBe(850_000);
    expect(after.byFormat.find((f: { id: string }) => f.id === 'pin').n).toBe(1);
    // other workspaces cannot see it
    expect((await request(app).get(`/api/projects/${id}`).set({ 'x-workspace': 'someone-else' })).status).toBe(404);
    expect((await request(app).delete(`/api/projects/${id}`).set(WS)).body.ok).toBe(true);
    expect((await request(app).get(`/api/projects/${id}`).set(WS)).status).toBe(404);
  });

  it('rejects bad recipes and unknown routes', async () => {
    const bad = await request(app).post('/api/projects').set(WS).send({ name: 'x', source: 'http://evil', recipe: { ...defaultRecipe(), zoom: 9 }, bytesIn: 1, bytesOut: 1 });
    expect(bad.status).toBe(400);
    expect(bad.body.issues.length).toBeGreaterThanOrEqual(2);
    expect((await request(app).get('/api/nope')).status).toBe(404);
  });
});
