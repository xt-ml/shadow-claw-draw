# AGENTS.md — ShadowClaw Draw

> Guidance for AI agents working on the ShadowClaw Draw site, components, declarative tools, and agentic skills.

## Project Snapshot

Three-studio, browser-native **Vector (SVG)**, **Bitmap (Canvas 2D)**, and **Animation** graphical drawing application built for ShadowClaw under `AGPL-3.0`:

- **Assistant Name**: `ShadowClaw Draw`
- **Page 1 — Vector Studio (Default Pinned Home)**: `pages/main/index.html` (`/main/`) hosting `<shadow-claw-draw-vector-workbench>` (`iframe: false`)
- **Page 2 — Bitmap Studio**: `pages/main/~/content/01-bitmap.html` (`/main/bitmap/`) hosting `<shadow-claw-draw-bitmap-workbench>` (`iframe: false`)
- **Page 3 — Animation Studio**: `pages/main/~/content/02-animation.html` (`/main/animation/`) hosting `<shadow-claw-draw-animation-workbench>` (`iframe: false`)
- **Documentation Pages**:
  - `pages/main/~/content/02-architecture-and-tools.md` (`/main/architecture/`)
  - `pages/main/~/content/03-vector-studio-tools.md` (`/main/vector-studio-tools/`)
  - `pages/main/~/content/04-bitmap-studio-tools.md` (`/main/bitmap-studio-tools/`)
  - `pages/main/~/content/05-porting-and-attribution.md` (`/main/porting-and-attribution/`)
  - `pages/main/~/content/06-animation-studio-tools.md` (`/main/animation-studio-tools/`)
  - `pages/main/MEMORY.md` (`/main/memory/`)
- **Namespace Isolation** (enforced by `npm run check:compat` / `bin/check-namespace.mjs`):
  - Tools prefix: `scdraw_*` (36 declarative tools)
  - Custom Elements prefix: `shadow-claw-draw-*` (15 Web Components)
  - Broadcast Channels: `scdraw-commands`, `scdraw-results`, `scdraw-state`
  - Web Lock: `shadow-claw-draw-engine`
  - Engine singleton: `globalThis.__scdraw`

## Architecture & Guardrails

1. **Modular `kebab-case` Pure JS + Strict JSDoc Typing (TypeScript 7)**:
   - Write **pure Vanilla ESM JavaScript only** (never add `.ts` or `.d.ts` source files). All scripts under `.agents/scripts/` use `kebab-case` modular directories, extensively documented via JSDoc (`@import`, `@typedef`, `@param`, `@returns`, `@type`, `@template`) with shared types centralized in `.agents/scripts/types.js` and `.agents/scripts/components/types.js`.
   - `tsconfig.json` enforces TypeScript 7 (`checkJs`, `strict`, `noEmit`, `noUnusedLocals`, `noUnusedParameters`) via `npm run check:types` (`npm run -s tsc`). Never weaken `tsconfig.json` or use `@ts-ignore` / `@ts-nocheck`.
   - **Zero-DOM Pure Logic Modules**:
     - Canonical constants & schema helpers live in `.agents/scripts/shadow-claw-draw-schema/` (`constants.js`: `MAX_CANVAS_SIZE = 4096`, `MAX_HISTORY = 100`, `BLEND_MODES` = 8 modes).
     - Vector model, Bezier node editing, RDP freehand smoothing, alignment/distribution, and W3C SVG serializer/parser live in `.agents/scripts/shadow-claw-draw-vector/` and `.agents/scripts/shadow-claw-draw-svg-codec/`.
     - Bitmap multi-layer pixel compositing, GIMP-inspired blend modes, document-space coordinate mapping (`doc-to-layer-point.js`), non-destructive moved-layer auto-expansion (`ensure-layer-covers-doc-rect.js`), rectangular & inverted selection masking, Cut/Copy/Paste, brush/eraser dabs, scanline flood fill, and pixel transforms live in `.agents/scripts/shadow-claw-draw-bitmap/`.
     - Real-time 10-group Canvas filter pipeline and crop/fit math ported from `<x-canvas-image-manipulation>` live in `.agents/scripts/shadow-claw-draw-filters/`.
     - Animation frame/timeline model (`MAX_ANIMATION_FRAMES = 500`, `MAX_ANIMATION_BITMAP_HISTORY = 25`), cubic Bezier path-morph & trajectory tweening, CIE L\*a\*b\* quantization & dithering, delta-frame GIF89a optimization & LZW codec, Web Worker GIF encoding (`shadow-claw-draw-gif-worker.js`), pure-JS APNG codec, SMIL/CSS Animated SVG codec, screen/webcam/audio capture helpers, and unified encoder adapters live across `.agents/scripts/shadow-claw-draw-animation/`, `shadow-claw-draw-tween/`, `shadow-claw-draw-quantize/`, `shadow-claw-draw-gif-optimize/`, `shadow-claw-draw-gif-codec/`, `shadow-claw-draw-apng-codec/`, `shadow-claw-draw-anim-svg/`, `shadow-claw-draw-capture/`, and `shadow-claw-draw-encoders/`.
     - Reactive `DrawEngine` state (`shadow-claw-draw-engine/shadow-claw-draw-engine.js`, `shadow-claw-draw-engine/scdraw.js`), signals (`shadow-claw-draw-signals.js`), URL hash persistence (`shadow-claw-draw-url-file.js`), and OPFS helpers (`shadow-claw-draw-fs/`) complete the engine layer.

