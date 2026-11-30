/**
 * .agents/scripts/types.js
 *
 * Shared JSDoc domain type definitions for ShadowClaw Draw modules.
 * Authored in pure JavaScript (JSDoc) and type-checked via `npm run -s tsc`.
 */

/* ── Core Primitives & Enums ────────────────────────────────────────── */

/**
 * 2D Cartesian coordinate pair.
 * @typedef {{ x: number, y: number }} Point2D
 */

/**
 * Axis-aligned 2D rectangle.
 * @typedef {{ x: number, y: number, width: number, height: number }} Rect2D
 */

/**
 * Axis-aligned bounding box.
 * @typedef {{ x: number, y: number, width: number, height: number }} BBox
 */

/**
 * 8-bit RGBA color channels (0..255).
 * @typedef {{ r: number, g: number, b: number, a: number }} RgbaColor
 */

/**
 * Supported compositor blend modes.
 * @typedef {"normal" | "multiply" | "screen" | "overlay" | "darken" | "lighten" | "difference" | "add"} BlendMode
 */

/**
 * SVG stroke linecap styles.
 * @typedef {"butt" | "round" | "square"} StrokeLinecap
 */

/**
 * SVG stroke linejoin styles.
 * @typedef {"miter" | "round" | "bevel"} StrokeLinejoin
 */

/**
 * Active studio workspace mode.
 * @typedef {"vector" | "bitmap" | "animation"} StudioMode
 */

/**
 * Tool identifiers for Vector Studio.
 * @typedef {"select" | "node" | "pen" | "pencil" | "rect" | "ellipse" | "polygon" | "star" | "line" | "text" | "eyedropper" | "hand" | "zoom"} VectorToolId
 */

/**
 * Tool identifiers for Bitmap Studio.
 * @typedef {"brush" | "pencil" | "eraser" | "fill" | "select" | "eyedropper" | "move" | "hand"} BitmapToolId
 */

/**
 * Supported animation document modes.
 * @typedef {"vector" | "bitmap"} AnimationMode
 */

/**
 * Supported animation playback loop modes.
 * @typedef {"loop" | "once" | "pingpong"} AnimationLoopMode
 */

/**
 * Supported GIF/animation frame disposal methods.
 * @typedef {"unspecified" | "combine" | "replace" | "previous"} DisposalMode
 */

/**
 * Supported palette dithering algorithms.
 * @typedef {"bayer" | "floyd-steinberg" | "floyd-steinberg-low-bleed" | "none"} DitherMode
 */

/**
 * Supported animation interpolation easing curves.
 * @typedef {"linear" | "ease-in" | "ease-out" | "ease-in-out" | "step"} TweenEasing
 */

/**
 * Supported animation export output formats.
 * @typedef {"gif" | "apng" | "svg" | "webm" | "mp4" | "spritesheet"} ExportFormat
 */

/**
 * Supported video/animation export resolution presets.
 * @typedef {"source" | "360p" | "480p" | "720p" | "1080p" | "square-512" | "square-1080" | "custom"} ResolutionPreset
 */

/**
 * Supported animated SVG serialization engines.
 * @typedef {"smil" | "css"} AnimatedSvgEngine
 */

/**
 * Classified ShadowClaw Draw file format identifier.
 * @typedef {"svg" | "scdraw-json" | "scdraw-anim-json" | "png" | "jpeg" | "webp" | "gif" | "apng" | "webm" | "mp4" | "other"} DrawFileFormat
 */

/* ── Vector Domain ──────────────────────────────────────────────────── */

/**
 * Vector styling properties shared by shape defaults and elements.
 * @typedef {object} VectorStyle
 * @property {string} fill
 * @property {string} stroke
 * @property {number} strokeWidth
 * @property {number} fillOpacity
 * @property {number} strokeOpacity
 * @property {string} strokeDasharray
 * @property {StrokeLinecap} strokeLinecap
 * @property {StrokeLinejoin} strokeLinejoin
 * @property {number} opacity
 */

/**
 * 2D transform parameters stored on each vector element.
 * @typedef {object} VectorTransform
 * @property {number} tx
 * @property {number} ty
 * @property {number} rotate
 * @property {number} scaleX
 * @property {number} scaleY
 */

/**
 * Cubic Bezier control point offset/coordinate pair.
 * @typedef {{ x: number, y: number }} BezierHandle
 */

/**
 * Node inside a vector Bezier path.
 * @typedef {object} BezierNode
 * @property {number} x
 * @property {number} y
 * @property {"cusp" | "smooth" | "symmetric"} [mode]
 * @property {string} [type]
 * @property {BezierHandle | null} [handleIn]
 * @property {BezierHandle | null} [handleOut]
 */

/**
 * Parsed SVG path command entry (`M`, `L`, `H`, `V`, `C`, `Q`, `Z`).
 * @typedef {object} SvgPathCommand
 * @property {string} cmd
 * @property {number[]} values
 */

/**
 * Gradient color stop entry.
 * @typedef {object} VectorGradientStop
 * @property {string} offset
 * @property {string} color
 * @property {number} [opacity]
 */

