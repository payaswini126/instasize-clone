import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FILTERS, FORMATS } from '../../../server/src/shared/catalog';
import { api, fmtBytes, type Project, type Stats } from '../api';
import { CountUp, Reveal, Tilt } from '../motion';
import { demoScene } from '../scenes';
import { renderRecipe } from '../render';
import { defaultRecipe } from '../types';
import { Footer } from '../components/Footer';

const BAR_COLS = ['#FF8A3D', '#C6B8FF', '#A7E8C9', '#FF9ED2', '#9FD8FF', '#FFE27A'];

function Thumb({ p }: { p: Project }) {
  const [url, setUrl] = useState(p.thumb ?? '');
  useEffect(() => {
    if (p.thumb || !p.source?.startsWith('demo:')) return;
    const c = renderRecipe(demoScene(p.source), { ...defaultRecipe(), ...p.recipe }, 0.3);
    setUrl(c.toDataURL('image/jpeg', 0.8));
  }, [p]);
  return url ? <img src={url} alt={`Thumbnail of ${p.name}`} loading="lazy" width={300} height={300} /> : <div className="thumb-ph" aria-hidden="true" />;
}

export function GalleryPage() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');
  const nav = useNavigate();
  const load = () => {
    api.projects().then((r) => setProjects(r.projects)).catch((e) => setError(e.message));
    api.stats().then(setStats).catch(() => undefined);
  };
  useEffect(load, []);

  const maxN = Math.max(1, ...(stats?.byFormat.map((f) => f.n) ?? [1]));
  return (
    <>
      <main id="main" className="gallery">
        <p className="mono kicker">GALLERY · PRIVATE TO THIS BROWSER</p>
        <h1 className="studio__title">Your edits</h1>
        {error && <p className="alert" role="alert">{error}</p>}
        {stats && (
          <section className="kpis" aria-label="Gallery stats">
            <div className="kpi kpi--orange"><span className="mono">EDITS SAVED</span><strong><CountUp to={stats.edits} /></strong></div>
            <div className="kpi kpi--lilac"><span className="mono">BYTES SHAVED</span><strong>{fmtBytes(stats.bytesSaved)}</strong></div>
            <div className="kpi kpi--mint">
              <span className="mono">AVERAGE SAVING</span>
              <div className="gauge" role="img" aria-label={`${stats.savedPct}% smaller on average`}>
                <svg viewBox="0 0 120 64" aria-hidden="true"><path d="M10 60a50 50 0 0 1 100 0" className="gauge__bg" /><path d="M10 60a50 50 0 0 1 100 0" className="gauge__fg" style={{ strokeDasharray: `${(stats.savedPct / 100) * 157} 200` }} /></svg>
                <strong><CountUp to={stats.savedPct} suffix="%" /></strong>
              </div>
            </div>
            <div className="kpi kpi--white kpi--wide">
              <span className="mono">FORMATS YOU USE</span>
              <ul className="bars">
                {stats.byFormat.map((f, i) => (
                  <li key={f.id}><span className="bars__label">{f.platform} {f.label}</span>
                    <span className="bars__track"><span className="bars__fill" style={{ width: `${(f.n / maxN) * 100}%`, background: BAR_COLS[i % BAR_COLS.length] }} /></span>
                    <span className="mono">{f.n}</span></li>
                ))}
              </ul>
            </div>
          </section>
        )}
        <section aria-label="Saved edits">
          {projects === null ? <p className="muted">Loading your gallery…</p> : projects.length === 0 ? (
            <p className="empty">Nothing here yet. <Link to="/studio">Resize a photo</Link> and press “Save to gallery”.</p>
          ) : (
            <ul className="cards">
              {projects.map((p, i) => {
                const f = FORMATS.find((x) => x.id === p.formatId);
                return (
                  <Reveal as="li" key={p.id} delay={(i % 4) * 70}>
                    <Tilt className="card" max={6}>
                      <div className="card__img"><Thumb p={p} /></div>
                      <div className="card__meta">
                        <h2 className="card__title">{p.name}</h2>
                        <p className="mono card__sub">{f ? `${f.platform} ${f.label}` : p.formatId === 'custom' ? 'Custom size' : 'Original ratio'} · {FILTERS.find((x) => x.id === p.filterId)?.name}</p>
                        <p className="card__weigh">{fmtBytes(p.bytesIn)} → <strong>{fmtBytes(p.bytesOut)}</strong>{p.demo && <span className="sticker-sm">demo</span>}</p>
                        <div className="row-wrap">
                          <button type="button" className="chip" onClick={() => nav(`/studio?project=${p.id}`)}>Open in studio</button>
                          <button type="button" className="chip chip--danger" aria-label={`Delete ${p.name}`}
                            onClick={async () => { await api.remove(p.id).catch((e) => setError(e.message)); load(); }}>Delete</button>
                        </div>
                      </div>
                    </Tilt>
                  </Reveal>
                );
              })}
            </ul>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
