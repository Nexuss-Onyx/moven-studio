# Plan.md — Moven Studio · Stage 1 v2 (Continuous Cinema & Pro Motion Engine)

> **Status:** Draft — **awaiting user approval before implementation.**
> **Scope:** Stage 1 v2 upgrade only. Replaces the completed Stage 1 v1 foundation plan so every remaining item drives one outcome: **real, continuous, pro-grade motion design (not animated slideshows).**

---

## 0. Honest Diagnosis — Why Stage 1 v1 Felt Like a Slideshow

Stage 1 v1 delivered a clean, deterministic pipeline (`.mvs` → `.mv` v1 → `.mvn` `MVN2` → Remotion Player + headless MP4 export, 41/41 passing tests). That **runtime spine stays**. However, the *output* looked like a neat animated slideshow because of **12 fundamental capability gaps** between v1 and real commercial motion design (like the *Nuzz — It takes two* reference film):

| # | Pro Motion Design (Reference Film) | Stage 1 v1 (Current) | Impact |
|---|---|---|---|
| 1 | **One continuous world:** objects persist across beats and morph into the next shot (cursor → dots → character → pill → dial → bars → clock → logo) | Discrete `scenes[]` boxes joined by wipes/fades | Biggest cause of "slideshow" feel |
| 2 | **Velocity continuity & anticipation:** exit velocity matches entry velocity; zero cuts on rest; C² splines, overshoot & settle, follow-through | Independent per-layer keyframes starting/stopping inside each scene | Moves feel stiff and disconnected |
| 3 | **Vector path language, morphing & trim paths:** organic bezier morphs, growing vine strokes, bending rulers, squircles | Basic Canvas primitives (`rect`, `circle`, `ellipse`, `line`, `arc`) | Cannot draw or morph expressive forms |
| 4 | **Articulated rigs & character/prop life:** hierarchical pivots, squash-and-stretch with volume conservation, blinking, arm gestures, 12 fps hand-drawn boil | Flat un-rigged shapes with single transform | Zero physical weight or personality |
| 5 | **Kinetic typography & live data:** per-char typing/deletion, collaborator cursor tags, rolling counters (`5→35→50`, `48:56→00:00`), masked reveals, waveform bars | Static headline + subtitle fade/slide + caption pill | Feels like presentation slides |
| 6 | **Multi-plane 2.5D camera & depth:** Z-planes, parallax, rack focus blur, foreground wipe objects, perpetual micro-drift | Flat 2D stage with simple pan/zoom | No spatial depth or cinema feel |
| 7 | **OkLab color science, lighting & compositor:** OkLab gradients, lamp light cones, rim light, cast shadows, selective bloom, blend modes, grain, vignette | Linear RGB fills + single radial glow | Flat vector look, muddy midpoints |
| 8 | **Deterministic physics & particles:** notification burst/deflect impulses, blossom emitters, spring-linked threads/ribbons | None | No environmental life or reaction |
| 9 | **Temporal motion blur & supersampling:** velocity-scaled directional blur / subframe accumulation during fast transitions | Single sharp sample per frame | Fast moves stutter instead of gliding |
| 10 | **Real audio-locked motion & muxed soundtrack:** synthesized marimba/pad/foley hits + voice timing envelopes drive keyframes AND mux into the MP4 | Silent MP4 export; cue structs unused in render | Video feels hollow/dead without sound |
| 11 | **Authoring DSL vs template skeleton:** bespoke shot choreography expressed concisely in code/data | Fixed `templates.ts` (`card + rule + eyebrow + headline + subtitle`) | Every film looks identical |
| 12 | **Anti-slideshow compiler enforcement:** automated gates reject static holds, rest cuts, and disconnected scenes | Only checks timing/frame-0/ending-hold | Slideshows pass with 93/100 score |

> **Core conclusion:** Stage 2 (external 10k+ media assets) and Stage 3 (export matrix/polish) will **not** fix this. The bottleneck is **Stage 1's motion language, compositor, audio-sync core, and authoring paradigm**.

---

## 1. North Star & Architectural Shift

### From "Slide Deck of Scenes" → "One Continuous Living World"

