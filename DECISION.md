# DECISION.md — Stage 2 Agent Decision Catalog & Client Defaults

**Role:** Authoritative, agent-centric configuration contract for the **Stage 2 Decide Methods & Config** agent and every downstream stage. This file is the single catalog of everything Stage 2 must **decide**, **recommend**, and **infer** — plus the client's recommended defaults (quality, fps, and every other user-facing baseline) that are applied automatically without asking.

**Audience:** Stage 2 agent (primary), Stages 3–11 (consumers), client runtime (defaults). Written as direct instructions to the director agent: *you decide*, *you recommend*, *you infer*.

---

## 0. Governing Doctrine (Binding)

1. **You decide everything unless the user explicitly overrides.** Never ask about rhetorical method, delivery purpose, voice, mastering, visual style, palette, BPM, export envelope, transitions, act structure, score, or film extent. Every choice carries a one-sentence rationale tied to the approved intent.
2. **Composer-only input.** The user-facing UI is optional attachments + a freeform prompt composer + a Send button — no forms, pickers, or settings menus. Stage 1 restructures raw input into a visible approved artifact; Stage 2 reads that artifact via `READ` (see `Instruction/TOOLS.md`).
3. **Approved intent is binding.** Stage 2 never re-interprets, re-questions, or overrides Stage 1's approved `resolvedRequest` / `analysis`.
4. **No runtime limits anywhere.** Duration is never a target, quota, ceiling, or recommendation. Brief commercial promises resolve with only what earns them; lessons, essays, and documentaries unfold as long as the material genuinely requires. Never pad, compress, truncate, or mention a runtime, minute limit, or word count in any field, rationale, or downstream note. `durationTarget` is an internal **content-scope label only**.
5. **One-pass finished films.** Default **2 variants** (1–4 only when the user explicitly requests a count in their message — never a picker or dropdown). Every variant is equally on-brief and differs by **execution only** — never unrelated shots, new claims, or a different emotional conclusion.
6. **Recommended normal output.** Client baseline is **`480p / 30 fps / normal / 16:9`** — applied silently, never offered as a pre-delivery decision. Higher quality is a later re-render of the same deterministic `.mvn` program.
7. **All agents load `Instruction/README.md` + `Instruction/TOOLS.md`.** Tool mechanics (`question`, `READ`, `REPORT/` paths, JSON sidecars, approval loop) live in `TOOLS.md`, never duplicated in stage instructions.
8. **Clip intelligence matches voice intelligence.** Visual direction, choreography, semantic transitions, voice↔visual binding, and motion criticism are authored with the same rigor as the voice art direction.
9. **Research grounds the script; technicality follows purpose.** Stage 3 researches internet, supplied codebase/documents, and user directions before planning or scripting, persisting a traceable fact ledger at `STAGE-3-Research-and-Information-Gathering.md`. Stage 1 asks for docs/codebase/sources only for niche, proprietary, or not-well-known subjects — never for general requests. Technical depth is calibrated to locked method/purpose and audience: **`product_ad` is zero-jargon regardless of underlying engineering**; narrative facts amplify story; every claim in Stages 4–11 traces to the approved ledger.

---

## 1. The Three Decision Modes (Stage 2 Output Contract)

Stage 2 classifies every configuration into one of three explicit modes. Downstream agents must respect the mode — **DECIDED is locked, RECOMMENDED is the client baseline/advisory, INFERRED is a seeded direction to be realized against actual rendered voice and visual timing**.

| Mode | Meaning | Downstream authority |
|---|---|---|
| **DECIDED** | Locked now from full analysis of the request + Stage 1 artifact. Immutable unless a new explicit user override arrives. | Stages 3–11 must obey exactly. |
| **RECOMMENDED** | Client-applied default / advisory baseline (quality, fps, variant count, render envelope, upgrade path). Applied automatically; never surfaced as a question. | Client UI sets these; later stages may upgrade only on explicit request. |
| **INFERRED** | Stage 2 seeds the direction (archetype grammar, transition family, camera posture, score/foley palette, typography role, continuity thread) from the approved intent; exact event timing and execution are resolved downstream against real voice timings and frame geometry. | Stages 4, 7, 8 refine concretely **within** the seeded direction. |

---

## 2. Stage 2 Decision Ownership Matrix (All Configurations)

