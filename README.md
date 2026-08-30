# hutri.fi

Personal site of [Hugo Hutri](https://hutri.fi). Deployed to GitHub Pages at
`hugohutri.github.io`, served from `hutri.fi` via the `CNAME` in `public/`.

## The hero is a ray tracer

The scene at the top isn't a video or a texture — it's a signed-distance-field
raymarcher running in a fragment shader (`src/gl/scene.frag.glsl`). It's the same
maths as the C++ ray tracer in
[hugohutri/ray-tracer](https://github.com/hugohutri/ray-tracer) from 2019, except
the GPU does it every frame and the key light follows your cursor.

The spheres are glass, not plastic, which costs four marches per pixel: the
primary hit, a reflection bounce, a march *through* the interior to find the exit
surface, and the refracted ray out the far side. Beer-Lambert absorption over
that internal path length is what keeps silhouette edges clear while the thick
centres saturate. Lighting is three rectangular softboxes plus a backlight —
glass is photographed with the light behind it — and the studio environment is
deliberately separate from the visible backdrop, so the spheres glow while the
page behind them stays black. Dispersion comes free: three exit angles, three
environment lookups, no extra marching.

`src/gl/renderer.ts` keeps it honest: WebGL1, one fullscreen triangle, one
program. Resolution scale backs off automatically if frames get slow, the loop
stops when the canvas scrolls out of view or the tab is hidden, and
`prefers-reduced-motion` gets a single static frame.

## Stack

- **React 19** + **TypeScript**, built with **Vite**
- **Hand-written CSS** — custom properties, no framework, no CSS-in-JS
- **Archivo Variable** (weight *and* width axes) and **JetBrains Mono**,
  self-hosted via Fontsource. Nothing is fetched from Google at runtime.
- No analytics, no cookies, no trackers

## Running it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # -> dist/
npm run typecheck
```

## Keyboard

| Key | Does |
| --- | --- |
| `⌘K` / `Ctrl-K` | Command palette |
| `/` | Also the command palette |
| `gg` | Top of page |
| `G` | Bottom of page |
| `↑` `↓` / `Ctrl-N` `Ctrl-P` | Move in the palette |

The palette can also toggle the layout grid, in case you want to check the
columns line up. They do.

## Editing content

Everything readable lives in `src/data/`:

| File | Holds |
| --- | --- |
| `site.ts` | Name, role, links, email |
| `work.ts` | The project index — add an entry, add a `.webp` to `src/assets/work/`, reference it by filename |
| `timeline.ts` | The trajectory log |
| `stack.ts` | The toolkit table (the bar is derived from `since`) |

## Deploying

Pushing to `master` runs `.github/workflows/deploy.yml`: typecheck, build, then
publish `dist/` to the `gh-pages` branch using the existing `ACTIONS_DEPLOY_KEY`
secret. The `cname:` option re-writes `hutri.fi` on every deploy so the custom
domain survives.

Project pages (`/istu`, `/cluster-logo-css`, …) are served from their own repos
and are unaffected by deploys here.
