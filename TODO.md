# TODO.md — Moven Studio · Stage 1 (Film Language & Motion)

**Scope:** Stage 1 only. Do not start Stage 2/3 until every item below is done and the acceptance proof passes.

**Goal:** Build the deterministic film-language and motion core so a film can be written (`.mvs`), programmed (`.mv`), compiled (`.mvn`), previewed, and exported as the same result.

**North-star rule:** no hardcoded demo scenes, no preset stories, no fixed film-duration targets, no timeline/stateful animation as film truth. Same input => same output.

---

## 0. Locked Decisions (do not reopen)

- [x] **Role map is fixed**
  - `.mvs` = meaning/script layer (what to say/show).
  - `.mv` = motion/clip program layer (how it moves/is composed).
  - Selected frameworks = engine capability under Moven rules.
  - `.mvn` = final deterministic package (what previews and exports).
- [x] **Framework roles are fixed**
  - **Remotion** = core film preview/export runtime (deterministic frame = function of time, Player, server/headless render, MP4/WebM/audio export).
  - **Motion (`motion.dev`)** = studio UI only (never film-frame truth).
  - **Three.js** = optional 3D layer later (only when a scene needs 3D; not Stage 1 base work).
- [x] **Boundaries are fixed**
  - `.mvs` does not define frame math/render code.
  - `.mv` defines deterministic motion intent; no arbitrary runtime code execution.
  - `.mvn` is compiled output, not hand-authored creative source.
  - Preview and export use the same `.mvn` + same frame evaluator.

## 1. Baseline & Repo Prep

- [x] Confirm clean baseline on latest `main` and record starting commit in PR/notes. (`d598e30`)
- [x] Install/verify dependencies needed for Stage 1 (`npm install`; confirm `tsx`, `tsc`, Vite build work locally).
- [x] Run baseline checks and record result:
  - [x] `npx tsx --test "src/engine/mvn/compiler.test.ts" "src/engine/studio/sync.test.ts" "src/engine/studio/modify.test.ts"` (all passing after fixing pre-existing `zod` / `OPTIMISTIC_PALETTES` / `creativeDirection` guard / `TOOLS.md` schema parity)
  - [x] `npm run lint` (or `tsc --noEmit`) — zero errors in `src/` and `server/`; note pre-existing orphaned `scripts/build_agi_audio.ts` still references removed `src/engine/presets/agiQuietDawn.ts`
  - [x] `npm run build` (Vite production build passing)
- [x] Create/confirm working folders (only if missing):
  - [x] `src/engine/mvs/` (script schema/parser)
  - [x] `src/engine/mv/` (motion schema/compiler/primitives)
  - [x] `src/engine/mvn/` (package schema/compiler; existing)
  - [x] `src/engine/render/` (frame evaluator; existing)
  - [x] `src/remotion/` (Remotion composition bridge)

## 2. `.mvs` — Script & Meaning Contract

- [x] Define `.mvs` v1 schema/types (`MvsDocument`, scene, intent, voice, caption, metadata).
  - [x] File: `src/engine/mvs/schema.ts`
  - [x] Required fields: `mvs: "MVS1"`, `version`, `id/title/subtitle`, `brief`, `intent`, `voice`, `scenes[]`, `captions`, `metadata`.
  - [x] Scene fields: `id`, `label`, `role` (`hook|build|tension|turn|proof|climax|resolve`), narration (`spokenText`, `displayText`), `onScreenText`, `visualIntent`, `pauseIntent`, `emphasis`, `notes`, `assetHints[]`.
- [x] Implement parser + validator + normalizer.
  - [x] File: `src/engine/mvs/parser.ts` (`parseMvs`, `validateMvs`, `normalizeMvs`).
  - [x] Clear errors include path + reason.
  - [x] Normalize scene IDs/order/roles and clean text (no broken empty required fields).
- [x] Implement serializer.
  - [x] File: `src/engine/mvs/serialize.ts` (`serializeMvs`, round-trip safe).
- [x] Implement `.mvs -> scene-plan` mapping (input for `.mv` generation/compile).
  - [x] File: `src/engine/mvs/toScenePlan.ts`
  - [x] Output preserves meaning, role order, narration, on-screen text, pause/emphasis intent.
