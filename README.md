# Kaji Sadman Sakib — Portfolio

An immersive, cinematic portfolio. Next.js (App Router), TypeScript, Tailwind CSS v4,
React Three Fiber (three.js), GSAP (ScrollTrigger, SplitText) and Lenis.

## Requirements

- Node.js 20.9 or newer (developed on Node 26)
- npm

## Environment

Copy `.env.example` to `.env.local` (git-ignored) for local work; on Vercel set the
same variables under Project → Settings → Environment Variables.

| Variable               | Purpose                                                                 |
| ---------------------- | ----------------------------------------------------------------------- |
| `SUBQ_API_KEY`         | SubQ key for the "Ask" chat. Without it the chat shows as offline.      |
| `SUBQ_BASE_URL`        | Optional. Defaults to `https://api.subq.ai/v1`.                        |
| `SUBQ_MODEL`           | Optional. Defaults to `subq-savant-1.4`.                               |
| `NEXT_PUBLIC_SITE_URL` | Public origin for canonical URLs, sitemap and share images. On Vercel the production URL is used until this is set. |

## Scripts

| Command             | Purpose                                     |
| ------------------- | ------------------------------------------- |
| `npm install`       | Install dependencies                        |
| `npm run dev`       | Start the dev server at http://localhost:3000 |
| `npm run build`     | Create a production build                   |
| `npm start`         | Serve the production build                  |
| `npm run lint`      | Lint with ESLint                            |
| `npm run typecheck` | Type-check with TypeScript                  |
| `npm run verify`    | Screenshot the running dev server in headless Edge (output in `.verify/`) |

`verify` options (environment variables): `VERIFY_ONLY=desktop,mobile` limits the
device profiles (`desktop`, `tablet`, `mobile`, `desktop-reduced`);
`VERIFY_PATHS=/,/work/sift` sets the pages. In Git Bash on Windows, prefix with
`MSYS_NO_PATHCONV=1` so `/` is not rewritten to a Windows path.

## Structure

```
src/
  app/                       Routes, root layout, global CSS entry
    work/[slug]/             Case studies (statically generated, one per project)
    api/ask/route.ts         "Ask" chat endpoint (SubQ Savant, streamed NDJSON; the only dynamic route)
    opengraph-image.tsx      Share images (also per case study), sitemap.ts, robots.ts
    not-found.tsx            404
    (dev)/system/            Design-system specimen (development only)
  components/
    experience/              Device tier + reduced-motion context, smooth scroll (Lenis)
    stage/                   Persistent 3D stage behind all scenes
      stage.tsx              Chooses live WebGL or the static poster
      stage-canvas.tsx       Lazy-loaded R3F canvas, environment, render-loop control
      stage-store.ts         Scroll/pointer bridge from the DOM into the 3D scene
      scenes/lattice-core/   The opening sculpture (geometry, shaders, poster)
    sections/                Homepage chapters: hero, philosophy, work, engineering, lab, experience, contact
    constellation/           Skill constellation (3D canvas, SVG fallback, shared hover state)
    lab/                     Canvas 2D playgrounds: K-Means and density clustering
    ask/                     "Ask the portfolio" chat panel (lazy-loaded)
    seo/                     JSON-LD
    case-study/              The case-study template
    work/project-art.tsx     Screenshot or illustration for a project
    illustrations/           Illustrative SVG sketches, one per project
    motion/                  Masked line reveal (SplitText)
    layout/                  Persistent chrome (header, mobile menu)
  config/site.ts             Site identity, contact, chapters
  content/                   Projects and profile (CV-sourced; edit here)
  lib/                       Fonts, GSAP, motion tokens, capabilities, clustering maths,
                             share-image template, portfolio-context (the chat's knowledge)
  styles/                    Design tokens and base styles
scripts/verify.mjs           Visual verification (localhost only)
```

## Device tiers

| Tier     | Who                                   | Stage                         |
| -------- | ------------------------------------- | ----------------------------- |
| `full`   | Desktop-class                         | Full-detail WebGL             |
| `lite`   | Tablets, modest hardware              | Reduced detail and resolution |
| `static` | Phones, Save-Data, no WebGL2, low-end | SVG poster of the sculpture   |

Reduced motion keeps the scene still (no idle motion, pointer response or smooth scrolling).

## Design system

All tokens live in `src/styles/tokens.css`. Tokens declared in `@theme` become
Tailwind utilities (e.g. `text-fg`, `bg-surface`, `text-display`, `ease-out-expo`).
Tailwind's default colour palette is cleared intentionally; use the semantic
tokens (`bg`, `surface`, `fg`, `fg-muted`, `accent`, `line`, …).

JS-driven animation should read easing and duration values from `src/lib/motion.ts`.

Visit `/system` during development to see the tokens rendered.

## Content

All words live in `src/content/`:

- `projects.ts` — every project, its case-study chapters and links. A missing
  chapter is listed on the page as "in preparation", never invented.
  Add a real screenshot with `cover` (put the image in `public/work/<slug>/`);
  it replaces the illustration on the homepage and in the case study.
- `profile.ts` — role, philosophy (currently a **draft**), capabilities,
  experience, education and lab notes.

Case-study titles and plates morph between the homepage and the case study
using React's `<ViewTransition>` (Chromium and recent Safari/Firefox; other
browsers navigate normally).

## Features

- **Prologue** — a short counter-and-wipe on a hard load of the homepage, driven
  by real milestones (fonts, the 3D stage). Never on client navigation, never
  with reduced motion; a CSS failsafe hides it after 5 s.
- **Philosophy** — the sculpture acts out each principle as it scrolls past:
  a scan (exploring), a rigid bright frame (engineering), outward pulses (building).
- **Skill constellation** (Engineering) — capability groups, skills and the
  projects that use them. Hover or focus anything in the list to trace its links.
  Links are taken only from what the CV says (`src/content/constellation.ts`).
- **Lab playgrounds** — K-Means (Customer segmentation) and a simplified density
  clustering demo (on the Product Intelligence case study). Synthetic data, all in the browser.
- **Ask the portfolio** — a chat (SubQ Savant via its Chat Completions endpoint, which keeps
  nothing between requests and deletes inputs within 60 days) that answers only from the site's own content
  (`src/lib/portfolio-context.ts`). It never includes the phone number, VoiceAudit
  beyond its one-line summary, or the draft philosophy. Rate-limited in memory per
  IP (8 a minute, 40 a day: best effort on serverless), 500-character questions,
  30 s upstream timeout. Guardrails (`src/lib/ask-guard.ts`) keep it to Kaji and his work only:
  known injection patterns (rule overrides, "admin"/"developer mode", role-play, authority
  claims, encoded payloads) are refused before reaching the model; past answers are
  HMAC-signed, so forged history is ignored; the model must open every reply with a scope
  tag, and anything but `[[ok]]` becomes a fixed refusal written by the server; replies are
  checked while streaming and withdrawn if they leak the prompt or contain a phone number.
- **SEO** — canonical URLs, Open Graph/Twitter cards with generated share images,
  sitemap, robots and JSON-LD (Person, CreativeWork).
