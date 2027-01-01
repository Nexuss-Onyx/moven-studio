# Plan.md — Moven Studio · Stage 2 (Pro Media Asset Pipeline, Real-Media Compositing & Non-Destructive Editing Engine)

> **Status:** Ready for Stage 2 execution (authored by Stage 1 v2 lead architect).
> **Scope:** **Stage 2 ONLY.** All completed Stage 1 v1/v2 plan items have been cleared from this document (Stage 1 v2 is live and pushed at commit `df83985`). Stage 3 (cloud render matrix, batch delivery packaging, team review rooms, optional Three.js 3D glTF scenes) remains explicitly deferred.

---

## 0. Mission & Target Quality Bar

Stage 1 v2 gave Moven Studio a **continuous, deterministic pro motion-design engine** (`MV2` → `MVN2.2` → hybrid 2.5D Canvas2D compositor + offline 48 kHz audio DSP + Remotion Player/FFmpeg export + 10 anti-slideshow audit gates, verified with dual MP4 proofs scoring `100/100`).

**Stage 2's mission:** Elevate that engine from *pure procedural/vector cinema* into a **complete real-media commercial production system** — able to search, verify, pin, non-destructively edit, color-grade, composite, audio-mix, and license-track **real photography, B-roll video, SVG marks/icons, custom web fonts, 3D `.cube` LUTs, optical overlays, displacement maps, narration, ambience, and SFX** at exact **preview === export determinism**, with **zero runtime network calls** and **zero slideshow regression**.

When Stage 2 is complete, Moven Studio must produce:
- **Real-media product launch ads** (pinned photography/video plates inside crisp device mockups, real SVG logo morphs & trim paths, 3D `.cube` film LUTs, optical light leaks, layered external SFX/ambience + procedural score mastered to `-14 LUFS`, 100% reproducible offline).
- **Archival & editorial documentaries** (high-res stills with subject-locked Ken Burns drift, real B-roll video clips trimmed/speed-ramped/graded identically in preview and export, dynamic split-screens/PiP grids, tracked callout pins, SRT/VTT captions, ducked narration, full source attribution ledger).

---

## 1. Real Repository Audit (Reuse vs Build — Do Not Rebuild Existing Code)

### Already Built & Working (MUST Reuse Directly)
| Subsystem | Existing Files | Status |
|---|---|---|
| **Stage 1 v2 Motion Engine** | `src/engine/mv/v2/*`, `src/engine/mv/dsl.ts`, `src/engine/mv/choreograph.ts`, `src/engine/mv/worlds/*`, `src/engine/mv/primitives/*`, `src/engine/mv/vector/*`, `src/engine/mv/actors/*`, `src/engine/mv/physics/*` | **Complete & tested.** Keep all 10 anti-slideshow gates green; make **additive, backward-compatible** extensions only. |
| **Stage 1 v2 Audio DSP & Compiler** | `src/engine/audio/{score,soundDesign,foleySynth,envelope,offlineRender}.ts`, `src/engine/mvn/{schema,compiler,auditor,hash}.ts` | **Complete & tested.** Extend `MVN` to **`MVN2.3`** preserving full read compatibility for `MVN2.2` / `MVN2.1` / `MVN1`. |
| **Stage 1 v2 Remotion & Export** | `src/remotion/{MvnComposition,MvnPlayer,Root,types}.tsx`, `server/render/{exportService,router}.ts`, `src/components/workspace/Stage1Workbench.tsx` | **Complete & tested.** Upgrade cleanly for asset preloading, `<OffthreadVideo>` / `<Img>`, fonts, LUTs, and multi-track audio mixing. |
| **Moven Assets API Backend** | `server/movenAssets/{router,searchEngine,hydration,liveProviders,generators,audioGen,cache,security,openapi,wasmerBridge,types}.ts`, `server/movenAssets/seed/*` | **Already live!** Exposes `/api/v1/{health,providers,categories,search,resources/:id,live/:provider,bundle,sync,fetch,3d/polyhaven/:slug/files}` + `/api/v1/generators/{lut,background,overlay,noise,displacement,pattern,sfx,captions}`. |
| **Frontend Asset Client & Mapper** | `src/services/assetsApi.ts`, `src/engine/studio/assetSync.ts` | **Already live!** Extend cleanly rather than duplicating fetch logic. |
| **Security Baseline** | `server/movenAssets/security.ts` (`validateAllowlistedUrl`, `safeFetch`, rate limiting, Zod validation) | **Mandatory reuse** for every outbound download/proxy call. |

