# TODO.md — Moven Studio · Stage 2 (Pro Media Asset Pipeline, Real-Media Compositing & Non-Destructive Editing)

> **Status:** Stage 2 (`WP-S2-0`–`WP-S2-10`) complete and verified (77/77 Stage 2 + Stage 1 v2 + tools/parity tests pass; Vite build succeeds; dual real-media MP4 proofs verified).
> **Note:** All completed Stage 1 v1/v2 tasks have been cleared (Stage 1 v2 is complete and pushed at `df83985`). This checklist tracks **Stage 2 ONLY**.
> **Architecture spec:** [`Plan.md`](Plan.md).

---

## Phase 0 — Contracts, DSL Extensions & Baseline Verification (`WP-S2-0`)

- [x] Confirm baseline tests pass before edits: `server/movenAssets/*.test.ts`, Stage 1 v2 tests, `npm run build`.
- [x] Extend `src/engine/mv/v2/schema.ts` additively (100% backward-compatible with Stage 1 v2 `MV2`):
  - [x] Widen `MvV2AssetSlot['kind']` to `'image' | 'video' | 'svg' | 'audio_music' | 'audio_sfx' | 'audio_ambience' | 'audio_voice' | 'font' | 'lut' | 'overlay' | 'displacement'`.
  - [x] Add `constraints?`, `preferredProviders?`, `pinnedSha256?`, and `license?` fields to `MvV2AssetSlot`.
  - [x] Add `MediaEditSpec` on `MediaActorPayload` (temporal trim/speed/ramp/freeze, crop/flip/focalPoint/kenBurns, mask/squircle/chromaKey/alphaMatte, lut/grade/blur/blend, mockup frame, displacement).
  - [x] Add `MvV2AudioStem`, `loudnessTargetLufs?`, and `exportStems?` on `MvV2AudioSpec`.
  - [x] Define `ResolvedAssetEntry`, `ResolvedAssetManifest`, `AssetCreditRecord`, and `MediaAuditMetrics`.
- [x] Update `src/engine/mv/v2/parser.ts` & `serialize.ts` (strict validation for trim ranges, speed bounds, crop `[0..1]`, LUT strength `[0..1]`, canonical key ordering).
- [x] Extend `src/engine/mv/dsl.ts` with fluent helpers: `.media()`, `.mediaGrid()`, `.mockup()`, `.lut()`, `.audioStem()`, `.pinAsset()`, `.iconActor()`.
- [x] Unit tests: `MV2` Stage 1 v2 fixtures still parse/compile untouched; new media edit & stem schemas validate cleanly and reject out-of-range edits.

## Phase 1 — Content-Addressed Asset Locker & Range Streaming (`WP-S2-1`)

- [x] Create `server/movenAssets/locker.ts`:
  - [x] Atomic disk store under `data/asset-locker/blobs/<prefix>/<sha256>.<ext>` + `index.json`.
  - [x] Reuse `validateAllowlistedUrl` + `safeFetch` from `server/movenAssets/security.ts` (SSRF, redirect re-check, timeouts).
  - [x] Enforce per-kind MIME allowlists, magic-byte sniffing, per-kind size ceilings, and total quota LRU eviction (never evicting `pinned: true`).
  - [x] Probe media metadata via `ffprobe` (video/audio: `width`, `height`, `fps`, `durationSec`, `codec`, `sampleRate`, `channels`, `hasAudio`) + pure-TS probe for PNG/JPEG/WebP/WAV/SVG/fonts.
  - [x] Support pinning from (a) allowlisted remote URL, (b) procedural `/api/v1/generators/*` output, and (c) local user upload bytes.
- [x] Mount locker endpoints in `server/movenAssets/router.ts`:
  - [x] `POST /api/v1/locker/pin`
  - [x] `POST /api/v1/locker/upload`
  - [x] `GET /api/v1/locker`
  - [x] `GET /api/v1/locker/:sha256` (immutable `Cache-Control`, `ETag`, and **HTTP `Range` streaming** for video/audio scrubbing!)
  - [x] `DELETE /api/v1/locker/:sha256`
  - [x] `POST /api/v1/locker/gc`
- [x] Unit tests (`server/movenAssets/locker.test.ts`): SHA-256 integrity, dedupe, MIME spoof rejection, SSRF rejection, `Range` header response, LRU eviction protects pinned blobs.

## Phase 2 — Safe SVG / Vector / Icon Sanitizer & Morph Ingest (`WP-S2-2`)