/**
 * Linear or radial gradient definition stored in `doc.defs.gradients`.
 * @typedef {object} VectorGradient
 * @property {string} id
 * @property {"linear" | "radial"} type
 * @property {string} [x1]
 * @property {string} [y1]
 * @property {string} [x2]
 * @property {string} [y2]
 * @property {string} [cx]
 * @property {string} [cy]
 * @property {string} [r]
 * @property {VectorGradientStop[]} stops
 */

/**
 * Reusable `<defs>` container on a vector document.
 * @typedef {object} VectorDefs
 * @property {VectorGradient[]} gradients
 */

/**
 * Normalized base fields present on every vector element.
 * @typedef {object} VectorElementBase
 * @property {string} id
 * @property {string} type
 * @property {string} name
 * @property {string} fill
 * @property {string} stroke
 * @property {number} strokeWidth
 * @property {number} fillOpacity
 * @property {number} strokeOpacity
 * @property {string} strokeDasharray
 * @property {StrokeLinecap | string} strokeLinecap
 * @property {StrokeLinejoin | string} strokeLinejoin
 * @property {number} opacity
 * @property {boolean} visible
 * @property {boolean} locked
 * @property {VectorTransform} transform
 */

/**
 * Normalized rectangle vector element.
 * @typedef {VectorElementBase & {
 *   type: "rect",
 *   x: number,
 *   y: number,
 *   width: number,
 *   height: number,
 *   rx: number,
 *   ry: number
 * }} VectorRectElement
 */

/**
 * Normalized circle vector element.
 * @typedef {VectorElementBase & {
 *   type: "circle",
 *   cx: number,
 *   cy: number,
 *   r: number
 * }} VectorCircleElement
 */

/**
 * Normalized ellipse vector element.
 * @typedef {VectorElementBase & {
 *   type: "ellipse",
 *   cx: number,
 *   cy: number,
 *   rx: number,
 *   ry: number
 * }} VectorEllipseElement
 */

/**
 * Normalized line segment vector element.
 * @typedef {VectorElementBase & {
 *   type: "line",
 *   x1: number,
 *   y1: number,
 *   x2: number,
 *   y2: number
 * }} VectorLineElement
 */

/**
 * Normalized polygon vector element.
 * @typedef {VectorElementBase & {
 *   type: "polygon",
 *   cx: number,
 *   cy: number,
 *   radius: number,
 *   sides: number,
 *   points: Point2D[]
 * }} VectorPolygonElement
 */

/**
 * Normalized star polygon vector element.
 * @typedef {VectorElementBase & {
 *   type: "star",
 *   cx: number,
 *   cy: number,
 *   outerRadius: number,
 *   innerRadius: number,
 *   pointsCount: number,
 *   points: Point2D[]
 * }} VectorStarElement
 */

/**
 * Normalized open polyline vector element.
 * @typedef {VectorElementBase & {
 *   type: "polyline",
 *   points: Point2D[]
 * }} VectorPolylineElement
 */

/**
 * Normalized Bezier path vector element.
 * @typedef {VectorElementBase & {
 *   type: "path",
 *   d: string,
 *   nodes: BezierNode[],
 *   closed: boolean
 * }} VectorPathElement
 */

/**
 * Normalized SVG text vector element.
 * @typedef {VectorElementBase & {
 *   type: "text",
 *   x: number,
 *   y: number,
 *   text: string,
 *   fontFamily: string,
 *   fontSize: number,
 *   fontWeight: string,
 *   textAnchor: string
 * }} VectorTextElement
 */

/**
 * Normalized embedded raster image vector element.
 * @typedef {VectorElementBase & {
 *   type: "image",
 *   x: number,
 *   y: number,
 *   width: number,
 *   height: number,
 *   href: string,
 *   preserveAspectRatio: string
 * }} VectorImageElement
 */

/**
 * Normalized group container element.
 * @typedef {VectorElementBase & {
 *   type: "group",
 *   children: VectorElement[]
 * }} VectorGroupElement
 */

/**
 * Loose normalized vector element shape allowing access to variant geometry
 * properties without excessive runtime tag boilerplate while preserving type safety.
 * @typedef {VectorElementBase & {
 *   x?: number,
 *   y?: number,
 *   width?: number,
 *   height?: number,
 *   rx?: number,
 *   ry?: number,
 *   cx?: number,
 *   cy?: number,
 *   r?: number,
 *   x1?: number,
 *   y1?: number,
 *   x2?: number,
 *   y2?: number,
 *   radius?: number,
 *   sides?: number,
 *   outerRadius?: number,
 *   innerRadius?: number,
 *   pointsCount?: number,
 *   rotation?: number,
 *   points?: Point2D[],
 *   d?: string,
 *   nodes?: BezierNode[],
 *   closed?: boolean,
 *   text?: string,
 *   fontFamily?: string,
 *   fontSize?: number,
 *   fontWeight?: string,
 *   textAnchor?: string,
 *   href?: string,
 *   preserveAspectRatio?: string,
 *   children?: VectorElement[]
 * }} VectorElement
 */

