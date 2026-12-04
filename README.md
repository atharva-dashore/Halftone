# Halftone Studio

Turn a photograph into a print-ready dot screen, right in the browser.

![Halftone Studio: turn photos into print-ready halftones](docs/preview.png)

Halftone Studio is an image editor for one job: turning photos into halftone artwork. Pick a dot pattern, tune the screen and tone, see every change live, and export a high-resolution PNG or JPEG. It runs entirely on your device. There is no backend, no account and no upload.

## Features

- **Four screen patterns:** circle, square, diamond and line, at any angle.
- **Full control of the screen:** dot size, spacing, angle, brightness, contrast, grayscale or full colour, invert, and ink and paper colours.
- **Live presets**, previewed as thumbnails of your own photo.
- **Proof bar:** a 0–100% tone wedge rendered with your current settings, showing how shadows and highlights will print.
- **Before/after compare:** drag the wipe handle, or hold `\` to peek at the original.
- **Export** as PNG or JPEG at 1×, 2× or 4× the photo's resolution.
- **Undo and redo**, with each slider drag counted as one step. Settings are remembered between visits.
- **Open photos however you like:** file picker, drag and drop, or paste. Four sample photos are included to try it straight away.
- **Works on phones**, with a bottom-sheet control panel you can drag or flick.

## Engineering highlights

**The halftone is a GPU shader, not thousands of drawn dots.** Drawing each dot with Canvas 2D would mean hundreds of thousands of shapes for a large photo, far too slow to update while a slider moves. Instead, one WebGL2 fragment shader ([`src/engine/shaders.ts`](src/engine/shaders.ts)) works out the colour of every output pixel independently. For each pixel it:

1. finds the pixel's cell in a rotated grid;
2. reads that cell's average tone from a mipmap level matched to the cell size;
3. turns the tone into a dot whose area matches the ink coverage;
4. checks the neighbouring cells so dark dots merge cleanly, and anti-aliases the edge over one pixel.

The cost depends on the number of pixels on screen, not the number of dots, so editing stays smooth on large photos.

**Preview and export always match.** Dot size and spacing are stored relative to the photo's own pixels rather than the screen, so a 4× export has exactly the geometry of the preview, only sharper. Large exports are rendered in tiles to stay within GPU limits.

**Rendering happens outside React.** The engine ([`src/engine/`](src/engine)) has no React dependency. Settings live in a Zustand store, and the canvas redraws directly from a store subscription, at most once per animation frame. Slider drags never re-render the component tree.

**Built to survive the real world:**
- Photos are checked before decoding (type, 60 MB, 100 megapixels), and phone photos are rotated correctly from their EXIF data.
- The renderer rebuilds itself if the browser drops the GPU context.
- Browsers without WebGL2 see a clear message.
- A strict Content-Security-Policy is set: the app loads nothing from other origins.

**The brand is generated in code.** The logo, favicon and link-preview image all use the same dot-size law as the renderer. The preview card ([`src/app/opengraph-image.tsx`](src/app/opengraph-image.tsx)) is drawn at build time.

## Tech stack

| Area | Tools |
|---|---|
| Framework | Next.js (App Router, static export), React 19 |
| Language | TypeScript (strict) |
| Rendering | WebGL2, GLSL ES 3.0 |
| State | Zustand, persisted to local storage |
| UI | Tailwind CSS v4, Radix UI primitives, Geist fonts |
| Testing | Vitest |
| Hosting | Vercel (static) |

## Project structure

```
src/
  app/          Routes, metadata, link-preview image, icons, 404 and error pages
  engine/       WebGL2 renderer, shaders and export. Framework-agnostic, no React
  state/        Settings model, presets and the Zustand store (undo history, persistence)
  components/   Editor shell, sidebar and phone sheet, canvas workspace, UI primitives
  lib/          Image loading, offscreen thumbnail rendering, zoom, platform helpers
```

## Running locally

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Static production build in `./out` |
| `npm start` | Serves `./out` locally with the production security headers |
| `npm test` | Unit tests |
| `npm run typecheck` | TypeScript check |
| `npm run check` | Type check, tests and build together |

## Deploying

The build is a plain static site, so it can be hosted anywhere. On Vercel, import the repository and deploy; no settings or environment variables are needed. If you use a custom domain, set `NEXT_PUBLIC_SITE_URL` (for example `https://halftone.example.com`) so link previews and the sitemap use it.

## Keyboard shortcuts

| Action | Shortcut |
|---|---|
| Open image | Ctrl/⌘ + O |
| Undo / redo | Ctrl/⌘ + Z / Ctrl + Y (⇧⌘Z on Mac) |
| Export | Ctrl/⌘ + E |
| Toggle compare | C |
| Peek at original | hold `\` |
| Fit / 100% / zoom | 0 / 1 / + − |

You can drag a slider's label to scrub its value (hold Shift for fine control), click a value to type it, and double-click a slider to reset it.

## Credits

Sample photos are from Unsplash; photographers are listed in [`public/samples/CREDITS.md`](public/samples/CREDITS.md). Geist fonts by Vercel, under the SIL Open Font License.
