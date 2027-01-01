# TODO.md — Moven Studio · Stage 1 v2 (Continuous Cinema & Pro Motion Engine)

> **Status:** Complete & verified (Stages 2 & 3 left for subsequent agents).
> **Full spec:** [`Plan.md`](Plan.md).

---

## Phase 0 — Stack Prep & Dependencies

- [x] Installed deterministic vector/path math packages (`flubber`, `svg-path-properties`, `/src/types/flubber.d.ts`).
- [x] Reused existing modules (`src/engine/math/{affine,color,curves,spatial,spring}.ts`, `src/engine/audio/{score,soundDesign}.ts`, `src/engine/mvs/*`, `src/engine/mvn/hash.ts`).
- [x] Preserved full v1 backward compatibility across tests and schemas.

## Phase 1 — `.mv` v2 (`MV2`) Continuous World Language (WP-V2-1)

- [x] `src/engine/mv/v2/schema.ts` (`MV_V2_MAGIC = 'MV2'`, actors, beats, `matchLinks[]`, emitters, `CameraTrack25D`, OkLab color, post-FX, audio contracts).
- [x] `src/engine/mv/v2/parser.ts` (strict validation, cycle detection, ref checks, determinism scan).
- [x] `src/engine/mv/v2/serialize.ts` (canonical stable ordering).
- [x] `src/engine/mv/v2/migrate.ts` (`upgradeMv1ToMv2()`).
- [x] Unit tests: `src/engine/mv/v2/v2.test.ts` (passing).

## Phase 2 — Pro Physics, Velocity Continuity & 2.5D Camera (WP-V2-2)

- [x] `src/engine/mv/primitives/splines.ts` (Hermite / natural cubic C¹/C² splines).
- [x] `src/engine/mv/primitives/physics.ts` (anticipation/launch/overshoot/settle, volume-preserving squash/stretch, perpetual drift, impact shake).
- [x] `src/engine/mv/primitives/ik.ts` (analytical 2-bone IK solver).
- [x] `src/engine/mv/primitives/boil.ts` (12 fps quantized line boil + `mulberry32` + `hash2D`).
- [x] `src/engine/mv/primitives/camera25d.ts` (2.5D perspective parallax + rack-focus DoF blur).
- [x] `src/engine/mv/primitives/colorOklab.ts` (OkLab color tracks reusing `src/engine/math/color.ts`).
- [x] Unit tests: `src/engine/mv/primitives/primitives.test.ts` (passing).

## Phase 3 — Vector Path, Morphing, Trim-Path & Squircle Engine (WP-V2-3)

- [x] `src/engine/mv/vector/squircle.ts` (G² superellipse path generator).
- [x] `src/engine/mv/vector/paths.ts` (shortcuts & Canvas2D path renderer).
- [x] `src/engine/mv/vector/morph.ts` (`flubber`-backed cached morphing with ESM/CJS interop).
- [x] `src/engine/mv/vector/trim.ts` (`svg-path-properties` trim-path extraction).
- [x] `src/engine/mv/vector/parametric.ts` (morphing tick ruler → radial dial + audio-reactive waveform bars).
- [x] Unit tests: `src/engine/mv/vector/vector.test.ts` (passing).

## Phase 4 — Kinetic Typography, Live Cursor, Counters & Articulated Rigs (WP-V2-4)

- [x] `src/engine/mv/actors/kineticText.ts` (typewriter w/ backspace edits, word mask slide, char stagger spring, baseline rise, tracking contract, blur sharpen).
- [x] `src/engine/mv/actors/cursor.ts` (pointer/caret, collaborator tag, click ripples).
- [x] `src/engine/mv/actors/counter.ts` (`integer`, `decimal1`, `percent`, `mm_ss`, `hh_mm_pm`, `unit`).
- [x] `src/engine/mv/actors/waveform.ts` (audio-reactive bar/dot/dial evaluation).
- [x] `src/engine/mv/actors/rig.ts` (expressions, deterministic blinking, breathing, `bodyMorph`, 2-bone IK arms).
- [x] Unit tests: `src/engine/mv/actors/actors.test.ts` (passing).

## Phase 5 — Deterministic Physics, Particles, Botanicals & Tether Ribbons (WP-V2-5)

- [x] `src/engine/mv/physics/deflect.ts` (radial impulse deflectors).
- [x] `src/engine/mv/physics/particles.ts` (`1/120 s` fixed-dt pre-baked lookup tables with cold-seek invariance).
- [x] `src/engine/mv/physics/botanical.ts` (branching vines + glowing unfolding blossoms).
- [x] `src/engine/mv/physics/ribbon.ts` (catenary/spring bridge + traveling energy beads).
- [x] Unit tests: `src/engine/mv/physics/physics.test.ts` (passing).

## Phase 6 — Offline 48 kHz Audio/Foley Synthesizer & Envelope Extractor (WP-V2-6)

- [x] `src/engine/audio/foleySynth.ts` (deterministic TS DSP for instruments, drums, and foley cues).
- [x] `src/engine/audio/envelope.ts` (60 Hz RMS/low/mid/high envelopes + beat markers).
- [x] `src/engine/audio/offlineRender.ts` (16-bit stereo RIFF/WAV encoder with soft-limiter).
- [x] Unit tests: `src/engine/audio/offlineRender.test.ts` (passing).

