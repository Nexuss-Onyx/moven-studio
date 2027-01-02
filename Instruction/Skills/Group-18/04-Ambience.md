# Skill 04 — Ambience — Complete End-to-End Motion Film Guide

> **Subcategory:** Ambience
> **Source category:** Sound
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/` (for example `02-Method-Descriptive.md` + `07-Purpose-Documentary.md`); Stage 2 locks the actual pair from the request
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`

---

## 1. In Plain Words

Ambience is the air of the place: the quiet hum of a room, rain against glass, wind over a ridge, distant traffic, the soft crackle of an old record. It tells the viewer where they are and keeps that place alive between spoken lines.

**Room tone** is the low, steady air of one space. It is the glue of editing: when two shots share a room, a continuous room-tone bed carries the viewer across the cut with no hollow gap. **Bed-level ducking** means the ambience lowers itself while someone speaks and returns on the pause, so the room stays present without muddying words.

**What the viewer should feel:** inside one continuous place, even when the picture changes angle.
**The one rule that governs it:** one space, one bed; change the bed only when the picture genuinely changes space.

---

## 2. Rules That Never Change

1. **The director decides everything.** Choose the bed family, level, EQ, pan, loop, ducking, and transition glue yourself, and give a short reason in the report. Never ask the user to pick an ambience.
2. **No length, count, or quota targets.** Judge the extent of a bed by the spaces the film shows. Do not write duration goals, bed-count targets, or extent buckets in notes or payloads. `gainDb`, `highPassHz`, and `jCutLeadSec` are technical settings, not length targets.
3. **Normal delivery is already chosen silently:** 480p / 30 fps / `normal` / 16:9. Higher quality is a later re-render of the same locked `.mvn` package with the same checksum.
4. **Two finished films by default.** Same message, same facts, same ending, different ambience treatment. 1–4 only when explicitly requested.
5. **Assets are author-owned.** Choose generator, library, or performed source and license yourself, with a short reason in the report.
6. **Slot-first authoring.** Declare beds in `assets[]` with abstract `id`, `kind: 'audio_ambience'`, `query`, `constraints`, and `license`; reference only via `assetSlot` on `audio.stems[]` with `role: 'ambience'`. Resolve via `resolve_asset_slots` into SHA-256 blobs in `AssetLocker`. Never embed remote URLs, keys, or paths.
7. **Determinism.** Same time + same `.mvn` → identical audio. Generator beds use a fixed `seed` and `loop: true`; no `Math.random()`, wall clock, or network at render time.
8. **Voice is the clock.** Stage 6 records real `movementTimings`; Stage 8 locks bed ducking and room-tone bridges against the final mastered voice.
9. **Visible approved reports.** Every stage writes under `<session-id>/REPORT/`, starts `Status: Pending review`, changes to `Status: Approved` only after approval, and never passes a pending report downstream. `.md.json` sidecars agree exactly with `.md` files.
10. **Plain wording** in reports and in the film.
11. **Sixteen audit gates** (10 Stage-1 motion/continuity + 6 Stage-2 media/audio/licensing). Every used asset needs a valid license, attribution, fit, offline local URI, and `credits.json` + `credits.md`.

**Ambience-specific hard rules:**

- **Never** leave a gap of pure digital silence between two shots in the same room. Hold `room-tone` through the cut.
- **Never** change weather or location beds without a visible or spoken reason. A rain bed over a sunny interiors scene breaks belief.
- **Never** let an ambience bed sit louder than the room it describes. Ambience is a floor, not a feature.
- **Never** run two similar beds at full level at once. Cross-fade with `fadeInSec` / `fadeOutSec` and `jCutLeadSec` / `lCutTrailSec` so there is one space at a time.
- **Never** turn off bed-level ducking when voice is present. The room must yield for consonants.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

**Leads** when the brief is about a place, weather, atmosphere, or a period texture: a rainy route, an isolated coast, a vintage radio room. Here the bed is a main character and can carry whole stretches with few words.

**Supports** almost every other film. `room-tone` glues dialogue cuts, a light `city-hum` gives an exterior depth, and `vinyl-crackle` gives an archival essay a tactile surface. The viewer should notice it only if it disappears.