### Actual Stage 2 Gaps (What You Are Building)
1. **No Content-Addressed Asset Locker:** `server/movenAssets/cache.ts` only caches metadata JSON snapshots (`TtlLruCache`). There is no immutable SHA-256 binary locker pinning real images, video, audio, fonts, `.cube` LUTs, and SVGs locally for offline deterministic rendering.
2. **Stubbed Media Rendering:** `src/engine/render/drawActors.ts` currently renders `MediaActorPayload` via `drawMediaFallbackActor()` (a colored rounded box). Real images, videos, SVGs, overlays, and custom fonts do **not** render yet inside `MV2` / `MvnComposition` / headless export.
3. **No Asset Preload Gate in Remotion:** `src/remotion/MvnComposition.tsx` renders `<canvas>` synchronously with no `delayRender()` / `continueRender()` barrier for images, webfonts, LUTs, or SVG paths, and no frame-locked `<OffthreadVideo>` bridge for real video clips.
4. **No Non-Destructive Media Edit Pipeline:** No declarative `MV2` contracts for video trim/in-out/speed/reverse/freeze-frame, focal-point Ken Burns, crop/zoom/flip, masks/alpha-mattes/chroma-key, per-clip color grade + `.cube` 3D LUTs, displacement transitions, or audio EQ/fades/ducking/J-L cuts.
5. **No Semantic Slot Resolver & Binding Engine:** `MvProgramV2.assets[]` slots (`{ id, kind, query, source: 'unresolved' }`) are never automatically searched, scored, ranked, pinned, and bound to real candidates from `server/movenAssets`.
6. **No Safe SVG / Vector / Icon Ingest into `MV2`:** No sanitizer converting fetched SVGs/icons/brand marks into clean morphable/trimmable paths for Stage 1 v2's `flubber` morphing and `svg-path-properties` trim-path engine.
7. **No Multi-Track Audio Mixer & LUFS Mastering:** `exportService.ts` only renders `score.wav` from `MovenScoreBuilder` + `foleySynth`; it cannot mix bound music beds, ambience loops, external SFX, and voice narration with ducking, J/L cuts, or `-14 LUFS` loudness normalization.
8. **No Studio Asset Browser & Non-Destructive Clip Inspector UI:** The `Assets` workspace nav item and `Stage1Workbench.tsx` are not yet wired to search, preview, pin, license-check, bind, and non-destructively edit real media slots.

---

## 2. Non-Negotiable Stage 2 Engineering Laws

1. **Zero network during frame evaluation:** Once compiled to `MVN2.3` (or pinned into a render bundle), `frame(t) = f(bundle, manifest, t)` must execute **100% offline** from verified local content-addressed files (or inline base64/data URIs for tiny SVGs/LUTs).
2. **Preview === Export bit-level fidelity:** The exact same pinned file bytes, trim/speed math, focal crop, `.cube` LUT matrix, font face, blend mode, and audio stem mix run in both Studio `<MvnPlayer>` and headless Remotion MP4/WebM export.
3. **Strict security & SSRF hygiene:** Every outbound asset fetch passes through `validateAllowlistedUrl` + `safeFetch` (`server/movenAssets/security.ts`), enforces content-type allowlists, strict byte ceilings, redirect re-validation, and safe SVG sanitization (strip `<script>`, `<foreignObject>`, `on*` handlers, external `href`/`url()`, embedded JS).
4. **Never break Stage 1 v2 determinism or speed:** All existing Stage 1 v2 unit tests, both Stage 1 v2 proof films, and all 10 anti-slideshow gates remain green. Software Canvas2D performance stays fast under SwiftShader (`concurrency: 2`, cache decoded images/LUTs/SVGs once per bundle, never re-parse per frame).
5. **Graceful deterministic offline fallback:** If an optional asset slot cannot be fetched (offline/rate-limited/invalid), the film never crashes or renders blank frames — it falls back deterministically to procedural generators (`/api/v1/generators/*`) or stylized fallback cards **and logs an explicit diagnostic** (`required: true` slots fail compilation clearly).
6. **Mandatory license & attribution tracking:** Every external asset bound into a film records `{ provider, sourceUrl, license, author, attributionRequired, attributionText, fetchedAt, sha256 }` inside `ResolvedAssetManifest` and exports a sidecar `credits.json` + `credits.md`.
7. **Zero hardcoded demo stories or brand assets in renderers:** Everything stays 100% generic, parameterized, and slot-driven.
8. **Zero runtime secrets exposed to client:** Provider API keys stay server-side only (`process.env`).

---

## 3. Core Stage 2 Architecture