/**
 * Partial raw input passed to `normalizeVectorElement`.
 * @typedef {Partial<VectorElement> & Record<string, any>} VectorElementInput
 */

/**
 * Vector document layer containing ordered elements.
 * @typedef {object} VectorLayer
 * @property {string} id
 * @property {string} name
 * @property {boolean} visible
 * @property {boolean} locked
 * @property {number} opacity
 * @property {BlendMode} blendMode
 * @property {VectorElement[]} items
 */

/**
 * Full Vector Studio document state.
 * @typedef {object} VectorDocument
 * @property {number} schemaVersion
 * @property {string} name
 * @property {number} width
 * @property {number} height
 * @property {string} background
 * @property {Rect2D} viewBox
 * @property {VectorDefs} defs
 * @property {VectorLayer[]} layers
 */

/**
 * Options for creating a new vector document.
 * @typedef {object} VectorDocumentOptions
 * @property {number} [width]
 * @property {number} [height]
 * @property {string} [background]
 * @property {string} [name]
 */

/**
 * Options for creating a vector layer.
 * @typedef {object} VectorLayerOptions
 * @property {string} [id]
 * @property {string} [name]
 * @property {boolean} [visible]
 * @property {boolean} [locked]
 * @property {number} [opacity]
 * @property {BlendMode} [blendMode]
 * @property {VectorElement[]} [items]
 */

/**
 * Command dispatched to `applyVectorCommand`.
 * @typedef {{ type: string } & Record<string, any>} VectorCommand
 */

/**
 * Return value from `applyVectorCommand`.
 * @typedef {object} VectorCommandResult
 * @property {VectorDocument} doc
 * @property {boolean} changed
 * @property {Record<string, any>} result
 */

/* ── Filters Domain ─────────────────────────────────────────────────── */

/**
 * Numeric range descriptor for an individual Canvas filter slider.
 * @typedef {object} FilterNumericSpec
 * @property {number} val
 * @property {number} min
 * @property {number} max
 * @property {number} step
 * @property {number} def
 * @property {string} unit
 */

/**
 * Numeric filter keys present in `BitmapFilters`.
 * @typedef {"blur" | "brightness" | "contrast" | "saturation" | "grayscale" | "hueRotate" | "invert" | "opacity" | "sepia" | "shadowX" | "shadowY" | "shadowBlur"} FilterNumericKey
 */

/**
 * All 10 UI filter group keys including the composite `"shadow"` group.
 * @typedef {"blur" | "brightness" | "contrast" | "saturation" | "grayscale" | "hueRotate" | "invert" | "opacity" | "sepia" | "shadow"} FilterKey
 */

/**
 * Complete 12-slider filter state for a Bitmap document.
 * @typedef {Record<FilterNumericKey, FilterNumericSpec>} BitmapFilters
 */

/**
 * Fitted preview layout rectangle `{ x, y, w, h }`.
 * @typedef {{ x: number, y: number, w: number, h: number }} FittedRect
 */

/**
 * Draw bounds of the rendered image in canvas space for crop mapping.
 * @typedef {{ offsetX: number, offsetY: number, drawWidth: number, drawHeight: number }} LastDrawRect
 */

/**
 * Clamped source and output pixel dimensions returned by `clampCropRect`.
 * @typedef {{ sx: number, sy: number, sw: number, sh: number, outW: number, outH: number }} ClampedCropRect
 */

/* ── Bitmap Domain ──────────────────────────────────────────────────── */

/**
 * Single raster bitmap layer storing an RGBA `Uint8ClampedArray` pixel buffer.
 * @typedef {object} BitmapLayer
 * @property {string} id
 * @property {string} name
 * @property {number} width
 * @property {number} height
 * @property {boolean} visible
 * @property {boolean} locked
 * @property {number} opacity
 * @property {BlendMode} blendMode
 * @property {number} offsetX
 * @property {number} offsetY
 * @property {Uint8ClampedArray} pixels
 */

/**
 * Options for creating a bitmap layer.
 * @typedef {object} BitmapLayerOptions
 * @property {string} [id]
 * @property {string} [name]
 * @property {number} [width]
 * @property {number} [height]
 * @property {string} [fill]
 * @property {boolean} [visible]
 * @property {boolean} [locked]
 * @property {number} [opacity]
 * @property {BlendMode} [blendMode]
 * @property {number} [offsetX]
 * @property {number} [offsetY]
 * @property {Uint8ClampedArray | number[] | ArrayLike<number> | null} [pixels]
 */

/**
 * Active rectangular (optionally inverted) bitmap selection marquee.
 * @typedef {object} BitmapSelection
 * @property {number} x
 * @property {number} y
 * @property {number} width
 * @property {number} height
 * @property {boolean} [inverted]
 */

/**
 * In-memory bitmap clipboard buffer copied or cut from a layer or composite.
 * @typedef {object} BitmapClipboard
 * @property {number} width
 * @property {number} height
 * @property {Uint8ClampedArray} pixels
 * @property {number} [sourceX]
 * @property {number} [sourceY]
 * @property {string} [sourceLayerName]
 */