**Stays out** when the brief is a pure graphic explainer with no depicted physical space. In that case use Music and Sound Effects, and record in Stage 2 why no `audio_ambience` slot was declared.

**In the two versions:** the same spaces get the same bed families and the same continuity bridges. Version 1 keeps beds close and restrained; Version 2 gives the same beds more room and a wider stereo feel through `pan` and a slightly higher bed level, never a different location.

---

## 4. The Film From Start to Finish (All 11 Stages)

**1. Analyze Request.** Read the raw message for places, weather, time of day, room size, and period texture. In the visible "You want this…" line, name the space the viewer should inhabit. Ask `question` only for a genuine blocker; never ask which atmosphere to choose. Write `<session-id>/REPORT/STAGE-1-Analyze-Request.md`; restate and get approval.

**2. Decide Methods & Config.** Lock one Method and one Purpose. Decide the bed families per space, the room-tone glue, bed-level ducking depth, and the two version treatments. Write `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` + `.md.json` with a short reason for each choice; restate and get approval.

**3. Research & Information Gathering.** Verify any real place or weather detail the brief names: a coastal ridge carries different wind than a city street, and an interior room has its own floor and wall reflection. For an archival or period film, check the textural reference before choosing `vinyl-crackle`. Write `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md`; restate and get approval.

**4. End-to-End Plan.** Build a space map: which scenes share one room, where the camera crosses a threshold, and where a room-tone bridge or J/L cut carries the viewer across. Assign one bed family per space and note every bed change's cause. Write `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` (`Design.md`, `Plan.md`, `Todo.md`, `Plan.json`); restate and get approval.

**5. End-to-End Scripting (Voice & Clips).** In `Clips.md`, mark each scene's location and whether the camera is inside or outside. Keep the spoken prose free of sound instructions. Write `<session-id>/REPORT/STAGE-5-Continuous-Script/` (`voice.md`, `Clips.md`, `Script.json`); restate and get approval.

**6. Voice & Mastering.** Render the voice and record real `movementTimings` in `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` + `.md.json`. Note where speech sits over a bed so bed-level ducking can be set against real phrase windows. Restate and get approval.

**7. Clips & Motion.** Realize frame-level motion with spatial continuity: carry the same background space across cuts inside one location, and keep acts retimeable for Stage 8. Write `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` + `.md.json` with `clipDirection` + `timingReference`; restate and get approval.

**8. Integrate & Sync.** Declare `audio_ambience` slots in `assets[]`, pin generator beds or resolve library stems, and author `audio.stems[]` with `role: 'ambience'`, `loop: true`, `gainDb`, `pan`, `eq`, `fadeInSec`, `fadeOutSec`, `jCutLeadSec`, `lCutTrailSec`, and `duckUnderVoice: true`. Set `audio.ducking` for RMS-linked attenuation and `audio.loudnessTargetLufs` for the final mix. Use `room-tone` across adjacent cuts as the transition glue. Write `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` + `.md.json` with `integration` + `programs`; restate and get approval.

**9. Review & Ingestion.** Listen for a room going silent between cuts, a bed change with no visual cause, a loop seam, rain louder than the speaker, or a bed that suddenly disappears mid-sentence. Patch only the failing stem. Write `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` + `.md.json` with `summary` + `findings`; restate and get approval.

**10. Production Prep.** Render both versions at 480p / 30 fps / `normal` / 16:9 from the locked `.mvn`. Verify spatial continuity, J/L seams, ducking, `loudnessTargetLufs`, true-peak headroom, `credits.json` + `credits.md`, and exact replay. Write `<session-id>/REPORT/STAGE-10-Production-Prep.md` + `.md.json` with `production` + `deliverables`; restate and get approval.

**11. Present & Feedback.** Show both versions with short plain labels. Turn a note like "the room feels empty between shots" into a `room-tone` gain or overlap patch, never a new location. Write `<session-id>/REPORT/STAGE-11-Present-and-Feedback.md` + `.md.json` with `presentation` + `feedbackTranslation`; restate and get approval.