- **`.mvs`** (unchanged contract, minor timing-anchor extensions) owns **meaning, narrative, voice lines, emphasis, and dramatic beats**.
- **`.mv` v2 (`MV2`)** becomes a **true deterministic Frame & Motion Programming Language** — capable of describing persistent cross-scene actors, SVG path morphs, articulated rigs, kinetic typography, counters, cursors, multi-plane cameras, lighting, particles, physics impulses, and beat-locked audio hits.
  - **Declarative JSON** (validated, diffable, AI-writable, zero arbitrary runtime code).
  - **Fluent TypeScript Authoring DSL** (`src/engine/mv/dsl.ts`) compiling directly to pure `MV2` JSON so both engineers and AI agents can choreograph complex cinema shots cleanly with full type safety.
- **Selected Motion Frameworks** provide proven rendering, playback, audio muxing, and path math under Moven's pure-frame contract `frame(t) = f(bundle, t)`.
- **`.mvn` v2.2 (`MVN2`)** compiles `MV2` into one self-contained deterministic package containing **baked C² splines, normalized morph topologies, particle/physics pre-bakes, synthesized 48 kHz audio/foley stems & envelope tables, and strict motion-quality audit results**.
- **Remotion** plays and exports the **exact same `.mvn`**, including **real synced audio muxing** into MP4/WebM.

### Non-Negotiable Anti-Slideshow Law (Enforced in Compiler & Auditor)
Directly operationalizing `Instruction/07-Clips-and-Motion.md`:
1. **No dead holds:** No frame window `> 1.2 s` may have near-zero visual delta (except deliberate silent ending hold micro-drift).
2. **No cuts on rest:** Beat boundaries must carry velocity, a foreground wipe, or a shared-element transform.
3. **No generic slide templates as primary visuals:** `templates.ts` card layout is retired as the default film builder.
4. **Shared-element continuity:** At least 1 persistent actor or camera/light thread must bridge adjacent narrative beats when continuity is intended.
5. **OkLab/OkLCH interpolation everywhere:** No muddy sRGB gradient midpoints.
6. **Pre-rolled Frame 0:** Frame 0 is iconic and fully legible (never blank or half-faded).
7. **Preview == Export:** Identical visual frames **and** synced audio track between Studio Player and headless MP4/WebM export.
8. **Zero runtime randomness, zero network during frame eval, zero hardcoded demo story branches in the renderer.**

---

## 2. The 14 Pro Motion Design Disciplines (Complete Upgrade Map)

Every capability required to rival senior motion designers, commercial product-ad directors, video editors, and documentary creators:

### 2.1 Continuous World & Shared-Element Actors
- Replace isolated `scene.layers[]` ownership with a **film-wide `world.actors[]` graph** scoped by `[enterSec, exitSec]` plus optional `parentId` hierarchy.
- Introduce **`matchLinks[]`**: declare that Actor A's geometry/color/position/transform seamlessly morphs or hands off velocity into Actor B across a beat boundary (e.g., typing cursor → dots → mascot eyes → pause pill → full-screen wipe → countdown dial → logo bars).
- Support **reparenting over time** (deterministic world-space continuity when a prop attaches to or detaches from a hand/camera).

### 2.2 Motion Physics, Velocity Continuity & C² Splines
- Upgrade `primitives/` with:
  - **C² Natural & Hermite Splines** (with explicit entry/exit tangent velocities so act N exit velocity === act N+1 entry velocity).
  - **Anticipation / Launch / Overshoot / Settle** compound curve builder.
  - **Follow-through / Lag / Secondary Spring Solver** (analytical closed-form + deterministic fixed-dt pre-baked spring chains for dangling arms, ribbons, camera shake, UI pop).
  - **Volume-preserving Squash & Stretch** (`scaleX * scaleY = 1` automatically derived from acceleration/impact impulses).
  - **12 fps Hand-Drawn Boil** (`quantizeTime(t, 12)` + seeded path vertex displacement for organic warmth).
  - **Perpetual Perceptual Drift** (multi-octave deterministic simplex/sinusoidal micro-motion so held frames breathe).

