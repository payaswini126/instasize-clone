import { z } from 'zod';
import { FILTERS, FORMATS } from './shared/catalog.js';

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const recipeSchema = z.object({
  formatId: z.string().refine((id) => id === 'custom' || id === 'original' || FORMATS.some((f) => f.id === id), 'unknown format'),
  custom: z.object({ w: z.number().int().min(64).max(4096), h: z.number().int().min(64).max(4096) }).optional(),
  fit: z.enum(['fit', 'fill']),
  zoom: z.number().min(1).max(4),
  panX: z.number().min(-1).max(1),
  panY: z.number().min(-1).max(1),
  rotate: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]),
  flip: z.boolean(),
  border: z.object({
    kind: z.enum(['color', 'blur', 'gradient']),
    color: hex,
    color2: hex,
    padding: z.number().min(0).max(40),
    radius: z.number().min(0).max(30),
  }),
  filterId: z.string().refine((id) => FILTERS.some((f) => f.id === id), 'unknown filter'),
  adjust: z.object({
    brightness: z.number().min(-50).max(50),
    contrast: z.number().min(-50).max(50),
    saturation: z.number().min(-100).max(100),
    warmth: z.number().min(-50).max(50),
    vignette: z.number().min(0).max(100),
  }),
  export: z.object({
    type: z.enum(['image/jpeg', 'image/webp', 'image/png']),
    quality: z.number().min(0.3).max(1),
    scale: z.number().min(0.25).max(1),
  }),
});
export type Recipe = z.infer<typeof recipeSchema>;

export const projectInput = z.object({
  name: z.string().trim().min(1).max(60),
  source: z.string().max(3_000_000).refine((s) => s.startsWith('demo:') || /^data:image\/(jpeg|png|webp);base64,/.test(s), 'source must be a demo id or an image data URL'),
  thumb: z.string().max(400_000).regex(/^data:image\/(jpeg|webp|png);base64,/).nullable().optional(),
  recipe: recipeSchema,
  bytesIn: z.number().int().min(0).max(200_000_000),
  bytesOut: z.number().int().min(0).max(200_000_000),
});

export const defaultRecipe = (over: Partial<Recipe> = {}): Recipe => ({
  formatId: 'ig-portrait', fit: 'fit', zoom: 1, panX: 0, panY: 0, rotate: 0, flip: false,
  border: { kind: 'color', color: '#FFF4E6', color2: '#C6B8FF', padding: 6, radius: 0 },
  filterId: 'none',
  adjust: { brightness: 0, contrast: 0, saturation: 0, warmth: 0, vignette: 0 },
  export: { type: 'image/jpeg', quality: 0.82, scale: 1 },
  ...over,
});
