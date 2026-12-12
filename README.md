# Fitsy: resize photos for every feed (an Instasize clone)

**Fitsy** is a working, educational clone of [Instasize](https://instasize.com), the photo resizer and editor that founder Hector Lopez lists at about $150M ARR on the [Arrfounder leaderboard](https://arrfounder.com/) ([founder listing](https://arrfounder.com/@hlopez_)). You drop in a photo, pick where it is going (Instagram story, YouTube thumbnail, LinkedIn post…), add a no-crop border, a filter and a few adjustments, and download a much smaller file. Edits you like are saved to a private gallery and reopen with every slider where you left it.

> **Educational clone.** Fitsy is a learning project by Payaswini N and is not affiliated with or endorsed by Instasize. All code, copy, names, filters, illustrations and the logo are original. No Instasize assets, logos or trademarks are used.

## Live demo

**https://instasize-clone.vercel.app** (live once the repo is imported on Vercel; no environment variables needed)

## The problem

Every platform wants a different shape: 1:1 and 4:5 posts, 9:16 stories, 16:9 thumbnails, 1.91:1 link previews, 2:3 pins. A phone photo is usually 4:3 or 3:4, so posting it means cropping off heads or getting letterboxed by the app. Phone photos are also 2 to 5 MB, which is slow to upload and gets re-compressed badly by the platform anyway.

## Why it matters

Creators, small shops and social-media managers resize the same photo many times a week. Instasize built a large business on exactly this pain: fit the whole photo with a border, make it look good, make it light. Rebuilding it is a good way to learn real image processing in the browser, layout maths, and a small API around it.

## Approach

- **All pixel work happens in the browser** on a `<canvas>`: orientation (rotate/flip), placing the photo with fit or fill maths, solid/blur/gradient borders, rounded corners, CSS filter pipelines and a vignette. The photo never leaves the device unless you save an edit.
- **Real output sizes:** every change is re-encoded at full size (debounced) with `canvas.toBlob`, so the "70% lighter" badge compares the actual export with the actual original file.
- **Shared maths:** the layout function (`placePhoto`), format catalogue, filter presets and format suggestions live in `server/src/shared/catalog.ts` and are imported by both the Express API and the React client, so tests cover the same code the UI runs.
- **A small API** stores saved edits (the recipe, a 360px thumbnail and, for uploads, a 1600px copy) in SQLite, per browser workspace, and computes gallery stats.

## Features

- 🎯 **Interactive hero:** a photo frame that morphs into each social format as you move the cursor, spins when you drag it, and widens its border as you scroll; pixel confetti scatters away from the pointer. Mono HUD shows the live format, pixel size and cursor position.
- 📐 **9 social formats** + original ratio + custom size (64 to 4096 px), with **"best fits for this photo"** suggestions from the API based on aspect-ratio distance.
- 🖼️ **Fit (no crop)** with a border, or **Fill (crop)** with zoom and drag-to-pan inside the preview; rotate 90° and flip.
- 🎨 **Borders:** solid colour (swatches or any colour), **blurred photo** background, or two-colour gradient; border width and corner radius sliders.
- 🥭 **7 filters** (Mango, Lassi, Monsoon, Neon, Chai, Inkpot, Bubble) with live swatch previews, plus brightness, contrast, saturation, warmth and vignette.
- 📦 **Export** JPEG, WebP or PNG with quality and output-scale sliders; real before/after file sizes; one-click download.
- 👀 **Hold to see original** in the studio and a draggable **before/after slider** on the landing page (keyboard accessible).
- 🗂️ **Gallery:** save, reopen in the studio, delete; KPI cards, a rounded gauge of average saving and pill bar charts of the formats you use. Seeded with 4 demo edits so it is never empty.
- 🧪 4 built-in procedurally drawn demo photos, so everything works without an upload or sign-up.

## Results

- End-to-end checked in headless Chrome: upload a 3000×2000 JPEG (327 KB) → API suggests YouTube / X / LinkedIn → export as a 1080×1350 WebP (about 11 KB, 97% lighter) → save → reopen from the gallery with the same recipe. No console errors at 1280 px and 390 px.
- Lighthouse (local production build, mobile): **SEO 100, Accessibility 100, Best practices 100** on `/`, `/studio` and `/gallery`.
- 7 API and layout tests pass (Vitest + Supertest).

## Screenshots

| Landing hero | Studio (Neon filter, blur border) |
| --- | --- |
| ![Fitsy landing page with the ratio-morph hero](docs/screenshots/landing.png) | ![Fitsy studio with a blurred border](docs/screenshots/studio-edit.png) |
| **Gallery with stats** | **Before/after and feature bento** |
| ![Gallery of saved edits with KPI cards](docs/screenshots/gallery.png) | ![Before and after slider](docs/screenshots/landing-bento.png) |
| **Save dialog** | **Mobile** |
| ![Morphing save dialog](docs/screenshots/studio-save.png) | <img src="docs/screenshots/landing-mobile.png" alt="Fitsy landing page on a phone" width="260" /> |

## Tech stack

- **Client:** React 18 + TypeScript + Vite, React Router, Canvas 2D, [Motion](https://motion.dev) (per-word text reveal, spring tilt cards, morphing save dialog), [Lenis](https://lenis.dev) smooth scroll, View Transitions API for tool-tab changes.
- **Server:** Node 24 + Express + Zod validation, Node's built-in `node:sqlite` stored in `/tmp` (no native modules). Each browser gets a private seeded workspace through an `x-workspace` header.
- **Tests:** Vitest + Supertest.
- **Design:** "Sorbet studio" palette (cream, deep plum ink, tangerine, lilac, mint, butter, bubblegum, sky); Refero style families *Mobile app landing* + *Playful & colorful / Everything rounded*; Bricolage Grotesque with an Instrument Serif accent and JetBrains Mono HUD labels; clip-path wipes, marquee, sticky editorial section, hover shape morphs, frosted nav that shrinks on scroll. Respects `prefers-reduced-motion` (Lenis off, still hero, no reveals).
- **SEO:** unique title and description, canonical, Open Graph + Twitter card with a 1200×630 image, JSON-LD (`WebSite` + `SoftwareApplication`), favicon set, real `robots.txt` and `sitemap.xml` excluded from the SPA rewrite, crawlable hero copy in the initial HTML.

## Run it locally

```bash
npm install
npm run dev        # API on :4617, web on :4637 (Vite proxies /api)
npm test           # server tests
npm run build      # builds the client into client/dist
```

Optional environment variables (see `.env.example`): `PORT`, `SQLITE_FILE` (defaults to `/tmp/fitsy.db`). Nothing is required.

## API

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| GET | `/api/formats`, `/api/filters` | Format and filter catalogues |
| GET | `/api/formats/suggest?w=&h=` | Closest formats for a photo's aspect ratio |
| GET / POST | `/api/projects` | List saved edits / save an edit (recipe validated with Zod) |
| GET / PATCH / DELETE | `/api/projects/:id` | Open (with source), rename, delete |
| GET | `/api/stats` | Edits, bytes saved, average saving, formats and filters used |

## Deploy on Vercel

Import the repo with **Framework Preset: Other**, **Root Directory: `./`** and no overrides. `vercel.json` sets `npm run build`, `outputDirectory: client/dist`, the `/api` function (`api/index.ts` re-exports the Express app) and SPA rewrites that leave `robots.txt`, `sitemap.xml` and images as real files. No environment variables are needed. Saved edits live in `/tmp` SQLite, so on Vercel they reset when the function cold-starts (fine for a demo; point `SQLITE_FILE` at persistent storage for real use).

## Project layout

```
api/index.ts                 Vercel function: re-exports the Express app
server/src/app.ts            Express routes (/api/...)
server/src/shared/catalog.ts formats, filters, placePhoto() layout maths, suggestions (shared with the client)
server/src/recipe.ts         Zod schema for an edit recipe
server/src/db.ts             node:sqlite in /tmp + demo seed
client/src/render.ts         canvas renderer (orientation, borders, filters, vignette, encode)
client/src/scenes.ts         procedurally drawn demo photos
client/src/pages/            Landing, Studio, Gallery, NotFound
client/src/components/       RatioHero, Compare, PillTabs, Nav, Footer, Logo
```

## Sources and credits

- Original product: [Instasize](https://instasize.com), found via the [Arrfounder leaderboard](https://arrfounder.com/) ([Hector Lopez's listing](https://arrfounder.com/@hlopez_)).
- Social image sizes follow the platforms' public guidance as commonly published (rounded to the usual pixel sizes).
- Motion patterns adapted (own code) from [motion-primitives](https://motion-primitives.com/) (MIT): text effect, in-view reveal, tilt, morphing dialog, image comparison.
- [21st.dev](https://21st.dev/): the segmented pill toggle with a sliding indicator is my own restyled take on the community "animated tabs" pattern; no component code was copied, so no third-party licence applies.
- Smooth scroll by [Lenis](https://lenis.dev) (MIT). Fonts: Bricolage Grotesque, Instrument Serif and JetBrains Mono (SIL Open Font License) via Google Fonts.
- Built by [Payaswini N](https://payaswini-portfolio-seven.vercel.app/) · MIT licensed.