/**
 * Full Bitmap Studio document state.
 * @typedef {object} BitmapDocument
 * @property {number} schemaVersion
 * @property {string} name
 * @property {number} width
 * @property {number} height
 * @property {string} background
 * @property {BitmapFilters} filters
 * @property {string} shadowColor
 * @property {BitmapSelection | null} selection
 * @property {boolean} isCropped
 * @property {number} rotation
 * @property {boolean} isFlippedH
 * @property {boolean} isFlippedV
 * @property {BitmapLayer[]} layers
 */

/**
 * Options for creating a new bitmap document.
 * @typedef {object} BitmapDocumentOptions
 * @property {number} [width]
 * @property {number} [height]
 * @property {string} [background]
 * @property {string} [name]
 */

/**
 * Options for stamping a brush/pencil/eraser stroke onto a pixel buffer.
 * @typedef {object} StrokeDabOptions
 * @property {"brush" | "pencil" | "eraser"} [tool]
 * @property {number} [size]
 * @property {number} [hardness]
 * @property {number} [opacity]
 * @property {string} [color]
 * @property {number} [offsetX]
 * @property {number} [offsetY]
 * @property {BitmapSelection | null} [selection]
 * @property {number} [docWidth]
 * @property {number} [docHeight]
 */

/**
 * Options for bitmap flood fill.
 * @typedef {object} FloodFillOptions
 * @property {number} [tolerance]
 * @property {BitmapSelection | null} [selection]
 * @property {number} [offsetX]
 * @property {number} [offsetY]
 * @property {number} [docWidth]
 * @property {number} [docHeight]
 */

/**
 * Options for bitmap tonal levels and desaturation adjustments.
 * @typedef {object} LevelsDesaturateOptions
 * @property {number} [black]
 * @property {number} [white]
 * @property {number} [gamma]
 * @property {boolean} [desaturate]
 * @property {boolean} [invert]
 * @property {number} [width]
 * @property {number} [height]
 * @property {number} [offsetX]
 * @property {number} [offsetY]
 * @property {BitmapSelection | null} [selection]
 */

/**
 * Command dispatched to `applyBitmapCommand`.
 * @typedef {{ type: string } & Record<string, any>} BitmapCommand
 */

/**
 * Return value from `applyBitmapCommand`.
 * @typedef {object} BitmapCommandResult
 * @property {BitmapDocument} doc
 * @property {boolean} changed
 * @property {Record<string, any>} result
 * @property {BitmapClipboard | null} [clipboard]
 */

/* ── Animation & Tween Domain ───────────────────────────────────────── */

/**
 * Onion-skinning display configuration on an animation document.
 * @typedef {object} OnionSkinConfig
 * @property {boolean} enabled
 * @property {number} prevFrames
 * @property {number} nextFrames
 * @property {number} prevOpacity
 * @property {number} nextOpacity
 * @property {string} prevTint
 * @property {string} nextTint
 */

/**
 * Export and encoding preferences persisted with an animation document.
 * @typedef {object} AnimationExportSettings
 * @property {ExportFormat} format
 * @property {"native" | "gifsicle" | "gifski"} gifEngine
 * @property {DitherMode} dither
 * @property {number} colors
 * @property {boolean} optimizeDelta
 * @property {number} quality
 * @property {number} videoBitrateKbps
 * @property {ResolutionPreset} resolutionPreset
 * @property {number} outputWidth
 * @property {number} outputHeight
 * @property {boolean} includeAudio
 * @property {number} audioBitrateKbps
 * @property {number} gifsicleLossy
 * @property {number} resizeMax
 * @property {AnimatedSvgEngine} svgEngine
 * @property {boolean} svgInterpolate
 * @property {boolean} includeBackgroundRect
 * @property {number} spriteColumns
 * @property {number} spritePadding
 */

/**
 * Single timeline frame inside an animation document.
 * @typedef {object} AnimationFrame
 * @property {string} id
 * @property {string} name
 * @property {number} delayMs
 * @property {TweenEasing | string} easing
 * @property {VectorDocument | BitmapDocument} doc
 */

/**
 * Options for constructing an animation frame.
 * @typedef {object} AnimationFrameOptions
 * @property {string} [id]
 * @property {string} [name]
 * @property {number} [delayMs]
 * @property {TweenEasing | string} [easing]
 * @property {AnimationMode} [mode]
 * @property {number} [width]
 * @property {number} [height]
 * @property {string} [background]
 * @property {VectorDocument | BitmapDocument | null} [doc]
 */

/**
 * Audio track attachment for video export.
 * @typedef {object} AnimationAudioTrack
 * @property {string} [name]
 * @property {string} [mimeType]
 * @property {Uint8Array | ArrayBuffer | ArrayBufferView} [bytes]
 * @property {string} [source]
 * @property {number} [durationMs]
 */