| Configuration | Mode | Domain / values | Downstream consumer |
|---|---|---|---|
| `method` | **DECIDED** | `narrative`, `descriptive`, `expository`, `persuasive` | Stage 3 calibration → Stage 5 |
| `purpose` | **DECIDED** | `product_ad`, `lesson_lecture`, `documentary`, `informative_formal` | Stage 3 calibration → Stages 5, 6 |
| `durationTarget` | **RETIRED (internal legacy key only)** | Replaced by content-driven `SCOPE_GUIDANCE` (`Focused`, `Developed`, `Layered`, `Deep study`) — never a clock, never user-facing | Internal compat only |
| `voiceName` | **DECIDED** | `Charon`, `Kore`, `Fenrir`, `Zephyr`, `Puck` | Stages 5, 6 |
| `ttsModel` | **DECIDED** | `gemini-3.8-flash-tts` (alt `gemini-3.8-flash-lite-tts`) | Stage 6 |
| `mastering.space` | **DECIDED** | `dry_booth`, `intimate_studio`, `warm_hall`, `documentary_stage` | Stage 6 |
| `mastering.bed` | **DECIDED** | `pure_voice`, `studio_room_tone`, `cinema_pad`, `warm_vinyl` | Stages 6, 8 |
| `mastering.warmthDb` (140 Hz) | **DECIDED** | −4..+6 dB | Stage 6 |
| `mastering.presenceDb` (3.2 kHz) | **DECIDED** | −4..+6 dB | Stage 6 |
| `mastering.airDb` (10 kHz) | **DECIDED** | −4..+6 dB | Stage 6 |
| `mastering.deEsserAmount` | **DECIDED** | 0..1 (6.5 kHz) | Stage 6 |
| `mastering.compressionAmount` | **DECIDED** | 0..1 | Stage 6 |
| `mastering.roomMix` | **DECIDED** | 0..0.45 | Stage 6 |
| `mastering.bedLevel` | **DECIDED** | 0..0.4 | Stage 6 |
| `mastering.bedDucking` | **DECIDED** | 0..1 | Stage 6 |
| `mastering.outputTrimDb` | **DECIDED** | −6..+4 dB | Stage 6 |
| `mastering.bypassDsp` | **DECIDED** | `false` for delivery | Stage 6 |
| `motionStyle` | **DECIDED** | `optimistic_daylight`, `kinetic_editorial`, `atmospheric_story`, `clean_geometric` | Stages 7, 8 |
| `palette` | **DECIDED** | 12 named tokens from `OPTIMISTIC_PALETTES` | Stages 7, 8 |
| `bpm` | **DECIDED** | 82–130, derived from phrasing intensity; server clamps 82–130 | Stages 7, 8 |
| `beatPhaseIntent` | **INFERRED** | Which semantic reveals downbeats must strike; `t0` resolved in Stage 8 | Stage 8 |
| `aspect` | **DECIDED** | `16:9` default; `9:16` / `1:1` only if brief explicitly targets vertical/square | Stages 7, 10 |
| `videoArchetype` | **DECIDED** | `storytelling`, `product_launch`, `descriptive`, `kinetic_typography`, `data_narrative`, `logo_ident` — from Stage 1, drives research calibration and visual direction | Stages 3, 4, 7, 8 |
| `resolution` | **RECOMMENDED** | **`480p`** (854×480, 3 Mbps); higher tiers only on explicit later request | Client, Stage 10 |
| `fps` | **RECOMMENDED** | **`30`** (standard/normal) | Client, Stage 10 |
| `qualityTier` | **RECOMMENDED** | **`normal`** (bitrateFactor 1.0, DPR 1) | Client, Stage 10 |
| `variantCount` | **DEFAULT 2** | **2** default (1–4 only if explicitly requested in brief) | Stage 5–11 |
| `composerVariantBrief` | **DECIDED** | Shared invariants + per-variant execution axes (visual interpretation, camera/choreography, transition language, typographic treatment, pacing nuance) | Stages 4, 7, 8, 11 |
| `actRoleSequence` | **INFERRED** | Role order chosen from the material's logic; taxonomy arc is a pattern, not a law | Stage 4 |
| `cameraLanguage` | **INFERRED** | Dominant camera posture and depth-plane strategy | Stages 4, 7 |
| `transitionGrammar` | **INFERRED** | Semantic transition families aligned to metaphor + style; replaces fixed `TRANSITION_BY_ROLE` | Stages 4, 7, 8 |
| `typographyRole` | **INFERRED** | Hero line discipline, reveal logic, editorial hierarchy | Stages 5, 7 |
| `scorePalette` | **INFERRED** | `ScorePatch` set, `DrumName` set, `FoleyName` set, harmonic floor, dynamic arc | Stage 8 |
| `voiceFlavor` | **INFERRED** | `storyteller_warm`, `minimalist_narrator`, `optimistic_founder`, `documentary_deep`, `playful_guide`, `crisp_broadcast` | Stage 8 |
| `languagePreset` | **DECIDED** | `moven-dsl-ts` default (alt `moven-frame-v1`, `declarative-json`) | Stage 8 |
| `programStage` | **RECOMMENDED** | `rough` during authoring → `final` on Stage 10 lock | Stage 10 |
| `seed` | **DECIDED** | Deterministic integer chosen by Stage 2 for reproducible compounding | Stages 7, 8, 10 |