2. **Mobile-First Responsive UI, Full Screen, Swipe Guard & WCAG 2.1 AA**:
   - All custom elements under `.agents/scripts/components/` use modular `kebab-case` helper subdirectories and barrel exports in `.agents/scripts/shadow-claw-draw-element.js`. They use mobile-first `min-width` `@container` queries (`>= 640px`, `>= 1024px`) with `@supports not (container-type: inline-size)` fallbacks, `@media (pointer: coarse)` 44px touch targets (including horizontal scroll strips with `flex: 0 0 auto`), BEM classes (`.scdraw-*__*`), `touch-action: none` + Pointer Events (`setPointerCapture`), keyboard shortcuts, and `aria-live="polite"` status reporting (never `alert()` / `confirm()` / `prompt()`).
   - **Node.js Component Test Compatibility**: Unit tests instantiate Web Components in Node.js without global `HTMLElement`, `Element`, `SVGElement`, or `HTML*Element` constructors. Guard DOM targets with structural checks and JSDoc type assertions rather than runtime `instanceof HTML*` / `Element` checks.
   - **Trusted Types Safety**: Dynamic UI state toggles (such as Full Screen button icon switching via `aria-pressed="true"`) must update attributes/text rather than reassigning raw HTML strings on interaction.
   - **Page Swipe Suppression**: Workbenches call `installPageSwipeGuard(this)` from `.agents/scripts/components/shadow-claw-draw-styles/` (and mark static markup with `data-no-swipe="true" data-no-nav="true"`) so drawing/panning gestures never swipe away between ShadowClaw pages.
   - **Full Screen Workbench Controller**: All three workbenches (`<shadow-claw-draw-vector-workbench>`, `<shadow-claw-draw-bitmap-workbench>`, and `<shadow-claw-draw-animation-workbench>`) wire `setupWorkbenchFullscreen` (`shadow-claw-draw-styles/`), supporting Fullscreen API plus `100dvw × 100dvh` (`100vw × 100vh` fallback) fixed overlay positioning, temporary host `.page` `transform` neutralization on activation/restoration, and `!e.defaultPrevented` `Escape` ordering so canvas selection/text cancel takes priority over exiting fullscreen.

3. **Declarative Tools, Skills & Docs**:
   - Single source of truth for all 36 tools is `bin/tool-manifest.mjs`. Regenerate `.agents/tools/*.json` and `.agents/scripts/shadow-claw-draw-tools-metadata.js` via `npm run build:tools` (avoid Prettier formatting `.agents/scripts/shadow-claw-draw-tools-metadata.js` afterward unless keeping `check:tools` happy) and verify with `npm run check:tools`.
   - WebMCP tool dispatch and registration live in `.agents/scripts/shadow-claw-draw-adapter/`.
   - Keep `test/pages.test.mjs` branding identity checks green across `pages/main/MEMORY.md`, `AGENTS.md`, `pages/resources/`, and `theme.css`.
   - Regenerate `.well-known/agent-skills/index.json` via `npm run skills:index` after editing any script or skill under `.agents/`.

## Commands

```bash
npm test                  # Run TypeScript 7 JSDoc checks + all node:test suites
npm run test:coverage     # Generate LCOV coverage report in coverage/lcov.info
npm run check:types       # Run strict TypeScript 7 type checking (tsc --noEmit) on JS + JSDoc
npm run check             # Run JSDoc type check, namespace isolation, and tool drift checks
npm run build:tools       # Regenerate .agents/tools/*.json and shadow-claw-draw-tools-metadata.js
npm run skills:index      # Regenerate .well-known/agent-skills/index.json
npm run dev               # Launch local preview server (shadow-claw dev)
npm run build             # Type-check and generate production build in dist/public/
```
