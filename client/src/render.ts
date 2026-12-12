import { FILTERS, FORMATS, filterCss, placePhoto } from '../../server/src/shared/catalog';
import type { Source } from './scenes';
import type { Recipe } from './types';

export function outSize(r: Recipe, src: { w: number; h: number }): { w: number; h: number } {
  if (r.formatId === 'custom' && r.custom) return r.custom;
  const f = FORMATS.find((x) => x.id === r.formatId);
  if (f) return { w: f.w, h: f.h };
  const rot = r.rotate % 180 !== 0;
  return { w: rot ? src.h : src.w, h: rot ? src.w : src.h };
}

const canFilter = () => typeof document !== 'undefined' && 'filter' in (document.createElement('canvas').getContext('2d') ?? {});

/** Apply rotation/flip once into an upright canvas. */
function orient(src: Source, r: Recipe): Source {
  if (!r.rotate && !r.flip) return src;
  const rot = r.rotate % 180 !== 0;
  const c = document.createElement('canvas');
  c.width = rot ? src.h : src.w; c.height = rot ? src.w : src.h;
  const g = c.getContext('2d')!;
  g.translate(c.width / 2, c.height / 2);
  g.rotate((r.rotate * Math.PI) / 180);
  if (r.flip) g.scale(-1, 1);
  g.drawImage(src.el, -src.w / 2, -src.h / 2, src.w, src.h);
  return { el: c, w: c.width, h: c.height };
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rad: number) {
  const rr = Math.min(rad, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + rr, y); g.arcTo(x + w, y, x + w, y + h, rr); g.arcTo(x + w, y + h, x, y + h, rr); g.arcTo(x, y + h, x, y, rr); g.arcTo(x, y, x + w, y, rr); g.closePath();
}

/**
 * Render a recipe to a canvas. `scale` multiplies the output size (preview renders small, export renders at full size).
 * `raw` skips filter/adjustments for the before/after compare.
 */
export function renderRecipe(source: Source, r: Recipe, scale = 1, canvas?: HTMLCanvasElement, raw = false): HTMLCanvasElement {
  const src = orient(source, r);
  const size = outSize(r, src);
  const W = Math.max(1, Math.round(size.w * scale));
  const H = Math.max(1, Math.round(size.h * scale));
  const c = canvas ?? document.createElement('canvas');
  if (c.width !== W) c.width = W;
  if (c.height !== H) c.height = H;
  const g = c.getContext('2d')!;
  g.save();
  g.clearRect(0, 0, W, H);
  const b = r.border;
  if (b.kind === 'gradient') {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, b.color); gr.addColorStop(1, b.color2); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  } else if (b.kind === 'blur') {
    const cover = placePhoto(src, { w: W, h: H }, { fit: 'fill', padding: 0, zoom: 1.1, panX: 0, panY: 0 });
    g.fillStyle = b.color; g.fillRect(0, 0, W, H);
    if (canFilter()) g.filter = `blur(${Math.max(6, Math.round(Math.min(W, H) * 0.04))}px) saturate(120%)`;
    g.drawImage(src.el, cover.x, cover.y, cover.w, cover.h);
    g.filter = 'none';
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, W, H);
  } else {
    g.fillStyle = b.color; g.fillRect(0, 0, W, H);
  }
  const p = placePhoto(src, { w: W, h: H }, { fit: r.fit, padding: b.padding, zoom: r.zoom, panX: r.panX, panY: r.panY });
  const pad = (Math.min(W, H) * b.padding) / 100;
  // the visible photo area is the photo rect clipped to the padded box
  const vx = Math.max(p.x, pad), vy = Math.max(p.y, pad);
  const vw = Math.min(p.x + p.w, W - pad) - vx, vh = Math.min(p.y + p.h, H - pad) - vy;
  roundRect(g, vx, vy, vw, vh, (Math.min(vw, vh) * b.radius) / 100);
  g.clip();
  const preset = FILTERS.find((f) => f.id === r.filterId) ?? FILTERS[0];
  if (!raw && canFilter()) g.filter = filterCss(preset, r.adjust);
  g.drawImage(src.el, p.x, p.y, p.w, p.h);
  g.filter = 'none';
  if (!raw && r.adjust.vignette > 0) {
    const cx = vx + vw / 2, cy = vy + vh / 2;
    const v = g.createRadialGradient(cx, cy, Math.min(vw, vh) * 0.25, cx, cy, Math.hypot(vw, vh) / 2);
    v.addColorStop(0, 'rgba(20,10,30,0)'); v.addColorStop(1, `rgba(20,10,30,${(r.adjust.vignette / 100) * 0.75})`);
    g.fillStyle = v; g.fillRect(vx, vy, vw, vh);
  }
  g.restore();
  return c;
}

export const toBlob = (c: HTMLCanvasElement, type: string, q: number) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not encode image'))), type, q));

export async function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.onerror = () => rej(fr.error); fr.readAsDataURL(b); });
}

/** Downscale any source to a JPEG data URL (used to store uploads and gallery thumbnails). */
export async function shrink(src: Source, max: number, q = 0.85): Promise<string> {
  const s = Math.min(1, max / Math.max(src.w, src.h));
  const c = document.createElement('canvas');
  c.width = Math.round(src.w * s); c.height = Math.round(src.h * s);
  c.getContext('2d')!.drawImage(src.el, 0, 0, c.width, c.height);
  return blobToDataUrl(await toBlob(c, 'image/jpeg', q));
}

export function loadImage(url: string): Promise<Source> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => res({ el: img, w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => rej(new Error('That file is not an image Fitsy can read'));
    img.src = url;
  });
}