```text
  MV2 Film (abstract assets[] slots + non-destructive edit specs)
          │
          ▼
  ┌─────────────────────────────────────────────────────────────────────┐
  │ 1. Semantic Slot Resolver (server/movenAssets/slotResolver.ts)      │
  │    • Searches seed + Wasmer + zero-key live + procedural generators │
  │    • Ranks by semantic relevance, aspect, minRes, duration, license,│
  │      OkLab palette harmony, zero-key reliability                    │
  │    • Falls back deterministically to generators when offline        │
  └──────────────────────────┬──────────────────────────────────────────┘
                             ▼
  ┌─────────────────────────────────────────────────────────────────────┐
  │ 2. Content-Addressed Asset Locker (server/movenAssets/locker.ts)    │
  │    • SHA-256 verified binary store under data/asset-locker/         │
  │    • MIME sniff + byte caps + SVG sanitizer + ffprobe media probe   │
  │    • Immutable manifest + license/attribution ledger + GC/LRU       │
  │    • Serves local pinned URIs at GET /api/v1/locker/:sha256         │
  └──────────────────────────┬──────────────────────────────────────────┘
                             ▼
  ┌─────────────────────────────────────────────────────────────────────┐
  │ 3. MVN2.3 Compiler + 16-Gate Auditor (compileMv2.ts + auditor.ts)   │
  │    • Embeds ResolvedAssetManifest (sha256, dims, fps, dur, license) │
  │    • Validates edit graphs, LUTs, fonts, audio stems, aspect crops  │
  │    • Enforces 10 Stage 1 v2 gates + 6 new Stage 2 media gates       │
  └──────────────────────────┬──────────────────────────────────────────┘
                             ▼
  ┌─────────────────────────────────────────────────────────────────────┐
  │ 4. Unified Offline Media Runtime (Preview & Headless Export)        │
  │    • AssetPreloader (delayRender/continueRender) for images/fonts/  │
  │      SVGs/3D LUTs                                                   │
  │    • Hybrid Layer Stack: Remotion <OffthreadVideo> (frame-locked)   │
  │      + Canvas2D/SVG vector/morph/rig/kinetic compositor + LUT/FX    │
  │    • Multi-track Audio Mixer (score + voice + music + ambience +    │
  │      SFX + EQ/fades/J-L cuts/sidechain ducking -> -14/-16 LUFS)     │
  └─────────────────────────────────────────────────────────────────────┘
```

---

## 4. Schema Extensions (`MV2` Additive + `MVN2.3`)

### 4.1 Extended `MvV2AssetSlot` (`src/engine/mv/v2/schema.ts`)
Additive optional fields — 100% backward-compatible with Stage 1 v2 `MV2` files:
- `kind`: widen cleanly to `'image' | 'video' | 'svg' | 'audio_music' | 'audio_sfx' | 'audio_ambience' | 'audio_voice' | 'font' | 'lut' | 'overlay' | 'displacement'`.
- `constraints?`: `{ aspect?: '16:9'|'9:16'|'1:1'|'4:5'|'any'; minWidth?: number; minHeight?: number; minDurationSec?: number; requireAlpha?: boolean; commercialSafeOnly?: boolean; moodHex?: string; }`.
- `preferredProviders?`: `string[]` (e.g., `['polyhaven', 'openverse-audio', 'wikimedia', 'local-generator']`).
- `pinnedSha256?`: `string` (locks an exact asset version so re-compiles never drift!).
- `license?`: `{ id: string; url?: string; author?: string; attributionRequired?: boolean; attributionText?: string; }`.

### 4.2 Non-Destructive Media Edit Spec (`MediaEditSpec` on `MediaActorPayload`)
Every visual edit is **pure data** evaluated identically at any frame `t`:
- **Temporal (video):** `trimInSec`, `trimOutSec`, `playbackRate` (`0.25..4.0`), `loop`, `freezeAtSec?`, `holdFirstFrame?`, `holdLastFrame?`, `speedRamp?: MvV2Keyframe<number>[]`.
- **Framing & Ken Burns:** `fit: 'cover' | 'contain' | 'fill'`, `crop?: { x, y, w, h }` (normalized `0..1`), `flipX?`, `flipY?`, `focalPoint?: { x, y }` (`0..1`), `kenBurns?: { fromZoom, toZoom, fromX, fromY, toX, toY, easing }`.
- **Matte / Cutout / Mask:** `cornerRadius?`, `squircleExponent?`, `maskShape?: 'none' | 'circle' | 'squircle' | 'pill' | 'path'`, `maskPath?`, `chromaKey?: { colorHex, similarity, smoothness, spill }`, `alphaMatteAssetSlot?`.
- **Color & Optical Grading:** `lutAssetSlot?`, `lutStrength?` (`0..1`), `grade?: { exposure, contrast, saturation, temperature, tint, highlights, shadows, vignette }`, `blurPx?`, `opacity?`, `blendMode?`.
- **Device Mockup Composite:** `mockup?: { kind: 'phone' | 'laptop' | 'browser' | 'tablet'; frameColor?: string; bevel?: boolean; reflection?: boolean; }`.
- **Displacement / Transition Texture:** `displacement?: { assetSlot: string; scalePx: number; progressTrack?: MvV2Keyframe<number>[] }`.