### 2.3 Vector Path Engine, Morphing & Trim Paths
- Full SVG path command representation (`M/L/H/V/C/S/Q/T/A/Z`) normalized to canonical cubic Beziers.
- **Topology-aware path morphing** (`flubber` or deterministic resampled cubic Bezier matcher): smoothly morph *any* closed shape into *any* other closed shape (e.g., rounded pill ↔ circle ↔ speech bubble ↔ leaf ↔ letterform glyph ↔ logo mark).
- **Trim Paths** (`trimStart`, `trimEnd`, `trimOffset` in `[0..1]`): animate stems, vines, clock arcs, diagrams, route lines, and signature strokes growing/retracting organically.
- **Superellipse / Squircle Generator** (smooth G² curvature replacing harsh `border-radius` rectangles).
- **Parametric Shapes:** dynamic tick rulers, radial dials, waveforms/equalizers, multi-point ribbons, rounded stars, callout brackets, architectural grids.

### 2.4 Articulated Rigging & Living Characters/Props
- Hierarchical **Bone / Pivot Transform Tree** (`root -> torso -> leftArm/rightArm -> prop`, `head -> eyes/brows/mouth`).
- Declarative **Expression & State Blend Table** (e.g., `neutral`, `focused`, `startled`, `happy`, `sleepy`, `waving`) driven deterministically by time/beat markers.
- **Automatic Blink & Breathing Tracks** (seeded periodic blink envelopes + subtle chest/torso inhale-exhale).
- **Simple 2-bone analytical IK** for arms/pointers reaching toward props (pen writing on page, hand swatting notification bubble, character leaping onto moving waveform bars).
- **Reusable Motion Rig Components** (generic parametric geometric mascots/icons/UI controls — never hardcoded to one brand story).

### 2.5 Kinetic Typography, Cursors & Live Data Choreography
- **Text Reveal Modes:** `typewriter` (with per-char speed variation, punctuation pauses, natural backspace/delete edits!), `word_mask_slide`, `char_stagger_spring`, `baseline_rise`, `tracking_contract`, `blur_sharpen`, `wave_bounce`.
- **Live Collaborator Cursor Actor:** blinking caret, named floating pill tag (`Maya`, etc.), glide-to-position spring path, click ripple ring (`120 ms`).
- **Live Numeric Counter & Clock Actor:** continuous interpolation with `tabular-nums`, integer/decimal/mm:ss/percentage formatting, odometer digit roll, and synced tick audio cue hooks.
- **Audio-Reactive Waveform / Equalizer Actor:** bar/dot/path arrays driven deterministically by real baked audio amplitude/frequency envelopes (or rhythmic procedural pattern when silent).
- **Text-to-Shape Morph Hook:** convert short hero words/glyph paths into morphable vector outlines for logo lockups.

### 2.6 Multi-Plane 2.5D Camera, Parallax & Depth of Field
- Promote camera from flat 2D transform to **2.5D Perspective Rig**:
  - Camera `{ x, y, z, zoom, rollDeg, fov, focusDepth, aperture, shakeAmp }`.
  - Every actor has **`zDepth`** (e.g., `-500` distant sky/moon, `-200` city skyline, `-60` window frame, `0` subject desk, `+120` foreground leaves/wipe card).
  - Automatic perspective projection & parallax velocity ratio per depth plane.
  - **Rack Focus (Depth of Field):** blur amount derived cleanly from `|actor.zDepth - camera.focusDepth| * camera.aperture`.
  - **Motivated Foreground Wipe Support:** foreground elements cross the lens to wipe cleanly into the next shot.

### 2.7 Color Science (OkLab/OkLCH), Lighting & Material Compositor
- Wire existing `src/engine/math/color.ts` + enforce **OkLab / OkLCH** color interpolation for all keyframes, gradients, and time-of-day transitions (dusk → night → violet/gold sunrise).
- **Dynamic Lighting Layer Kind (`light`):**
  - Volumetric radial/conic lamp cones with soft falloff.
  - Rim-light / inner-glow highlights anchored to light source coordinates.
  - Directional cast shadows derived from light angle + actor elevation.
- **Compositor Effects Stack per Actor & Global Post-Pass:**
  - `opacity`, Canvas2D `globalCompositeOperation` blend modes (`screen`, `multiply`, `overlay`, `lighter`, `color-dodge`).
  - Clipping masks & alpha/luma mattes (nested mask actor reveals child cleanly).
  - Selective Gaussian glow / bloom pass (thresholded offscreen buffer, never uniform mud).
  - Tactile film grain (seeded per-frame noise), subtle vignette, micro chromatic aberration on peak impact beats.
  - Color grade / LUT matrix hook (`exposure`, `contrast`, `saturation`, `temperature`, `tint`, `lift/gamma/gain`).

