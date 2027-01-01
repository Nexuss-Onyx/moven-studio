# Moven Implementation Plan

## North Star

Build Moven as a sophisticated, deterministic motion-film system:

- **`.mvs`** holds the script and meaning.
- **`.mv`** holds the motion and clip program.
- Selected motion frameworks provide proven engine capability.
- **`.mvn`** bundles everything into one film package that previews and exports as the same result.

The system must produce crafted motion films (not demo templates), follow the material, and keep preview identical to export.

---

## Stage 1 — Film Language & Motion (Focus)

### 1. Objective

Build the film-language and motion core so a film can be written, programmed, validated, previewed, and compiled deterministically.

This stage delivers the motion foundation. It does **not** depend on hardcoded demo scenes, preset stories, or fixed-time film targets.

### 2. Role Map (who owns what)

| Layer | Role | Owns | Does not own |
|---|---|---|---|
| `.mvs` (Moven Script) | Meaning/script layer | Script, narration, subtitles/captions, voice lines, scene intent, tone, audience, key facts, beat order, pause/landing intent | Frame math, render code, export encoding, low-level animation engine state |
| `.mv` (Moven Motion) | Motion/clip program layer | Scenes/clips, timing, layers, transforms, transitions, camera moves, text motion, audio/voice cue placement, asset slots/bindings, reusable motion templates | Prose/script writing, asset storage, final delivery encoding |
| Selected frameworks | Engine/capability layer | Proven playback/render/export/UI/3D capabilities under Moven rules | Moven source-of-truth format, script workflow, asset/report rules |
| `.mvn` (Moven Package) | Final deterministic package | Compiled motion program, resolved asset manifest, cues/timing, metadata, integrity check | Authorship; `.mvn` is produced, not hand-authored as the creative source |

**Flow:** `.mvs` (what to say/show) + decisions/assets → `.mv` (how it moves) → compile with framework-backed renderer/export rules → `.mvn` (one deterministic film package).

### 3. Selected Frameworks (and boundaries)

| Framework | Decision | Use in Moven | Boundary |
|---|---|---|---|
| **Remotion** | **Core film runtime + export** | Frame-accurate Player preview, deterministic frame evaluation (`frame/time -> visual`), composition/sequence model, server/headless rendering, MP4/WebM export, audio sync/mux, still/thumbnail rendering | Do not replace `.mv/.mvn`; Remotion is the playback/export backbone under Moven’s format and rules |
| **Motion** (`motion.dev`) | **Studio UI only** | Panels, dialogs, drawers, list transitions, hover/tap/drag feedback, studio micro-interactions | Never used as film-frame truth; film frames must not depend on UI animation state |
| **Three.js** | **Optional 3D layer (later)** | 3D scenes: camera, lights, materials, shaders, glTF assets, 2D/3D composited shots | Not the base for every 2D film; used only when a scene needs 3D capability |

**Not selected as core film engine:** GSAP / Anime.js / Theatre.js (powerful, but timeline/state-driven; harder to keep frame-pure, deterministic, and export-safe as the source of truth). Lottie/Rive may be supported later as imported asset formats, not core engines.

### 4. `.mvs` Plan (Script & Meaning Spec)

#### Purpose
A structured, human-readable script document that an AI or director can write/review, and that `.mv` can consume.

#### File
- Extension: `.mvs` (Moven Script).
- Format: JSON-first (schema-validated), readable and diff-friendly; optional authoring helpers later.

#### Required schema (v1)

```text
MvsDocument
- mvs: "MVS1"
- version: "1.0.0"
- id, title, subtitle
- brief: { idea, audience, keyDetails, brandName?, collaboratorName?, tagline? }
- intent: { method, purpose, toneKeywords[], corePromise, emotionalArc }
- voice: { voiceName?, language?, paceNotes?, pronunciationNotes?[] }
- scenes[]:
  - id, label, role (hook|build|tension|turn|proof|climax|resolve)
  - narration (spoken text, clean text)
  - onScreenText (headline/subtitle/caption)
  - visualIntent (what must be seen)
  - pauseIntent / emphasis / notes
  - assetHints[] (what kind of asset this scene needs)
- captions: { enabled, styleHint }
- metadata: { createdAt, updatedAt, authoringSource }
```