/**
 * Normalized audio track stored on `DrawEngine.animationAudio`.
 * @typedef {object} NormalizedAnimationAudioTrack
 * @property {string} name
 * @property {string} mimeType
 * @property {Uint8Array} bytes
 * @property {string} source
 * @property {number} durationMs
 */

/**
 * Full Animation Studio document state.
 * @typedef {object} AnimationDocument
 * @property {number} schemaVersion
 * @property {string} name
 * @property {AnimationMode} mode
 * @property {number} width
 * @property {number} height
 * @property {string} background
 * @property {number} fps
 * @property {number} loopCount
 * @property {AnimationLoopMode} loopMode
 * @property {number} speedMultiplier
 * @property {number} trimStart
 * @property {number} trimEnd
 * @property {OnionSkinConfig} onionSkin
 * @property {AnimationExportSettings} exportSettings
 * @property {AnimationFrame[]} frames
 * @property {AnimationAudioTrack | null} [audioTrack]
 */

/**
 * Options for creating an animation document.
 * @typedef {object} AnimationDocumentOptions
 * @property {AnimationMode} [mode]
 * @property {number} [width]
 * @property {number} [height]
 * @property {string} [background]
 * @property {number} [fps]
 * @property {number} [loopCount]
 * @property {AnimationLoopMode} [loopMode]
 * @property {number} [speedMultiplier]
 * @property {string} [name]
 */

/**
 * Command dispatched to `applyAnimationCommand`.
 * @typedef {{ type: string } & Record<string, any>} AnimationCommand
 */

/**
 * Return value from `applyAnimationCommand`.
 * @typedef {object} AnimationCommandResult
 * @property {AnimationDocument} doc
 * @property {boolean} changed
 * @property {Record<string, any>} result
 */

/**
 * Playback timeline step referencing an index in `doc.frames`.
 * @typedef {object} PlaybackSequenceItem
 * @property {number} frameIndex
 * @property {number} delayMs
 * @property {AnimationFrame} frame
 */

/**
 * Single cubic Bezier segment `(p0, p1, p2, p3)`.
 * @typedef {{ p0: Point2D, p1: Point2D, p2: Point2D, p3: Point2D }} CubicSegment
 */

/**
 * Viewport metrics resolved for animated SVG export.
 * @typedef {{ x: number, y: number, width: number, height: number }} AnimatedSvgViewport
 */

/**
 * Options for `serializeAnimatedVectorDocumentToSvg`.
 * @typedef {object} AnimatedSvgSerializeOptions
 * @property {AnimatedSvgEngine} [engine]
 * @property {boolean} [interpolate]
 * @property {boolean} [includeBackgroundRect]
 */

/* ── Quantize, GIF, APNG, Capture & Encoders ────────────────────────── */

/**
 * Quantized color palette result with optional reserved transparent index.
 * @typedef {object} QuantizePaletteResult
 * @property {Uint8Array} palette
 * @property {Float32Array} labTable
 * @property {number} transparentIndex
 * @property {number} colorCount
 */

/**
 * Options for `quantizeFrameToIndexed`.
 * @typedef {object} QuantizeFrameOptions
 * @property {DitherMode} [dither]
 * @property {number} [alphaThreshold]
 */

/**
 * Indexed frame produced by `quantizeFrameToIndexed`.
 * @typedef {object} QuantizedIndexedFrame
 * @property {Uint8Array} indexed
 * @property {boolean} hasTransparency
 */

/**
 * RGBA frame descriptor accepted by GIF optimizer and encoder.
 * @typedef {object} GifFrameInput
 * @property {Uint8ClampedArray | Uint8Array} rgba
 * @property {number} [width]
 * @property {number} [height]
 * @property {number} [left]
 * @property {number} [top]
 * @property {number} [delayMs]
 * @property {DisposalMode | number} [disposal]
 */

/**
 * Options passed to `encodeGif`.
 * @typedef {object} GifEncodeOptions
 * @property {number} width
 * @property {number} height
 * @property {GifFrameInput[]} frames
 * @property {number} [loopCount]
 * @property {number} [maxColors]
 * @property {DitherMode} [dither]
 * @property {boolean} [optimizeDelta]
 * @property {string} [comment]
 * @property {(ratio: number) => void} [onProgress]
 */

/**
 * Decoded single GIF frame.
 * @typedef {object} DecodedGifFrame
 * @property {number} width
 * @property {number} height
 * @property {number} delayMs
 * @property {DisposalMode} disposal
 * @property {Uint8ClampedArray} rgba
 */

/**
 * Decoded GIF89a container result.
 * @typedef {object} DecodedGif
 * @property {number} width
 * @property {number} height
 * @property {number} loopCount
 * @property {DecodedGifFrame[]} frames
 */

/**
 * Delta-cropped GIF frame produced by `optimizeAnimationFrames`.
 * @typedef {object} OptimizedGifFrame
 * @property {Uint8ClampedArray} rgba
 * @property {number} left
 * @property {number} top
 * @property {number} width
 * @property {number} height
 * @property {number} delayMs
 * @property {DisposalMode} disposal
 */

/**
 * Parsed PNG chunk slice.
 * @typedef {{ type: string, data: Uint8Array }} PngChunk
 */

