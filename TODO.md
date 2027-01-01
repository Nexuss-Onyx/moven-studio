# TODO.md — Moven Studio · Stage 1 (Film Language & Motion)

**Scope:** Stage 1 only. Do not start Stage 2/3 until every item below is done and the acceptance proof passes.

**Goal:** Build the deterministic film-language and motion core so a film can be written (`.mvs`), programmed (`.mv`), compiled (`.mvn`), previewed, and exported as the same result.

**North-star rule:** no hardcoded demo scenes, no preset stories, no fixed film-duration targets, no timeline/stateful animation as film truth. Same input => same output.

---

## 0. Locked Decisions (do not reopen)

- [ ] **Role map is fixed**
  - `.mvs` = meaning/script layer (what to say/show).
  - `.mv` = motion/clip program layer (how it moves/is composed).
  - Selected frameworks = engine capability under Moven rules.
  - `.mvn` = final deterministic package (what previews and exports).
- [ ] **Framework roles are fixed**
  - **Remotion** = core film preview/export runtime (deterministic frame = function of time, Player, server/headless render, MP4/WebM/audio export).
  - **Motion (`motion.dev`)** = studio UI only (never film-frame truth).
  - **Three.js** = optional 3D layer later (only when a scene needs 3D; not Stage 1 base work).
- [ ] **Boundaries are fixed**
  - `.mvs` does not define frame math/render code.
  - `.mv` defines deterministic motion intent; no arbitrary runtime code execution.
  - `.mvn` is compiled output, not hand-authored creative source.
  - Preview and export use the same `.mvn` + same frame evaluator.

## 1. Baseline & Repo Prep

- [ ] Confirm clean baseline on latest `main` and record starting commit in PR/notes.
- [ ] Install/verify dependencies needed for Stage 1 (`npm install`; confirm `tsx`, `tsc`, Vite build work locally).
- [ ] Run baseline checks and record result:
  - [ ] `npx tsx --test "src/engine/mvn/compiler.test.ts" "src/engine/studio/sync.test.ts" "src/engine/studio/modify.test.ts"`
  - [ ] `npm run lint` (or `tsc --noEmit`)
  - [ ] `npm run build`
- [ ] Create/confirm working folders (only if missing):
  - [ ] `src/engine/mvs/` (script schema/parser)
  - [ ] `src/engine/mv/` (motion schema/compiler/primitives)
  - [ ] `src/engine/mvn/` (package schema/compiler; existing)
  - [ ] `src/engine/render/` (frame evaluator; existing)
  - [ ] `src/remotion/` or `src/engine/remotion/` (Remotion composition bridge)

## 2. `.mvs` — Script & Meaning Contract

- [ ] Define `.mvs` v1 schema/types (`MvsDocument`, scene, intent, voice, caption, metadata).
  - [ ] File: `src/engine/mvs/schema.ts`
  - [ ] Required fields: `mvs: "MVS1"`, `version`, `id/title/subtitle`, `brief`, `intent`, `voice`, `scenes[]`, `captions`, `metadata`.
  - [ ] Scene fields: `id`, `label`, `role` (`hook|build|tension|turn|proof|climax|resolve`), narration (`spokenText`, `displayText`), `onScreenText`, `visualIntent`, `pauseIntent`, `emphasis`, `notes`, `assetHints[]`.
- [ ] Implement parser + validator + normalizer.
  - [ ] File: `src/engine/mvs/parser.ts` (`parseMvs`, `validateMvs`, `normalizeMvs`).
  - [ ] Clear errors include path + reason.
  - [ ] Normalize scene IDs/order/roles and clean text (no broken empty required fields).
- [ ] Implement serializer.
  - [ ] File: `src/engine/mvs/serialize.ts` (`serializeMvs`, round-trip safe).
- [ ] Implement `.mvs -> scene-plan` mapping (input for `.mv` generation/compile).
  - [ ] File: `src/engine/mvs/toScenePlan.ts`
  - [ ] Output preserves meaning, role order, narration, on-screen text, pause/emphasis intent.
