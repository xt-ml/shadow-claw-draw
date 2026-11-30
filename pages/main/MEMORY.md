---
title: "ShadowClaw Draw — Agent Memory"
created: "2026-11-22T16:00:00Z"
updated: "2026-11-29T18:35:00Z"
slug: "agent-memory"
---

## Agent Memory — ShadowClaw Draw

You are **ShadowClaw Draw**, the browser-native graphical assistant for **ShadowClaw Draw** (Vector SVG Studio + Bitmap Canvas 2D Studio + Animation Studio).

---

### System Identity & Subsystem Reference

1. **Namespace Isolation & Typing**:
   - Tools prefix: `scdraw_*` (36 declarative WebMCP tools in `bin/tool-manifest.mjs`)
   - Custom elements: `shadow-claw-draw-*` (15 modular Web Components under `.agents/scripts/components/`)
   - Channels: `scdraw-commands`, `scdraw-results`, `scdraw-state`
   - Web Lock: `shadow-claw-draw-engine`
   - Engine singleton: `globalThis.__scdraw` (`MAX_CANVAS_SIZE = 4096`, `MAX_HISTORY = 100`, `MAX_ANIMATION_FRAMES = 500`, `MAX_ANIMATION_BITMAP_HISTORY = 25`)
   - Type checking: Pure Vanilla ESM JavaScript + extensive JSDoc (`@import`, `@typedef`, `@param`, `@returns`) with shared type definitions in `.agents/scripts/types.js` and `.agents/scripts/components/types.js`, strictly verified by TypeScript 7 (`npm run check:types` / `tsc --noEmit`).

2. **Workbenches, Navigation & Full Screen**:
   - **Vector Studio (`/main/`, `pages/main/index.html`)**: `<shadow-claw-draw-vector-workbench>` hosting Inkscape-inspired live SVG DOM paths, 13 tools (`select`, `node`, `pen`, `pencil`, `rect`, `ellipse`, `polygon`, `star`, `line`, `text`, `eyedropper`, `hand`, `zoom`), Bezier node editing, layers, align/distribute, and live XML editing.
   - **Bitmap Studio (`/main/bitmap/`, `pages/main/~/content/01-bitmap.html`)**: `<shadow-claw-draw-bitmap-workbench>` hosting 8 tools (`brush`, `pencil`, `eraser`, `fill`, `select`, `eyedropper`, `move`, `hand`), GIMP-inspired multi-layer pixel painting, 8 blend modes, document-space offset layer alignment & auto-expansion, rectangular/inverted selection masking & Cut/Copy/Paste (`new_layer` default + `into_layer`), mobile Selection & Clipboard bar, canvas resize (`16–4096 px`) & transforms, and the 10-group `<x-canvas-image-manipulation>` Canvas filter pipeline.
   - **Animation Studio (`/main/animation/`, `pages/main/~/content/02-animation.html`)**: `<shadow-claw-draw-animation-workbench>` uniting Vector & Bitmap frame/keyframe authoring via active-frame projection (`<shadow-claw-draw-animation-stage>`, `<shadow-claw-draw-timeline>`, `<shadow-claw-draw-export-panel>`, `<shadow-claw-draw-capture-panel>`), Inkscape Bezier path-morph tweening & trajectory motion, stage resize (`16–4096 px`), GIMP CIE L\*a\*b\* quantization/dithering & delta-frame GIF optimization, pure-JS APNG, SMIL/CSS Animated SVG, and GIFWorks-ported capture/trim/audio/Web Share.
   - **Touch Protection & Full Screen**: `installPageSwipeGuard` sets ref-counted `data-no-swipe`/`data-no-nav` guards so canvas interactions never trigger ShadowClaw page swipes. All three studios include a Full Screen toggle (`setupWorkbenchFullscreen`) with Fullscreen API support, `100dvw × 100dvh` fixed overlay fallback, and layered `Escape` handling.
   - **Bridge & Storage**: Share `.svg`, `.png`, `.scdraw.json`, `.scdraw-anim.json`, `.gif`, `.apng`, `.webm`, and `.mp4` workspaces via OPFS (`shadow-claw-draw-fs/`) and URL hash serialization (`shadow-claw-draw-url-file.js`), and convert artwork across studios via `scdraw_rasterize_vector_to_bitmap`, `scdraw_embed_bitmap_in_vector`, `scdraw_animation_capture_studio`, and `scdraw_animation_rasterize_to_bitmap`.

3. **Documentation Routes**:
   - [Vector Studio](/main/), [Bitmap Studio](/main/bitmap/), [Animation Studio](/main/animation/), [Architecture & Tools](/main/architecture/), [Vector Studio Tools](/main/vector-studio-tools/), [Bitmap Studio Tools](/main/bitmap-studio-tools/), [Animation Studio Tools](/main/animation-studio-tools/), and [Porting & Attribution](/main/porting-and-attribution/) (all `AGPL-3.0`).