/**
 * PNG frame input for APNG encoding.
 * @typedef {object} ApngFrameInput
 * @property {Uint8Array} pngBytes
 * @property {number} [delayMs]
 * @property {"none" | "background" | "previous" | number} [disposeOp]
 * @property {"source" | "over" | number} [blendOp]
 */

/**
 * Options for `encodeApngFromPngFrames`.
 * @typedef {object} ApngEncodeOptions
 * @property {number[]} [delaysMs]
 * @property {number} [loopCount]
 */

/**
 * Decoded APNG frame descriptor.
 * @typedef {object} DecodedApngFrame
 * @property {Uint8Array} png
 * @property {number} delayMs
 * @property {number} disposeOp
 * @property {number} blendOp
 */

/**
 * Decoded APNG sequence container.
 * @typedef {object} DecodedApng
 * @property {number} width
 * @property {number} height
 * @property {number} loopCount
 * @property {DecodedApngFrame[]} frames
 */

/**
 * Minimal audio input device summary.
 * @typedef {{ deviceId: string, label: string }} AudioInputDevice
 */

/**
 * Options for building audio capture constraints.
 * @typedef {object} AudioConstraintOptions
 * @property {boolean} [enabled]
 * @property {string} [deviceId]
 * @property {boolean} [echoCancellation]
 * @property {boolean} [noiseSuppression]
 * @property {boolean} [autoGainControl]
 */

/**
 * Options for building video capture constraints.
 * @typedef {object} VideoConstraintOptions
 * @property {number} [width]
 * @property {number} [height]
 * @property {number} [frameRate]
 * @property {string} [facingMode]
 * @property {string} [deviceId]
 */

/**
 * Minimal MediaStream wrapper used when mixing primary and microphone streams offline.
 * @typedef {object} MediaStreamLike
 * @property {() => MediaStreamTrack[]} [getTracks]
 * @property {() => MediaStreamTrack[]} [getVideoTracks]
 * @property {() => MediaStreamTrack[]} [getAudioTracks]
 * @property {Array<MediaStream | MediaStreamLike>} [_sourceStreams]
 * @property {AudioContext} [_audioContext]
 */

/**
 * Captured MediaStream with optional attached source streams and audio mixer context.
 * @typedef {MediaStream & { _sourceStreams?: Array<MediaStream | MediaStreamLike>, _audioContext?: AudioContext }} ManagedMediaStream
 */

/**
 * Options for `recordMediaStream`.
 * @typedef {object} CaptureRecordOptions
 * @property {number} [startDelaySec]
 * @property {number} [timerSec]
 * @property {number} [videoBitsPerSecond]
 * @property {number} [audioBitsPerSecond]
 * @property {(remaining: number, label: string) => void} [onCountdown]
 * @property {(remaining: number) => void} [onTick]
 * @property {(state: string) => void} [onStateChange]
 */

/**
 * Resolved output of `recordMediaStream().promise`.
 * @typedef {object} CaptureRecordResult
 * @property {Blob | null} blob
 * @property {number} durationMs
 * @property {boolean} hasVideo
 * @property {boolean} hasAudio
 * @property {string} mimeType
 */

/**
 * Controller returned immediately by `recordMediaStream`.
 * @typedef {object} CaptureRecordController
 * @property {() => void} stop
 * @property {() => void} cancel
 * @property {Promise<CaptureRecordResult>} promise
 */

/**
 * Options for `extractFramesFromVideoBlob`.
 * @typedef {object} ExtractVideoFramesOptions
 * @property {number} [fps]
 * @property {number} [startSec]
 * @property {number | null} [endSec]
 * @property {number} [maxWidth]
 * @property {number} [maxFrames]
 * @property {(ratio: number) => void} [onProgress]
 */

/**
 * Canvas 2D rendering context subset used across Studio renderers & encoders.
 * @typedef {CanvasRenderingContext2D & { calls?: Array<Record<string, any>> }} CanvasContext2DLike
 */

/**
 * Minimal HTMLCanvasElement / FakeCanvasElement interface.
 * @typedef {object} CanvasLike
 * @property {number} width
 * @property {number} height
 * @property {(contextId: "2d", options?: any) => CanvasContext2DLike | null} getContext
 * @property {(callback: BlobCallback, type?: string, quality?: number) => void} [toBlob]
 * @property {(type?: string, quality?: number) => string} [toDataURL]
 * @property {(frameRequestRate?: number) => MediaStream} [captureStream]
 */

/**
 * Factory creating offscreen or DOM canvases for rendering/export.
 * @callback CanvasFactory
 * @param {number} width
 * @param {number} height
 * @returns {CanvasLike}
 */

/**
 * Progress callback used during multi-frame encoding/export.
 * @callback EncodeProgressCallback
 * @param {number} ratio
 * @param {string} [stage]
 * @returns {void}
 */

/**
 * Unified encoder options forwarded by DrawEngine and encoder helpers.
 * @typedef {Record<string, any>} EncodeAnimationOptions
 */