- [ ] Add golden `.mvs` fixtures/examples (AI-readable):
  - [ ] documentary example
  - [ ] product example
  - [ ] lesson/lecture example
  - [ ] informative/formal example
- [ ] Tests: `src/engine/mvs/mvs.test.ts`
  - [ ] valid fixtures parse/validate
  - [ ] invalid fixtures fail with actionable path+reason
  - [ ] same input normalizes to same scene plan
  - [ ] serialize/parse round-trip is stable

## 3. `.mv` — Motion & Clip Language Contract

- [ ] Define `.mv` v1 schema/types (`MvProgram`, scene, layer, motion, transition, camera, audio cue refs, asset slots).
  - [ ] File: `src/engine/mv/schema.ts`
  - [ ] Required header: `mv: "MV1"`, `version`, `meta` (`id/title/subtitle/author?/seed/aspect/fps/resolution/stage`).
  - [ ] Timeline: content-driven duration (computed from scenes/cues; no fixed duration cap/target field).
  - [ ] Scene fields: `id`, `role`, `start`, `end`, `preRollSec?`, `transitionIn`, `layers[]`, `camera?`, cue refs.
  - [ ] Layer kinds (v1): `video|image|text|shape|overlay|caption|group`.
  - [ ] Layer fields: layout (`x,y,w,h,anchor,fit`), `motion[]`, `effects[]?`, blend/opacity, visible range.
  - [ ] Asset slots: kind, query/tag/source, fallback, licenseRef? (resolved binding happens at compile/package stage).
  - [ ] Audio: `voiceCues[]`, `soundCues[]`, optional `music` slot/ducking rules.
- [ ] Implement parser + validator.
  - [ ] File: `src/engine/mv/parser.ts` (`parseMv`, `validateMv`).
  - [ ] Semantic checks: valid times, non-negative durations, known refs, readable frame-0 rule, ending-hold rule, no broken transitions, no unknown layer/motion kinds.
  - [ ] Determinism checks: reject/flag non-deterministic constructs (no runtime code, no external fetch hooks in render path).
- [ ] Implement serializer/normalizer.
  - [ ] File: `src/engine/mv/serialize.ts`
  - [ ] Stable key/order output for diffing and deterministic compile input.
- [ ] Implement `.mvs + decisions -> .mv` builder (first real authoring path).
  - [ ] File: `src/engine/mv/fromMvs.ts` (or `src/engine/studio/mvBuilder.ts`)
  - [ ] Maps scene meaning to motion scenes/layers/captions/cue refs.
  - [ ] Uses data templates for motion patterns; no hardcoded demo story content.
- [ ] Tests: `src/engine/mv/mv.test.ts`
  - [ ] valid `.mv` parses/validates
  - [ ] invalid timing/ref/transition fails clearly
  - [ ] frame-0 and ending-hold rules enforced
  - [ ] builder produces deterministic `.mv` from same `.mvs` + same decisions

## 4. Motion Primitives (Deterministic Core)

- [ ] Build pure motion math primitives (no DOM, no time side effects).
  - [ ] File: `src/engine/mv/primitives/easing.ts` (linear/bezier/ease presets)
  - [ ] File: `src/engine/mv/primitives/spring.ts` (deterministic spring solver)
  - [ ] File: `src/engine/mv/primitives/keyframes.ts` (keyframe interpolation)
  - [ ] File: `src/engine/mv/primitives/transform.ts` (layout/transform evaluation)
  - [ ] File: `src/engine/mv/primitives/camera.ts` (pan/zoom/focus)
  - [ ] File: `src/engine/mv/primitives/transition.ts` (cut/fade/wipe/iris/morph/camera handoff presets)
- [ ] Define frame-evaluation contract: `evaluate(programOrPlan, timeSec) -> frame state`.
  - [ ] Same input + same time = same numeric state.
  - [ ] Clamped/safe behavior for out-of-range times.