#### Implementation work
- Define TypeScript types + JSON schema for `MvsDocument`.
- Add parser/validator (`parseMvs`, `validateMvs`) with clear errors (path + reason).
- Add normalizer: clean spoken/display text, ensure scene IDs/roles/order are valid.
- Add `.mvs` serializer for save/download.
- Add mapping function: `.mvs` scenes -> motion-plan beats (input to `.mv` generation).
- Add golden examples (documentary, product, lesson, informative) for AI skills/tests.

#### Acceptance
- Valid `.mvs` files parse and validate.
- Invalid files fail with clear, actionable errors.
- The same `.mvs` input normalizes to the same scene plan.

### 5. `.mv` Plan (Motion & Clip Language Spec)

#### Purpose
Moven’s film-native motion language. It expresses *how* the film moves. It is designed for deterministic compile to `.mvn`.

#### File
- Extension: `.mv` (Moven Motion Program).
- Format: declarative JSON-first program (v1) with a stable schema; human/AI writable. (A richer text DSL can be layered later, but v1 compiles from structured `.mv` data.)
- Principle: **declarative, deterministic, no arbitrary runtime code execution**.

#### Required schema (v1)

```text
MvProgram
- mv: "MV1"
- version: "1.0.0"
- meta: { id, title, subtitle, author?, seed, aspect, fps, resolution, stage }
- style: { palette, typography, motionStyle, safeArea? }
- timeline:
  - durationMode: "content" (computed from scenes/cues; no fixed target cap)
  - scenes[]:
    - id, role, start, end, preRollSec?, transitionIn
    - layers[]:
      - id, kind (video|image|text|shape|overlay|caption|group)
      - assetSlot? / text? / style?
      - layout (x,y,w,h,anchor,fit)
      - motion[] (property, keyframes/curve/spring, from/to/byTime)
      - effects[]? (opacity/blur/grade hookup), blend?, visibleRange?
    - camera? (pan/zoom/focus keyframes)
    - cues[] refs (voice/sound/music)
- assets: slot definitions (kind, query/tag, source, fallback, licenseRef?)
- audio:
  - voiceCues[] (sceneId, textRef, start/end rule)
  - soundCues[] (type, at, gain)
  - music? (trackSlot, start, gain, ducking rules)
- transitions: named transition presets/params (cut/fade/wipe/morph/camera)
- exports: default quality/resolution/fps profile (no forced duration)
```

#### Motion capability (v1 scope)
- **Transforms:** x/y, scale, rotate, opacity, anchor.
- **Timing:** keyframes, linear/bezier/ease/spring, stagger, delay, hold.
- **Clips/layers:** image/video/text/overlay/shape/caption layers, ordering, crop/fit, safe-area layout.
- **Transitions:** cut, crossfade, wipe, iris/camera move, morph-like handoff (deterministic presets).
- **Camera:** deterministic pan/zoom/focus moves.
- **Text motion:** title/subtitle/caption enter/hold/exit, line wrapping rules, no truncation that breaks meaning.
- **Audio binding:** cue placement aligned to scene/voice timing; no silent export by accident.
- **Determinism rules:** seedable randomness only; no `Date.now()`, no network at render time, no uncontrolled state.

#### Implementation work
- Define TypeScript types + JSON schema for `MvProgram`.
- Add parser/validator with semantic checks:
  - scene times valid, no negative duration, ordered/usable timeline;
  - frame-0 readable (opening pre-roll/visible content rule);
  - ending hold rule satisfied;
  - every asset slot has source/fallback;
  - cue refs resolve to scenes/text.
- Build motion primitives library (pure functions):
  - easing/spring/keyframe interpolation,
  - transform/layout evaluation,
  - transition evaluators,
  - camera evaluator.
- Build `.mv` -> internal render plan compiler (normalizes to frame-evaluable scene graph).
- Add reusable motion templates/components (hook, proof, resolve, caption, title-card) as data templates, not hardcoded demo films.
- Add complete `.mv` API reference + skill examples for AI authoring.

