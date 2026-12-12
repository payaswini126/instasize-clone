import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { FILTERS, FORMATS, filterCss } from '../../../server/src/shared/catalog';
import { api, fmtBytes } from '../api';
import { PillTabs } from '../components/PillTabs';
import { DEMOS, demoScene, type Source } from '../scenes';
import { blobToDataUrl, loadImage, outSize, renderRecipe, shrink, toBlob } from '../render';
import { defaultRecipe, type Recipe } from '../types';
import { prefersReducedMotion, withViewTransition } from '../motion';

type Tab = 'size' | 'border' | 'filter' | 'adjust' | 'export';
type SrcState = { kind: 'demo'; id: string; name: string } | { kind: 'upload'; dataUrl: string; name: string };
const SWATCHES = ['#FFFFFF', '#FFF4E6', '#241433', '#FF8A3D', '#FFE27A', '#FF9ED2', '#A7E8C9', '#9FD8FF', '#C6B8FF'];
const TYPES: { id: Recipe['export']['type']; label: string; ext: string }[] = [
  { id: 'image/jpeg', label: 'JPEG', ext: 'jpg' }, { id: 'image/webp', label: 'WebP', ext: 'webp' }, { id: 'image/png', label: 'PNG', ext: 'png' },
];

function Slider({ label, value, min, max, step = 1, onChange, unit = '' }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; unit?: string }) {
  const id = 'sl-' + label.replace(/\W+/g, '-').toLowerCase();
  return (
    <div className="slider">
      <label htmlFor={id}><span>{label}</span><output htmlFor={id} className="mono">{step < 1 ? value.toFixed(2) : Math.round(value)}{unit}</output></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

export function StudioPage() {
  const [params, setParams] = useSearchParams();
  const [srcState, setSrcState] = useState<SrcState>({ kind: 'demo', id: 'demo:sunset', name: 'Sunset sea' });
  const [src, setSrc] = useState<Source | null>(null);
  const [bytesIn, setBytesIn] = useState(0);
  const [recipe, setRecipe] = useState<Recipe>(defaultRecipe());
  const [tab, setTab] = useState<Tab>('size');
  const [compare, setCompare] = useState(false);
  const [out, setOut] = useState<{ blob: Blob; url: string } | null>(null);
  const [encoding, setEncoding] = useState(false);
  const [suggest, setSuggest] = useState<{ id: string; label: string; platform: string; score: number }[]>([]);
  const [thumb, setThumb] = useState('');
  const [toast, setToast] = useState('');
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [saving, setSaving] = useState(false);
  const [drop, setDrop] = useState(false);
  const [error, setError] = useState('');
  const preview = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const saveBtn = useRef<HTMLButtonElement>(null);

  const set = useCallback(<K extends keyof Recipe>(k: K, v: Recipe[K]) => setRecipe((r) => ({ ...r, [k]: v })), []);
  const flash = (t: string) => { setToast(t); window.setTimeout(() => setToast(''), 2600); };

  // load the source (demo canvas or uploaded data URL) and measure its "original" size in bytes
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (srcState.kind === 'demo') {
          const s = demoScene(srcState.id);
          if (!alive) return;
          setSrc(s);
          const png = await toBlob(s.el as HTMLCanvasElement, 'image/png', 1);
          if (alive) setBytesIn(png.size);
        } else {
          const s = await loadImage(srcState.dataUrl);
          if (alive) setSrc(s);
        }
      } catch (e) { setError((e as Error).message); }
    })();
    return () => { alive = false; };
  }, [srcState]);

  // per-source helpers: small thumbnail for filter swatches + server format suggestions
  useEffect(() => {
    if (!src) return;
    shrink(src, 160, 0.8).then(setThumb).catch(() => setThumb(''));
    api.suggest(src.w, src.h).then((r) => setSuggest(r.suggestions)).catch(() => setSuggest([]));
  }, [src]);

  // reopen a saved edit: /studio?project=12
  useEffect(() => {
    const id = Number(params.get('project'));
    if (!id) return;
    api.project(id).then(({ project }) => {
      setRecipe({ ...defaultRecipe(), ...project.recipe });
      if (project.source?.startsWith('demo:')) setSrcState({ kind: 'demo', id: project.source, name: project.name });
      else if (project.source) { setSrcState({ kind: 'upload', dataUrl: project.source, name: project.name }); setBytesIn(project.bytesIn); }
      setSaveName(project.name);
      flash(`Opened “${project.name}”`);
    }).catch((e) => setError(e.message));
  }, [params]);

  // live preview (scaled so the long side is ~900px)
  useEffect(() => {
    if (!src || !preview.current) return;
    const id = requestAnimationFrame(() => {
      const o = outSize(recipe, src);
      const s = Math.min(1, 900 / Math.max(o.w, o.h));
      renderRecipe(src, recipe, s, preview.current!, compare);
    });
    return () => cancelAnimationFrame(id);
  }, [src, recipe, compare]);

  // full-size encode (debounced) for the real output size + download
  useEffect(() => {
    if (!src) return;
    setEncoding(true);
    const t = window.setTimeout(async () => {
      try {
        const c = renderRecipe(src, recipe, recipe.export.scale);
        const blob = await toBlob(c, recipe.export.type, recipe.export.quality);
        setOut((prev) => { if (prev) URL.revokeObjectURL(prev.url); return { blob, url: URL.createObjectURL(blob) }; });
      } catch (e) { setError((e as Error).message); } finally { setEncoding(false); }
    }, 350);
    return () => window.clearTimeout(t);
  }, [src, recipe]);

  const size = src ? outSize(recipe, src) : { w: 0, h: 0 };
  const finalW = Math.round(size.w * recipe.export.scale), finalH = Math.round(size.h * recipe.export.scale);
  const fmt = FORMATS.find((f) => f.id === recipe.formatId);
  const ext = TYPES.find((t) => t.id === recipe.export.type)!.ext;
  const saved = out && bytesIn ? Math.round((1 - out.blob.size / bytesIn) * 100) : 0;

  async function onFile(file?: File | null) {
    if (!file) return;
    setError('');
    if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(file.type)) { setError('Please pick a JPEG, PNG, WebP, GIF or AVIF image.'); return; }
    if (file.size > 25_000_000) { setError('That photo is over 25 MB. Try a smaller one.'); return; }
    const url = await blobToDataUrl(file);
    setBytesIn(file.size);
    setSrcState({ kind: 'upload', dataUrl: url, name: file.name.replace(/\.[^.]+$/, '').slice(0, 50) || 'My photo' });
    setRecipe((r) => ({ ...r, zoom: 1, panX: 0, panY: 0, rotate: 0, flip: false }));
    setParams({}, { replace: true });
  }

  // drag the photo inside the frame to move the crop window
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const onDown = (e: React.PointerEvent) => { drag.current = { x: e.clientX, y: e.clientY, px: recipe.panX, py: recipe.panY }; (e.target as HTMLElement).setPointerCapture(e.pointerId); };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current || !preview.current) return;
    const r = preview.current.getBoundingClientRect();
    const k = 2.4 / Math.max(1, recipe.zoom);
    setRecipe((rc) => ({ ...rc, panX: Math.max(-1, Math.min(1, drag.current!.px + ((e.clientX - drag.current!.x) / r.width) * k)), panY: Math.max(-1, Math.min(1, drag.current!.py + ((e.clientY - drag.current!.y) / r.height) * k)) }));
  };
  const onUp = () => { drag.current = null; };

  async function doSave() {
    if (!src || !out) return;
    setSaving(true);
    try {
      const source = srcState.kind === 'demo' ? srcState.id : await shrink(src, 1600, 0.85);
      const small = renderRecipe(src, recipe, Math.min(1, 360 / Math.max(size.w, size.h)));
      const thumbUrl = await blobToDataUrl(await toBlob(small, 'image/jpeg', 0.8));
      const { project } = await api.save({ name: saveName.trim() || 'Untitled edit', source, thumb: thumbUrl, recipe, bytesIn, bytesOut: out.blob.size });
      setSaveOpen(false);
      flash(`Saved “${project.name}” to your gallery`);
    } catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  }

  const tabs = useMemo(() => [
    { id: 'size' as Tab, label: 'Size' }, { id: 'border' as Tab, label: 'Border' }, { id: 'filter' as Tab, label: 'Filter' },
    { id: 'adjust' as Tab, label: 'Adjust' }, { id: 'export' as Tab, label: 'Export' },
  ], []);
  const reduce = prefersReducedMotion();

  return (
    <main id="main" className="studio">
      <div className="studio__head">
        <div>
          <p className="mono kicker">STUDIO · {srcState.kind === 'demo' ? 'DEMO PHOTO' : 'YOUR PHOTO'} · {src ? `${src.w}×${src.h}` : '…'}</p>
          <h1 className="studio__title">Resize studio</h1>
        </div>
        <div className="sources" aria-label="Choose a photo">
          <button type="button" className={`drop ${drop ? 'is-over' : ''}`} onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrop(true); }} onDragLeave={() => setDrop(false)}
            onDrop={(e) => { e.preventDefault(); setDrop(false); onFile(e.dataTransfer.files?.[0]); }}>
            <span aria-hidden="true">＋</span> Upload or drop a photo
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} aria-label="Upload a photo" />
          {DEMOS.map((d) => (
            <button key={d.id} type="button" className={`demo-chip ${srcState.kind === 'demo' && srcState.id === d.id ? 'is-on' : ''}`}
              onClick={() => { setSrcState({ kind: 'demo', id: d.id, name: d.label }); setParams({}, { replace: true }); }}>
              {d.label}
            </button>
          ))}
        </div>
      </div>
      {error && <p className="alert" role="alert">{error} <button type="button" onClick={() => setError('')}>Dismiss</button></p>}

      <div className="studio__grid">
        <section className="stage" aria-label="Preview">
          <div className="stage__frame">
            <canvas ref={preview} className={`stage__canvas ${recipe.fit === 'fill' || recipe.zoom > 1 ? 'is-pannable' : ''}`} role="img"
              aria-label={`Preview of ${srcState.name} as ${fmt ? `${fmt.platform} ${fmt.label}` : 'custom size'}, ${finalW} by ${finalH} pixels`}
              onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
          </div>
          <div className="stage__bar">
            <span className="mono chip-dark">{finalW} × {finalH}</span>
            <button type="button" className="btn btn--ghost" onPointerDown={() => setCompare(true)} onPointerUp={() => setCompare(false)} onPointerLeave={() => setCompare(false)}
              onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') setCompare(true); }} onKeyUp={() => setCompare(false)} aria-pressed={compare}>
              Hold to see original
            </button>
            {(recipe.fit === 'fill' || recipe.zoom > 1) && <span className="hint">Drag the photo to move the crop</span>}
          </div>
          <div className="weigh" aria-live="polite">
            <div className="weigh__cell"><span className="mono">ORIGINAL</span><strong>{bytesIn ? fmtBytes(bytesIn) : '…'}</strong></div>
            <div className="weigh__arrow" aria-hidden="true">→</div>
            <div className="weigh__cell weigh__cell--out"><span className="mono">FITSY {ext.toUpperCase()}</span><strong>{out ? fmtBytes(out.blob.size) : '…'}</strong></div>
            <div className={`weigh__badge ${saved >= 0 ? '' : 'is-up'}`}>{encoding ? 'measuring…' : saved >= 0 ? `${saved}% lighter` : `${-saved}% heavier`}</div>
          </div>
        </section>

        <section className="panel" aria-label="Edit controls">
          <PillTabs tabs={tabs} value={tab} onChange={(t) => withViewTransition(() => setTab(t))} label="Edit tools" idPrefix="studio" mode="tabs" />
          <div className="panel__body" role="tabpanel" id="studio-panel" aria-labelledby={`studio-tab-${tab}`}>
            {tab === 'size' && (
              <>
                {suggest.length > 0 && (
                  <div className="suggest">
                    <h2 className="panel__h">Best fits for this photo</h2>
                    <div className="row-wrap">
                      {suggest.map((s) => (
                        <button key={s.id} type="button" className="chip" onClick={() => set('formatId', s.id)}>{s.platform} {s.label} <span className="mono">{s.score}%</span></button>
                      ))}
                    </div>
                  </div>
                )}
                <h2 className="panel__h">Canvas size</h2>
                <div className="formats">
                  {[...FORMATS, { id: 'original', platform: 'Keep', label: 'Original ratio', w: src?.w ?? 0, h: src?.h ?? 0, color: '#FFFFFF' }, { id: 'custom', platform: 'Any', label: 'Custom size', w: recipe.custom?.w ?? 1200, h: recipe.custom?.h ?? 1200, color: '#FFF4E6' }].map((f) => (
                    <button key={f.id} type="button" className={`fmt ${recipe.formatId === f.id ? 'is-on' : ''}`} style={{ ['--c' as string]: f.color }}
                      aria-pressed={recipe.formatId === f.id}
                      onClick={() => setRecipe((r) => ({ ...r, formatId: f.id, custom: f.id === 'custom' ? r.custom ?? { w: 1200, h: 1200 } : r.custom }))}>
                      <span className="fmt__shape" aria-hidden="true" style={{ aspectRatio: `${Math.max(1, f.w)} / ${Math.max(1, f.h)}` }} />
                      <span className="fmt__name">{f.platform}</span><span className="fmt__label">{f.label}</span>
                    </button>
                  ))}
                </div>
                {recipe.formatId === 'custom' && (
                  <div className="custom">
                    {(['w', 'h'] as const).map((k) => (
                      <label key={k}>{k === 'w' ? 'Width' : 'Height'} (px)
                        <input type="number" min={64} max={4096} value={recipe.custom?.[k] ?? 1200}
                          onChange={(e) => { const v = Math.max(64, Math.min(4096, Number(e.target.value) || 64)); setRecipe((r) => ({ ...r, custom: { w: r.custom?.w ?? 1200, h: r.custom?.h ?? 1200, [k]: v } })); }} />
                      </label>
                    ))}
                  </div>
                )}
                <h2 className="panel__h">Fit</h2>
                <PillTabs tabs={[{ id: 'fit', label: 'Fit (no crop)' }, { id: 'fill', label: 'Fill (crop)' }]} value={recipe.fit} onChange={(v) => set('fit', v)} label="Fit mode" idPrefix="fit" />
                <Slider label="Zoom" value={recipe.zoom} min={1} max={4} step={0.05} onChange={(v) => set('zoom', v)} unit="×" />
                <div className="row-wrap">
                  <button type="button" className="chip" onClick={() => set('rotate', ((recipe.rotate + 90) % 360) as Recipe['rotate'])}>↻ Rotate 90°</button>
                  <button type="button" className="chip" aria-pressed={recipe.flip} onClick={() => set('flip', !recipe.flip)}>⇋ Flip</button>
                  <button type="button" className="chip" onClick={() => setRecipe((r) => ({ ...r, zoom: 1, panX: 0, panY: 0 }))}>⌖ Re-centre</button>
                </div>
              </>
            )}
            {tab === 'border' && (
              <>
                <h2 className="panel__h">Border style</h2>
                <PillTabs tabs={[{ id: 'color', label: 'Solid' }, { id: 'blur', label: 'Blur' }, { id: 'gradient', label: 'Gradient' }]} value={recipe.border.kind}
                  onChange={(v) => set('border', { ...recipe.border, kind: v })} label="Border style" idPrefix="border" />
                <Slider label="Border width" value={recipe.border.padding} min={0} max={30} onChange={(v) => set('border', { ...recipe.border, padding: v })} unit="%" />
                <Slider label="Corner radius" value={recipe.border.radius} min={0} max={30} onChange={(v) => set('border', { ...recipe.border, radius: v })} unit="%" />
                {recipe.border.kind !== 'blur' && (
                  <>
                    <h2 className="panel__h">{recipe.border.kind === 'gradient' ? 'From colour' : 'Colour'}</h2>
                    <div className="swatches">
                      {SWATCHES.map((c) => <button key={c} type="button" className={`sw ${recipe.border.color === c ? 'is-on' : ''}`} style={{ background: c }} aria-label={`Colour ${c}`} aria-pressed={recipe.border.color === c} onClick={() => set('border', { ...recipe.border, color: c })} />)}
                      <label className="sw sw--pick" aria-label="Pick any colour"><input type="color" value={recipe.border.color} onChange={(e) => set('border', { ...recipe.border, color: e.target.value.toUpperCase() })} /></label>
                    </div>
                  </>
                )}
                {recipe.border.kind === 'gradient' && (
                  <>
                    <h2 className="panel__h">To colour</h2>
                    <div className="swatches">
                      {SWATCHES.map((c) => <button key={c} type="button" className={`sw ${recipe.border.color2 === c ? 'is-on' : ''}`} style={{ background: c }} aria-label={`Second colour ${c}`} aria-pressed={recipe.border.color2 === c} onClick={() => set('border', { ...recipe.border, color2: c })} />)}
                    </div>
                  </>
                )}
              </>
            )}
            {tab === 'filter' && (
              <>
                <h2 className="panel__h">Filters</h2>
                <div className="filters">
                  {FILTERS.map((f) => (
                    <button key={f.id} type="button" className={`flt ${recipe.filterId === f.id ? 'is-on' : ''}`} aria-pressed={recipe.filterId === f.id} onClick={() => set('filterId', f.id)}>
                      {thumb ? <img src={thumb} alt="" width={84} height={84} style={{ filter: filterCss(f, { brightness: 0, contrast: 0, saturation: 0, warmth: 0 }) }} /> : <span className="flt__ph" />}
                      <span className="flt__name"><span aria-hidden="true">{f.emoji}</span> {f.name}</span>
                    </button>
                  ))}
                </div>
                <p className="muted">{FILTERS.find((f) => f.id === recipe.filterId)?.blurb}</p>
              </>
            )}
            {tab === 'adjust' && (
              <>
                <h2 className="panel__h">Fine-tune</h2>
                <Slider label="Brightness" value={recipe.adjust.brightness} min={-50} max={50} onChange={(v) => set('adjust', { ...recipe.adjust, brightness: v })} />
                <Slider label="Contrast" value={recipe.adjust.contrast} min={-50} max={50} onChange={(v) => set('adjust', { ...recipe.adjust, contrast: v })} />
                <Slider label="Saturation" value={recipe.adjust.saturation} min={-100} max={100} onChange={(v) => set('adjust', { ...recipe.adjust, saturation: v })} />
                <Slider label="Warmth" value={recipe.adjust.warmth} min={-50} max={50} onChange={(v) => set('adjust', { ...recipe.adjust, warmth: v })} />
                <Slider label="Vignette" value={recipe.adjust.vignette} min={0} max={100} onChange={(v) => set('adjust', { ...recipe.adjust, vignette: v })} />
                <button type="button" className="chip" onClick={() => set('adjust', defaultRecipe().adjust)}>Reset adjustments</button>
              </>
            )}
            {tab === 'export' && (
              <>
                <h2 className="panel__h">File type</h2>
                <PillTabs tabs={TYPES.map((t) => ({ id: t.id, label: t.label }))} value={recipe.export.type} onChange={(v) => set('export', { ...recipe.export, type: v })} label="File type" idPrefix="type" />
                {recipe.export.type !== 'image/png' && <Slider label="Quality" value={recipe.export.quality} min={0.3} max={1} step={0.01} onChange={(v) => set('export', { ...recipe.export, quality: v })} />}
                <Slider label="Output scale" value={recipe.export.scale} min={0.25} max={1} step={0.05} onChange={(v) => set('export', { ...recipe.export, scale: v })} unit="×" />
                <p className="muted">Exports at {finalW} × {finalH} px. Everything is processed in your browser; only saved edits reach the server.</p>
              </>
            )}
          </div>
          <div className="panel__actions">
            <a className={`btn btn--orange ${!out ? 'is-disabled' : ''}`} href={out?.url} download={`fitsy-${recipe.formatId}-${finalW}x${finalH}.${ext}`} aria-disabled={!out}
              onClick={() => out && flash(`Downloaded ${fmtBytes(out.blob.size)} ${ext.toUpperCase()}`)}>
              Download {ext.toUpperCase()}
            </a>
            <button ref={saveBtn} type="button" className="btn btn--ink" onClick={() => { setSaveName((n) => n || `${srcState.name}, ${fmt ? fmt.label.toLowerCase() : 'custom'}`); setSaveOpen(true); }}>Save to gallery</button>
            <Link to="/gallery" className="btn btn--ghost">Open gallery</Link>
          </div>
        </section>
      </div>

      <AnimatePresence>
        {saveOpen && (
          <motion.div className="modal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => { if (e.target === e.currentTarget) setSaveOpen(false); }}>
            <motion.form className="modal__card" role="dialog" aria-modal="true" aria-labelledby="save-title"
              initial={reduce ? false : { scale: 0.6, y: 120, borderRadius: 999 }} animate={{ scale: 1, y: 0, borderRadius: 32 }} exit={reduce ? undefined : { scale: 0.7, y: 80, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              onSubmit={(e) => { e.preventDefault(); doSave(); }} onKeyDown={(e) => { if (e.key === 'Escape') setSaveOpen(false); }}>
              <h2 id="save-title">Save this edit</h2>
              <p className="muted">Keeps the recipe {srcState.kind === 'upload' ? 'and a 1600px copy of your photo ' : ''}in your private demo gallery.</p>
              <label htmlFor="save-name">Name</label>
              <input id="save-name" autoFocus maxLength={60} value={saveName} onChange={(e) => setSaveName(e.target.value)} />
              <div className="row-wrap">
                <button type="submit" className="btn btn--orange" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
                <button type="button" className="btn btn--ghost" onClick={() => setSaveOpen(false)}>Cancel</button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
      <div className={`toast ${toast ? 'is-on' : ''}`} role="status" aria-live="polite">{toast}</div>
    </main>
  );
}