---

## 3. Client Recommended Defaults ("Do Not Ask" Baseline)

These are the **user-client recommended defaults** applied automatically by the runtime and Stage 2, recorded here so every agent and the client agree:

| Config | Recommended default | Notes |
|---|---|---|
| Variant count | **2** | 1–4 only when requested in the user's message (no picker) |
| Resolution | **480p** (854×480, 3 Mbps) | Upgrade later on explicit request |
| Frame rate | **30 fps** | Standard/normal |
| Quality tier | **`normal`** | bitrateFactor 1.0, DPR 1 |
| Aspect | **`16:9`** | Auto from task; `9:16` / `1:1` if explicitly implied |
| Stage | `rough` → `final` | Final locked in Stage 10 |
| TTS model | `gemini-3.8-flash-tts` | v1beta, `en-US`, 24 kHz decode |
| Gemini model (all 4 calls) | **`gemini-3.5-flash-lite`** | Replaced `gemini-helium` |
| Thinking level (all 4 calls) | **`high`** | Replaced `low` / `minimal` |
| Pre-roll | ≥0.25 s safety (house 0.45–0.60 s) | Frame 0 = thumbnail |
| Closing hold | ≥3.0 s (sync uses 3.8 s) | Brand absorption |
| Min act duration | ≥1.0 s (sync uses 2.8 s) | WCAG 2.3.1 anti-flash |
| Cut density | ≤3 cuts/s average | WCAG 2.3.1 |
| Pause / crossfade | 250–1500 ms / 25–90 ms (default 48 ms) | Meaning-driven, never arbitrary |
| Film extent | **Content-driven** | No runtime ceiling, clock target, or length recommendation |

**Upgrade path:** `720p / 1080p / 1440p / 2160p / 4320p`, `48 / 60 / 120 fps`, `high / ultra / master` exist for a later re-render of the **same locked deterministic `.mvn` program** — never asked up front, never altering creative decisions.

---

## 4. Full Configuration Catalog (Stage 2 Reference)

### 4.1 The 11-Stage Workflow

| # | Stage | Function |
|---|---|---|
| 1 | **Analyze Request** | Restructure freeform request + attachments; conditional grounding-source question; verify intent via visible approved artifact |
| 2 | **Decide Methods & Config** | Full-context analysis; decide/recommend/infer every configuration; deliver MD + JSON |
| 3 | **Research & Information Gathering** | Internet/codebase/document grounding; traceable fact ledger; technicality + audience calibration; cumulative MD report |
| 4 | **End-to-End Plan** | Artifact bundle `STAGE-4-End-to-End-Plan/`: `Design.md` (end-to-end film + every scene architecture), `Plan.md` (causal beat blueprint + approval), `Todo.md` (downstream checklist), `Plan.json` (machine sidecar); facts tagged to Stage 3 sources |
| 5 | **End-to-End Scripting (Voice & Clips)** | Bundle `STAGE-5-Continuous-Script/`: `voice.md` award-grade grounded prose/prosody/breath, `Clips.md` voice-synchronized creative clips with pro semantic transitions + anti-slop, `Script.json` (`voicePlan` + `clipScript`) |
| 6 | **Voice & Mastering** | TTS expression, broadcast DSP warmth, loudness arc; real `movementTimings` become the sync master clock |
| 7 | **Clips & Motion** | Anti-slop constitution, choreography, semantic transitions, art direction; realizes the Stage 5 `Clips.md` blueprint into deterministic acts; **voice-considering, not voice-locked** — reads Stage 6 `movementTimings` to pace visualization/transition intent and records per-act `timingReference`, but stays retimeable (Stage 8 owns the lock) |
| 8 | **Integrate & Sync** | Voice↔visual↔score binding, causality, deterministic `.mvn` assembly |
| 9 | **Review & Ingestion** | Motion-specific critic, surgical upgrades |
| 10 | **Production Prep** | Recommended export envelope, deterministic render, bundle integrity |
| 11 | **Present & Feedback** | Variant presentation, feedback translation, targeted re-render |