### 2.8 Deterministic Particle, Burst & Physics Systems
- **Pre-baked Seeded Particle Emitters (`particles` actor):**
  - Burst (notification bubbles, confetti sparks, droplets, dust motes), radial bloom (glowing flowers opening sequentially along vine points!), stream/drift (night sky stars, drifting pollen).
  - Full deterministic simulation baked at compile time (`fixed dt = 1/120 s`) so seeking to frame 842 in O(log n) returns the exact same positions without sequential playback!
- **Impulse & Deflection Zones:** declarative radial repulsors/attractors (e.g., hand swat knocks floating notification bubbles off-screen with angular velocity + bounce + scale decay).
- **Spring Connector / Thread / Ribbon Actor:** smooth catenary or sinusoidal glowing tether connecting two live moving actor anchor points (e.g., glowing bridge between two apartment windows!).

### 2.9 Semantic Velocity-Continuous Transitions
- Upgrade transitions from preset crossfades to **semantic, physics-driven shot bridges**:
  - `match_morph` (actor A silhouette/position/color morphs into actor B)
  - `object_wipe` (a real foreground actor or expanding pill/card fills frame and becomes the next world background)
  - `camera_whip` (exponential velocity whip-pan with directional motion blur)
  - `iris_portal` (zoom straight through a clock/window/ring into the interior world)
  - `luminance_bloom` (pre-existing light source expands to carry the emotional turn)
  - `dark_snap` (deliberate tonal drop for high-stakes pivot — e.g., `11:58 PM`)
  - `match_cut_velocity` (hard cut matching subject screen axis + camera velocity vector)

### 2.10 Temporal Motion Blur & Supersampling
- **Deterministic Subframe Motion Blur** (`motionBlur: { enabled, shutterAngle: 180, samples: 4..8 }`): automatically kicks in only when actor/camera velocity exceeds a configurable threshold, blending offscreen subframe renders weighted deterministically (zero blur cost on calm holds; buttery cinema streaks on whips, pops, leaps, and wipes!).
- **Adaptive Supersampling / DPR:** crisp vector edges and shimmering-free slow zooms at export (`1×` normal preview, `1.5–2×` export quality tiers).

### 2.11 Audio-Driven Motion, Procedural Foley & Real Export Muxing
- **Compile-time Offline Audio Renderer (`src/engine/audio/offlineRender.ts`):**
  - Renders `MovenScoreBuilder` notes (marimba, vibes, glock, ep, pluck, pad, bass, drums) + procedural foley (`type_click`, `cursor_slide`, `pill_pop`, `tick_scroll`, `wipe_whoosh`, `bubble_pop`, `bubble_deflect`, `chime_bloom`, `synapse_link`, `streak_step`, `midnight_pulse`, `sunrise_swell`, `brand_resolve`) deterministically in pure Node/TS into a **real 48 kHz stereo PCM WAV**!
  - Computes **frame-indexed amplitude & multi-band RMS envelope arrays** baked directly into `.mvn` so equalizer/waveform/pulse actors react **precisely to the real sound**!
- **Real Audio Muxing in Remotion:**
  - Mount `<Audio src={...} />` inside `MvnComposition.tsx` (preview & headless export share the **exact same audio track**!).
  - Verify exported MP4 contains **both** `h264` video **and** `aac` stereo audio streams via `ffprobe`!
- **Voiceover Alignment Contract:** accept optional real spoken `wordTimings[]` / `movementTimings[]` (from Stage 6 TTS or user audio) so kinetic type, camera punches, and cuts lock directly to spoken syllables and intentional silences.

### 2.12 Video Editing & Documentary Grammar (Editors + Doc Creators)
- **J-Cuts & L-Cuts:** independent audio lead/trail offsets relative to visual beat boundaries.
- **Focal-Point Ken Burns & Drift:** deterministic smooth pan/zoom locked onto a subject focal point `(fx, fy)` for stills and archival plates.
- **Split-Screen & Picture-in-Picture Grid Layout Actor:** dynamic animated divider reveals, multi-window comparisons, bento callouts.
- **Tracked Callouts & Lower-Thirds:** editorial annotations with leader lines drawing via trim-path onto moving subject coordinates.
- **Chapters & Pacing Rhythm:** automatic cut-density curve balancing (intimate close-ups vs expansive pull-backs) directly honoring `Instruction/07-Clips-and-Motion.md`.