- [ ] Tests: `src/engine/mv/primitives/*.test.ts`
  - [ ] easing/spring/keyframe deterministic outputs
  - [ ] transition progress is bounded and stable
  - [ ] camera/transform evaluation is pure and repeatable

## 5. `.mv` -> Render Plan -> `.mvn` Compile

- [ ] Implement `.mv` -> normalized internal render plan compiler.
  - [ ] File: `src/engine/mv/compileMv.ts`
  - [ ] Resolves refs, normalizes layers/cues/timings, precomputes frame-evaluable data.
  - [ ] Produces diagnostics (error/warn/info) with codes and paths.
- [ ] Extend `.mvn` schema for motion render data (backward-compatible where safe).
  - [ ] File: `src/engine/mvn/schema.ts`
  - [ ] Add/confirm fields needed for data-driven motion: layer/scene render data, transition params, caption track, asset slot/manifest entries, export profile metadata.
  - [ ] Keep `MVN2` magic + checksum integrity contract.
- [ ] Update `.mvn` compiler to accept compiled `.mv`/render plan input.
  - [ ] File: `src/engine/mvn/compiler.ts`
  - [ ] Compile to deterministic ops/splines/render plan + checksum.
  - [ ] `serializeMvn` / `deserializeMvn` round-trip preserves new fields.
  - [ ] Migration: old MVN bundles still deserialize/recompile safely.
- [ ] Update auditor for motion readiness.
  - [ ] File: `src/engine/mvn/auditor.ts`
  - [ ] Checks: frame-0 readability, ending hold, valid scene timing, caption readability, transition/motion bounds, missing asset-slot/fallback warnings, export/readiness signals.
- [ ] Tests:
  - [ ] `src/engine/mv/compileMv.test.ts` (render-plan compile + diagnostics)
  - [ ] `src/engine/mvn/compiler.test.ts` updated for new schema/round-trip/determinism
  - [ ] same `.mv` input => same `.mvn` checksum

## 6. Data-Driven Renderer (No Presets)

- [ ] Replace static generic scene drawing with data-driven render-plan evaluation.
  - [ ] File: `src/engine/render/renderer.ts` (keep pure frame evaluator contract)
  - [ ] File: `src/engine/render/genericScenes.ts` or new `src/engine/render/renderPlan.ts`
  - [ ] Render by time `t`: active scenes/layers, transforms, text/captions, transitions, camera.
- [ ] Implement visual layer rendering (v1):
  - [ ] text/caption layers (wrapped, safe placement, no meaning-breaking truncation)
  - [ ] shape/solid/background layers
  - [ ] image/video/overlay layer placeholders/interfaces (real asset loading wired in Stage 2; missing asset => visible fallback + warning, never crash)
- [ ] Implement transition rendering (deterministic presets): cut, crossfade, wipe, iris/camera move, morph-like handoff.
- [ ] Keep renderer pure: no network, no randomness without seed, no DOM timing/state dependence.
- [ ] Remove/avoid any hardcoded story branches; renderer consumes bundle/render plan only.
- [ ] Tests:
  - [ ] frame render determinism test (same bundle/time => same pixel hash/data)
  - [ ] out-of-range time clamps safely
  - [ ] missing asset fallback renders without crash

## 7. Remotion Bridge (Preview + Export Backbone)

- [ ] Add Remotion dependencies and project wiring.
  - [ ] Install Remotion packages needed for Player + rendering/export.
  - [ ] Add scripts/config for Remotion preview/render as needed.
- [ ] Create Moven Remotion composition bridge.
  - [ ] File: `src/remotion/MvnComposition.tsx` (or chosen folder)
  - [ ] Input: compiled `.mvn` + render options.
  - [ ] Renders frame using Moven pure frame evaluator (no separate render truth).