### 4.2 Scripting Methods (4), Delivery Purposes (4), Scope Labels (4)

**4 Rhetorical Methods (`RhetoricalMethod`, `voice/skills.ts`):**
1. **Narrative** — chronological scene → complication → turning point → resolution; active verbs, human stakes, forward pull.
2. **Descriptive** — five-sense sensory journey, physical metaphors, atmosphere→micro detail, zero hard sell.
3. **Expository** — verified facts, definitions, calibrated numbers, cause-and-effect, neutrality, immediate plain-language analogies.
4. **Persuasive** — bold thesis early, logos + ethos + pathos crescendo, direct address as intelligent equal, earned invitation.

Each injects `coreGoal`, `hallmarks`, `vocalCadence`, `pauseArchitecture`, `promptDirective`, `forbiddenPatterns` into `buildMasterSystemPrompt()`.

**4 Delivery Purposes (`ScriptPurpose`):**
1. **Product & Ads Promotion** — human resonance first, product value as hinge, quiet signature line in silence.
2. **Lessons & Lectures** — intuition before precision, cognitive load rests, one distilled insight.
3. **Documentary** — headphone cinema, understatement, silence as instrument, open-horizon close.
4. **Informative & Formality** — authoritative broadcast briefing, crisp diction, dignified synthesis.

Each injects `summary`, `toneRules`, `closingStyle`.

**4 Content-Driven Scope Guides (`SCOPE_GUIDANCE` — zero runtime or word-count targets):**

| Internal key | Label | Craft note |
|---|---|---|
| `focused` | Focused | Concentrated single idea — keep only what earns its place |
| `developed` | Developed | Space for the idea to unfold, turn, and land cleanly |
| `layered` | Layered | Room for evidence, contrast, and shifts in energy across acts |
| `deep_study` | Deep study | Full unhurried exploration with texture, counterpoint, and earned stillness |

**Voice markup rules:** `<breath>` ~once per 25–45 words; rare `<sigh>`, `<chuckle>`, `<gasp>`; `...` reflective, `—` pivot; `displayText` clean, `spokenText` tagged; zero timestamps/AI mentions in prose; "ADDED INTELLIGENCE REQUIREMENT" — add 3–5 authentic sensory/narrative/intellectual details beyond the raw prompt.

### 4.3 Analysis & Production Decision Schema

**Stage 1 `analysis` (8 fields):** `corePromise`, `emotionalArc`, `audienceInsight`, `visualMetaphor`, `hiddenRequirements[]`, `pacingRationale`, `toneKeywords[]`, `recommendedVideoType` (6 archetypes).

**Stage 2 `decision`:** all **DECIDED** fields in §2 + `mastering` + `warmthRationale` + `rationale{methodReason, purposeReason, voiceReason, visualReason, visualMetaphorReason, bpmReason}` + `composerVariantBrief`.

**Offline regex fallback (`recommendProductionDecision`, `sync.ts`) on combined request text:**
- lecture/lesson/learn/teach/course/how it works/explain/guide → expository, lesson_lecture, `deep_study`, 92 BPM
- documentary/history/origin/humanity/essay/nature/cosmos/cinema → descriptive, documentary, `layered`, 90 BPM
- promo/launch/product/app/saas/feature/brand/ad/commercial/startup → narrative, product_ad, `developed`, 100 BPM
- motivation/manifesto/inspire/speech/vision/future/keynote → persuasive, informative_formal, `developed`, 96 BPM
- default → narrative, product_ad, `developed`, 100 BPM

Server-side clamps: `bpm` 82–130; `warmthDb`/`presenceDb`/`airDb` −4..+6; `space`/`bed`/`voiceName` validated against enums or fall back to `buildDefaultMastering()`.

### 4.4 Voice Personas, Prosody & DSP Mastering