- [x] Create `src/engine/assets/svgIngest.ts` (pure TS, works identically in Node & browser):
  - [x] Strip `<script>`, unsafe `<style>`, `<foreignObject>`, `<iframe>`, `on*` handlers, `javascript:`/`data:` URIs, external `href`/`xlink:href`.
  - [x] Normalize `viewBox` and convert `<rect>`, `<circle>`, `<ellipse>`, `<line>`, `<polyline>`, `<polygon>`, `<path>` into canonical centered SVG `d` strings.
  - [x] Output `{ sanitizedSvg, paths[], bounds, viewBox }` ready for Stage 1 v2's `flubber` morphing and `svg-path-properties` trim paths.
- [x] Connect `locker.ts` so `kind: 'svg'` / `'overlay'` assets automatically sanitize and cache `paths[]` on pin.
- [x] Unit tests (`src/engine/assets/svgIngest.test.ts`): strips XSS payloads completely, extracts exact morphable paths, preserves viewBox proportions, zero NaN.

## Phase 3 — Semantic Slot Resolver & Deterministic Ranking (`WP-S2-3`)

- [x] Create pure ranking scorer `src/engine/assets/ranking.ts`:
  - [x] Weighted deterministic scoring (`0..100`): semantic/tag match (30), aspect fit (18), resolution floor (16), license safety (12), duration fit (10), zero-key reliability (8), OkLab palette harmony (6).
  - [x] Hard filter for `commercialSafeOnly: true` and `minWidth`/`minHeight`/`minDurationSec`.
- [x] Create `server/movenAssets/slotResolver.ts`:
  - [x] Cascade: pinned `sha256` → local upload → hydrated `searchIndex` (+ optional `wasmerBridge` / zero-key `liveProviders` with bounded timeout) → procedural generator fallback → explicit diagnostic (`required: true` fails loudly).
  - [x] Build `ResolvedAssetManifest` + `credits[]` attribution records deterministically.
- [x] Add `POST /api/v1/resolve-slots` route in `server/movenAssets/router.ts`.
- [x] Unit tests (`server/movenAssets/slotResolver.test.ts`): deterministic candidate tie-breaking, commercial license filter, offline procedural fallback succeeds without throwing, required unresolved slot fails clearly.

## Phase 4 — 3D `.cube` LUT Parser, Color Grade & Optical Overlays (`WP-S2-4`)

- [x] Create `src/engine/render/lut.ts`:
  - [x] Pure TS `.cube` 3D LUT parser (`LUT_3D_SIZE` 17/33/65, `DOMAIN_MIN`/`DOMAIN_MAX`) cached by `sha256`.
  - [x] Trilinear 3D lookup (`applyLut3dToImageData`) + fast bypass when `strength <= 0`.
  - [x] Per-clip deterministic color grade helper (`exposure`, `contrast`, `saturation`, `temperature`, `tint`, `highlights`, `shadows`) + chroma-key helper (`colorHex`, `similarity`, `smoothness`, `spill`).
- [x] Wire real resolved `.cube` LUTs, optical overlays, grain SVGs, and displacement maps into `src/engine/render/postFx.ts` (zero pixel-readback cost when disabled so Stage 1 v2 vector scenes stay 10× fast!).
- [x] Unit tests (`src/engine/render/lut.test.ts`): identity `.cube` preserves colors exactly, warm/teal `.cube` shifts hues accurately, `strength=0` bypasses cleanly, chroma-key removes target background cleanly.

## Phase 5 — Asset Preloader, Real Image/SVG/Mockup Renderer & `<OffthreadVideo>` Stack (`WP-S2-5`)

- [x] Create `src/remotion/assetPreloader.ts`:
  - [x] Preload required images, SVGs, `.cube` LUTs, and custom `@font-face` fonts behind Remotion `delayRender()` / `continueRender()` with timeout guard & clear diagnostics.
  - [x] Decode once per `sha256` into bundle-scoped cache (no per-frame allocations/decodes).
- [x] Create `src/engine/render/drawMedia.ts` & wire into `src/engine/render/drawActors.ts` / `compositor.ts`:
  - [x] Replace `drawMediaFallbackActor()` when a resolved asset exists; retain stylized fallback only for unresolved optional slots.
  - [x] Execute full `MediaEditSpec`: `crop`, `fit`, `flipX/Y`, **focal-point Ken Burns**, masks (circle/squircle/pill/path), chroma-key, `.cube` LUT, color grade, soft rim/shadow.
  - [x] Render **animated device mockups** (`phone`, `laptop`, `browser`, `tablet`) with live image/video aperture + subtle reflection.