#### Acceptance
- A `.mv` program can describe a full film without touching renderer source code.
- The same `.mv` + same assets produce the same frame at time `t`.
- Validation catches broken timing, missing asset slots, and unreadable opening/weak ending.

### 6. `.mvn` Plan (Compiled Package Contract)

#### Purpose
The single deterministic package the studio previews and exports.

#### Contract (evolve existing MVN2)
- Keep: `MVN2`, versioned schema, checksum, program, acts, voice/sound cues, score, assets, ops, splines, audit.
- Extend (v1.1+ as needed):
  - `rendererPreset` remains `generic_scene_graph` (or explicit versioned render engine id).
  - resolved asset records (source URL/path, kind, hash/license metadata, fallback status).
  - motion/layer/transition data needed by renderer (not only act subtitles).
  - caption track and audio-track references.
  - export profile metadata (resolution/fps/quality presets available).
- Rule: `.mvn` is self-describing enough to preview/export deterministically.

#### Implementation work
- Extend `src/engine/mvn/schema.ts` for motion layers/assets/captions/render-plan fields (backward-compatible where safe).
- Update compiler (`compileMvn`) to compile `.mv` + resolved assets into `.mvn`.
- Keep/strengthen checksum over the full deterministic payload.
- Keep `serializeMvn` / `deserializeMvn` round-trip safe.
- Update auditor to check motion/asset/caption/export readiness (not only old scene checks).
- Add migration path for older MVN bundles (read old, recompile to current).

#### Acceptance
- `.mv` compiles to `.mvn` with stable checksum for same input.
- `.mvn` round-trips (serialize/deserialize) without losing motion/asset/cue data.
- Auditor reports pass/warn/fail with clear fixes.

### 7. Framework Integration Plan

#### Remotion (core film runtime + export)
- **Role:** playback and export backbone.
- **Integrate by:**
  - create a Moven Remotion composition that renders one frame from `.mvn` at given time;
  - use Remotion Player for studio preview/scrub (frame-accurate);
  - use Remotion render pipeline (server/headless) for export.
- **Deliverables:**
  - `MvnComposition` (frame renderer bridge),
  - preview player wrapper,
  - server render endpoint/job for MP4/WebM/audio outputs,
  - deterministic render settings (fps/resolution/quality) from export profile.
- **Rule:** Remotion reads compiled `.mvn`; it does not become the authoring source.

#### Motion (studio UI only)
- **Role:** UI motion polish.
- **Integrate by:** use Motion for studio shell interactions (panel open/close, stage transitions, button/drag feedback).
- **Rule:** no film-frame logic in Motion components.

#### Three.js (optional 3D layer)
- **Role:** 3D shot capability.
- **Integrate by:**
  - define `.mv` scene/layer kind for 3D;
  - add a Three.js renderer path for those layers only;
  - evaluate camera/light/material from deterministic scene data.
- **Rule:** 2D films do not require Three.js; 3D path is optional and frame-deterministic.

### 8. Implementation Work Packages (sequence)

#### WP1 — Contracts & schemas
- Define `.mvs` and `.mv` TypeScript types + JSON schemas.
- Extend `.mvn` schema for motion layers, resolved assets, captions, render metadata.
- Deliver: schema files + validators + fixtures.

#### WP2 — `.mvs` parser/normalizer
- Parse/validate/normalize `.mvs`.
- Map `.mvs` to scene plan beats.
- Deliver: parser + tests + golden examples.

#### WP3 — `.mv` motion primitives
- Implement deterministic easing/spring/keyframe/transform/transition/camera evaluators.
- Deliver: pure-function motion library + unit tests.

#### WP4 — `.mv` compiler to render plan
- Compile `.mv` into normalized internal render graph.
- Resolve scene/layer/cue/asset-slot references.
- Deliver: compiler + diagnostics.

#### WP5 — `.mvn` compiler integration
- Compile `.mv` (+ `.mvs` mapping metadata) into `.mvn`.
- Resolve/bind asset manifest entries and carry cues/captions.
- Deliver: updated `compileMvn`/serialize/deserialize/audit.