| Voice | Register | Timbre / character | `defaultSpace` | `warmthDb` | `presenceDb` | Best purposes |
|---|---|---|---|---|---|---|
| Charon | Low-Mid | Grounded resonant baritone, documentary gravitas | `documentary_stage` | +1.5 | +1.8 | documentary, informative_formal, lesson_lecture |
| Kore | Mid-Alto | Clear velvet alto, close-mic elegance | `intimate_studio` | +1.0 | +2.2 | product_ad, lesson_lecture, informative_formal |
| Fenrir | Mid-Low | Textured kinetic tenor-baritone, persuasive edge | `intimate_studio` | +2.0 | +2.5 | product_ad, documentary |
| Zephyr | Mid-High | Airy lyrical, luminous upper harmonics | `warm_hall` | +0.8 | +1.4 | documentary, product_ad, lesson_lecture |
| Puck | Mid | Agile bright conversational, lively inflection | `dry_booth` | +0.5 | +2.0 | product_ad, lesson_lecture |

`recommendVoice()` = +2 per `bestMethods` hit + +2 per `bestPurposes` hit, first-match wins — **Stage 2 must override list-order ties using `emotionalArc` and `toneKeywords`**.

**`buildDefaultMastering()` baselines (starting point, refine from emotional room):**
- `spaceByPurpose`: product_ad→intimate_studio, lesson_lecture→dry_booth, documentary→documentary_stage, informative_formal→warm_hall
- `bedByMethod`: narrative→cinema_pad, descriptive→warm_vinyl, expository→studio_room_tone, persuasive→cinema_pad (informative_formal override→studio_room_tone)
- `roomMixBySpace`: dry_booth 0.04, intimate_studio 0.10, warm_hall 0.16, documentary_stage 0.18
- `airDb`: 2.4 descriptive, else 1.5; `deEsserAmount` 0.45; `compressionAmount` 0.62 product_ad else 0.45; `bedLevel` 0.06 studio_room_tone else 0.14; `bedDucking` 0.8; `outputTrimDb` 0; `bypassDsp` false

**Full `MasteringSettings` ranges:** warmthDb (140 Hz) −4..+6; presenceDb (3.2 kHz) −4..+6; airDb (10 kHz) −4..+6; deEsserAmount (6.5 kHz) 0..1; compressionAmount 0..1; roomMix 0..0.45; bedLevel 0..0.4; bedDucking 0..1; outputTrimDb −6..+4; bypassDsp boolean.
**Spaces (4):** `dry_booth`, `intimate_studio`, `warm_hall`, `documentary_stage`. **Beds (4):** `pure_voice`, `studio_room_tone`, `cinema_pad`, `warm_vinyl`.

**Prosody (`voice/prosody.ts`):**
- WPM: `measured` 126, `conversational` 146, `flowing` 138, `brisk` 162
- Micro-pauses: ellipsis 0.42 s, em-dash 0.22 s, breath cue 0.28 s; min movement 0.8 s
- `intentionalPauseMs`: schema 250–1200, server clamp 250–1500 (default 520), warning >1600 (except `cadence_close`/`scene_drift`)
- `crossfadeMs`: 25–90 (default 48)
- Pause intents (5): `breath_catch`, `thought_settle`, `dramatic_turn`, `scene_drift`, `cadence_close`
- Pace (4): `measured`, `conversational`, `flowing`, `brisk`
- Silence-ratio warning >28%; breath-cue warning if >80 words and 0 cues
- Continuity score: 100 − 24 robotic − 6/warning (cap 20) − 12 no breaths, floor 20
- TTS pause hints: ≥800 ms lingering reflective pause, ≥500 ms resting breath, else flow onward
- TTS: `en-US`, v1beta, decode 24000 Hz, `unified_pass` | `stitched_movements`, `speech_metadata.style`

### 4.5 Visual / Clip Configuration

**4 `MotionStylePreset` palettes** (`OPTIMISTIC_PALETTES` — 12 name tokens each: cream, ink, emerald, emeraldLight, amber, cyan, indigo, violet, obsidian, sunriseTop, sunriseMid, sunriseGold):
- `optimistic_daylight` — #FAF8F4 / #38D962 / #F5A623 / #5C2AE8
- `kinetic_editorial` — #F9F8F6 / #14B86E / #0EA5E9 / #1E3A8A
- `atmospheric_story` — #F6F4EF / #2DC653 / #7C3AED / #EC4899
- `clean_geometric` — #FAFAFA / #22C55E / #06B6D4 / #18181B