### 4.1 Where each report goes

| Stage | Markdown | JSON sidecar |
|---|---|---|
| 1 | `<session-id>/REPORT/STAGE-1-Analyze-Request.md` | — |
| 2 | `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` | `.md.json` |
| 3 | `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md` | — |
| 4 | `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` (`Design.md`, `Plan.md`, `Todo.md`) | `Plan.json` |
| 5 | `<session-id>/REPORT/STAGE-5-Continuous-Script/` (`voice.md`, `Clips.md`) | `Script.json` |
| 6 | `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` | `.md.json` (`voiceProduction` + `movementTimings`) |
| 7 | `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` | `.md.json` (`clipDirection` + `timingReference`) |
| 8 | `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` | `.md.json` (`integration` + `programs`) |
| 9 | `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` | `.md.json` (`summary` + `findings`) |
| 10 | `<session-id>/REPORT/STAGE-10-Production-Prep.md` | `.md.json` (`production` + `deliverables`) |
| 11 | `<session-id>/REPORT/STAGE-11-Present-and-Feedback.md` | `.md.json` (`presentation` + `feedbackTranslation`) |

`<session-id>` comes from the runtime. Never invent one. Restatement and approval follow `Instruction/TOOLS.md`.

---

## 5. Asset Sourcing and Deterministic Generation Guide

**Built-in deterministic ambience WAV IDs** (pin with `pin_asset({ kind: 'audio_ambience', generator: { type: 'sfx', id, seed, durationSec? }, slotId, license? })`):
- `room-tone` — subtle warm low-frequency air bed for gluing dialogue cuts and preventing dead silence.
- `rain-ambience` — continuous gentle rainfall with micro-droplet transients, made for `loop: true`.
- `wind-ambience` — slowly modulated airflow for open landscapes and exteriors.
- `city-hum` — filtered low-mid distant traffic drone for metropolitan depth.
- `vinyl-crackle` — analog hiss with sparse dust ticks for retro and archival texture.

All are CC0 (`{ id: 'CC0-1.0', author: 'Moven Procedural', attributionRequired: false }`), 44.1 kHz mono WAV, pinned by SHA-256 with a fixed `seed`. Note that the generator's `type` is `'sfx'` even when `kind` is `'audio_ambience'`; the generator registry routes all audio presets through that type.

**Library path:** `search_assets({ query, category: 'Ambience', kind: 'audio_ambience', limit, commercialSafeOnly: true })`. Catalog references for this subcategory are `tool-archive-ambience` and `tool-openverse-ambience` — catalog references, **not** runtime tools. Use a library bed when the brief calls for a specific location or weather texture the built-in presets cannot carry; verify license and attribution first.

**Workflow:** declare `assets[]` with `kind: 'audio_ambience'`, `required: true`, `constraints: { commercialSafeOnly: true }`, and `license`; pin or resolve with `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`; verify with `inspect_locker({ kind: 'audio_ambience' })`; check `credits.json` + `credits.md` preserve any required attribution. A looped bed must have enough source length to cover its span without a seam; preview and export both read the same offline SHA-256 blob.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example 1 — Rain and distant traffic on a night route

**(a) Raw one-line user message:** `"Show a night bus route through the rain"`

**(b) `assets[]` slot declaration:**

```json
{
  "assets": [
    {
      "id": "amb-rain-bed",
      "kind": "audio_ambience",
      "query": "continuous soft rainfall against glass, exterior night",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    },
    {
      "id": "amb-city-hum",
      "kind": "audio_ambience",
      "query": "distant low urban traffic hum",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    }
  ]
}
```

**(c) `MV2` audio block:**

