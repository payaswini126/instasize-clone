import { Link } from 'react-router-dom';
import { FILTERS, FORMATS } from '../../../server/src/shared/catalog';
import { Compare } from '../components/Compare';
import { Footer } from '../components/Footer';
import { RatioHero } from '../components/RatioHero';
import { Marquee, Reveal, TextEffect, Tilt, useMagnetic } from '../motion';

const STEPS = [
  { n: '01', t: 'Drop a photo', d: 'Upload any JPEG, PNG or WebP, or play with one of four built-in demo photos. Nothing leaves your browser unless you save it.', c: 'var(--peach)' },
  { n: '02', t: 'Pick where it’s going', d: 'Nine social canvases, the original ratio or any custom size. Fitsy suggests the closest fits for your photo’s shape.', c: 'var(--lilac)' },
  { n: '03', t: 'Border it, never crop it', d: 'Fit the whole picture with a solid, blurred or gradient border, or switch to fill and drag the crop window yourself.', c: 'var(--mint)' },
  { n: '04', t: 'Ship it lighter', d: 'Choose JPEG, WebP or PNG and a quality level, and watch the real output size update before you download.', c: 'var(--butter)' },
];

export function Landing() {
  const cta = useMagnetic<HTMLAnchorElement>(0.3);
  return (
    <>
      <main id="main">
        <section className="hero">
          <div className="hero__copy">
            <p className="mono kicker">2026 EDITION · PROJECT INSTASIZE-CLONE · FITSY</p>
            <h1 className="hero__title">
              <TextEffect text="Every photo," /> <br />
              <em className="serif">every</em> <TextEffect text="feed, perfectly fit." delay={0.25} />
            </h1>
            <p className="hero__lede">Fitsy resizes your photos for Instagram, YouTube, LinkedIn, Pinterest and more without awkward crops. Add borders and filters, then download a smaller file in seconds.</p>
            <div className="row-wrap">
              <Link ref={cta} to="/studio" className="btn btn--orange btn--big">Open the studio</Link>
              <Link to="/gallery" className="btn btn--ghost btn--big">See saved edits</Link>
            </div>
            <ul className="stickers" aria-label="Highlights">
              <li className="sticker s1">no crop needed ✂️</li>
              <li className="sticker s2">9 formats</li>
              <li className="sticker s3">in-browser 🔒</li>
            </ul>
          </div>
          <RatioHero />
          <a href="#how" className="scroll-cue mono"><span aria-hidden="true">↓</span> Scroll to continue</a>
        </section>

        <Marquee items={FORMATS.map((f) => `${f.platform} ${f.label} ${f.w}×${f.h}`)} />

        <section id="how" className="how">
          <div className="how__sticky">
            <Reveal><p className="mono kicker">HOW IT WORKS</p></Reveal>
            <Reveal delay={80}><h2 className="h2">Four taps from <em className="serif">camera roll</em> to posted.</h2></Reveal>
            <Reveal delay={160}><p className="muted">The whole editor runs on a canvas in your browser. The server only stores the edits you choose to save, so you can reopen them later.</p></Reveal>
          </div>
          <ol className="how__steps">
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.n} delay={i * 60} className="step" style={{ background: s.c }}>
                <span className="step__n mono">{s.n}</span>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </Reveal>
            ))}
          </ol>
        </section>

        <section id="formats" className="formats-sec">
          <Reveal variant="wipe"><h2 className="h2 h2--center">One photo, <em className="serif">nine</em> shapes.</h2></Reveal>
          <ul className="fgrid">
            {FORMATS.map((f, i) => (
              <Reveal as="li" key={f.id} delay={(i % 3) * 60}>
                <Tilt className="fcard" max={8} style={{ background: f.color }}>
                  <span className="fcard__shape" style={{ aspectRatio: `${f.w} / ${f.h}` }} aria-hidden="true" />
                  <h3>{f.platform}</h3>
                  <p>{f.label}</p>
                  <span className="mono fcard__px">{f.w} × {f.h}</span>
                </Tilt>
              </Reveal>
            ))}
          </ul>
        </section>

        <section className="bento">
          <Reveal className="tile tile--ink tile--wide">
            <p className="mono kicker kicker--light">BEFORE / AFTER</p>
            <h2 className="h3">Drag to compare a Mango filter with a cream border.</h2>
            <Compare label="Sunset photo" recipe={{ formatId: 'ig-portrait', filterId: 'mango', border: { kind: 'color', color: '#FFF4E6', color2: '#C6B8FF', padding: 8, radius: 6 }, adjust: { brightness: 0, contrast: 0, saturation: 0, warmth: 10, vignette: 30 } }} />
          </Reveal>
          <Reveal className="tile tile--pink" delay={80}>
            <h2 className="h3">{FILTERS.length - 1} filters with snack names</h2>
            <ul className="flt-chips">{FILTERS.slice(1).map((f) => <li key={f.id}><span aria-hidden="true">{f.emoji}</span> {f.name}</li>)}</ul>
          </Reveal>
          <Reveal className="tile tile--butter" delay={120}>
            <h2 className="h3">Blur borders</h2>
            <p>Fill the empty space with a soft, blown-up copy of the photo itself, like the frosted look on stories.</p>
          </Reveal>
          <Reveal className="tile tile--mint" delay={160}>
            <h2 className="h3">Real file sizes</h2>
            <p>Fitsy encodes the actual export as you edit, so “70% lighter” is measured, not guessed.</p>
          </Reveal>
          <Reveal className="tile tile--sky" delay={200}>
            <h2 className="h3">A gallery that remembers</h2>
            <p>Save an edit and reopen it later with every slider exactly where you left it.</p>
          </Reveal>
        </section>

        <section className="cta">
          <Reveal variant="pop"><h2 className="h2 h2--center">Your next post deserves <em className="serif">the whole</em> picture.</h2></Reveal>
          <Link to="/studio" className="btn btn--ink btn--big">Start resizing, it’s free</Link>
          <p className="mono note">EDUCATIONAL CLONE · INSPIRED BY INSTASIZE · NOT AFFILIATED</p>
        </section>
      </main>
      <Footer />
    </>
  );
}