**6 `VideoType` standards (`mvn/taxonomy.ts`):**

| Type | Ideal sec (legacy pattern) | Max cuts/10s | Recommended BPM | Arc pattern |
|---|---|---|---|---|
| storytelling | 28–58 | 3.2 | 96–122 | hook, tension, build, turn, climax, resolve |
| product_launch | 18–45 | 4.5 | 116–134 | hook, build, proof, climax, resolve |
| descriptive | 25–58 | 2.8 | 90–112 | hook, build, proof, resolve |
| kinetic_typography | 12–40 | 6.0 | 122–148 | hook, build, climax, resolve |
| data_narrative | 20–55 | 3.0 | 98–118 | hook, proof, turn, resolve |
| logo_ident | 3–8 | 5.0 | 110–130 | hook, climax, resolve |

Each also defines `cameraStyle` and `transitionLanguage` — use as **INFERRED seeds**, not fixed laws.

**Act roles (7):** `hook`, `tension`, `build`, `proof`, `turn`, `climax`, `resolve`. `chooseRolesForCount()`: 1→[hook], 2→[hook,resolve], 3→[hook,build,resolve], 4→[hook,build,climax,resolve], 5→[hook,build,turn,climax,resolve], 6→[hook,build,turn,proof,climax,resolve], 7+ cycles `ROLE_SEQUENCE = [hook, build, tension, turn, proof, climax, resolve]` — **Stage 4 may reorder by material logic**.

**Transitions (8):** `cut`, `emerald_wipe`, `iris_zoom_out`, `camera_pull`, `hard_obsidian`, `sunrise_bloom`, `iris_cream_clear`, `cross_morph`. Legacy fixed `TRANSITION_BY_ROLE` (hook→cut, build→emerald_wipe, tension→cross_morph, turn→iris_zoom_out, proof→camera_pull, climax→hard_obsidian, resolve→iris_cream_clear) is **deprecated as a template**; Stage 2 seeds a semantic grammar, Stages 4/7/8 assign by meaning + velocity continuity.

**Act timing & staging (`syncScriptToMvnProgram`, `sync.ts:320`):** act boundaries snapped to 0.01 s; `preRollSec = 0.5` on first act; `minHold` 2.8 s non-final / 3.8 s final; subtitle truncated at 68 chars; `bg` = indigo (`turn`), obsidian (`climax`), cream (else); `ink` = white for turn/climax; voice cue `emphasis` = triumphant >0.78, bright >0.55, else warm; `soundCue` per act at `start + 0.08`.

**`.mvn` v2.0 format (`mvn/schema.ts`):** magic `MVN2`, version `2.0.0`, FNV-1a checksum; `seed`; `languagePreset` (`moven-dsl-ts` | `moven-frame-v1` | `declarative-json`); `stage` (`rough` | `final`); `voiceFlavor` (6); `chapters[]`; `voiceCues[]`; `soundCues[]`; `assets[]` (kinds font/vector/image/video/audio/shader/lut; sources procedural/moven-assets/inline); bytecode ops `SCENE_ENTER`, `SCENE_EXIT`, `TRANSITION`, `AUDIO_CUE`, `VOICE_CUE`, `SPLINE_EVAL`, `ASSET_BIND`; splines serialized; complexity `O(n log n) compile / O(log n + m) frame`.

**External assets:** `moven-assets.wasmer.app` via `MovenAssetResolver`, query `idea.slice(0,240)`, mood/hex from `motionStyle`, procedural fallbacks offline.

### 4.6 Score & Sound Design

- `ScorePatch` (8): marimba, vibes, glock, ep, keys, pluck, bass, pad
- `DrumName` (8): kick, snare, clap, sidestick, hat, openhat, shaker, woodblock
- `FoleyName` (12): tick, click, doubleclick, pop, ding, chime, sparkle, whoosh, revswell, roll, boing, thud
- `SoundCueType` (13): type_click, cursor_slide, pill_pop, wipe_whoosh, tick_scroll, chime_bloom, bubble_pop, bubble_deflect, synapse_link, streak_step, midnight_pulse, sunrise_swell, brand_resolve
- `MovenScoreBuilder` defaults: bpm 110, `t0` 0, `masterGainDb` −6, `fadeOutSec` 1.2, seed 42026, tempo clamp 40–240, seeded jitter ±3 vel
- `buildOptimisticScore()` (seed 42081, grid BPM clamp 60–160): pad chord every 8 beats vel 44 (Fmaj7/Dm7/Bbmaj7/C7); 8-note pentatonic melody; role-driven patterns — hook (tick/click/pop + marimba), build/tension (whoosh + marimba + shaker/kick), turn (vibes + sparkle + ding), proof (pluck + kick/sidestick), climax (revswell + chime + ep + glock), resolve (vibes triad sustain)
- Loudness labels: −60 silent, −30 bed, −20 groove, −12 hit; MIDI Format 0, 480 PPQ