```json
{
  "audio": {
    "bpm": 72,
    "t0": 0.0,
    "masterGainDb": -1.5,
    "fadeOutSec": 1.2,
    "seed": 6104,
    "loudnessTargetLufs": -23,
    "exportStems": true,
    "ducking": { "db": -6, "attackSec": 0.1, "releaseSec": 0.4 },
    "stems": [
      {
        "id": "amb-rain-window",
        "role": "ambience",
        "assetSlot": "amb-rain-bed",
        "startSec": 0.0,
        "gainDb": -18,
        "pan": -0.15,
        "loop": true,
        "fadeInSec": 0.4,
        "fadeOutSec": 1.2,
        "duckUnderVoice": true,
        "eq": { "highPassHz": 140, "lowGainDb": -2, "highGainDb": -2 }
      },
      {
        "id": "amb-street-hum",
        "role": "ambience",
        "assetSlot": "amb-city-hum",
        "startSec": 0.0,
        "gainDb": -22,
        "pan": 0.1,
        "loop": true,
        "fadeInSec": 0.5,
        "fadeOutSec": 1.2,
        "duckUnderVoice": true,
        "eq": { "highPassHz": 60, "lowPassHz": 3200, "midGainDb": -2 }
      }
    ]
  }
}
```

**(d) Tool calls:** `pin_asset({ kind: 'audio_ambience', generator: { type: 'sfx', id: 'rain-ambience', seed: 6104 }, slotId: 'amb-rain-bed' })`, `pin_asset({ kind: 'audio_ambience', generator: { type: 'sfx', id: 'city-hum', seed: 6104 }, slotId: 'amb-city-hum' })`, then `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`.

**(e) Weak vs considered:** A weak use runs rain at full level with no ducking, so the bus announcement disappears. A considered use keeps rain at `-18` dB and distant traffic at `-22` dB, ducks both under speech, and holds the same two beds across interior and exterior cuts so the night stays one continuous place.

### Example 2 — Room tone and vinyl crackle for an archival essay

**(a) Raw one-line user message:** `"Make a film essay about a forgotten radio station"`

**(b) `assets[]` slot declaration:**

```json
{
  "assets": [
    {
      "id": "amb-archive-room",
      "kind": "audio_ambience",
      "query": "clean quiet studio room tone for gluing archive cuts",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    },
    {
      "id": "amb-archive-vinyl",
      "kind": "audio_ambience",
      "query": "warm analog vinyl crackle and sparse dust ticks",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    }
  ]
}
```

**(c) `MV2` audio block:**

```json
{
  "audio": {
    "bpm": 80,
    "t0": 0.0,
    "masterGainDb": -1.0,
    "fadeOutSec": 1.0,
    "seed": 4412,
    "loudnessTargetLufs": -14,
    "exportStems": true,
    "ducking": { "db": -8, "attackSec": 0.08, "releaseSec": 0.36 },
    "stems": [
      {
        "id": "amb-room-glue",
        "role": "ambience",
        "assetSlot": "amb-archive-room",
        "startSec": 0.0,
        "gainDb": -26,
        "pan": 0,
        "loop": true,
        "fadeInSec": 0.2,
        "fadeOutSec": 1.0,
        "duckUnderVoice": true,
        "eq": { "highPassHz": 45, "lowPassHz": 6000 }
      },
      {
        "id": "amb-tape-texture",
        "role": "ambience",
        "assetSlot": "amb-archive-vinyl",
        "startSec": 0.0,
        "gainDb": -20,
        "pan": 0,
        "loop": true,
        "jCutLeadSec": 0.35,
        "lCutTrailSec": 0.5,
        "duckUnderVoice": true,
        "eq": { "highPassHz": 180, "highGainDb": -3 }
      }
    ]
  }
}
```

**(d) Tool calls:** `pin_asset` for `room-tone` and `vinyl-crackle` with `generator: { type: 'sfx', id, seed: 4412 }`, then `resolve_asset_slots` and `inspect_locker({ kind: 'audio_ambience' })`.

**(e) Weak vs considered:** A weak use drops `vinyl-crackle` onto every shot, including clean modern interviews, and leaves dead silence between archive cards. A considered use keeps `room-tone` under every cut as the constant glue and brings `vinyl-crackle` in only over the archival material, with `jCutLeadSec` and `lCutTrailSec` bridging the transition.

### Example 3 — Wind bridging interior and exterior for an outfitter film

**(a) Raw one-line user message:** `"Introduce a small mountain outfitter built for hard weather"`

**(b) `assets[]` slot declaration:**