### 2.13 Parametric Illustrated World Modules (Zero Hardcoded Demo Stories)
- Reusable, **data-parameterized** layered scene builders that compose real depth-rich environments without baking a single demo story into the renderer:
  - `sky_dome` (OkLab time-of-day gradient, drifting clouds, sun/moon arc, seeded twinkling stars)
  - `parallax_skyline` (procedural multi-layer city blocks with lit/blinking windows and optional silhouette slot anchors)
  - `room_frame` (desk, window aperture framing external `sky_dome`, shelf props, dynamic lamp cone, potted plant with trim-path stem growth)
  - `botanical_growth` (recursive deterministic Bezier vine + leaf + glowing blossom emitter along any spline path!)
  - `ui_window` / `focus_pill` / `dial_gauge` / `timeline_ruler` (crisp modern product-ad motion primitives)

### 2.14 Dual Authoring Layer — Replacing Slideshow `templates.ts`
- **Fluent TypeScript Motion DSL (`src/engine/mv/dsl.ts`):** lets an AI agent or designer write expressive, concise, composable continuous films like:
  ```ts
  export const film = createMvFilm({ id: '...', fps: 30, aspect: '16:9' })
    .palette(PALETTES.optimistic_daylight)
    .score({ bpm: 108, bed: 'marimba_warm' })
    .actor('headline', typeActor('I\'ll start tomorrow')
      .edits([{ at: 0.9, replace: 'in 5 min', ... }, { at: 2.1, replace: 'tomorrow' }])
      .cursor({ tag: 'Collaborator', color: 'amber' }))
    .matchMorph('headline.caret', 'mascot.eyes', { at: 4.2, duration: 0.45, curve: 'spring_crisp' })
    .actor('mascot', rigActor('squircle_duo')
      .morphFrom('pill')
      .expression(7.0, 'focused')
      .cameraPush({ from: 1.0, to: 2.1, ease: 'cine_in_out' }))
    .particles('notifs', burstEmitter({ origin: 'phone', count: 14, deflectAt: 11.4, hand: 'mascot.rightArm' }))
    .compile();
  ```
- **Beat-Graph Choreographer (`src/engine/mv/choreograph.ts`):** replaces `fromMvs.ts`'s fixed slideshow `templates.ts`! Even for automatic `.mvs → .mv` generation, it builds a **continuous multi-plane film with at least 1 shared-element thread, kinetic masked/typed typography, camera Z-parallax, dynamic lighting shifts, procedural audio score/foley hits, and zero duplicate slide cards**.
- **AI Motion Authoring Spec (`Instruction/SKILLS_MV2.md`):** teaches agents how to choreograph continuous shots, match-morphs, camera arcs, rigs, and foley hits using the DSL & JSON schema.

---

## 3. Framework & Library Stack (Modern, Proven, Deterministic)

| Layer | Library / Tech | Role | Determinism / Boundary |
|---|---|---|---|
| **Film Runtime & Export** | **Remotion 4.x** (`remotion`, `@remotion/player`, `@remotion/renderer`, `@remotion/bundler`) | Frame-exact timeline, Player scrub, `<Audio>` + FFmpeg mux, headless H.264/WebM export | Single source of truth for preview AND export |
| **Vector Path Morphing** | **`flubber`** + **`svg-path-properties`** (pure JS, zero DOM) | Smooth topology-independent SVG path morphing, arc-length sampling, trim paths, motion-along-path | Pure functions of `t ∈ [0..1]`; deterministic |
| **2D Compositor & Post-FX** | **Hybrid Canvas 2D + OffscreenCanvas / SVG Layers** | Crisp vector curves, OkLab gradients, masks/mattes, blend modes, lamp cones, selective bloom, grain, temporal motion blur | Same pure evaluator runs in browser Player & headless Chromium |
| **Audio Synthesis & Mux** | **Pure TS Offline PCM Synthesizer** (extending `MovenScoreBuilder` + `soundDesign.ts`) + **FFmpeg** (via Remotion) | Generates real 48 kHz WAV score/foley stems + baked RMS/beat envelope tables; muxes AAC audio into MP4 | Deterministic seeded synthesis; zero runtime network |
| **Studio UI Chrome** | **Motion (`motion.dev`)** | Studio panels, drawers, timeline UI micro-interactions | **UI only** — never film frame truth |
| **Optional 3D Layer (Deferred)** | **Three.js / `@remotion/three`** | Future glTF/3D camera scenes only when explicitly needed | Deferred; 2.5D multi-plane covers product ads & docs |

