import { useEffect, useRef, useState } from 'react';
import { demoScene } from '../scenes';
import { renderRecipe } from '../render';
import { defaultRecipe, type Recipe } from '../types';

/** Before/after slider (pattern of the motion-primitives "image comparison" component, own code): drag or use arrow keys. */
export function Compare({ recipe, source = 'demo:sunset', label }: { recipe: Partial<Recipe>; source?: string; label: string }) {
  const before = useRef<HTMLCanvasElement>(null);
  const after = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(50);
  useEffect(() => {
    const r = { ...defaultRecipe(), ...recipe };
    const src = demoScene(source);
    renderRecipe(src, r, 0.5, after.current!);
    renderRecipe(src, { ...r, border: { ...r.border, kind: 'color', color: '#FFFFFF', padding: 0 }, fit: 'fill' }, 0.5, before.current!, true);
  }, [recipe, source]);
  const setFrom = (clientX: number) => { const r = box.current!.getBoundingClientRect(); setPos(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100))); };
  return (
    <div className="compare" ref={box}
      onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); setFrom(e.clientX); }}
      onPointerMove={(e) => { if (e.buttons) setFrom(e.clientX); }}>
      <canvas ref={after} className="compare__img" role="img" aria-label={`${label}: after editing`} />
      <div className="compare__clip" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <canvas ref={before} className="compare__img" role="img" aria-label={`${label}: original photo`} />
      </div>
      <span className="compare__tag compare__tag--l mono" aria-hidden="true">BEFORE</span>
      <span className="compare__tag compare__tag--r mono" aria-hidden="true">AFTER</span>
      <div className="compare__handle" style={{ left: `${pos}%` }} role="slider" tabIndex={0} aria-label="Before and after divider"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pos)}
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - 5)); if (e.key === 'ArrowRight') setPos((p) => Math.min(100, p + 5)); }}>
        <span aria-hidden="true">⇆</span>
      </div>
    </div>
  );
}