- [x] Add golden `.mvs` fixtures/examples (AI-readable):
  - [x] documentary example (`Instruction/Fixtures/documentary.mvs`)
  - [x] product example (`Instruction/Fixtures/product.mvs`)
  - [x] lesson/lecture example (`Instruction/Fixtures/lesson.mvs`)
  - [x] informative/formal example (`Instruction/Fixtures/informative.mvs`)
- [x] Tests: `src/engine/mvs/mvs.test.ts`
  - [x] valid fixtures parse/validate
  - [x] invalid fixtures fail with actionable path+reason
  - [x] same input normalizes to same scene plan
  - [x] serialize/parse round-trip is stable

## 3. `.mv` — Motion & Clip Language Contract

- [x] Define `.mv` v1 schema/types (`MvProgram`, scene, layer, motion, transition, camera, audio cue refs, asset slots).
  - [x] File: `src/engine/mv/schema.ts`
  - [x] Required header: `mv: "MV1"`, `version`, `meta` (`id/title/subtitle/author?/seed/aspect/fps/resolution/stage`).
  - [x] Timeline: content-driven duration (computed from scenes/cues; no fixed duration cap/target field).
  - [x] Scene fields: `id`, `role`, `start`, `end`, `preRollSec?`, `transitionIn`, `layers[]`, `camera?`, cue refs.
  - [x] Layer kinds (v1): `video|image|text|shape|overlay|caption|group`.
  - [x] Layer fields: layout (`x,y,w,h,anchor,fit`), `motion[]`, `effects[]?`, blend/opacity, visible range.
  - [x] Asset slots: kind, query/tag/source, fallback, licenseRef? (resolved binding happens at compile/package stage).
  - [x] Audio: `voiceCues[]`, `soundCues[]`, optional `music` slot/ducking rules.
- [x] Implement parser + validator.
  - [x] File: `src/engine/mv/parser.ts` (`parseMv`, `validateMv`).
  - [x] Semantic checks: valid times, non-negative durations, known refs, readable frame-0 rule, ending-hold rule, no broken transitions, no unknown layer/motion kinds.
  - [x] Determinism checks: reject/flag non-deterministic constructs (no runtime code, no external fetch hooks in render path).
- [x] Implement serializer/normalizer.
  - [x] File: `src/engine/mv/serialize.ts`
  - [x] Stable key/order output for diffing and deterministic compile input.
- [x] Implement `.mvs + decisions -> .mv` builder (first real authoring path).
  - [x] File: `src/engine/mv/fromMvs.ts`
  - [x] Maps scene meaning to motion scenes/layers/captions/cue refs.
  - [x] Uses data templates for motion patterns; no hardcoded demo story content.
- [x] Tests: `src/engine/mv/mv.test.ts`
  - [x] valid `.mv` parses/validates
  - [x] invalid timing/ref/transition fails clearly
  - [x] frame-0 and ending-hold rules enforced
  - [x] builder produces deterministic `.mv` from same `.mvs` + same decisions

## 4. Motion Primitives (Deterministic Core)

- [x] Build pure motion math primitives (no DOM, no time side effects).
  - [x] File: `src/engine/mv/primitives/easing.ts` (linear/bezier/ease presets)
  - [x] File: `src/engine/mv/primitives/spring.ts` (deterministic spring solver)
  - [x] File: `src/engine/mv/primitives/keyframes.ts` (keyframe interpolation)
  - [x] File: `src/engine/mv/primitives/transform.ts` (layout/transform evaluation)
  - [x] File: `src/engine/mv/primitives/camera.ts` (pan/zoom/focus)
  - [x] File: `src/engine/mv/primitives/transition.ts` (cut/fade/wipe/iris/morph/camera handoff presets)
- [x] Define frame-evaluation contract: `evaluate(programOrPlan, timeSec) -> frame state`.
  - [x] Same input + same time = same numeric state.
  - [x] Clamped/safe behavior for out-of-range times.
- [x] Tests: `src/engine/mv/primitives/*.test.ts`
  - [x] easing/spring/keyframe deterministic outputs
  - [x] transition progress is bounded and stable
  - [x] camera/transform evaluation is pure and repeatable

## 5. `.mv` -> Render Plan -> `.mvn` Compile

