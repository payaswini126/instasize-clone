// Procedurally drawn demo "photos" so the studio works without an upload (no stock images, no copied assets).

export type Source = { el: CanvasImageSource; w: number; h: number };

const cache = new Map<string, HTMLCanvasElement>();
const SIZES: Record<string, [number, number]> = {
  'demo:sunset': [1600, 1200], 'demo:citrus': [1200, 1500], 'demo:hills': [2000, 1000], 'demo:confetti': [1400, 1400],
};
export const DEMOS = [
  { id: 'demo:sunset', label: 'Sunset sea' }, { id: 'demo:citrus', label: 'Citrus still life' },
  { id: 'demo:hills', label: 'Rolling hills' }, { id: 'demo:confetti', label: 'Party confetti' },
];

function rng(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

export function demoScene(id: string): Source {
  const [w, h] = SIZES[id] ?? SIZES['demo:sunset'];
  let c = cache.get(id);
  if (!c) {
    c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d')!;
    const r = rng(id.length * 977 + w);
    if (id === 'demo:citrus') {
      g.fillStyle = '#FFE9C7'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#FFB27A'; g.fillRect(0, h * 0.62, w, h * 0.38);
      g.fillStyle = 'rgba(36,20,51,.12)'; g.beginPath(); g.ellipse(w * 0.5, h * 0.66, w * 0.42, h * 0.05, 0, 0, Math.PI * 2); g.fill();
      const fruit = (x: number, y: number, rad: number, col: string, rind: string) => {
        g.fillStyle = rind; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
        g.fillStyle = col; g.beginPath(); g.arc(x, y, rad * 0.86, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = rad * 0.05;
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * rad * 0.84, y + Math.sin(a) * rad * 0.84); g.stroke(); }
      };
      fruit(w * 0.32, h * 0.56, w * 0.17, '#FFD34D', '#F2A900');
      fruit(w * 0.66, h * 0.6, w * 0.14, '#FF8A3D', '#E25D12');
      fruit(w * 0.52, h * 0.42, w * 0.12, '#C9F25B', '#6DAA2C');
      g.fillStyle = '#3E8E5A'; g.beginPath(); g.ellipse(w * 0.6, h * 0.28, w * 0.09, w * 0.035, -0.6, 0, Math.PI * 2); g.fill();
    } else if (id === 'demo:hills') {
      const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#9FD8FF'); sky.addColorStop(1, '#E8F6FF');
      g.fillStyle = sky; g.fillRect(0, 0, w, h);
      g.fillStyle = '#FFF6D6'; g.beginPath(); g.arc(w * 0.78, h * 0.24, h * 0.1, 0, Math.PI * 2); g.fill();
      const cols = ['#A7E8C9', '#6CC79A', '#3E9B70', '#2A6E52'];
      cols.forEach((col, i) => {
        g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 20) g.lineTo(x, h * (0.45 + i * 0.13) + Math.sin(x / (260 - i * 40) + i * 2) * h * 0.06);
        g.lineTo(w, h); g.fill();
      });
      g.fillStyle = '#fff';
      for (let i = 0; i < 4; i++) { const x = r() * w, y = h * (0.1 + r() * 0.2); g.beginPath(); g.ellipse(x, y, 90, 26, 0, 0, Math.PI * 2); g.ellipse(x + 50, y - 16, 60, 24, 0, 0, Math.PI * 2); g.fill(); }
    } else if (id === 'demo:confetti') {
      g.fillStyle = '#C6B8FF'; g.fillRect(0, 0, w, h);
      const cols = ['#FF8A3D', '#FFE27A', '#FF9ED2', '#A7E8C9', '#241433', '#FFFFFF', '#9FD8FF'];
      for (let i = 0; i < 260; i++) {
        g.save(); g.translate(r() * w, r() * h); g.rotate(r() * Math.PI); g.fillStyle = cols[i % cols.length];
        if (i % 3) g.fillRect(-14, -5, 28 + r() * 20, 10); else { g.beginPath(); g.arc(0, 0, 8 + r() * 10, 0, Math.PI * 2); g.fill(); }
        g.restore();
      }
      g.fillStyle = '#241433'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.18, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#FFE27A'; g.font = `800 ${w * 0.12}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('yay', w / 2, h / 2);
    } else {
      const sky = g.createLinearGradient(0, 0, 0, h * 0.62); sky.addColorStop(0, '#5B3A8C'); sky.addColorStop(0.5, '#FF7A8A'); sky.addColorStop(1, '#FFC46B');
      g.fillStyle = sky; g.fillRect(0, 0, w, h * 0.62);
      g.fillStyle = '#FFE9A8'; g.beginPath(); g.arc(w * 0.5, h * 0.6, h * 0.17, Math.PI, 0); g.fill();
      const sea = g.createLinearGradient(0, h * 0.6, 0, h); sea.addColorStop(0, '#E46F8E'); sea.addColorStop(1, '#2F2A6B');
      g.fillStyle = sea; g.fillRect(0, h * 0.6, w, h * 0.4);
      g.fillStyle = 'rgba(255,233,168,.75)';
      for (let i = 0; i < 18; i++) { const y = h * 0.63 + i * h * 0.018; const ww = w * (0.18 - i * 0.008); g.fillRect(w * 0.5 - ww / 2 + (r() - 0.5) * 30, y, ww, 4); }
      g.fillStyle = '#1D1640'; g.beginPath(); g.moveTo(w * 0.08, h * 0.78); g.lineTo(w * 0.2, h * 0.78); g.lineTo(w * 0.17, h * 0.82); g.lineTo(w * 0.1, h * 0.82); g.fill();
      g.fillRect(w * 0.14, h * 0.66, 5, h * 0.12);
    }
    cache.set(id, c);
  }
  return { el: c, w, h };
}