/**
 * Minimal FFmpeg WASM instance surface used across loader and video encoder.
 * @typedef {object} FfmpegInstanceLike
 * @property {(opts: { classWorkerURL?: string, coreURL?: string, wasmURL?: string }) => Promise<unknown>} load
 * @property {(path: string, data: Uint8Array) => Promise<unknown>} writeFile
 * @property {(args: string[]) => Promise<number | unknown>} exec
 * @property {(path: string) => Promise<Uint8Array | ArrayBuffer>} readFile
 * @property {(path: string) => Promise<unknown>} [deleteFile]
 * @property {(event: string, listener: (evt?: { message?: string }) => void) => void} [on]
 * @property {(event: string, listener: (evt?: { message?: string }) => void) => void} [off]
 */

/**
 * Binary artifact returned by encoders.
 * @typedef {object} EncodeAnimationResult
 * @property {Uint8Array} bytes
 * @property {string} mimeType
 * @property {string} extension
 * @property {string} engineUsed
 * @property {number} [width]
 * @property {number} [height]
 * @property {number} [frameCount]
 * @property {string} [text]
 * @property {boolean} [hasAudio]
 * @property {Record<string, any>} [atlas]
 * @property {string} [atlasJson]
 * @property {Record<string, any>} [saved]
 */

/* ── FS, Engine, Adapter & Globals ──────────────────────────────────── */

/**
 * Reactive writable signal state interface matching `Signal.State<T>`.
 * @template T
 * @typedef {object} SignalState
 * @property {() => T} get
 * @property {(value: T) => void} set
 */

/**
 * File type classification metadata returned by `classifyDrawFile`.
 * @typedef {object} DrawFileClassification
 * @property {DrawFileFormat} format
 * @property {boolean} isVector
 * @property {boolean} isBitmap
 * @property {boolean} isProject
 * @property {boolean} [isAnimation]
 */

/**
 * Single undo/redo snapshot entry in `DrawEngine`.
 * @typedef {object} DrawHistoryEntry
 * @property {StudioMode} studio
 * @property {VectorDocument | BitmapDocument | AnimationDocument} doc
 */

/**
 * Undo/redo stack entry for Animation Studio history.
 * @typedef {object} AnimationHistoryEntry
 * @property {AnimationDocument} doc
 * @property {number} activeFrameIndex
 */

/**
 * Live export progress state reported by `DrawEngine.exportProgress`.
 * @typedef {object} ExportProgressState
 * @property {boolean} active
 * @property {number} ratio
 * @property {string} stage
 */

/**
 * Options for `DrawEngine.captureCurrentStudioToAnimationFrame`.
 * @typedef {object} CaptureCurrentStudioOptions
 * @property {AnimationMode} [source]
 * @property {boolean} [insertAfterActive]
 * @property {string} [name]
 * @property {number} [delayMs]
 * @property {boolean} [strictMode]
 */

/**
 * Options for `DrawEngine.copyBitmapSelection`.
 * @typedef {object} CopyBitmapSelectionOptions
 * @property {boolean} [merged]
 * @property {string} [layerId]
 * @property {Rect2D | null} [rect]
 */

/**
 * Options for `DrawEngine.cutBitmapSelection`.
 * @typedef {object} CutBitmapSelectionOptions
 * @property {string} [layerId]
 * @property {Rect2D | null} [rect]
 */

/**
 * Options for `DrawEngine.pasteBitmapClipboard`.
 * @typedef {object} PasteBitmapClipboardOptions
 * @property {number} [x]
 * @property {number} [y]
 * @property {"new_layer" | "into_layer" | string} [mode]
 * @property {string} [layerId]
 * @property {string} [name]
 */

/**
 * Options for SVG rasterization hooks in `DrawEngine`.
 * @typedef {object} SvgRasterizeOptions
 * @property {(svg: string, width: number, height: number) => Promise<Uint8ClampedArray> | Uint8ClampedArray} [rasterizer]
 * @property {CanvasFactory} [canvasFactory]
 */

/**
 * Options for `DrawEngine.renderAnimationFrameToCanvas`.
 * @typedef {object} RenderAnimationFrameOptions
 * @property {number} [width]
 * @property {number} [height]
 * @property {CanvasFactory} [canvasFactory]
 * @property {(svg: string, width: number, height: number) => Promise<Uint8ClampedArray> | Uint8ClampedArray} [rasterizer]
 */

/**
 * Single frame entry accepted by `DrawEngine.importAnimationFrames`.
 * @typedef {object} ImportAnimationFrameItem
 * @property {VectorDocument | BitmapDocument} [doc]
 * @property {Uint8ClampedArray | Uint8Array} [rgba]
 * @property {string} [name]
 * @property {number} [delayMs]
 */

/**
 * Options for `DrawEngine.importAnimationFrames`.
 * @typedef {object} ImportAnimationFramesOptions
 * @property {ImportAnimationFrameItem[]} [frames]
 * @property {number} [width]
 * @property {number} [height]
 * @property {AnimationMode} [mode]
 * @property {boolean} [replace]
 */