- [x] Implement `.mv` -> normalized internal render plan compiler.
  - [x] File: `src/engine/mv/compileMv.ts`
  - [x] Resolves refs, normalizes layers/cues/timings, precomputes frame-evaluable data.
  - [x] Produces diagnostics (error/warn/info) with codes and paths.
- [x] Extend `.mvn` schema for motion render data (backward-compatible where safe).
  - [x] File: `src/engine/mvn/schema.ts`
  - [x] Add/confirm fields needed for data-driven motion: layer/scene render data, transition params, caption track, asset slot/manifest entries, export profile metadata.
  - [x] Keep `MVN2` magic + checksum integrity contract.
- [x] Update `.mvn` compiler to accept compiled `.mv`/render plan input.
  - [x] File: `src/engine/mvn/compiler.ts`
  - [x] Compile to deterministic ops/splines/render plan + checksum.
  - [x] `serializeMvn` / `deserializeMvn` round-trip preserves new fields.
  - [x] Migration: old MVN bundles still deserialize/recompile safely.
- [x] Update auditor for motion readiness.
  - [x] File: `src/engine/mvn/auditor.ts`
  - [x] Checks: frame-0 readability, ending hold, valid scene timing, caption readability, transition/motion bounds, missing asset-slot/fallback warnings, export/readiness signals.
- [x] Tests:
  - [x] `src/engine/mv/compileMv.test.ts` (render-plan compile + diagnostics)
  - [x] `src/engine/mvn/compiler.test.ts` updated for new schema/round-trip/determinism
  - [x] same `.mv` input => same `.mvn` checksum

## 6. Data-Driven Renderer (No Presets)

- [x] Replace static generic scene drawing with data-driven render-plan evaluation.
  - [x] File: `src/engine/render/renderer.ts` (keep pure frame evaluator contract)
  - [x] File: `src/engine/render/genericScenes.ts` and `src/engine/render/renderPlan.ts`
  - [x] Render by time `t`: active scenes/layers, transforms, text/captions, transitions, camera.
- [x] Implement visual layer rendering (v1):
  - [x] text/caption layers (wrapped, safe placement, no meaning-breaking truncation)
  - [x] shape/solid/background layers
  - [x] image/video/overlay layer placeholders/interfaces (real asset loading wired in Stage 2; missing asset => visible fallback + warning, never crash)
- [x] Implement transition rendering (deterministic presets): cut, crossfade, wipe, iris/camera move, morph-like handoff.
- [x] Keep renderer pure: no network, no randomness without seed, no DOM timing/state dependence.
- [x] Remove/avoid any hardcoded story branches; renderer consumes bundle/render plan only.
- [x] Tests:
  - [x] frame render determinism test (same bundle/time => same pixel hash/data)
  - [x] out-of-range time clamps safely
  - [x] missing asset fallback renders without crash

## 7. Remotion Bridge (Preview + Export Backbone)

- [x] Add Remotion dependencies and project wiring.
  - [x] Install Remotion packages needed for Player + rendering/export.
  - [x] Add scripts/config for Remotion preview/render as needed (`scripts/stage1_proof.ts`, `src/remotion/entry.ts`).
- [x] Create Moven Remotion composition bridge.
  - [x] File: `src/remotion/MvnComposition.tsx`
  - [x] Input: compiled `.mvn` + render options.
  - [x] Renders frame using Moven pure frame evaluator (no separate render truth).
- [x] Create preview player wrapper for studio.
  - [x] File: `src/remotion/MvnPlayer.tsx`
  - [x] Frame-accurate scrub/play/pause/seek.
- [x] Create server/headless export path.
  - [x] File: `server/render/exportService.ts`, `server/render/router.ts`
  - [x] Endpoint/job: input `.mvn` + format + quality + resolution + fps.
  - [x] Output: MP4/WebM (and audio path prepared; full media mux depends on Stage 2/3 asset/audio completion but export contract exists).
  - [x] Deterministic settings come from export profile / request.
- [x] Ensure preview and export use the same composition/evaluator.
- [x] Tests/smoke:
  - [x] composition renders a frame at `t=0` and mid/end without error
  - [x] export job validates config and starts/completes for a sample `.mvn`

## 8. Studio/Service Wiring (Stage 1 scope)