#### WP6 — Renderer upgrade (data-driven, real motion)
- Replace static generic drawing with render-plan evaluation (layers, transforms, text, transitions, camera, captions).
- Keep procedural fallback only for missing assets.
- Deliver: deterministic frame renderer.

#### WP7 — Remotion preview/export bridge
- Add Remotion composition/player wrapper.
- Add server/headless render path for exports.
- Deliver: preview parity harness + export job/endpoint.

#### WP9 — AI skill/API docs
- Write complete `.mvs`/`.mv` API reference and skill examples.
- Deliver: `Instruction/Skills/` (or docs) + fixtures AI can copy.

### 9. Data Contracts (implementation-facing)

- `MvsDocument` (`.mvs`) — script/meaning source.
- `MvProgram` (`.mv`) — motion/clip source.
- `MotionRenderPlan` — normalized internal frame-evaluable graph.
- `CompiledMvnFile` (`.mvn`) — packaged deterministic output.
- `RenderFrame(input: { bundle, timeSec, width, height }) -> frame` — pure renderer contract.
- `ExportJob(input: { bundle, format, quality, resolution, fps }) -> artifact`.

### 10. Quality Gates (Stage 1)

- Determinism: same input => same checksum; same bundle+time => same frame.
- No hardcoded demo story/scenes in renderer path.
- Frame 0 is readable/intentional.
- Ending holds cleanly (no abrupt cut).
- Scene timing valid (no broken/negative/overlapping-invalid ranges).
- Transitions/motion evaluate within scene bounds.
- Captions/subtitles stay readable (no meaning-breaking truncation).
- Missing assets degrade safely (visible fallback + audit warning), never crash.
- Preview render and export render use the same `.mvn` + same frame evaluator.

### 11. Acceptance Proof (Stage 1 done)

Stage 1 is complete when one real film can be:

1. written as `.mvs` (script/meaning),
2. programmed as `.mv` (motion/clips/transitions/cues),
3. compiled to `.mvn` (deterministic checksum),
4. previewed frame-accurately in studio,
5. re-opened and re-exported with identical motion/timing result.

Proof must include automated tests for schema validation, compile determinism, frame determinism, and export-job configuration.

### 12. Boundaries (to avoid slop/fragility)

- No hardcoded story presets in renderer.
- No fixed duration targets.
- No timeline/stateful animation as film truth.
- No network/file randomness during frame render.
- No “UI-only preview” path different from export path.

---

## Stage 2 — Assets & Editing Tools (Detailed)

### 1. Objective

Turn the connected 10k+ resources into real, film-ready material. Every scene picks real assets by meaning, customizes them, and composes them through `.mv` motion and the selected frameworks — so the final film is crafted, not AI slop.

This stage covers the full asset life cycle: **research/index → search/match → fetch/download → customize/edit → bind to `.mv` → compose in render/export**.

### 2. Asset Library (10k+ resources, 18 subcategories)

#### Coverage
- The full library covers **18 subcategories** across visual, audio, and design material (the existing connected Moven asset catalog).
- Every subcategory is indexed the same way, so search and composition work across the whole library, not a hand-picked subset.

#### Asset kinds (normalized)
| Kind | What it includes | Used in film as |
|---|---|---|
| `video` | footage, clips, motion backgrounds | scene background, cutaway, texture layer |
| `image` | photos, stills, frames, references | scene still, background, matte, poster frame |
| `overlay` | grain, light leaks, particles, frames, textures | blend/composite layer over scenes |
| `graphic` | vector/illustration/shape assets | graphic layer, motif, diagram support |
| `font` | type families/styles | titles, subtitles, captions, on-screen text |
| `lut` / `color` | color looks / grade presets | scene/film color treatment |
| `audio_music` | music tracks/beds | score/bed, mood and pacing support |
| `audio_sfx` | sound effects / hits / whooshes / ambience | transitions, emphasis, scene texture |
| `voice` | voice takes / narration assets (when provided) | narration bed / voice layer |
| `template` / `motion-preset` | reusable motion/scene templates (data) | `.mv` clip template starting point (never hardcoded demo render) |

