// Shared between the Express API and the React client (pure TypeScript, no Node or DOM APIs).

export type Format = { id: string; platform: string; label: string; w: number; h: number; color: string };
export type FilterPreset = {
  id: string; name: string; emoji: string; blurb: string;
  brightness: number; contrast: number; saturate: number; hue: number; sepia: number; grayscale: number;
};

/** Social canvas sizes (public platform guidance, rounded to the commonly used pixel sizes). */
export const FORMATS: Format[] = [
  { id: 'ig-square', platform: 'Instagram', label: 'Square post', w: 1080, h: 1080, color: '#F7A8D8' },
  { id: 'ig-portrait', platform: 'Instagram', label: 'Portrait post', w: 1080, h: 1350, color: '#FFB27A' },
  { id: 'ig-story', platform: 'Instagram', label: 'Story / Reel', w: 1080, h: 1920, color: '#C6B8FF' },
  { id: 'yt-thumb', platform: 'YouTube', label: 'Thumbnail', w: 1280, h: 720, color: '#FF8C7A' },
  { id: 'x-post', platform: 'X', label: 'Image post', w: 1600, h: 900, color: '#9FD8FF' },
  { id: 'li-post', platform: 'LinkedIn', label: 'Shared image', w: 1200, h: 627, color: '#A7E8C9' },
  { id: 'pin', platform: 'Pinterest', label: 'Standard pin', w: 1000, h: 1500, color: '#FFE27A' },
  { id: 'fb-cover', platform: 'Facebook', label: 'Page cover', w: 1640, h: 624, color: '#B9E4FF' },
  { id: 'wa-dp', platform: 'WhatsApp', label: 'Profile photo', w: 640, h: 640, color: '#C9F2A4' },
];

export const FILTERS: FilterPreset[] = [
  { id: 'none', name: 'Raw', emoji: '◻️', blurb: 'No filter, just the pixels', brightness: 0, contrast: 0, saturate: 0, hue: 0, sepia: 0, grayscale: 0 },
  { id: 'mango', name: 'Mango', emoji: '🥭', blurb: 'Warm and juicy', brightness: 4, contrast: 6, saturate: 18, hue: -6, sepia: 14, grayscale: 0 },
  { id: 'lassi', name: 'Lassi', emoji: '🥛', blurb: 'Soft, creamy, lifted', brightness: 10, contrast: -12, saturate: -10, hue: 0, sepia: 8, grayscale: 0 },
  { id: 'monsoon', name: 'Monsoon', emoji: '🌧️', blurb: 'Cool, moody blues', brightness: -4, contrast: 10, saturate: -8, hue: 12, sepia: 0, grayscale: 0 },
  { id: 'neon', name: 'Neon', emoji: '⚡', blurb: 'Loud colour pop', brightness: 2, contrast: 18, saturate: 45, hue: 0, sepia: 0, grayscale: 0 },
  { id: 'chai', name: 'Chai', emoji: '☕', blurb: 'Vintage brown fade', brightness: 2, contrast: -4, saturate: -20, hue: 0, sepia: 40, grayscale: 0 },
  { id: 'inkpot', name: 'Inkpot', emoji: '🖋️', blurb: 'Crisp black and white', brightness: 0, contrast: 22, saturate: 0, hue: 0, sepia: 0, grayscale: 100 },
  { id: 'bubble', name: 'Bubble', emoji: '🫧', blurb: 'Pastel and dreamy', brightness: 8, contrast: -8, saturate: 10, hue: -14, sepia: 0, grayscale: 0 },
];

export const DEMO_SOURCES = ['demo:sunset', 'demo:citrus', 'demo:hills', 'demo:confetti'] as const;

/** Formats ordered by how closely their aspect ratio matches a source photo (log-ratio distance). */
export function suggestFormats(w: number, h: number, n = 3): Array<Format & { score: number }> {
  const r = Math.log(w / h);
  return FORMATS.map((f) => ({ ...f, score: Math.abs(Math.log(f.w / f.h) - r) }))
    .sort((a, b) => a.score - b.score)
    .slice(0, n)
    .map((f) => ({ ...f, score: Math.round((1 - Math.min(1, f.score)) * 100) }));
}

export type Rect = { x: number; y: number; w: number; h: number };

/**
 * Where the photo lands on the output canvas.
 * fit  = whole photo visible inside the padded area (the classic "no crop" border look).
 * fill = photo covers the padded area and is cropped; zoom and pan move the crop window.
 */
export function placePhoto(
  src: { w: number; h: number }, out: { w: number; h: number },
  opts: { fit: 'fit' | 'fill'; padding: number; zoom: number; panX: number; panY: number },
): Rect {
  const pad = (Math.min(out.w, out.h) * Math.max(0, Math.min(40, opts.padding))) / 100;
  const box = { x: pad, y: pad, w: Math.max(1, out.w - 2 * pad), h: Math.max(1, out.h - 2 * pad) };
  const base = opts.fit === 'fit' ? Math.min(box.w / src.w, box.h / src.h) : Math.max(box.w / src.w, box.h / src.h);
  const s = base * Math.max(1, Math.min(4, opts.zoom));
  const w = src.w * s;
  const h = src.h * s;
  // Pan range: how far the photo can slide before an edge enters the box (0 when it already fits).
  const slackX = Math.max(0, (w - box.w) / 2);
  const slackY = Math.max(0, (h - box.h) / 2);
  const px = Math.max(-1, Math.min(1, opts.panX));
  const py = Math.max(-1, Math.min(1, opts.panY));
  return { x: box.x + (box.w - w) / 2 + px * slackX, y: box.y + (box.h - h) / 2 + py * slackY, w, h };
}

/** CSS filter string for a preset plus manual adjustments (all in -100..100 style units). */
export function filterCss(p: FilterPreset, adj: { brightness: number; contrast: number; saturation: number; warmth: number }): string {
  const b = 100 + p.brightness + adj.brightness;
  const c = 100 + p.contrast + adj.contrast;
  const s = 100 + p.saturate + adj.saturation;
  const sepia = Math.max(0, p.sepia + Math.max(0, adj.warmth) * 0.5);
  const hue = p.hue - Math.min(0, adj.warmth) * 0.3;
  return `brightness(${b}%) contrast(${c}%) saturate(${Math.max(0, s)}%) sepia(${Math.min(100, sepia)}%) hue-rotate(${hue}deg) grayscale(${p.grayscale}%)`;
}