/**
 * Options for `DrawEngine.exportAnimation`.
 * @typedef {object} EngineExportAnimationOptions
 * @property {ExportFormat | string} [format]
 * @property {CanvasFactory} [canvasFactory]
 * @property {(ratio: number, stage?: string) => void} [onProgress]
 * @property {AnimatedSvgEngine} [engine]
 * @property {boolean} [interpolate]
 * @property {boolean} [includeBackgroundRect]
 * @property {number} [resizeMax]
 * @property {ResolutionPreset} [resolutionPreset]
 * @property {number} [outputWidth]
 * @property {number} [outputHeight]
 * @property {(svg: string, width: number, height: number) => Promise<Uint8ClampedArray> | Uint8ClampedArray} [rasterizer]
 * @property {number} [colors]
 * @property {DitherMode} [dither]
 * @property {boolean} [optimizeDelta]
 * @property {"native" | "gifsicle" | "gifski"} [gifEngine]
 * @property {number} [quality]
 * @property {number} [gifsicleLossy]
 * @property {() => Promise<any>} [gifskiLoader]
 * @property {() => Promise<any>} [gifsicleLoader]
 * @property {number} [columns]
 * @property {number} [padding]
 * @property {number} [videoBitrateKbps]
 * @property {boolean} [includeAudio]
 * @property {number} [audioBitrateKbps]
 * @property {AnimationAudioTrack | null} [audioTrack]
 * @property {() => Promise<FfmpegInstanceLike>} [ffmpegLoader]
 * @property {boolean} [saveToWorkspace]
 * @property {string} [conversationId]
 * @property {string} [filename]
 */

/**
 * Options for `DrawEngine.sendVectorToBitmap`.
 * @typedef {object} SendVectorToBitmapOptions
 * @property {(svg: string, width: number, height: number) => Promise<Uint8ClampedArray> | Uint8ClampedArray} [rasterizer]
 * @property {CanvasFactory} [canvasFactory]
 * @property {string} [layerName]
 */

/**
 * Options for `DrawEngine.sendBitmapToVector`.
 * @typedef {object} SendBitmapToVectorOptions
 * @property {CanvasFactory} [canvasFactory]
 * @property {string} [layerName]
 */

/**
 * Options for `DrawEngine.saveToWorkspace`.
 * @typedef {object} SaveToWorkspaceOptions
 * @property {string} [conversationId]
 * @property {string} [filename]
 * @property {DrawFileFormat | string} [format]
 * @property {CanvasFactory} [canvasFactory]
 */

/**
 * Options for `DrawEngine.loadFromWorkspace`.
 * @typedef {object} LoadFromWorkspaceOptions
 * @property {string} [conversationId]
 * @property {string} [filename]
 */

/**
 * Public status snapshot returned by `DrawEngine.getStatus()`.
 * @typedef {Record<string, any>} DrawEngineStatus
 */

/**
 * Standardized response envelope returned by tool dispatchers.
 * @typedef {{ ok?: boolean } & Record<string, any>} DrawToolDispatchResult
 */

/**
 * Payload parsed from `#file=` URL parameter sharing.
 * @typedef {object} UrlFilePayload
 * @property {string} [name]
 * @property {string} [content]
 * @property {Uint8Array} [bytes]
 */

/**
 * Options passed to `openDrawFileFromUrl`.
 * @typedef {object} UrlFileOpenOptions
 * @property {string} [studioLabel]
 */

/**
 * Minimal Node `Buffer` constructor subset for runtime feature detection without `@types/node`.
 * @typedef {object} BufferConstructorLike
 * @property {(data: ArrayBufferLike | string, byteOffsetOrEncoding?: number | string, length?: number) => Uint8Array & { toString: (encoding?: string) => string }} from
 */

/**
 * Minimal WebMCP modelContext registration target (`document.modelContext` / `navigator.modelContext`).
 * @typedef {object} WebMcpModelContext
 * @property {(tool: Record<string, any>) => void} [registerTool]
 * @property {(tools: Array<Record<string, any>>) => void} [provideContext]
 */

/**
 * Runtime globals extended by ShadowClaw Draw and optional test shims.
 * @typedef {typeof globalThis & {
 *   __scdraw?: import("./shadow-claw-draw-engine/shadow-claw-draw-engine.js").DrawEngine,
 *   __scdrawHandledUrlFile?: string | null,
 *   Buffer?: BufferConstructorLike,
 *   trustedTypes?: { createPolicy: (name: string, rules: Record<string, any>) => { createHTML?: (s: string) => string } },
 *   showSaveFilePicker?: (options?: Record<string, any>) => Promise<any>,
 *   webkitAudioContext?: typeof AudioContext
 * }} DrawGlobalThis
 */

/**
 * Minimal runtime `Document` shape supporting WebMCP checks.
 * @typedef {Document & { modelContext?: WebMcpModelContext }} DrawDocument
 */

/**
 * Minimal runtime `Navigator` shape supporting WebMCP checks.
 * @typedef {Navigator & { modelContext?: WebMcpModelContext }} DrawNavigator
 */

export {};
