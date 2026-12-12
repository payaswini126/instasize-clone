// Mirror of the server's zod recipe (kept as a plain type so the client bundle has no zod).
export type Recipe = {
  formatId: string;
  custom?: { w: number; h: number };
  fit: 'fit' | 'fill';
  zoom: number; panX: number; panY: number;
  rotate: 0 | 90 | 180 | 270; flip: boolean;
  border: { kind: 'color' | 'blur' | 'gradient'; color: string; color2: string; padding: number; radius: number };
  filterId: string;
  adjust: { brightness: number; contrast: number; saturation: number; warmth: number; vignette: number };
  export: { type: 'image/jpeg' | 'image/webp' | 'image/png'; quality: number; scale: number };
};

export const defaultRecipe = (): Recipe => ({
  formatId: 'ig-portrait', fit: 'fit', zoom: 1, panX: 0, panY: 0, rotate: 0, flip: false,
  border: { kind: 'color', color: '#FFF4E6', color2: '#C6B8FF', padding: 6, radius: 0 },
  filterId: 'none',
  adjust: { brightness: 0, contrast: 0, saturation: 0, warmth: 0, vignette: 0 },
  export: { type: 'image/jpeg', quality: 0.82, scale: 1 },
});