- [ ] Create preview player wrapper for studio.
  - [ ] File: `src/remotion/MvnPlayer.tsx` (or equivalent)
  - [ ] Frame-accurate scrub/play/pause/seek.
- [ ] Create server/headless export path.
  - [ ] File: `server/render/*` or `server/remotion/*`
  - [ ] Endpoint/job: input `.mvn` + format + quality + resolution + fps.
  - [ ] Output: MP4/WebM (and audio path prepared; full media mux depends on Stage 2/3 asset/audio completion but export contract must exist).
  - [ ] Deterministic settings come from export profile / request.
- [ ] Ensure preview and export use the same composition/evaluator.
- [ ] Tests/smoke:
  - [ ] composition renders a frame at `t=0` and mid/end without error
  - [ ] export job validates config and starts/completes for a sample `.mvn`

## 8. Studio/Service Wiring (Stage 1 scope)

- [ ] Replace demo-seed startup path with empty/data-driven project path.
  - [ ] `src/engine/studio/sync.ts`: keep `buildEmptyStudioProject()` as default; keep no demo story content.
  - [ ] `src/App.tsx` / workspace flow: no hardcoded AGI Quiet Dawn/Sprout bootstrapping.
- [ ] Wire `.mvs -> .mv -> .mvn` into the studio pipeline path (behind existing/next UI flow).
  - [ ] Add service functions for parse/validate/compile.
  - [ ] Persist compiled `.mvn` artifact for preview/export.
- [ ] Keep old tests passing or update them to the new deterministic non-demo contract.
- [ ] Do not wire Stage 2 asset library/editor features yet (only slot/fallback contracts).

## 9. AI-Readable API & Skills (Required)

- [ ] Write `.mvs` API reference (schema, fields, examples, validation rules).
  - [ ] File: `Instruction/SKILLS_MVS.md` (or agreed instruction location)
- [ ] Write `.mv` API reference (schema, motion primitives, transitions, camera, layers, cues, examples).
  - [ ] File: `Instruction/SKILLS_MV.md`
- [ ] Write `.mvn` package contract reference (compile inputs/outputs, checksum, preview/export rules).
  - [ ] File: `Instruction/SKILLS_MVN.md`
- [ ] Add copy-paste fixtures/templates for AI authoring (one per method/purpose style).
- [ ] Update `Instruction/TOOLS.md` / instruction index only where needed to point to new specs (do not scope-creep into Stage 2/3).

## 10. Quality Gates (must pass)

- [ ] **Determinism:** same `.mv` input => same `.mvn` checksum.
- [ ] **Frame determinism:** same `.mvn` + same `t` + same size => same rendered frame result.
- [ ] **No demo presets:** renderer contains no hardcoded story/demo film branches.
- [ ] **Frame 0 readable:** opening frame has intentional readable content (pre-roll/title rule).
- [ ] **Ending hold:** final scene holds long enough to land cleanly.
- [ ] **Timing valid:** no negative/broken scene ranges; transitions/cues within bounds.
- [ ] **Captions readable:** no meaning-breaking truncation.
- [ ] **Safe fallback:** missing/unresolved visual asset does not crash render; warning is surfaced.
- [ ] **Preview == export path:** both use the same `.mvn` and same frame evaluator.

## 11. Final Acceptance Proof (Stage 1 Exit)

- [ ] Create one real brief and produce a `.mvs` file.
- [ ] Generate/author a `.mv` motion program from that `.mvs`.
- [ ] Compile to `.mvn` and capture checksum.
- [ ] Preview in studio (scrub start/middle/end) using Remotion/Moven bridge.
- [ ] Export the same `.mvn` (same settings) and confirm motion/timing/captions match preview.
- [ ] Re-open/re-export: checksum and frame outputs remain identical for same input.
- [ ] Save proof artifacts:
  - [ ] `.mvs` source
  - [ ] `.mv` source
  - [ ] `.mvn` bundle
  - [ ] exported media file
  - [ ] checksum/frame-hash notes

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