### 4.7 Render, Export & QA Gates

**Resolutions (7):** 360p 640×360 (1.5 Mbps), **480p 854×480 (3 Mbps — RECOMMENDED)**, 720p 1280×720 (6), 1080p 1920×1080 (12), 1440p 2560×1440 (24), 2160p 3840×2160 (48), 4320p 7680×4320 (120).
**FPS presets:** 24, **30 (RECOMMENDED standard)**, 48, 60, 120.
**Quality tiers (4):** `normal` (0.7× bitrate, DPR 1 — **RECOMMENDED**), `high` (1.0×, 1), `ultra` (1.6×, 1.25), `master` (2.5×, 1.5).

`auditMvnProgram()` gates (`mvn/auditor.ts`): `frame0-thumbnail` (pre-roll ≥0.25, fail if no act at 0), `anti-flash-safety` (acts ≥1.0 s, ≤3 cuts/s, WCAG 2.3.1, fail), `end-card-hold` ≥3.0 s (warn), `score-loudness-arc` (≤2 quiet seconds < −38 dBFS mid-film, warn), `chapters` 1–8 (warn). Weights pass=1, warn=0.65, fail=0; `passed = no fail`. **Excluded:** legacy client-side `duration-envelope` ≤60 s warn gate (still physically present in `src/engine/mvn/auditor.ts`, outside server scope) — never a planning constraint.

**Motion craft house numbers** (in unwired `src/engine/agent/systemPrompt.ts`): pre-roll 0.45–0.60 s; opening title hold ~2.5 s; measured camera push 1.2–1.5 s; hard-cut montage 0.60–0.65 s (~95 BPM); typing 20–26 cps; click ring 120 ms; stagger 180–360 ms; hand-drawn 12 fps boil, 8–10 px stroke @1080p, draw 0.3–0.45 s, ≤3 marks; body UI text ≥26 px (zoom ≥1.9×); no static window >1.2 s; closing card ≥3.0 s; 2× supersample when memory permits.

### 4.8 AI / Runtime Configuration

- All 4 Gemini calls: **`gemini-3.5-flash-lite`**, `thinking_level: 'high'`, `store: false`
- Retry: max 2 attempts on 503/500/429 with `700ms × attempt` backoff
- TTS (`audioAi`, v1beta): `gemini-3.8-flash-tts` / `gemini-3.8-flash-lite-tts`, `en-US`, 24 kHz decode

---

## 5. Conflict Resolution Rules (Stage 2 Must Resolve Silently)

1. **Scope labels vs 60 s envelope:** ignore the legacy 60 s gate; never truncate long-form lessons/documentaries to fit a clock.
2. **`ROLE_SEQUENCE` vs `VIDEO_TAXONOMY` arcs:** choose role order from the material's dramatic logic, using taxonomy arcs as reference patterns only.
3. **Fixed `TRANSITION_BY_ROLE`:** never use as a lookup; seed a semantic transition grammar tied to `visualMetaphor` and `motionStyle`.
4. **`spaceByPurpose` vs `profile.defaultSpace`:** choose the acoustic room the piece actually demands; do not blindly copy either.
5. **`recommendVoice()` tie-breaking:** override list-order bias with `emotionalArc` + `toneKeywords`.
6. **`recommendedVideoType`:** carry it explicitly into `decision` so Stages 4/7/8 drive visual direction from it.
7. **Dead clip system prompt:** `src/engine/agent/systemPrompt.ts` is unwired — Stage 2's `decision` + `composerVariantBrief` + `INFERRED` seeds are the visual direction contract for later stages.

---

## 6. Stage 2 Hardened Analysis & Decision Procedure