- [x] Replace demo-seed startup path with empty/data-driven project path.
  - [x] `src/engine/studio/sync.ts`: keep `buildEmptyStudioProject()` as default; keep no demo story content.
  - [x] `src/App.tsx` / workspace flow: no hardcoded AGI Quiet Dawn/Sprout bootstrapping.
- [x] Wire `.mvs -> .mv -> .mvn` into the studio pipeline path (behind existing/next UI flow).
  - [x] Add service functions for parse/validate/compile (`src/services/stage1Api.ts`).
  - [x] Persist compiled `.mvn` artifact for preview/export.
- [x] Keep old tests passing or update them to the new deterministic non-demo contract.
- [x] Do not wire Stage 2 asset library/editor features yet (only slot/fallback contracts).

## 9. AI-Readable API & Skills (Required)

- [x] Write `.mvs` API reference (schema, fields, examples, validation rules).
  - [x] File: `Instruction/SKILLS_MVS.md`
- [x] Write `.mv` API reference (schema, motion primitives, transitions, camera, layers, cues, examples).
  - [x] File: `Instruction/SKILLS_MV.md`
- [x] Write `.mvn` package contract reference (compile inputs/outputs, checksum, preview/export rules).
  - [x] File: `Instruction/SKILLS_MVN.md`
- [x] Add copy-paste fixtures/templates for AI authoring (one per method/purpose style under `Instruction/Fixtures/`).
- [x] Update `Instruction/TOOLS.md` / instruction index only where needed to point to new specs (do not scope-creep into Stage 2/3).

## 10. Quality Gates (must pass)

- [x] **Determinism:** same `.mv` input => same `.mvn` checksum.
- [x] **Frame determinism:** same `.mvn` + same `t` + same size => same rendered frame result.
- [x] **No demo presets:** renderer contains no hardcoded story/demo film branches.
- [x] **Frame 0 readable:** opening frame has intentional readable content (pre-roll/title rule).
- [x] **Ending hold:** final scene holds long enough to land cleanly.
- [x] **Timing valid:** no negative/broken scene ranges; transitions/cues within bounds.
- [x] **Captions readable:** no meaning-breaking truncation.
- [x] **Safe fallback:** missing/unresolved visual asset does not crash render; warning is surfaced.
- [x] **Preview == export path:** both use the same `.mvn` and same frame evaluator.

## 11. Final Acceptance Proof (Stage 1 Exit)

- [x] Create one real brief and produce a `.mvs` file (`archive/stage1-proof/film.mvs`).
- [x] Generate/author a `.mv` motion program from that `.mvs` (`archive/stage1-proof/film.mv`).
- [x] Compile to `.mvn` and capture checksum (`8620862334e46482`).
- [x] Preview in studio (scrub start/middle/end) using Remotion/Moven bridge.
- [x] Export the same `.mvn` (same settings) and confirm motion/timing/captions match preview (`archive/stage1-proof/film-export.mp4`, 854x480 H.264 24fps, 96 frames / 4.0s excerpt).
- [x] Re-open/re-export: checksum and frame outputs remain identical for same input.
- [x] Save proof artifacts:
  - [x] `.mvs` source (`archive/stage1-proof/film.mvs`)
  - [x] `.mv` source (`archive/stage1-proof/film.mv`)
  - [x] `.mvn` bundle (`archive/stage1-proof/film.mvn`)
  - [x] exported media file (`archive/stage1-proof/film-export.mp4`)
  - [x] checksum/frame-hash notes (`archive/stage1-proof/proof-report.json`)

## 12. Out of Scope (explicitly next stages)

- [ ] Do **not** implement Stage 2: 10k+ asset indexing/search/download/editing/binding workflows.
- [ ] Do **not** implement Stage 3: full delivery packaging/export matrix/polish beyond the Stage 1 export proof.
- [ ] Do **not** add Three.js 3D scene rendering unless a minimal stub is required (prefer defer).

---

## Suggested Execution Order

1. Baseline + schemas (`.mvs`, `.mv`, `.mvn` extensions)
2. Parsers/validators/serializers + tests
3. Motion primitives + tests
4. `.mvs -> .mv` builder
5. `.mv -> render plan -> .mvn` compiler + auditor
6. Data-driven renderer
7. Remotion preview/export bridge
8. Studio wiring + API/skills docs
9. Acceptance proof + cleanup

**When all boxes are checked, Stage 1 is done. Then start Stage 2.**