```json
{
  "assets": [
    {
      "id": "amb-ridge-wind",
      "kind": "audio_ambience",
      "query": "slow high-altitude wind breeze over an open ridge",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    },
    {
      "id": "amb-workshop-room",
      "kind": "audio_ambience",
      "query": "quiet warm indoor room tone",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    }
  ]
}
```

**(c) `MV2` audio block:**

```json
{
  "audio": {
    "bpm": 96,
    "t0": 0.0,
    "masterGainDb": -1.2,
    "fadeOutSec": 1.3,
    "seed": 7820,
    "loudnessTargetLufs": -14,
    "exportStems": true,
    "ducking": { "db": -7, "attackSec": 0.07, "releaseSec": 0.34 },
    "stems": [
      {
        "id": "amb-ridge-air",
        "role": "ambience",
        "assetSlot": "amb-ridge-wind",
        "startSec": 6.4,
        "gainDb": -17,
        "pan": -0.2,
        "loop": true,
        "fadeInSec": 0.7,
        "fadeOutSec": 1.3,
        "jCutLeadSec": 0.65,
        "lCutTrailSec": 0.6,
        "duckUnderVoice": true,
        "eq": { "highPassHz": 75, "lowPassHz": 8500, "lowGainDb": -1, "highGainDb": -2 }
      },
      {
        "id": "amb-workshop-air",
        "role": "ambience",
        "assetSlot": "amb-workshop-room",
        "startSec": 0.0,
        "gainDb": -25,
        "pan": 0,
        "loop": true,
        "fadeOutSec": 0.8,
        "duckUnderVoice": true,
        "eq": { "highPassHz": 40, "lowPassHz": 5000 }
      }
    ]
  }
}
```

**(d) Tool calls:** `pin_asset` for `wind-ambience` and `room-tone` with `generator: { type: 'sfx', id, seed: 7820 }`, then `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`.

**(e) Weak vs considered:** A weak use hard-cuts from silent workshop to loud wind, so the viewer feels pushed out of the room. A considered use lets `wind-ambience` lead the exterior cut with `jCutLeadSec` while `room-tone` trails with `lCutTrailSec`, making the threshold feel crossed rather than jumped.

---

## 7. Craft Parameters and Tuning Guide

| Field | Range / values | Meaning and good starting point | Overuse sign |
|---|---|---|---|
| `stems[].gainDb` | dB, e.g. `-28` to `-14` | Bed level before mastering. Start `-26` for `room-tone`, `-20` for `vinyl-crackle`, `-18` for `rain-ambience` or `wind-ambience`, `-22` for `city-hum`. | Bed competes with speech or feels like a sound effect |
| `audio.ducking.db` | negative dB, e.g. `-5` to `-10` | How far beds drop while voice is active via RMS-linked attenuation. Start `-6` for quiet rooms, `-8` for rain or wind. | Room disappears between words or stays too loud under speech |
| `audio.ducking.attackSec` | seconds, e.g. `0.06`–`0.12` | How fast the bed dips at speech onset. | Abrupt step at the start of each sentence |
| `audio.ducking.releaseSec` | seconds, e.g. `0.3`–`0.5` | How smoothly the bed returns on a pause. | Bed swells into the next sentence |
| `stems[].duckUnderVoice` | `true` / `false` | Enables bed-level ducking against the active `voice` envelope. Keep `true` on all ambience stems when narration exists. | Consonants masked by rain or traffic |
| `stems[].loop` | `true` / `false` | Repeats the bed seamlessly across its declared span. Set `true` for generated beds. | Audible restart or a gap before the scene ends |
| `stems[].jCutLeadSec` | seconds ≥ 0, e.g. `0.2`–`0.7` | Brings the incoming space in before the picture cut. Use when crossing a threshold. | Two spaces overlap into a muddy double room |
| `stems[].lCutTrailSec` | seconds ≥ 0, e.g. `0.3`–`0.7` | Lets the outgoing space decay past the cut. Pair with `room-tone` as the transition glue. | Old weather lingers over the new location |
| `stems[].eq.highPassHz` | 20–2000 Hz | Clears low rumble; start `40`–`60` for `room-tone`, `140` for rain, `180` for `vinyl-crackle`. | Rain sounds like a jet engine |
| `stems[].eq.lowPassHz` | 500–20000 Hz | Softens harsh high end; start `3200`–`6000` for `city-hum`, `6000`–`8500` for wind. | Traffic hiss competes with sibilants |
| `stems[].eq.lowGainDb` / `midGainDb` / `highGainDb` | `-12` to `+12` dB | Band shaping for the room's material. Cut `midGainDb` when speech sits over the bed. | Room becomes tonal and synthetic |
| `stems[].pan` | `-1` to `1` | Stereo place of an exterior source such as rain at a window or wind across a ridge. Keep `room-tone` at `0`. | Off-center room tone pulls the ear off the speaker |
| `stems[].fadeInSec` / `fadeOutSec` | seconds | Smooth entry and exit of a bed; use on location changes and at the film's end. | Hard seam at a cut or an abrupt final stop |
| `audio.loudnessTargetLufs` | `-14` / `-16` / `-23` | Integrated target; mixer soft-limits true peak to `≤ -1.0 dBTP`. Choose for the delivery channel, then set bed `gainDb` relative to it. | Choosing `-23` for web hides a subtle room bed |

