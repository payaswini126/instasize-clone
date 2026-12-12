import { useEffect, useRef, useState } from 'react';
import { FORMATS } from '../../../server/src/shared/catalog';
import { demoScene } from '../scenes';
import { prefersReducedMotion } from '../motion';

type Bit = { x: number; y: number; vx: number; vy: number; s: number; c: string; r: number; vr: number };
const COLS = ['#FF8A3D', '#FFE27A', '#FF9ED2', '#A7E8C9', '#9FD8FF', '#C6B8FF', '#241433'];
const RATIOS = [...FORMATS].sort((a, b) => a.w / a.h - b.w / b.h);

/**
 * "Ratio morph" hero: a photo frame that reshapes into each social format.
 * Cursor X picks the aspect ratio, dragging spins the frame (with a little fling), scrolling widens the border.
 * Pixel confetti flees the cursor. Pure canvas 2D; a still frame is drawn when reduced motion is on.
 */
export function RatioHero() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [hud, setHud] = useState({ label: 'Instagram · Portrait post', w: 1080, h: 1350, x: 0.5, y: 0.5, pad: 6 });

  useEffect(() => {
    const cv = ref.current!;
    const g = cv.getContext('2d')!;
    const photo = demoScene('demo:sunset');
    const reduce = prefersReducedMotion();
    let W = 0, H = 0, dpr = 1;
    const ptr = { x: 0.62, y: 0.5, tx: 0.62, ty: 0.5, inside: false };
    let angle = -0.06, spin = 0, dragging = false, lastX = 0;
    let ratio = 1080 / 1350, pad = 0.06;
    let bits: Bit[] = [];
    const resize = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const n = W < 600 ? 34 : 70;
      bits = Array.from({ length: n }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4,
        s: 6 + Math.random() * 12, c: COLS[i % COLS.length], r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.02 }));
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(cv);

    const toLocal = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
    const move = (e: PointerEvent) => {
      const p = toLocal(e); ptr.tx = p.x; ptr.ty = p.y; ptr.inside = true;
      if (dragging) { spin = (e.clientX - lastX) * 0.004; angle += spin; lastX = e.clientX; }
    };
    const down = (e: PointerEvent) => { dragging = true; lastX = e.clientX; cv.setPointerCapture(e.pointerId); };
    const up = () => { dragging = false; };
    const leave = () => { ptr.inside = false; };
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', leave);

    let raf = 0, frame = 0;
    const draw = () => {
      frame++;
      ptr.x += (ptr.tx - ptr.x) * 0.08; ptr.y += (ptr.ty - ptr.y) * 0.08;
      // cursor X → index into the formats sorted by aspect ratio
      const idx = Math.max(0, Math.min(RATIOS.length - 1, Math.round(ptr.x * (RATIOS.length - 1))));
      const f = RATIOS[idx];
      ratio += (f.w / f.h - ratio) * 0.12;
      const scrollK = Math.min(1, window.scrollY / Math.max(1, H * 0.8));
      pad += (0.04 + scrollK * 0.16 - pad) * 0.12;
      if (!dragging) { spin *= 0.95; angle += spin; angle += (-0.06 + (ptr.y - 0.5) * 0.12 - angle) * 0.02; }

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      // pixel confetti
      const mx = ptr.x * W, my = ptr.y * H;
      for (const b of bits) {
        if (ptr.inside && !reduce) {
          const dx = b.x - mx, dy = b.y - my, d2 = dx * dx + dy * dy;
          if (d2 < 140 * 140) { const k = (1 - Math.sqrt(d2) / 140) * 0.9; b.vx += (dx / (Math.sqrt(d2) + 1)) * k; b.vy += (dy / (Math.sqrt(d2) + 1)) * k; }
        }
        b.vx *= 0.96; b.vy *= 0.96; b.x += b.vx + Math.sin(frame / 90 + b.s) * 0.15; b.y += b.vy + Math.cos(frame / 110 + b.s) * 0.15; b.r += b.vr;
        if (b.x < -20) b.x = W + 20; if (b.x > W + 20) b.x = -20; if (b.y < -20) b.y = H + 20; if (b.y > H + 20) b.y = -20;
        g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.globalAlpha = 0.85;
        const rr = b.s * 0.3; g.beginPath(); g.roundRect(-b.s / 2, -b.s / 2, b.s, b.s, rr); g.fill(); g.restore();
      }
      // the frame
      const maxW = Math.min(W * (W < 760 ? 0.8 : 0.62), 520), maxH = H * 0.72;
      let fw = maxW, fh = fw / ratio; if (fh > maxH) { fh = maxH; fw = fh * ratio; }
      const cx = W * (W < 760 ? 0.5 : 0.68), cy = H * 0.5;
      g.save(); g.translate(cx, cy); g.rotate(angle);
      g.fillStyle = '#241433'; g.beginPath(); g.roundRect(-fw / 2 + 10, -fh / 2 + 12, fw, fh, 22); g.fill(); // hard shadow
      g.fillStyle = f.color; g.beginPath(); g.roundRect(-fw / 2, -fh / 2, fw, fh, 22); g.fill();
      g.lineWidth = 3; g.strokeStyle = '#241433'; g.stroke();
      const p = Math.min(fw, fh) * pad;
      const iw = fw - 2 * p, ih = fh - 2 * p;
      const s = Math.min(iw / photo.w, ih / photo.h);
      g.save(); g.beginPath(); g.roundRect(-iw / 2, -ih / 2, iw, ih, 12); g.clip();
      g.fillStyle = '#FFF6EC'; g.fillRect(-iw / 2, -ih / 2, iw, ih);
      g.drawImage(photo.el, -photo.w * s / 2, -photo.h * s / 2, photo.w * s, photo.h * s);
      g.restore();
      // corner crop marks
      g.strokeStyle = '#241433'; g.lineWidth = 4; g.lineCap = 'round';
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = (sx * fw) / 2 + sx * 12, y = (sy * fh) / 2 + sy * 12;
        g.beginPath(); g.moveTo(x, y - sy * 22); g.lineTo(x, y); g.lineTo(x - sx * 22, y); g.stroke();
      }
      g.restore();
      if (frame % 6 === 0) setHud({ label: `${f.platform} · ${f.label}`, w: f.w, h: f.h, x: ptr.x, y: ptr.y, pad: Math.round(pad * 100) });
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    if (reduce) { draw(); draw(); } else raf = requestAnimationFrame(draw);
    const onScroll = () => { if (reduce) draw(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('scroll', onScroll);
      cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerdown', down);
      cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); cv.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <div className="hero-stage">
      <canvas ref={ref} className="hero-canvas" role="img" aria-label="Interactive photo frame that changes to each social media size as you move your cursor" />
      <div className="hud hud--tl" aria-hidden="true">
        <span>FRAME · {hud.label.toUpperCase()}</span>
        <span>{hud.w} × {hud.h} PX · BORDER {hud.pad}%</span>
      </div>
      <div className="hud hud--br" aria-hidden="true">
        <span>X {hud.x.toFixed(2)} · Y {hud.y.toFixed(2)}</span>
        <span>DIRECTIONS: 1. MOVE TO RESIZE 2. DRAG TO SPIN 3. SCROLL TO PAD</span>
      </div>
    </div>
  );
}