## Phase 7 — Continuous Compiler, `MVN2.2` Package & Anti-Slideshow Auditor (WP-V2-7)

- [x] `src/engine/mv/v2/compileMv2.ts` (`compileMv2ToRenderPlan`, `evaluateRenderPlanV2Frame`, `hashEvaluatedFrameV2`).
- [x] Extended `src/engine/mvn/schema.ts` & `src/engine/mvn/compiler.ts` for `MVN2.2` round-trip compatibility (`MVN2.1`/`MVN1` read preserved).
- [x] Extended `src/engine/mvn/auditor.ts` with all **10 quantitative anti-slideshow gates** (`auditMv2Plan`).
- [x] Unit tests: `src/engine/mv/v2/compileMv2.test.ts` & `src/engine/mvn/compiler.test.ts` (passing).

## Phase 8 — Hybrid 2.5D Compositor, Lighting, Post-FX & Motion Blur (WP-V2-8)

- [x] `src/engine/render/compositor.ts` (depth-sorted 2.5D compositor, hoisted subframe motion blur, sky-dome blur optimization).
- [x] `src/engine/render/drawActors.ts` (all MV2 actor renderers).
- [x] `src/engine/render/drawWorld.ts` (`sky_dome`, `parallax_skyline`, `room_frame`, `botanical_growth`, rounded `ui_window`, `focus_desk`).
- [x] `src/engine/render/postFx.ts` (lamp cones, radial glows, sunrise bloom, vignette, deterministic 12 fps grain).
- [x] `src/engine/render/motionBlur.ts` (velocity-triggered deterministic subframe offsets).
- [x] Unit tests: `src/engine/render/compositor.test.ts` (passing).

## Phase 9 — Fluent Motion DSL & Continuous Choreographer (WP-V2-9)

- [x] `src/engine/mv/dsl.ts` (`MotionFilm`, `track`).
- [x] `src/engine/mv/worlds/index.ts` (parametric reusable world builders).
- [x] `src/engine/mv/choreograph.ts` (style-aware continuous beat-graph choreographer — playful companion rig for `optimistic_daylight`, editorial radial compass dial for `atmospheric_story` / `kinetic_editorial` / `clean_geometric`).
- [x] All 4 golden `.mvs` fixtures compile and pass all 10 anti-slideshow gates (`src/engine/mv/choreograph.test.ts`).

## Phase 10 — Remotion Audio+Video Bridge, Studio Workbench & AI Specs (WP-V2-10)

- [x] `src/services/stage1Api.ts` defaults to `buildMv2FromMvs` → `compileMv2ToMvn` returning WAV bytes.
- [x] `src/remotion/MvnPlayer.tsx` adds synced `<audio>`, mute/unmute toggle, RMS waveform bar scrubber with playhead line, and beat jump strip.
- [x] `server/render/exportService.ts` renders 48 kHz stereo WAV and muxes H.264 + 48 kHz AAC stereo (MP4) / Opus (WebM) via `ffmpeg`, with configurable render `concurrency` (default `2`).
- [x] `src/components/workspace/Stage1Workbench.tsx` shows `beats` / `actors` / `depth planes` / `links` / `MVN2.2`, 10 audit gates, `.wav` download, and `.mv` v2 source inspector.
- [x] `Instruction/SKILLS_MV2.md` documents `MV2` authoring and anti-slideshow gates.
- [ ] Pre-existing orphaned `scripts/build_agi_audio.ts` left untouched outside Stage 1 v2 scope.

## Phase 11 — Flagship Acceptance Proof (Stage 1 v2 Exit)

- [x] **Proof A (`archive/stage1-v2-proof/product-ad/`):** 24s continuous product launch showcase (`360` frames @ `854×480` 15 fps + 48 kHz AAC stereo audio, `audit=100/100`, `doubleCompileMatch=true`, `seekParityMatch=true`, `film.mp4` 3.5 MB).
- [x] **Proof B (`archive/stage1-v2-proof/documentary/`):** 30.1s atmospheric documentary compiled directly from `Instruction/Fixtures/documentary.mvs` (`452` frames @ `854×480` 15 fps + 48 kHz AAC stereo audio, `audit=100/100`, `doubleCompileMatch=true`, `seekParityMatch=true`, `film.mp4` 5.6 MB).
- [x] Both MP4s verified via `ffprobe` (`h264` video `854×480` + `aac` stereo `48000 Hz`).
- [x] Visually inspected both `contact-sheet.png` captures, polished window corners, skyline bleed, transition fades, upper-sky sunrise lockup, and editorial documentary focal instrument, then re-rendered and re-inspected.
- [x] Verified live running app in headless Chromium (`playwright-cli`) on desktop (`1440×900`) and mobile (`390×844`) — 0 console errors, 0 warnings, all 10 audit gates green.

## Explicitly Deferred (Stages 2–3)

- [ ] Stage 2: 10k+ external asset catalog indexing, search, download, caching, non-destructive media editing, and slot binding.
- [ ] Stage 3: Full cloud export matrix, batch delivery packaging, team review rooms, and multi-variant polish.
- [ ] Optional Three.js / `@remotion/three` 3D glTF scene plugin.