---

## 8. Two Versions That Stay on Brief

**Shared invariants:** the same spaces in the same order, the same bed families per space, the same `room-tone` glue and threshold bridges, the same `bpm`, `t0`, `seed`, ducking contract, and `credits.json`.

**Version 1 — Close and contained.** Beds sit lower (`room-tone` at `-27`, rain or wind at `-19`), `pan` near `0`, `lowPassHz` a little lower so the room feels enclosed and intimate. The viewer hears the speaker in a quiet room.

**Version 2 — Open and spacious.** The same beds raised slightly, `pan` set to the side the weather comes from, `lowPassHz` opened for more air, and `jCutLeadSec` / `lCutTrailSec` a little wider across thresholds. The space itself becomes more visible, with no new locations.

---

## 9. Voice, Beat, and Silence

Stage 6 renders the voice and records real `movementTimings` (`startSec`, `pauseStartSec`, `endSec`, `pauseIntent`). Ambience is the bed that makes those real pauses feel like a room rather than a gap:

- **Active speech:** bed-level ducking lowers every `role: 'ambience'` stem through `audio.ducking.db` and `duckUnderVoice: true`; cut `midGainDb` if rain or traffic blurs consonants.
- **Intentional pauses** (`thought_settle`, `emphasis_hold`, `scene_drift`, `cadence_close`): the bed returns gently and carries the room's life. Do not fill a deliberate silence with a new sound.
- **Stage 7** uses `movementTimings` as a reference and keeps visual acts retimeable, so a room-tone bridge can move with the final cut.
- **Stage 8** owns the master-clock lock: it binds the bed changes to the final scene boundaries, checks that every cut inside one space keeps a continuous bed, and verifies the room yields to the mastered voice.
- **Silence rule:** pure digital silence is almost never the answer inside a depicted space. Hold `room-tone` instead; save true quiet for a deliberate dramatic choice outside the room.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Leaving digital silence between two cuts in the same room | The edit feels hollow and artificial | Hold a continuous `room-tone` stem at about `-26` dB across the cut |
| Cutting straight from quiet interior to loud wind | The viewer feels shoved out of the room | Lead the wind in with `jCutLeadSec` and trail `room-tone` with `lCutTrailSec` |
| Running rain or city hum over speech without ducking | Words get buried and listening tires | Set `duckUnderVoice: true` and start `audio.ducking.db` around `-6` to `-8` |
| Switching from `rain-ambience` to `wind-ambience` with no visual cause | Spatial continuity breaks | Change bed only when the picture changes space, and justify it in the Stage 4 space map |
| Layering two similar beds at full level | The room turns into a wash | Lower one stem by several dB, use `fadeInSec` / `fadeOutSec`, or remove it |
| Putting `vinyl-crackle` over clean modern scenes | Period texture contradicts the image | Restrict `vinyl-crackle` to archival material and keep `room-tone` as the constant glue |
| Using `kind: 'audio_sfx'` for ambience slots | Wrong kind fails catalog filtering and locker inspection | Declare `kind: 'audio_ambience'` and reference `role: 'ambience'` in `audio.stems[]` |
| Calling `pin_asset` with `generator.type: 'ambience'` | Generator type is not in the enum and fails | Use `generator: { type: 'sfx', id: 'room-tone' | 'rain-ambience' | … }` with `kind: 'audio_ambience'` |

