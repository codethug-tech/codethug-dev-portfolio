# codethug.dev — Victor Elere · Codethug

Monochrome editorial 3D portfolio for **Victor Elere** (`codethug.dev`) — cybersecurity, Linux and software builder in Caracas, Venezuela.

A single-page React app: a fixed **Three.js / React Three Fiber** stage in strict light monochrome (warm paper, ink, stone) centred on Victor's sculpted 3D avatar bust, with scroll-scrubbed stage choreography across three beats — **Hero (About) → Résumé timeline → Projects** — and scrollable editorial content in front.

## Stack

- **React 18 + TypeScript + Vite 5**
- **Three.js 0.169 · @react-three/fiber 8 · @react-three/drei 9** (light editorial stage — textured bust plane + procedural rings, dust and backdrop; no external model or HDR required)
- **Framer Motion 11** (scroll-linked fades, timeline reveals, pinned horizontal projects gallery)
- **react-markdown** (project detail docs from `src/content/works/*.md`)
- **Zustand** (one tiny scroll store read inside `useFrame`)
- Self-hosted fonts, SIL OFL 1.1: Cormorant Upright, Inter, IBM Plex Mono

## Run it

Everything lives under `web/`; run npm commands there.

```bash
cd web
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # tsc -b
npm run lint       # eslint .
npm run build      # type-check + bundle → web/dist
npm run preview    # serve the production build locally
```

Requires Node.js 20+.

## Structure

```
web/
  index.html                    title, meta/OG tags, paper pre-paint background, favicon
  public/images/                victor-3d-avatar.png — transparent cutout of the 3D avatar bust
  src/
    App.tsx                     hero copy, fixed canvas + fallback, scrims, editorial frame, scroll beats
    store.ts                    shared scroll state (beat, worksT)
    scene/Scene.tsx             light studio stage: 3D avatar bust, orbital rings, dust, scroll poses + camera rig
    ui/Resume.tsx               résumé timeline + contact links
    ui/Works.tsx                pinned horizontal projects gallery + markdown detail dialog
    ui/SocialIcons.tsx          monochrome GitHub / Instagram / Mail icons
    ui/NoiseOverlay.tsx         CSS film-grain layer
    ui/LoadingScreen.tsx        brief editorial loading curtain
    data/works.ts               projects data (sections, rows, links, footers)
    data/workDocs.ts            markdown frontmatter loader for project details
    data/focusPoints.ts         timeline anchor ids (shared with the scene)
    content/works/*.md          one markdown doc per project
    assets/fonts/               self-hosted woff2 fonts + OFL licence texts
    styles.css                  the whole monochrome editorial design system
```

## Editing content

| What to change | Where |
| --- | --- |
| Hero kicker, name, brand line, about paragraph | `COPY` in `src/App.tsx` |
| Corner metadata (name, location, "god first — ọlọ́runlékè") | `.hero-chrome` in `src/App.tsx` |
| Timeline entries | `RESUME_ENTRIES` in `src/ui/Resume.tsx` (and `TIMELINE_POINTS` in `src/data/focusPoints.ts`) |
| Contact links | `SOCIAL_LINKS` in `src/ui/Resume.tsx` |
| Projects cards / rows / links | `src/data/works.ts` |
| A project's detail write-up | `src/content/works/<slug>.md` (frontmatter + markdown) |
| Scene look — camera beats, lights, materials, dust | constants at the top of `src/scene/Scene.tsx` |
| Colours, type scale, spacing | `:root` variables and sections in `src/styles.css` |

## Scene notes

- **Light editorial stage.** Warm paper backdrop shader (`#F5F4F0 → #E8E7E2`), Victor's transparent 3D avatar cutout (`public/images/victor-3d-avatar.png`, edge flood-filled so the white hair notch and lens highlight stay opaque) framed by two hairline orbital rings that weave behind and in front of him, charcoal dust and a soft studio shadow — with breathing, 3D cursor parallax and scroll-scrubbed poses across Hero → Timeline → Projects.
- **Drop in your own model later.** If you export a rigged personal model (for example from Blender or intro3d) as `web/public/models/me.glb`, set `USE_PERSONAL_MODEL = true` at the top of `src/scene/Scene.tsx` — the bust plane is then swapped for your model.
- **Graceful fallback.** Browsers without WebGL (or if the renderer throws) get the crisp cutout portrait on paper with CSS rings instead of a crash (`detectWebGL` + `SceneBoundary` in `src/App.tsx`).

## Deploying to codethug.dev

The build is a static `dist/` with relative asset paths (`base: './'`), so any static host works.

- **Vercel** — import the GitHub repo, set **Root Directory** to `web`, Framework Preset **Vite**, Build Command `npm run build`, Output Directory `dist`. Add the custom domain `codethug.dev` in Project → Settings → Domains and follow the DNS instructions (apex `A` record `76.76.21.21` or the value Vercel shows; `www` CNAME to Vercel).
- **Cloudflare Pages** — connect the repo, set **Root directory** `web`, Build command `npm run build`, Build output directory `dist`. Add the custom domain `codethug.dev` under Custom domains.
- **GitHub Pages** — `.github/workflows/deploy.yml` builds `web/` and publishes `web/dist` on every push to `main` (enable Pages → Source: GitHub Actions in repo settings).

## Credits & licence

The application shell is adapted from the MIT-licensed code of [`dayinji/sen-3d-resume`](https://github.com/dayinji/sen-3d-resume); every piece of the original author's personal content and assets has been removed and replaced. See [ATTRIBUTION.md](ATTRIBUTION.md) and [LICENSE](LICENSE).