1. **Receive** `stage1ReportPath`, raw `request`, and optional `attachments` metadata.
2. **Call `READ` on `stage1ReportPath`** (per `Instruction/TOOLS.md`) — never proceed without reading the approved artifact; verify `Status: Approved`.
3. **Full-context analysis:** cross-examine the raw `request`, `resolvedRequest` (verified facts, preserved phrases, constraints, referencePrinciples, inferencesResolved), `analysis` (corePromise, emotionalArc, audienceInsight, visualMetaphor, hiddenRequirements, pacingRationale, toneKeywords, recommendedVideoType), and every catalog in §4. Resolve every §5 conflict silently.
4. **Decide** every **DECIDED** field with a one-sentence rationale tied to `corePromise` / `audienceInsight` / `visualMetaphor`.
5. **Recommend** the client baseline (`480p`, `30 fps`, `normal`, `16:9`, 2 variants, `rough`→`final`) without asking.
6. **Infer** the seeded directions for later stages (archetype grammar, act roles, camera, transitions, typography, score/foley palette, voiceFlavor, beat-phase intent, seed).
7. **Author** `composerVariantBrief` — 2 on-brief variants differing by execution axes only.
8. **Write both artifacts** per `Instruction/TOOLS.md`:
   - `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` (human review, with Status line)
   - `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md.json` (machine-readable binding, identical values)
9. **Verify** via the approval loop in `TOOLS.md` §5; on approval Stage 2 is complete.
10. **Hand off** to Stage 3 (Research), which reads the approved Stage 1 + Stage 2 artifacts and produces `STAGE-3-Research-and-Information-Gathering.md` before Stage 4 planning begins.

---

## 7. Stage 3 Research Contract (Summary)

Full instruction: `Instruction/03-Research-and-Information-Gathering.md`.

- **Inputs:** approved Stage 1 report (incl. `resolvedRequest.sourcesToReview`, attachments, direct user directions) + approved Stage 2 `.md` / `.md.json` (locked `method`, `purpose`, `videoArchetype`, audience).
- **Sources:** supplied documents/codebase/links first; internet primary/authoritative sources where relevant; inaccessible or unverifiable material goes to a Gap Register, never into the fact ledger.
- **Output:** cumulative `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md` (one or many turns; source inventory, traceable verified fact ledger, audience intelligence, technicality calibration, conflicts/gaps, turn log, handoff).
- **Technicality law:** `product_ad` = **zero jargon** regardless of implementation stack; narrative facts become story texture; expository/formal depth is calibrated to audience literacy; every downstream factual claim traces to a ledger source ID.
- **Approval:** same visible-restatement + review/approval loop as every stage (`TOOLS.md` §5).

---

## 8. Server-Side Runtime Time Limit Removal (Applied Record)

| File | Change |
|---|---|
| `server.ts` legacy endpoints | Removed unused `/api/studio/analyze`, `buildContentDrivenVoiceSystemPrompt`, `/api/voice/plan-and-script`, and `VALID_DURATIONS`; live path runs solely through `/api/runs`. |
| `src/engine/voice/types.ts`, `skills.ts`, `studio/sync.ts`, `studio/modify.ts` | Replaced clock-encoded `short_45s`/`standard_105s`/`extended_240s`/`deep_330s` keys with semantic `focused`/`developed`/`layered`/`deep_study` scope keys; renamed `VALID_DURATIONS` to `VALID_SCOPES`. |
| `src/engine/voice/agiDemos.ts`, `scripts/build_agi_audio.ts` | Deleted dead AGI demo module and broken audio build script. |
| `server/movenAssets/router.ts` | `MovenAssetBundleInput.durationSec` optional; neutral fallback for sample ffmpeg command. |
| `server/movenAssets/security.ts` | `bundleBodySchema.durationSec` changed from `min(5).max(300).default(30)` to `min(5).optional()`. |
| `server/movenAssets/wasmerBridge.ts` | `fetchWasmerBundle` accepts optional `durationSec`, included only when supplied. |

**Instruction architecture:** `Instruction/README.md` (constitution) + `Instruction/TOOLS.md` (shared tools, `question`, `READ`, `REPORT/`, JSON sidecars, approval loop) + `Instruction/01`–`11` (stage craft & artifact content; Stage 3 is Research & Information Gathering).

---

*End of DECISION.md — agent-centric Stage 2 decision catalog, full configuration audit, and client-recommended defaults.*