---

## 11. Audit Gates and Final Check Before Handoff

**10 Stage-1 motion/continuity gates** — ambience supplies spatial continuity:
1. Frame-0 Hero Presence — the room is already alive at Frame 0; no fade up from silence.
2. Persistent Cross-Beat Actors — one continuous bed mirrors one persistent space across beats.
3. **Velocity/Morph Match Links — direct partner for room-tone bridges:** bed overlaps carry the same continuity as matched visual motion.
4. Multi-Plane Depth Parallax — exterior beds should sit wider than interior room tone.
5. Living Camera & Zero Dead Holds — a continuous bed keeps holds alive without dead air.
6. Kinetic Typography Choreography — no weather swell for every word reveal.
7. Motion Primitive Diversity — room, weather, and period texture each have their own bed.
8. OkLab Color & Optical Post-FX — the acoustic air matches the grade's atmosphere.
9. **Procedural Score & Audio Sync — the direct gate for this subcategory:** real audio events and beat markers tied to `audio.bpm`, `audio.t0`, and the locked program.
10. Closing Resolution Hold & Breath — the final bed decays naturally with `audio.fadeOutSec` inside the closing hold.

**6 Stage-2 media/audio/licensing gates:**
1. `asset-manifest-pinned` — every `required: true` `audio_ambience` slot resolves to a SHA-256 blob or procedural entry.
2. `license-attribution-complete` — every library bed carries its license ID and required attribution.
3. `media-resolution-floor` — not applicable to audio; declared constraints still honored.
4. `video-fps-duration-fit` — not applicable to audio; equivalent check is that a `loop: true` bed covers its full stem span with no seam.
5. `audio-lufs-headroom` — mastered mix hits `loudnessTargetLufs` and keeps `≤ -0.5 dBTP` true peak.
6. `zero-network-at-render` — every resolved `localUri` is offline.

**Final check:**
- [ ] `credits.json` and `credits.md` list every used ambience asset with exact attribution text.
- [ ] Every cut within one space has continuous air; every bed change has a visible cause.
- [ ] Every report sits at the exact path in §4.1 with `Status: Pending review | Approved`.
- [ ] Every `.md.json` sidecar says exactly the same things as its `.md` file.
- [ ] Approval obtained before handoff; nothing passed downstream while pending.
- [ ] Zero runtime, length, bed-count, or quota targets anywhere in reports or payloads.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

**Plain-language notes map to small patches:**
- "The room goes dead between shots" → raise `room-tone` `gainDb` or extend its `lCutTrailSec` across the cut; use `plan_modification({ feedback, feedbackId?, timestampSec?, selectedVariantId?, project })` → `apply_modification({ project, plan, feedback?, feedbackId? })`, update the report and sidecar, and re-request approval.
- "The rain is drowning the narrator" → deepen `audio.ducking.db`, lower that stem's `gainDb`, or cut `midGainDb`; patch only that stem.
- "The transition from inside to outside feels abrupt" → widen `jCutLeadSec` on the exterior bed and `lCutTrailSec` on `room-tone`.
- "It sounds like two different places" → align `eq.lowPassHz` and the shared room bed across the affected scenes.
- If a patch creates an overlap seam, call `rollback_modification({ project, revisionId })` with an ID from `list_revisions({ project?, sessionId? })` and update the reports to match.

**"Make it sharper / 1080p" is not an ambience change.** Re-render the **same locked `.mvn` package** at higher picture quality; the `.mvn` checksum, every ambience stem, `audio.ducking`, and `credits.json` remain identical. Never re-pick beds for a quality re-render.