> The 18 subcategories map into these normalized kinds so `.mv` and the renderer use one stable contract.

#### Asset record (index contract)
Every indexed asset gets a normalized record:

```text
AssetRecord
- id (stable)
- kind (normalized)
- subcategory (one of the 18)
- title / description
- source (provider/catalog/origin)
- url / localPath / downloadUrl
- previewUrl / thumbnailUrl?
- license (type, terms/url, attribution required?)
- tags[] (meaning, mood, subject, style, color, use-case)
- technical: { durationSec?, width?, height?, aspect?, fps?, format?, hasAlpha?, sampleRate?, channels? }
- checksum/hash? (when downloaded)
- status: indexed | fetched | ready | missing | rejected
```

### 3. End-to-End Asset Pipeline

#### Step A — Research & intent (before search)
- Read the approved `.mvs`/brief: subject, purpose, method, tone, audience, key facts, scene roles.
- For each scene, produce an **asset need** (not a file name):
  - what kind, mood, subject, color, motion energy, audio role, and must-not/include constraints.
- Output: `AssetPlan` per scene (`sceneId -> needed roles + search intents`).

#### Step B — Index
- Build/refresh a searchable index over the connected 10k+ catalog.
- Normalize provider fields into `AssetRecord`.
- Deduplicate, tag, and mark license/technical completeness.
- Keep index refreshable (incremental) and traceable (source/catalog version).

#### Step C — Search (meaning-first)
- Search by scene intent, not only keywords: kind + subcategory + tags + mood + subject + technical fit (aspect/duration/format).
- Rank by relevance, technical fitness, license safety, and visual/audio consistency with the film plan.
- Return top candidates per scene role with reasons.

#### Step D — Fetch & download
- Fetch metadata and preview first; download only selected/approved assets.
- Store downloaded assets in a managed local/cache path with checksum/hash.
- Record provenance (source URL, license, fetched time).
- Never hot-link at render time; render reads resolved local/bundled assets.

#### Step E — Customize / edit / alter
- Apply non-destructive edits (original kept; edits stored as an edit recipe/manifest).
- Produce a **derived asset** (new resolved file/manifest) for render/export.

#### Step F — Bind into `.mv`
- Bind chosen assets to `.mv` asset slots (`assetSlot -> resolved asset id/path`).
- Each slot includes fallback (alternate asset or safe procedural/placeholder treatment).
- Record the binding decision in the film report (why this asset was chosen).

#### Step G — Compose in motion/render
- `.mv` defines where/how the asset appears (layer, transform, crop, timing, transition, blend, audio level).
- Renderer/framework composes it deterministically at frame time.
- Same `.mvn` + same resolved assets = same frames/audio.

### 4. Asset Customization Tools (v1)

All edits are **non-destructive** and stored as data (edit recipe) that can be replayed.

| Tool | Applies to | Capability |
|---|---|---|
| Crop / reframe | video/image/overlay | crop box, focal point, safe-area-aware reframing |
| Trim / split | video/audio | in/out points, split, remove dead space |
| Fit / resize / position | video/image/overlay/graphic/text | contain/cover/fill, scale, position, rotate, anchor |
| Speed / timing | video/audio | speed up/slow down (within quality limits), hold/freeze frame |
| Color / grade | video/image/overlay | LUT/look apply, exposure/contrast/saturation/temperature/tint |
| Volume / audio | music/sfx/voice | gain, fade in/out, mute, trim, duck under voice |
| Text styling | font/text/caption | font, size, weight, spacing, color, alignment, line wrap, safe placement |
| Replace / swap | any | swap asset while keeping the same slot/timing/motion |
| Take/select | video/audio | choose best segment/take from a longer source |
| Mask / blend | visual layers | opacity, blend mode, simple mask/feather (v1) |

**Edit recipe (stored):**

```text
AssetEdit
- editId, assetId (source)
- derivedAssetId
- operations[] (type + params)
- output: { path/url, format, hash?, technical }
- createdAt
```

