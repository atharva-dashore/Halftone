
# Halftone Studio

A browser-based studio for turning photographs into halftone artwork. Live dot patterns, presets, a before/after compare and high-resolution PNG/JPEG export. Everything runs on your device, so images are never uploaded.

## Features

- **Patterns:** circle, square, diamond and line screens at any angle
- **Controls:** dot size, spacing, angle, brightness, contrast, grayscale or full colour, invert, ink and paper colours
- **Presets** previewed live on your own photo
- **Proof bar:** a 0–100% tone wedge rendered with your current settings
- **Compare wipe** (drag the handle, or hold `\` to peek at the original)
- **Undo/redo**, reset, and settings remembered between visits
- **Export** PNG or JPEG at 1×, 2× or 4×, rendered in tiles so large outputs work
- Open images by file picker, drag-and-drop, or paste

## How it works

The halftone is a single WebGL2 fragment shader (`src/engine/shaders.ts`). For each output pixel it finds its cell in a rotated grid, reads that cell's average tone from a mipmap level sized to the cell, and draws an anti-aliased dot whose area tracks the tone. It checks the 3×3 neighbouring cells so dark dots merge cleanly. Dot size and spacing are measured in the photo's own pixels, so the preview and a 4× export have identical geometry.

The engine (`src/engine/`) has no React dependency. The UI uses Zustand (`src/state/store.ts`), and settings changes redraw the canvas directly through a store subscription rather than React re-renders.

## Stack

Next.js (App Router, static export) · TypeScript · Tailwind CSS v4 · Zustand · Radix UI · WebGL2

## Development

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests (Vitest)
npm run typecheck
npm run build      # static site in ./out
npm start          # serve ./out with the production headers from vercel.json
npm run check      # typecheck + tests + build, run before pushing
```

Requires Node 20.9 or newer.

## Deploying

The app is a static export (`output: "export"`), so any static host works. On Vercel:

1. Import the GitHub repository. The framework preset (Next.js) and build command are detected automatically.
2. Optional: set `NEXT_PUBLIC_SITE_URL` (for example `https://halftone.example.com`) if you use a custom domain. Without it, link previews, the canonical URL and the sitemap use Vercel's production domain.
3. Deploy.

`vercel.json` adds security headers (a strict Content-Security-Policy; nothing is loaded from other origins), caching for the sample photos, and the right content type for the generated preview images.

Link previews (Open Graph and Twitter cards), the Apple touch icon, the web manifest, `robots.txt` and `sitemap.xml` are generated at build time from `src/app`. The preview image is drawn in `src/app/opengraph-image.tsx`.

## Keyboard shortcuts

| Action | Shortcut |
|---|---|
| Open image | Ctrl/⌘ + O |
| Undo / redo | Ctrl/⌘ + Z / Ctrl + Y (⇧⌘Z on Mac) |
| Export | Ctrl/⌘ + E |
| Toggle compare | C |
| Peek at original | hold \ |
| Fit / 100% / zoom | 0 / 1 / + − |

Slider labels can be dragged to scrub (hold Shift for fine control). Click a value to type it, and double-click to reset.

## Credits

Sample photos from Unsplash. See `public/samples/CREDITS.md`.