---

## 4. `.mv` v2 (`MV2`) Schema Blueprint

```ts
MvProgramV2 {
  mv: 'MV2';
  version: '2.0.0';
  meta: { id, title, subtitle, author?, seed, aspect, fps, resolution, stage, mvsRef? };
  color: { space: 'oklab' | 'oklch'; palette: Record<string, string>; grade?: ColorGradeSpec };
  post: { grainAmount, vignette, bloom?: { threshold, strength, radius }, motionBlur?: { enabled, shutterAngle, samples } };
  camera: CameraTrack25D; // continuous film-wide C² spline track: x,y,z,zoom,roll,fov,focusDepth,aperture,shake
  beats: MvBeatMarker[];  // semantic markers linked to .mvs sceneIds (NOT opaque slide boxes!)
  actors: MvActor[];      // persistent world entities: [enterSec, exitSec], parentId?, pivot, zDepth, blend, maskId?, payload, motion[], morphs[], secondary[]
  matchLinks: MvMatchLink[]; // explicit cross-beat morphs & velocity handoffs
  emitters: MvParticleEmitter[]; // deterministic fixed-dt particle/burst/blossom systems
  audio: {
    bpm, t0,
    scoreEvents: ScoreNoteEvent[],
    foleyHits: FoleyHitEvent[],
    voiceTrack?: { ref, wordTimings?: WordTiming[] },
    ducking?: { db, attackSec, releaseSec },
  };
  exports: { format, quality, resolution, fps, includeAudio: true, sampleRate: 48000 };
}
```

**Backward compatibility:** `MV1` files continue to parse/validate and auto-migrate via `upgradeMv1ToMv2()` into continuous `MV2` actors — zero broken tests, zero dead files.

---

## 5. Deep Repo Integration Plan (Keep vs Upgrade vs Retire)

### Keep & Reuse Directly
- `src/engine/mvs/*` (script contract, parser, normalizer, serializer, golden fixtures)
- `src/engine/mvn/hash.ts` (leaf deterministic FNV-1a checksum helper)
- `src/engine/math/{affine,color,curves,spatial,spring}.ts` (OkLab/OkLCH, C² splines, analytical springs, spatial index)
- `src/engine/audio/{score,soundDesign}.ts` (`MovenScoreBuilder`, patch/drum/foley definitions)
- `server/render/router.ts` & Remotion headless browser setup
- `Instruction/SKILLS_MVS.md` & `Instruction/TOOLS.md`

### Upgrade Cleanly
- `src/engine/mv/` → **`.mv` v2 (`MV2`) schema, fluent DSL, continuous compiler (`compileMv2.ts`), path/morph/rig/kinetic/physics primitives, beat-graph choreographer**
- `src/engine/mvn/` → **`MVN2.2` schema extension** (baked actor splines, particle caches, audio WAV ref + envelope tables, anti-slideshow audit metrics)
- `src/engine/render/` → **Hybrid 2.5D Compositor (`compositor.ts`), vector morph/trim renderer, articulated rig renderer, kinetic typography/cursor/counter renderer, OkLab lighting & bloom post-pass, temporal motion blur**
- `src/engine/audio/` → **Offline 48 kHz PCM renderer (`offlineRender.ts`) + envelope extractor (`envelope.ts`)**
- `src/remotion/` → **Multi-track `<Audio>` + canvas/SVG parity, studio `<MvnPlayer>` with beat markers, live audio waveform bar, velocity curve toggle, and play/scrub audio sync**
- `server/render/exportService.ts` → **Real audio+video MP4/WebM export muxing + automated preview-vs-export frame hash verification**
- `src/components/workspace/Stage1Workbench.tsx` → **Upgraded Stage 1 v2 workbench** (continuous actor track strip, audio waveform, motion-quality audit gates, `.mv` v2 DSL/JSON live inspector)

### Retire as Default Film Generator
- `src/engine/mv/templates.ts` slideshow card layout (`SLOT + rule + eyebrow + headline + subtitle`) — replaced by `src/engine/mv/choreograph.ts` + parametric environment/rig/kinetic builders.