- [x] Upgrade `src/remotion/MvnComposition.tsx` with **frame-accurate hybrid video compositing**:
  - [x] Mount Remotion `<OffthreadVideo>` for `mediaKind === 'video'` actors synchronized identically with `trimInSec`, `trimOutSec`, `playbackRate`, `loop`, `freezeAtSec`, camera transform, crop/mask, opacity, blend mode, and grade.
  - [x] Support correct Z-layering (background video plates → midground vector/world → foreground video/wipes/HUD).
  - [x] Resolve `localUri` safely in both browser preview (`/api/v1/locker/<sha256>`) and headless export (`file://` or ephemeral loopback HTTP server).
- [x] Unit/integration tests: image/SVG draw hash determinism, Ken Burns focal point stays inside safe bounds, video trim/speed/freeze math matches exact frame timestamp.

## Phase 6 — Editorial Media Grids, Tracked Callouts, Captions & Match Transitions (`WP-S2-6`)

- [x] Add `media_grid` actor renderer (`2-up`, `3-up`, `bento-4`, `pip`) with animated divider wipes & independent focal Ken Burns per cell.
- [x] Link `callout` leader lines to resolved media actor `focalPoint` coordinates across camera zoom/parallax.
- [x] Extend semantic transitions (`match_morph`, `object_wipe`, `iris_portal`, `luminance_bloom`) to bridge `mockup ↔ fullscreen`, `image ↔ video`, and `vector ↔ media`.
- [x] Add `.srt`/`.vtt` & `wordTimings[]` caption importer and kinetic safe-zone caption renderer (`src/engine/assets/captions.ts` reusing `/api/v1/generators/captions` formats).
- [x] Unit tests: SRT/VTT round-trip timing accuracy, grid cell bounds non-overlapping, focal callout anchor tracks zoom cleanly.

## Phase 7 — Multi-Track Audio Mixer, Sidechain Ducking & LUFS Mastering (`WP-S2-7`)

- [x] Create `src/engine/audio/mixer.ts` (48 kHz stereo deterministic float32 mix engine):
  - [x] Decode bound WAV stems natively; decode MP3/OGG/FLAC/M4A via `ffmpeg` to cached 48 kHz PCM.
  - [x] Apply per-stem `trimIn/Out`, seamless loop crossfade, **J-cut / L-cut** timing offsets, fade in/out, 3-band EQ, stereo pan, and gain.
  - [x] Apply **RMS-linked sidechain ducking** dipping music/ambience cleanly under active `voice` stems.
  - [x] Measure integrated **ITU-R BS.1770 LUFS** + true peak; apply deterministic gain normalization & `-1.0 dBTP` soft limiter targeting `-14 LUFS` (web) or `-16 LUFS` (mobile).
  - [x] Export optional isolated stems (`master.wav`, `score.wav`, `music.wav`, `ambience.wav`, `sfx.wav`, `voice.wav`).
  - [x] Recompute 60 Hz RMS/band envelopes from the **final mastered mix** so waveforms/equalizers pulse accurately to the combined track.
- [x] Update `server/render/exportService.ts` to mix `stems[]` + `score.wav`, mux H.264 + AAC 192 kbps 48 kHz stereo (MP4) / Opus (WebM), verify via `ffprobe`, and write `credits.json` + `credits.md`.
- [x] Unit tests (`src/engine/audio/mixer.test.ts`): byte-identical double-mix hash, J/L cut offset exactness, ducking attenuates music during voice, LUFS lands within `±1.5 LU` of target, peak `≤ -0.5 dBTP`.

## Phase 8 — `MVN2.3` Compiler, 16-Gate Auditor & Portable Bundle (`WP-S2-8`)

- [x] Bump `MVN_VERSION = '2.3.0'` in `src/engine/mvn/schema.ts` (keep `2.2.0`/`2.1.0`/`2.0.0`/`MV1` deserialization working!).
- [x] Embed `resolvedAssets`, `credits[]`, and `mediaAuditMetrics` in `compileMv2ToMvn` / `deserializeMvn`; include sorted asset `sha256` hashes in `.mvn` checksum.
- [x] Add all **6 new Stage 2 media audit gates** in `src/engine/mvn/auditor.ts` (total **16 gates**):
  - [x] `asset-manifest-pinned`
  - [x] `license-attribution-complete`
  - [x] `media-resolution-floor`
  - [x] `video-fps-duration-fit`
  - [x] `audio-lufs-headroom`
  - [x] `zero-network-at-render`
- [x] Add `packPortableMvnBundle()` helper bundling `.mvn` + all referenced locker blobs + `credits.{json,md}` into a self-contained offline directory.
- [x] Unit tests: checksum changes when any bound asset `sha256` swaps; deliberate bad inputs trigger every one of the 6 new gates cleanly.

## Phase 9 — Studio Assets Browser & Non-Destructive Edit UI (`WP-S2-9`)