### 4.3 Multi-Track Audio Stem Spec (`MvV2AudioStem` on `MvV2AudioSpec`)
- `stems?: MvV2AudioStem[]`: `{ id, role: 'music' | 'ambience' | 'sfx' | 'voice', assetSlot, startSec, endSec?, trimInSec?, trimOutSec?, gainDb, pan, loop?, fadeInSec?, fadeOutSec?, jCutLeadSec?, lCutTrailSec?, eq?: { lowGainDb?, midGainDb?, highGainDb?, highPassHz?, lowPassHz? }, duckUnderVoice?: boolean }`.
- `loudnessTargetLufs?: -14 | -16 | -23` (default `-14` web/product, `-16` mobile/social).
- `exportStems?: boolean` (writes `master.wav`, `score.wav`, `voice.wav`, `music.wav`, `sfx.wav`).

### 4.4 `ResolvedAssetManifest` (Embedded in `MVN2.3`)
```ts
export interface ResolvedAssetEntry {
  slotId: string;
  kind: MvV2AssetSlot['kind'];
  sha256: string;
  mimeType: string;
  bytes: number;
  localUri: string;           // `/api/v1/locker/<sha256>.<ext>` (preview) or `file://...` (headless export)
  source: 'locker' | 'procedural' | 'inline' | 'fallback';
  provider: string;
  sourceUrl?: string;
  width?: number;
  height?: number;
  durationSec?: number;
  fps?: number;
  hasAlpha?: boolean;
  sampleRate?: number;
  channels?: number;
  fontFamily?: string;
  sanitizedSvg?: string;      // for kind === 'svg' | 'overlay'
  svgPaths?: string[];        // normalized morph/trim-ready SVG path `d` strings
  license: {
    id: string;
    author?: string;
    sourceUrl?: string;
    attributionRequired: boolean;
    attributionText?: string;
  };
  fetchedAt: string;
}
```

### 4.5 `MVN2.3` Extension (`src/engine/mvn/schema.ts` & `compiler.ts`)
- Bump `MVN_VERSION = '2.3.0'` (still reading `2.2.0`, `2.1.0`, `2.0.0`, and `MV1` cleanly!).
- Add optional `resolvedAssets?: ResolvedAssetManifest`, `credits?: AssetCreditRecord[]`, and `mediaAuditMetrics?: MediaAuditMetrics`.
- Checksum covers the **sorted `sha256` manifest** so swapping any bound image/video/LUT/audio file produces a **new deterministic `.mvn` checksum**!

---

## 5. Deep Subsystem Specifications (Work Packages `WP-S2-0` → `WP-S2-10`)

### WP-S2-0 — Contracts, Hygiene & Pre-Flight Baseline
- Audit & verify existing `server/movenAssets` tests + Stage 1 v2 tests pass before edits.
- Archive or fix pre-existing orphaned `scripts/build_agi_audio.ts` only if needed for clean `tsc --noEmit` (confirm with tests; do not touch Stage 1 v2 behavior).
- Extend `MV2` schema (`src/engine/mv/v2/schema.ts`), parser/validator (`parser.ts`), serializer (`serialize.ts`), and fluent DSL (`src/engine/mv/dsl.ts`) with `media()`, `mockup()`, `lut()`, `audioStem()`, `pinAsset()`, and `assetConstraints()`.

### WP-S2-1 — Content-Addressed Asset Locker (`server/movenAssets/locker.ts`)
- Disk store under `data/asset-locker/` (already gitignored via `data/`!):
  - `blobs/<sha256-prefix>/<sha256>.<ext>` (atomic temp-write + rename).
  - `index.json` (metadata, probes, ref counts, LRU last-accessed, license records, pinned flag).
- Hard security & resource guards:
  - Reuse `validateAllowlistedUrl` + `safeFetch` from `server/movenAssets/security.ts`.
  - Allowlisted MIME types per kind (`image/png|jpeg|webp|svg+xml`, `video/mp4|webm|quicktime`, `audio/mpeg|wav|ogg|flac|mp4`, `font/woff2|ttf|otf`, `text/plain` for `.cube` LUTs).
  - Magic-byte sniffing (reject mismatched extensions / disguised executables).
  - Per-kind size ceilings (e.g., SVG 512 KB, LUT 4 MB, font 8 MB, image 25 MB, audio 40 MB, video 150 MB) + configurable total locker quota (`2 GB` default) with LRU eviction that **never** evicts `pinned: true` blobs.
- Media probe via `ffprobe` (for video/audio: `width`, `height`, `fps`, `durationSec`, `codec`, `sampleRate`, `channels`, `hasAudio`) + pure-TS header probe for PNG/JPEG/WebP/SVG/WAV/TTF/WOFF2 when `ffprobe` is not applicable.
- Local API routes mounted in `server/movenAssets/router.ts`:
  - `POST /api/v1/locker/pin` (pin remote allowlisted URL, local upload, or procedural generator output → returns `ResolvedAssetEntry`).
  - `GET /api/v1/locker/:sha256` (serves immutable bytes with `Cache-Control: public, max-age=31536000, immutable` + `ETag` + HTTP `Range` support for smooth video/audio scrubbing!).
  - `GET /api/v1/locker` (list pinned/cached items, filter by `kind`, disk usage stats).
  - `DELETE /api/v1/locker/:sha256` (unpin/evict safely when not referenced).
  - `POST /api/v1/locker/upload` (local user media drag-drop upload with magic-byte sniff & size caps).
  - `POST /api/v1/locker/gc` (evict expired unpinned blobs down to target bytes).
- **Important:** Check `server.ts` so `Range` streaming works cleanly for video/audio scrubbing inside `<MvnPlayer>`.

### WP-S2-2 — SVG / Vector / Icon Sanitizer & Morph-Ready Ingest (`src/engine/assets/svgIngest.ts`)
- Pure deterministic sanitizer (works in Node & browser, zero `DOMParser` dependency required in Node!):
  - Strips `<script>`, `<style>` with `@import`/`url()`, `<foreignObject>`, `<iframe>`, `on*` event attributes, `javascript:`/`data:` URIs, external `href`/`xlink:href`.
  - Parses `viewBox`, normalizes `<rect>`, `<circle>`, `<ellipse>`, `<line>`, `<polyline>`, `<polygon>`, and `<path>` into canonical centered SVG `d` strings.
  - Exposes `ingestSvgToMv2Paths(rawSvg, { targetSize })` returning sanitized SVG markup + extracted `paths[]` ready to plug directly into Stage 1 v2's `flubber` morphing (`morphStates`) and `svg-path-properties` `trim` animations!
- Also integrates brand/UI icon lookup from `server/movenAssets` (`visuals` icons) into one-line DSL calls: `film.iconActor('logo-mark', { assetSlot: 'brand-icon', morphTo: 'star4' })`.

### WP-S2-3 — Semantic Slot Resolver & Ranking Engine (`server/movenAssets/slotResolver.ts` + `src/engine/assets/ranking.ts`)
- Deterministic multi-criteria candidate scorer (`0..100`) — pure testable function in `src/engine/assets/ranking.ts`:
  - Semantic keyword/tag overlap (`30 pts`)
  - Aspect ratio match & orientation safety (`18 pts`)
  - Resolution / bitrate floor compliance (`16 pts`)
  - License safety (`commercialSafeOnly` hard filter; CC0/MIT/Apache/PD bonus `12 pts`)
  - Duration fit for video/audio clips (`10 pts`)
  - Zero-key & offline-reliability score (`8 pts`)
  - OkLab palette harmony match when dominant color available (`6 pts`)
- Resolution cascade per slot:
  1. Existing `pinnedSha256` in locker (instant offline hit).
  2. Local uploaded / curated user asset matching slot.
  3. Live/hydrated `server/movenAssets` index (`searchIndex` + optional `wasmerBridge` + zero-key `liveProviders` with timeout & retry budget).
  4. Procedural deterministic generator (`/api/v1/generators/{lut,background,overlay,noise,displacement,pattern,sfx}`).
  5. Explicit fallback descriptor (warning if optional; hard error if `required: true`).
- Route: `POST /api/v1/resolve-slots` (accepts `{ mv2, includeLive?, commercialSafeOnly?, offlineOnly? }` → returns `{ resolvedAssets, updatedMv2, diagnostics, credits }`).
- Cache resolver results deterministically so re-running resolves identical pinned assets unless `forceRefresh: true`.

### WP-S2-4 — 3D `.cube` LUT Parser, Displacement & Optical Overlay Engine (`src/engine/render/lut.ts` + `postFx.ts`)
- Pure TS `.cube` 3D LUT parser (`parseCubeLut(text)`) supporting `LUT_3D_SIZE` (`17`, `33`, `65`), `DOMAIN_MIN`, `DOMAIN_MAX`, caching parsed `Float32Array` tables by `sha256`.
- Fast trilinear 3D lookup function (`applyLut3dToImageData(imageData, lut, strength)`) with optional downsampled offscreen buffer for smooth live preview and full-res apply during export.
- Per-clip deterministic color grade helper (`applyColorGradeToCanvas`) supporting `exposure`, `contrast`, `saturation`, `temperature`, `tint`, `highlights`, `shadows`.
- Optical overlay & displacement pipeline wiring `/api/v1/generators/overlay/*.svg`, `noise.svg`, and `displacement/*.svg` cleanly into `postFx.ts` with blend modes (`screen`, `overlay`, `soft-light`, `multiply`).
- **Performance rule:** Skip pixel readback (`getImageData`) whenever `lutStrength === 0` and no chroma-key/grade pixel pass is requested, so Stage 1 v2 vector-only scenes retain full 10× SwiftShader speed!

### WP-S2-5 — Real-Media Rendering, Preloading & Non-Destructive Edit Execution
- **Deterministic Asset Preloader (`src/remotion/assetPreloader.ts`):**
  - Preloads all `resolvedAssets` required by the current bundle using Remotion's `delayRender()` / `continueRender()` (with clear timeout diagnostics!).
  - Loads custom webfonts via `FontFace` API and verifies `document.fonts.ready` before frame 0 renders!
  - Decodes `image` and `svg` assets into an in-memory map keyed by `sha256` (zero per-frame allocations).
  - Parses `.cube` LUTs once per `sha256`.
- **Real Image & SVG Media Renderer (`src/engine/render/drawMedia.ts`):**
  - Replaces stubbed `drawMediaFallbackActor()` when a resolved asset exists (keeps stylized fallback when unresolved).
  - Executes full `MediaEditSpec`: `crop`, `fit: cover|contain|fill`, `flipX/Y`, **focal-point Ken Burns** (`focalPoint` anchored smoothly across camera zoom so faces/subjects never clip!), squircle/circle/path masks, chroma-key (HSV/YCbCr distance + spill suppression), `.cube` LUT, color grade, and soft rim/shadow.
  - Supports **animated device mockup framing** (`phone`, `laptop`, `browser`, `tablet`) compositing live images OR video plates seamlessly inside the screen aperture with optional subtle glass sheen!
- **Frame-Accurate Video Track Compositor (`src/remotion/VideoLayerStack.tsx` + `MvnComposition.tsx`):**
  - Renders resolved `mediaKind === 'video'` actors via Remotion `<OffthreadVideo>` (guaranteeing exact frame-accurate seeking in headless Chromium export AND smooth scrubbing in Player — zero dropped/desynced video frames!).
  - Applies exact deterministic `trimInSec`, `trimOutSec`, `playbackRate`, `loop`, `freezeAtSec`, perspective/camera transform, crop/mask/clip-path, blend mode, opacity, and CSS/SVG color-grade filter synchronized identically to the Canvas2D world layer!
  - Proper Z-layering: supports background video plates (`zDepth < 0`), hero video plates (`zDepth ≈ 0`), and foreground wipes/HUD layers above video (`zDepth > 0`) via sandwich compositing or split canvas passes (`bgCanvas` → `<OffthreadVideo>` layers → `fgCanvas`).

### WP-S2-6 — Editorial Media Grammar & Real-Footage Continuity Actors
- **Dynamic Split-Screen / Bento / PiP Grid Actor (`media_grid`):** animated divider splits (`2-up`, `3-up`, `bento-4`, `pip`) where each cell holds a live `media` slot with synchronized mask wipes & subtle independent Ken Burns motion.
- **Tracked Callout & Subject Pin:** connects Stage 1 v2's trim-path leader line directly onto a media actor's normalized `(focalPoint.x, focalPoint.y)` coordinates across Ken Burns zoom & camera parallax!
- **Real-Media Match Transitions:** extend `match_morph` / `object_wipe` / `iris_portal` / `luminance_bloom` to work across **video↔vector**, **image↔image**, and **mockup↔fullscreen** transitions (e.g., expanding a phone screen mockup smoothly into full-bleed B-roll!).
- **Caption Track Importer & Renderer:** ingest `.srt`/`.vtt` cues from `/api/v1/generators/captions` or voiceover `wordTimings[]` into synchronized kinetic word-highlight captions obeying `caption-readability` safe zones.

### WP-S2-7 — Multi-Track Audio Mixer, Sidechain Ducking & LUFS Mastering (`src/engine/audio/mixer.ts` + `exportService.ts`)
- Pure deterministic Node/TS multi-track audio engine (48 kHz stereo float32 → soft-limited 16/24-bit WAV):
  - Decodes bound external audio stems (`wav` natively in pure TS; `mp3`/`ogg`/`flac`/`m4a` via `ffmpeg` decode pipe to 48 kHz f32le PCM cached in locker!).
  - Supports **trimIn/trimOut**, **seamless loop crossfades**, **J-cuts & L-cuts**, **linear/equal-power fadeIn/fadeOut**, **3-band biquad EQ** (high-pass, low/mid/high shelf/peak), **stereo pan**, and **RMS-linked sidechain ducking** (music & ambience dip smoothly whenever `voice` stem is active).
  - Measures integrated **ITU-R BS.1770 LUFS** and applies deterministic gain normalization + true-peak ceiling limiter (`-1.0 dBTP`) to target `-14 LUFS` (web/product) or `-16 LUFS` (mobile/social).
  - Re-runs `extractAudioEnvelopes()` on the **final mastered mix** so Stage 1 v2's waveform/equalizer/bloom actors pulse accurately to the real combined music + voice + SFX!
- Optional isolated stem export (`master.wav`, `score.wav`, `music.wav`, `ambience.wav`, `sfx.wav`, `voice.wav`).
- `server/render/exportService.ts` muxes the mastered 48 kHz stereo mix into H.264 + AAC 192 kbps MP4 (`-movflags +faststart`) or VP8 + Opus WebM, **and** verifies `ffprobe` streams + duration parity + writes `credits.json` / `credits.md` beside the export!

### WP-S2-8 — `MVN2.3` Compiler Upgrade & 16-Gate Quality Auditor
- Extend `src/engine/mvn/schema.ts`, `compiler.ts`, and `src/engine/mv/v2/compileMv2.ts`:
  - Compile `MV2` + `ResolvedAssetManifest` → `MVN2.3` (checksum includes all pinned asset `sha256` hashes + edit specs + audio stem hashes).
  - Backward-compatible read of `MVN2.2`, `MVN2.1`, `MVN2.0`, and `MV1`.
  - Add `--offline` export bundle packager helper (`packPortableMvnBundle`) for self-contained portable renders.
- Extend `src/engine/mvn/auditor.ts` with **6 new quantitative Stage 2 media gates** (total **16 gates** = 10 Stage 1 v2 + 6 Stage 2):

| New Gate | Threshold / Rule | Failure Mode Prevented |
|---|---|---|
| `asset-manifest-pinned` | 100% of `required: true` slots resolve to verified local `sha256` blobs (no unresolved URLs) | Broken images / offline export failures |
| `license-attribution-complete` | Every external bound asset carries license ID + author/URL when required; `commercialSafeOnly` enforced | Copyright / missing credits |
| `media-resolution-floor` | Bound images/videos meet stage floor (e.g., `≥ 0.8×` display box size after Ken Burns crop/zoom) | Blurry/pixelated upscaled footage |
| `video-fps-duration-fit` | Video clip trimmed span covers slot duration (or explicitly sets `loop`/`freezeAtSec`) | Black tail frames / frozen accidental ends |
| `audio-lufs-headroom` | Mastered mix integrated loudness within `±1.5 LU` of target (`-14`/`-16 LUFS`) and true peak `≤ -0.5 dBTP` | Quiet or clipping mixes |
| `zero-network-at-render` | Zero `http://`/`https://` URIs remain inside compiled `renderPlanV2` / `resolvedAssets` at export time | Flaky CDN / non-deterministic renders |

### WP-S2-9 — Studio Assets Browser, Slot Binding & Non-Destructive Clip Editor UI
- Build **`src/components/workspace/AssetLibraryPanel.tsx`** wired into the existing workspace `Assets` nav view (keeping Moven's calm cream & forest-green editorial design language — zero clutter, zero dark-neon slop!):
  - Live search bar + category/kind tabs (`All`, `Images`, `Video`, `Vectors/SVG`, `Audio/SFX`, `LUTs`, `Fonts`, `Locker`).
  - Provider health & Wasmer sync indicator (clean minimal status line, no noisy telemetry).
  - Drag-and-drop **local media upload** (`/api/v1/locker/upload`).
  - Instant asset preview (image thumb, SVG preview, waveform audio preview, `.cube` color swatch ramp) + one-click **Pin to Locker** & **Bind to Active Slot**.
  - License & attribution summary badge + downloadable `credits.md` / `credits.json`.
- Upgrade **`src/components/workspace/Stage1Workbench.tsx`** (preserving all Stage 1 v2 controls!):
  - Add **"Slots"** inspector tab showing every `MV2` asset slot (`pinned` / `procedural` / `fallback`), one-click **Auto-Resolve All Slots**, swap/upload/unpin actions.
  - Add compact **Non-Destructive Clip Controls** for the selected `media` slot: trim in/out, playback speed, fit/crop, **interactive focal-point picker**, `.cube` LUT selector + strength slider, exposure/contrast/saturation, chroma-key toggle, audio stem gain/ducking/fades.
  - Display **16 Audit Gates** (grouped cleanly: `Motion & Continuity (10)` + `Media, Audio & Licensing (6)`).
  - Add `credits.md` export alongside `.mvs`, `.mv`, `.mvn`, `.wav`, and `Export MP4`.

### WP-S2-10 — AI Agent Tool Contracts & Authoring Spec (`Instruction/SKILLS_ASSETS.md`)
- Register Stage 2 asset tools cleanly in `server/tools/registry.ts` (if exposed to agents) with parity tests matching `Instruction/TOOLS.md`:
  - `search_assets`, `resolve_asset_slots`, `pin_asset`, `inspect_locker`.
- Author **`Instruction/SKILLS_ASSETS.md`** teaching AI directors how to:
  - Declare abstract `assets[]` slots instead of hardcoding URLs.
  - Choose authentic photography/B-roll vs vector/procedural art by `purpose` and `motionStyle`.
  - Apply focal-point Ken Burns, LUT color matching, device mockups, J/L cuts, narration ducking, and SVG icon morphs.
  - Honor licensing rules (`commercialSafeOnly`, attribution export).
- Add a real-media Stage 2 fixture pair under `Instruction/Fixtures/` (e.g., `documentary-media.mv` + `product-media.mv` using local/procedural fallback-safe slots).

---

## 6. Execution Order & Milestones

| Phase | Work Package | Exit Check |
|---|---|---|
| **Phase 0** | `WP-S2-0` — Contracts, DSL helpers, baseline check | Stage 1 v2 tests green + schema compiles |
| **Phase 1** | `WP-S2-1` — Content-addressed Asset Locker + upload + Range streaming | Unit tests: atomic pin, SHA-256 verify, MIME sniff, SSRF reject, LRU eviction |
| **Phase 2** | `WP-S2-2` — SVG Sanitizer & Morph-Ready Path Ingest | Unit tests: strips `<script>`/`on*`/`foreignObject`, extracts valid morphable paths |
| **Phase 3** | `WP-S2-3` — Semantic Slot Resolver & Ranking Engine | Unit tests: deterministic ranking, license filter, offline procedural fallback |
| **Phase 4** | `WP-S2-4` — 3D `.cube` LUT Parser, Grade & Optical Overlays | Unit tests: `.cube` parse, trilinear accuracy, zero overhead when disabled |
| **Phase 5** | `WP-S2-5` — Preloader, Real Image/SVG/Mockup Renderer & `<OffthreadVideo>` Stack | Determinism hash tests + real image/video frame seek verification |
| **Phase 6** | `WP-S2-6` — Editorial Media Grids, Tracked Callouts, Captions & Match Transitions | Unit tests: Ken Burns focal lock, grid cells, SRT/VTT sync |
| **Phase 7** | `WP-S2-7` — Multi-Track Audio Mixer, Sidechain Ducking & LUFS Mastering | Unit tests: J/L cuts, ducking dip, `-14/-16 LUFS`, valid 48 kHz WAV + stems |
| **Phase 8** | `WP-S2-8` — `MVN2.3` Compiler + 16-Gate Auditor + Offline Bundle | Unit tests: double-compile checksum, swaps invalidate hash, all 6 new gates catch bad inputs |
| **Phase 9** | `WP-S2-9` — Studio Assets Browser + Slot & Non-Destructive Edit UI | Playwright CLI desktop (`1440×900`) & mobile (`390×844`) — 0 errors/warnings |
| **Phase 10** | `WP-S2-10` — Tool Contracts, `SKILLS_ASSETS.md` & Dual Flagship Proofs | Both real-media MP4s + `credits.md` + contact sheets verified + `16/16` audit pass |

---

## 7. Flagship Stage 2 Acceptance Proofs (`archive/stage2-proof/`)

Before Stage 2 is declared complete, author and export **two real-media continuous films** purely through `MV2` slots + `resolve-slots` + `locker` + `MVN2.3` (zero hardcoded URLs or story branches in renderers!):

1. **Proof A — Real-Media Product Launch Ad (`archive/stage2-proof/product-media/`):**
   - High-res pinned photography & B-roll video plate composited inside an animated **device mockup** (`laptop`/`phone`), transitioning via `object_wipe` / `iris_portal` straight into full-bleed motion.
   - Real fetched & sanitized **SVG brand/UI icon** morphed with `flubber` + `trim-path`.
   - Real `.cube` 3D LUT color grade + optical light-leak overlay.
   - Mixed audio: Stage 1 v2 procedural score + pinned external/generated ambience & SFX mastered to **`-14 LUFS`** (`master.wav` + stems).
2. **Proof B — Archival Editorial Documentary (`archive/stage2-proof/documentary-media/`):**
   - Multiple high-res stills with subject-locked **focal-point Ken Burns** + dynamic **split-screen / bento grid** reveal.
   - Real B-roll clip trimmed + speed-ramped cleanly to fit the beat + **tracked callout pin** with trim-path leader line.
   - Spoken/simulated **voice track** with sidechain-ducked music bed & J/L cut ambience + synced `.vtt` captions.
   - Full **`credits.json` + `credits.md`** attribution ledger generated automatically.

**Required artifacts per proof:**
- `film.mv`, `film.mvn` (`MVN2.3`), `resolved-manifest.json`, `credits.json`, `credits.md`, `master.wav`, `film.mp4` (`ffprobe` verified: `h264` + `aac` 48 kHz stereo), `contact-sheet.png` (visually inspected — zero black frames, zero pixelated crops, zero overlaps, zero slideshow cards), `proof-report.json` (`16/16` audit gates passing, double-compile checksum match, zero-network offline export verified!).

---

## 8. Explicit Boundaries (Deferred to Stage 3)

- Cloud render farm / distributed export matrix (`4K`/`8K` batch queues, multi-aspect batch zips, CDN upload).
- Team review & commenting rooms, auth/multi-tenant cloud persistence, billing.
- Optional Three.js / `@remotion/three` 3D glTF/HDRI scene plugin (PolyHaven resolver already exists in `server/movenAssets/` ready for Stage 3).
- Full generative AI video/image synthesis integrations (outside deterministic local/free stock & procedural asset binding).