---

## 6. Work Packages (Execution Sequence)

| WP | Focus | Key Files | Automated Verification |
|---|---|---|---|
| **WP-V2-0** | Dependencies (`flubber`, `svg-path-properties`, `@types/*` if needed) + baseline lock | `package.json` | Install + clean build |
| **WP-V2-1** | `.mv` v2 (`MV2`) schema, parser, validator, serializer, `MV1 → MV2` migration | `src/engine/mv/v2/{schema,parser,serialize,migrate}.ts` | Unit tests: schema, cross-beat refs, determinism scan, migration |
| **WP-V2-2** | Pro Physics & Math Upgrade (C² velocity-matched splines, anticipation/overshoot/settle, volume-preserving squash-stretch, 2-bone IK, 12 fps boil, 2.5D perspective camera, OkLab ramp helpers) | `src/engine/mv/primitives/{splines,physics,ik,boil,camera25d,colorOklab}.ts` | Pure math unit tests (velocity continuity, volume conservation, deterministic repeatability) |
| **WP-V2-3** | Vector Path, Morphing, Trim-Path & Squircle Engine | `src/engine/mv/vector/{paths,morph,trim,squircle,parametric}.ts` | Unit tests: morph endpoints exact, trim bounds `[0..1]`, zero NaN |
| **WP-V2-4** | Kinetic Typography, Live Cursor, Counter, Waveform & Rig Engine | `src/engine/mv/actors/{kineticText,cursor,counter,waveform,rig}.ts` | Unit tests: typing/deletion timeline, tabular counter formatting, blink/expression blend |
| **WP-V2-5** | Deterministic Particle / Burst / Deflect / Botanical / Connector Engine (fixed-dt pre-baked) | `src/engine/mv/physics/{particles,deflect,botanical,ribbon}.ts` | Unit tests: seek-order invariance (frame 500 evaluated cold === evaluated sequentially) |
| **WP-V2-6** | Offline 48 kHz PCM Audio/Foley Renderer & Frame Envelope Extractor | `src/engine/audio/{offlineRender,envelope,foleySynth}.ts` | Unit tests: valid RIFF/WAV header, deterministic SHA-256 PCM bytes, RMS envelope alignment |
| **WP-V2-7** | Continuous `MV2` Render Plan Compiler + `MVN2.2` Upgrade + Anti-Slideshow Auditor | `src/engine/mv/v2/compileMv2.ts`, `src/engine/mvn/{schema,compiler,auditor}.ts` | Compiler rejects static holds >1.2s, rest cuts, missing match-links; double-compile checksum exact |
| **WP-V2-8** | Hybrid 2.5D Compositor, Lighting, Masks, Bloom, Grain, Grade & Temporal Motion Blur | `src/engine/render/{compositor,drawActors,drawWorld,postFx,motionBlur}.ts` | Mock/real pixel hash determinism tests, OkLab gradient check, safe fallbacks |
| **WP-V2-9** | Fluent Authoring DSL + Parametric World Modules + Continuous Beat-Graph Choreographer (retiring slideshow `templates.ts`) | `src/engine/mv/dsl.ts`, `src/engine/mv/worlds/*.ts`, `src/engine/mv/choreograph.ts` | Compiles all 4 `.mvs` fixtures into non-slideshow continuous `MV2` films passing ALL anti-slideshow audit gates |
| **WP-V2-10** | Remotion Audio+Video Bridge, Studio Workbench Upgrade & AI Authoring Specs (`SKILLS_MV2.md`, DSL fixtures) | `src/remotion/*`, `server/render/exportService.ts`, `Stage1Workbench.tsx`, `Instruction/SKILLS_MV2.md` | Live audio+video export verified via `ffprobe` (`h264` + `aac`); browser verification passes with 0 errors |

---

## 7. Quantitative Anti-Slideshow Audit Gates (Compiled Into `.mvn`)

Every `MV2` film is **automatically scored and blocked on fail**:

| Gate | Threshold | Why It Kills Slideshows |
|---|---|---|
| `frame0-iconic` | Intentional pre-rolled foreground actor visible at `t=0` | Thumbnail is a living poster |
| `zero-dead-hold` | Max static visual-delta window `≤ 1.2 s` (excl. closing hold drift) | Guarantees alive, breathing frames |
| `velocity-continuity` | Camera/actor velocity pop at non-whip cuts below threshold | Eliminates stop-start slide cuts |
| `shared-element-bridge` | `≥ 1` persistent actor or `matchLink` across narrative transitions (for continuous style) | Forces morphing continuity |
| `vector-craft-ratio` | Film uses dynamic paths/rigs/kinetic reveals/parallax (not bare text cards) | Rejects template decks |
| `depth-plane-check` | `≥ 2` distinct `zDepth` planes in spatial beats | Real 2.5D parallax & space |
| `audio-sync-present` | Non-silent synthesized or supplied audio track + ≥1 hit/beat lock | Kills silent hollow exports |
| `caption-readability` | Wrap-safe, high OkLab contrast, zero meaning-breaking truncation | Phone-ready legibility |
| `closing-hold` | Final lockup settles & holds `≥ 3.0 s` with subtle micro-drift | Earned finish |
| `preview-export-parity` | Frame hashes at `start/25%/50%/75%/end` + audio duration match identically | Zero surprise exports |

---

## 8. Flagship Acceptance Proof (Stage 1 v2 Exit — Real Cinema, Zero Slideshow!)

Before Stage 1 v2 is declared complete, **two genuinely distinct, full continuous films** must be authored purely through `.mvs` + `.mv` v2 DSL (ZERO renderer story branches!), compiled to `.mvn`, previewed in Studio, and headlessly exported via Remotion with **synced H.264 video + 48 kHz AAC audio**:

1. **Proof A — Flagship Product Motion Ad (`archive/stage1-v2-proof/product-ad/`):**
   Demonstrates *every* Nuzz-caliber craft element in one seamless ~35–45 s continuous film (original concept, not copied text/brand):
   - Typewriter + backspace edits + live collaborator cursor tag
   - Cursor morphing into twin glowing dots → articulated geometric duo mascot
   - Expanding focus pill → full-screen wipe → rolling minute ruler (`5 → 35 → 50`) bending into radial countdown dial
   - Iris zoom into a layered dusk-to-night illustrated room (lamp cone lighting, window sky dome, trim-path growing botanical vine & glowing blossom particles, sleeping silhouette/prop)
   - Physics burst of floating glowing distraction bubbles deflected by articulated arm swipe (squash & stretch + motion blur!)
   - Camera pull-back to parallax multi-window night skyline + glowing spring tether bridge across windows
   - Twin bars morphing into live **audio-synced equalizer waveform** (`1 → 3 → 8 → 30`)
   - Dark reversal snap (`11:58 PM`) → dramatic entrance slam → sunrise bloom climax with leaping mascot
   - Morph directly into crisp brand wordmark lockup with settle bounce & **real synthesized marimba/pad/foley soundtrack muxed into MP4**.
2. **Proof B — Editorial / Documentary Continuity Film (`archive/stage1-v2-proof/documentary/`):**
   Proves the engine is **100% general-purpose** (not hardcoded to Proof A): OkLab dusk/dawn palette shifts, focal-point parallax framing, animated trim-path diagram/annotation callouts, crisp editorial kinetic typography, atmospheric grain, gentle ambient pad/chime score, and smooth match-cuts.

**Required Proof Artifacts for each:**
- `film.mvs`, `film.mv` (DSL source + serialized `MV2`), `film.mvn` (`MVN2.2`), `score.wav`, `film-export.mp4` (`ffprobe` verified: `h264` + `aac`, duration, fps, resolution)
- `contact-sheet.png` (frames sampled every ~1.0 s showing undeniable continuous visual evolution — zero slide repetition!)
- `proof-report.json` (double-compile checksum match, round-trip match, cold-vs-sequential seek hash match, all 10 anti-slideshow audit gates **passing**)

---

## 9. Explicit Boundaries (Deferred to Stages 2–3)

- **Stage 2:** 10k+ external asset catalog indexing, search, download, caching, non-destructive video/image editing tools, and slot binding.
- **Stage 3:** Full cloud export matrix, batch delivery packaging, team review/commenting rooms, and multi-variant polish.
- **Optional Three.js / glTF 3D layer:** Deferred unless an explicit 3D scene requirement is approved later.

---

## 10. Approval Gate

**Awaiting your explicit approval of this `Plan.md` and `TODO.md` before modifying any engine, renderer, audio, or studio source files.**