- [x] Build `src/components/workspace/AssetLibraryPanel.tsx` & wire it into the workspace `Assets` nav view (matching Moven's cream & forest-green editorial design system):
  - [x] Live search across seed, Wasmer, zero-key live providers, generators, and Locker.
  - [x] Category/kind filter tabs (`All`, `Images`, `Video`, `Vectors/SVG`, `Audio/SFX`, `LUTs`, `Fonts`, `Locker`).
  - [x] Drag-and-drop local upload (`/api/v1/locker/upload`).
  - [x] Rich inline previews (image thumb, SVG preview, audio waveform playback, `.cube` swatch strip) + one-click Pin & Bind.
  - [x] License/attribution badge + `credits.md` / `credits.json` download.
- [x] Upgrade `src/components/workspace/Stage1Workbench.tsx`:
  - [x] Add **Slots** inspector tab showing every slot's status (`pinned` / `procedural` / `fallback`), **Auto-Resolve All Slots**, swap/upload/unpin.
  - [x] Add compact **Non-Destructive Clip Controls** (trim in/out, speed, fit/crop, interactive **focal-point picker**, `.cube` LUT + strength, exposure/contrast/saturation, chroma-key, stem gain/ducking/fades).
  - [x] Render **16 Audit Gates** grouped into `Motion & Continuity (10)` + `Media, Audio & Licensing (6)`.
  - [x] Add `credits.md` download button alongside `.mvs`, `.mv`, `.mvn`, `.wav`, and `Export MP4`.
- [x] Verify in headless Chromium (`playwright-cli`) at **`1440×900` desktop** and **`390×844` mobile** — zero console errors, zero warnings, clean responsive layout, inspect screenshots visually.

## Phase 10 — Tool Contracts, `SKILLS_ASSETS.md` & Dual Real-Media Proofs (`WP-S2-10`)

- [x] Register Stage 2 tools (`search_assets`, `resolve_asset_slots`, `pin_asset`, `inspect_locker`) in `server/tools/registry.ts` and sync `Instruction/TOOLS.md` + parity tests (14/14).
- [x] Author `Instruction/SKILLS_ASSETS.md` (slot-first authoring, stock vs procedural judgment, focal Ken Burns, mockups, LUTs, J/L cuts, ducking, licensing).
- [x] Add `Instruction/Fixtures/product-media.mv` and `Instruction/Fixtures/documentary-media.mv`.
- [x] Build & run `scripts/stage2_proof.ts` generating **two real-media flagship films** (zero hardcoded URLs or story branches in renderers!):
  - [x] **Proof A (`archive/stage2-proof/product-media/`):** pinned photo/video inside animated device mockup → `object_wipe` fullscreen, sanitized SVG icon mark, `.cube` LUT + optical overlay, mixed score + SFX + ambience mastered to `-14.1 LUFS` / `-1.00 dBTP`, `film.mp4` + `credits.{json,md}` + `contact-sheet.png` + `proof-report.json` (`15/16` pass, `98/100`, `6/6` media gates pass, 1 warn on actor diversity).
  - [x] **Proof B (`archive/stage2-proof/documentary-media/`):** high-res stills with subject-locked Ken Burns, animated `3-up` grid, trimmed/speed-ramped B-roll video, tracked callout pin, sidechain-ducked narration + J/L cut ambience, synced word-highlighted captions, mastered to `-14.0 LUFS` / `-1.85 dBTP`, `film.mp4` + `credits.{json,md}` + `contact-sheet.png` + `proof-report.json` (`16/16` pass, `100/100`).
- [x] Verify both MP4s with `ffprobe` (`h264` + `aac` 48 kHz stereo), verify offline zero-network export parity (`doubleCompile=true`, `roundTrip=true`), and visually inspect both `contact-sheet.png` files (fixed ffmpeg `geq` wrap artifacts, Frame-0 visibility, caption exit, and closing subtitle alignment).
- [x] Run final `npm run build` (`compile_applet`), Stage 2 + Stage 1 v2 + tools/parity test suites (`77/77` pass). *(Note: pre-existing `scripts/build_agi_audio.ts` still has a missing import `../src/engine/presets/agiQuietDawn.ts`, and `src/engine/studio/assetSync.test.ts` has 2 pre-existing assertions untouched by Stage 2.)*

## Explicitly Deferred (Stage 3)

- [ ] Cloud render farm / distributed export matrix (`4K`/`8K` batch queues, multi-aspect zips, CDN publishing).
- [ ] Team review rooms, commenting, auth/multi-tenant cloud storage, billing.
- [ ] Optional Three.js / `@remotion/three` 3D glTF/HDRI scene plugin.
- [ ] Generative AI video/image synthesis backends.