### 5. Wiring into `.mv`, `.mvn`, and Frameworks

#### `.mv` wiring
- `.mv` declares **asset slots** (what a scene needs) and **layer use** (how it moves/composites).
- Slots are resolved to real `AssetRecord`s before compile.
- Motion rules (timing/transition/camera/text) reference slots, not hardcoded files.

#### `.mvn` wiring
- Compiler packs resolved asset manifest + edit/derived asset references + cue timing into `.mvn`.
- `.mvn` stores integrity/check data so missing/changed assets are detected.
- Preview and export read the same packaged/resolved manifest.

#### Framework wiring
- **Remotion**: composes visual layers and audio in a frame-accurate, deterministic timeline; exports final media.
- **Three.js** (only for 3D scenes): renders 3D assets/layers from deterministic `.mv` scene data.
- **Motion**: UI only (asset browser/editor panels), never film truth.

#### Render/composition rule
- Scene composition order: background/media → graphic/text → overlays/effects → captions → audio mix.
- Transitions are applied as deterministic frame operations (cut/fade/wipe/morph/camera) defined by `.mv`.
- No render-time web search/download; all assets must be resolved first.

### 6. Safe Handling, Consistency, and Fallbacks

- **License/safety:** store license/attribution; block or warn on unclear license before final export.
- **Provenance:** keep source, fetch time, and original-vs-derived lineage.
- **Fallbacks:** every required slot has fallback (alternate asset or safe visual fallback) so render never breaks.
- **Consistency:** reuse selected palette/font/look/music direction across scenes; avoid random asset switching.
- **Performance:** prefer local/cached media, normalized formats, and known dimensions/duration.

### 7. Implementation Work Packages (sequence)

- **WP2-A Index foundation:** normalize 18-subcategory catalog into `AssetRecord` index + search API.
- **WP2-B Intent planner:** scene-to-asset-need planner from `.mvs`/brief.
- **WP2-C Search+rank:** meaning-first search/ranking with license/technical filters.
- **WP2-D Fetch/download:** preview/fetch/download, cache, checksum, provenance.
- **WP2-E Edit tools:** non-destructive edit recipes + derived asset outputs.
- **WP2-F `.mv`/`.mvn` binding:** asset slots, resolution, manifest packing, audit checks.
- **WP2-G Composition:** renderer consumes bound assets for real frame/audio composition.

### 8. Quality Gates (Stage 2)

- 10k+ indexed assets are searchable across all 18 subcategories.
- Scene asset picks are meaning-relevant (match scene intent/tone/role), not random.
- Downloaded assets are local/cached, checksummed, and license-tracked.
- Edits are non-destructive and replayable; derived assets are reproducible.
- `.mv` slot bindings resolve (or have explicit fallbacks) before render/export.
- Renderer uses bound assets (no hidden hardcoded demo media).
- Preview and export use the same resolved assets and edit recipes.

### 9. Acceptance Proof (Stage 2 done)

1. Pick a real brief and generate scene asset needs.
2. Search/indexed catalog returns relevant candidates across the 18 subcategories.
3. Download and customize selected assets (crop/trim/grade/volume/text as needed).
4. Bind assets into `.mv`, compile to `.mvn`.
5. Preview and export show the same real assets, timing, and edits.

Proof includes tests for index/search normalization, license/provenance recording, edit-recipe replay, and `.mvn` asset-manifest resolution.

## Stage 3 — Film Package, Preview & Export (Concise)

- **One `.mvn` package:** bundle everything into one film package — the film program, chosen assets, timing, voice/music cues, and an integrity check.
- **Preview the real package:** the studio window plays the `.mvn` package directly, so review shows the actual film, not a separate mock/demo.
- **Export by intended quality:** export the same `.mvn` to needed formats (for example MP4 video, M4A/MP3/WAV audio) at the chosen quality/resolution.
- **Preview matches export:** no surprise changes in timing, motion, sound, or look between what is reviewed and what is delivered.
- **Re-export anytime:** the same film can be exported again later in a different quality without rebuilding the creative work.
