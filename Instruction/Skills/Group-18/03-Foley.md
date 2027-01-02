# Skill 03 — Foley — Complete End-to-End Motion Film Guide

> **Subcategory:** Foley
> **Source category:** Sound
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/` (for example `01-Method-Narrative.md` + `07-Purpose-Documentary.md`); Stage 2 locks the actual pair from the request
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`

---

## 1. In Plain Words

Foley is the sound of real objects touching each other on screen: heels on a hard floor, a page turning, a sleeve brushing past, knuckles on wood, keys under fingers. It makes a picture feel like a place instead of a stack of images.

Foley is not a graphic effect. A **whoosh** is drawn in a studio to underline a wipe; a **cloth-swish** belongs to a real sleeve moving through real air. Organic texture has small unevenness — one step slightly heavier, one page slightly slower — and carries the acoustic character of the room.

**What the viewer should feel:** the weight of a body and its materials inside one believable space.
**The one rule that governs it:** every contact sound is tied to a visible contact at its exact frame, in the room the picture shows.

---

## 2. Rules That Never Change

1. **The director decides everything.** Choose every contact sound, performer texture, velocity, pitch, pan, and room glue yourself, and give a short reason in the report. Never ask the user to pick foley.
2. **No length, count, or quota targets.** Judge how much foley a scene needs by the visible contacts in it. Do not write hit-count goals, timing budgets, or extent buckets in notes or payloads. `vel`, `pitch`, `pan`, and `gainDb` are technical settings, not length targets.
3. **Normal delivery is already chosen silently:** 480p / 30 fps / `normal` / 16:9. Higher quality is a later re-render of the same locked `.mvn` package with the same checksum.
4. **Two finished films by default.** Same message, same facts, same ending, different foley treatment. 1–4 only when explicitly requested.
5. **Assets are author-owned.** Choose generator, library, or performed source and license yourself, with a short reason in the report.
6. **Slot-first authoring.** Declare pinned foley WAVs in `assets[]` with abstract `id`, `kind: 'audio_sfx'` (the schema has no `audio_foley` kind), `query`, `constraints`, and `license`; reference only via `assetSlot` on `audio.stems[]`. Use `audio.foleyHits[]` for deterministic procedural contact hits. Never embed remote URLs, keys, or paths.
7. **Determinism.** Same time + same `.mvn` → identical audio. Generator presets use a fixed `seed`; `foleyHits[]` are fixed event records driven by `audio.bpm`, `audio.t0`, and `audio.seed`. No `Math.random()`, wall clock, or network at render time.
8. **Voice is the clock.** Stage 6 records real `movementTimings`; Stage 8 locks contact hits against the final mastered voice so steps and paper never bury a spoken word.
9. **Visible approved reports.** Every stage writes under `<session-id>/REPORT/`, starts `Status: Pending review`, changes to `Status: Approved` only after approval, and never passes a pending report downstream. `.md.json` sidecars agree exactly with `.md` files.
10. **Plain wording** in reports and in the film.
11. **Sixteen audit gates** (10 Stage-1 motion/continuity + 6 Stage-2 media/audio/licensing). Every used asset needs a valid license, attribution, fit, offline local URI, and `credits.json` + `credits.md`.

**Foley-specific hard rules:**

- **Never** use a synthetic `whoosh` or `impact` where a real object should touch a real surface. Contact gets contact texture.
- **Never** make repeated contacts mechanically identical. Vary `vel`, `pitch`, and `pan` slightly within human range while keeping the gait or rhythm recognizable.
- **Never** change floor or material between shots of the same space. Wood stays wood; paper stays paper.
- **Never** place foley where the object is off screen and unmotivated. If a sound comes from outside the frame, establish the space first.
- **Never** let foley sit drier than the room. A small `room-tone` bed (from the Ambience skill) glues the contacts into the same acoustic space.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

**Leads** when the brief is about a person doing physical work in a real place: walking into an archive, turning pages at a desk, preparing a garment, closing a door. The viewer believes the room through its contacts, and the voice can stay sparse.

**Supports** when the brief is a lesson, product story, or documentary with human hands in frame. A few well-placed steps, a page turn, or a key cadence make the visuals honest without drawing attention to themselves.

**Stays out** when the film lives entirely in interfaces, abstract diagrams, or pure type with no physical bodies or surfaces. In that case, use Sound Effects for designed accents and declare no contact foley. Record the reason in Stage 2.

**In the two versions:** the same visible contacts produce sounds at the same frames with the same material identity. Version 1 can use closer, softer contact levels with tighter pan; Version 2 can give the contacts a touch more room reflection and dynamic range, without inventing new footsteps.

---

## 4. The Film From Start to Finish (All 11 Stages)

**1. Analyze Request.** Read the raw message for bodies, surfaces, materials, and physical actions: who walks on what, who touches what, which room they are in. In the visible "You want this…" line, name the physical world the viewer should hear. Ask `question` only for a genuine blocker; never ask which foley sounds to include. Write `<session-id>/REPORT/STAGE-1-Analyze-Request.md`; restate and get approval.

**2. Decide Methods & Config.** Lock one Method and one Purpose. Decide the material palette (hard floor, paper, fabric, wood, keys), the generator or library source for each contact family, the room glue, and the two version treatments. Write `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` + `.md.json` with a short reason for each choice; restate and get approval.

**3. Research & Information Gathering.** Verify the real surfaces named in the brief: a stone quay sounds different from a wooden floor, and a hardcover page turns differently from thin newsprint. If the brief names a specific tool or craft, check how it is handled. Write `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md`; restate and get approval.

**4. End-to-End Plan.** Map each scene's physical actions to contact families and identify what the floor, room size, and material stay constant across scene boundaries. Note where a sound bridge can carry the viewer from one room to the next. Write `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` (`Design.md`, `Plan.md`, `Todo.md`, `Plan.json`); restate and get approval.

**5. End-to-End Scripting (Voice & Clips).** In `Clips.md`, name the visible contact beside each shot: hand on the door, heel on the floor, page lifted. Keep spoken prose free of sound directions. Write `<session-id>/REPORT/STAGE-5-Continuous-Script/` (`voice.md`, `Clips.md`, `Script.json`); restate and get approval.

**6. Voice & Mastering.** Render the voice and record real `movementTimings` in `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` + `.md.json`. Note the phrase windows where footsteps and rustles must drop back so speech stays clear. Restate and get approval.

**7. Clips & Motion.** Build frame-level motion so footfalls, hand contacts, and cloth movement match the picture's real velocity and screen position. Keep acts retimeable for Stage 8. Write `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` + `.md.json` with `clipDirection` + `timingReference`; restate and get approval.

**8. Integrate & Sync.** Declare `audio_sfx` slots for generator or library contact WAVs, then author `audio.stems[]` with `role: 'sfx'`, `gainDb`, `pan`, `eq`, `jCutLeadSec`, `lCutTrailSec`, and `duckUnderVoice`. Author `audio.foleyHits[]` with `fx`, `atSec`, `dur`, `vel`, `pitch`, and `pan` for frame-accurate micro contacts. Match every hit to the visible frame and the same room tone. Write `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` + `.md.json` with `integration` + `programs`; restate and get approval.

**9. Review & Ingestion.** Listen for a step landing on the wrong foot, identical repeats, a paper rustle too loud under a sentence, or a door knock that sounds like it happened in a different room. Patch only the failing hit or stem. Write `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` + `.md.json` with `summary` + `findings`; restate and get approval.

**10. Production Prep.** Render both versions at 480p / 30 fps / `normal` / 16:9 from the locked `.mvn`. Verify contact sync frame by frame, room consistency, `loudnessTargetLufs`, headroom, `credits.json` + `credits.md`, and exact replay. Write `<session-id>/REPORT/STAGE-10-Production-Prep.md` + `.md.json` with `production` + `deliverables`; restate and get approval.

**11. Present & Feedback.** Show both versions with short plain labels. Turn a note like "the footsteps feel too even" into a small `vel`/`pitch` variation on the affected `foleyHits[]` entries, never a fresh sound pass. Write `<session-id>/REPORT/STAGE-11-Present-and-Feedback.md` + `.md.json` with `presentation` + `feedbackTranslation`; restate and get approval.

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

**Built-in deterministic foley WAV IDs** (pin with `pin_asset({ kind: 'audio_sfx', generator: { type: 'sfx', id, seed, durationSec? }, slotId, license? })`):
- `footstep-tap` — heel-and-toe hard-floor footsteps for a walking body.
- `paper-rustle` — high-passed crinkled paper with natural envelope swells for pages and print.
- `cloth-swish` — soft dual-swipe fabric movement for sleeves, coats, and cloth wipes.
- `door-knock` — resonant wooden double knock with a room reflection tail.
- `typing` — deterministic mechanical keystroke cadence for a desk or terminal scene.

All are CC0 (`{ id: 'CC0-1.0', author: 'Moven Procedural', attributionRequired: false }`), 44.1 kHz mono WAV, pinned by SHA-256 with a fixed `seed`.

**Procedural contact-hit path:** `audio.foleyHits[]` carries `id`, `fx` (`tick`, `click`, `doubleclick`, `pop`, `ding`, `chime`, `sparkle`, `whoosh`, `revswell`, `roll`, `boing`, `thud`), `atSec`, `dur`, `vel` (1–127), `pitch` (0.5–2.0), and `pan` (-1–1). Use `thud` for a soft body or book meeting a surface, `tick`/`click` for small contacts, `doubleclick` for a two-beat tap, `roll` for paper or fabric settling. This path is deterministic and fixed to `audio.bpm`, `audio.t0`, and `audio.seed`.

**Library and reference catalogs:** `search_assets({ query, category: 'Foley', kind: 'audio_sfx', limit, commercialSafeOnly: true })`. Catalog references for this subcategory are `tool-bbc-sfx`, `tool-hunyuanvideo-foley`, and `tool-mmaudio` — catalog references, **not** runtime tools. Prefer library foley when the brief centers on a specific rare material or craft that the built-in presets do not cover; verify license and attribution before pinning.

**Workflow:** declare `assets[]` with `kind: 'audio_sfx'`, `required: true`, `constraints: { commercialSafeOnly: true }`, and `license`; pin or resolve with `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`; verify with `inspect_locker({ kind: 'audio_sfx' })`; check `credits.json` + `credits.md` for exact attribution. Pair the contacts with a `room-tone` ambience stem so they share one acoustic space. Preview and export both read the same offline SHA-256 blob.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example 1 — Footsteps, a page, and a knock in an archive

**(a) Raw one-line user message:** `"Tell the story of the archivist who found the missing harbor ledger"`

**(b) `assets[]` slot declaration:**

```json
{
  "assets": [
    {
      "id": "foley-archive-steps",
      "kind": "audio_sfx",
      "query": "hard-floor heel-and-toe footsteps in a quiet archive room",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    },
    {
      "id": "foley-archive-page",
      "kind": "audio_sfx",
      "query": "paper page rustle, old ledger",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    },
    {
      "id": "foley-archive-knock",
      "kind": "audio_sfx",
      "query": "wooden double knock with room reflection",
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
    "bpm": 78,
    "t0": 0.0,
    "masterGainDb": -1.5,
    "fadeOutSec": 1.2,
    "seed": 1409,
    "loudnessTargetLufs": -23,
    "exportStems": true,
    "ducking": { "db": -7, "attackSec": 0.08, "releaseSec": 0.35 },
    "foleyHits": [
      { "id": "ledger-close", "fx": "thud", "atSec": 12.4, "dur": 0.3, "vel": 78, "pitch": 0.92, "pan": 0.12 },
      { "id": "finger-tap", "fx": "tick", "atSec": 13.1, "dur": 0.05, "vel": 62, "pitch": 1.04, "pan": -0.05 }
    ],
    "stems": [
      {
        "id": "foley-steps-aisle",
        "role": "sfx",
        "assetSlot": "foley-archive-steps",
        "startSec": 1.6,
        "gainDb": -13,
        "pan": -0.2,
        "duckUnderVoice": true,
        "eq": { "highPassHz": 110, "lowGainDb": -1, "highGainDb": -3 }
      },
      {
        "id": "foley-ledger-page",
        "role": "sfx",
        "assetSlot": "foley-archive-page",
        "startSec": 9.8,
        "gainDb": -11,
        "pan": 0.12,
        "duckUnderVoice": true,
        "eq": { "highPassHz": 240, "highGainDb": -2 }
      },
      {
        "id": "foley-office-knock",
        "role": "sfx",
        "assetSlot": "foley-archive-knock",
        "startSec": 16.2,
        "gainDb": -10,
        "pan": 0.35,
        "lCutTrailSec": 0.4,
        "duckUnderVoice": true,
        "eq": { "lowPassHz": 7000, "lowGainDb": 1 }
      }
    ]
  }
}
```

**(d) Tool calls:** `pin_asset` for `footstep-tap`, `paper-rustle`, and `door-knock` with `generator: { type: 'sfx', id, seed: 1409 }`, then `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })` and `inspect_locker({ kind: 'audio_sfx' })`.

**(e) Weak vs considered:** A weak use puts a cinematic `impact` when the ledger is found and keeps footsteps at identical volume over every sentence. A considered use ties `footstep-tap` to visible strides, dips it under narration with `duckUnderVoice`, saves `paper-rustle` for the exact page turn, and gives the closing `door-knock` a `pan` toward the door's side of frame.

### Example 2 — Desk contacts for a restoration craft film

**(a) Raw one-line user message:** `"Show what it feels like to work at a quiet book restoration desk"`

**(b) `assets[]` slot declaration:**

```json
{
  "assets": [
    {
      "id": "foley-desk-paper",
      "kind": "audio_sfx",
      "query": "soft paper rustle and page handling",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    },
    {
      "id": "foley-desk-cloth",
      "kind": "audio_sfx",
      "query": "soft cotton cloth swish",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    },
    {
      "id": "foley-desk-typing",
      "kind": "audio_sfx",
      "query": "gentle mechanical key cadence",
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
    "bpm": 84,
    "t0": 0.0,
    "masterGainDb": -1.0,
    "fadeOutSec": 1.0,
    "seed": 2215,
    "loudnessTargetLufs": -14,
    "exportStems": true,
    "foleyHits": [
      { "id": "brush-lift", "fx": "roll", "atSec": 4.6, "dur": 0.4, "vel": 68, "pitch": 1.0, "pan": -0.15 },
      { "id": "tool-set-down", "fx": "click", "atSec": 7.9, "dur": 0.07, "vel": 74, "pitch": 0.94, "pan": 0.18 }
    ],
    "stems": [
      {
        "id": "foley-paper-turn",
        "role": "sfx",
        "assetSlot": "foley-desk-paper",
        "startSec": 2.3,
        "gainDb": -14,
        "pan": -0.1,
        "duckUnderVoice": true,
        "eq": { "highPassHz": 200, "highGainDb": -3 }
      },
      {
        "id": "foley-cloth-wipe",
        "role": "sfx",
        "assetSlot": "foley-desk-cloth",
        "startSec": 4.6,
        "gainDb": -16,
        "pan": -0.15,
        "duckUnderVoice": true,
        "eq": { "lowPassHz": 6500, "highGainDb": -2 }
      },
      {
        "id": "foley-catalog-keys",
        "role": "sfx",
        "assetSlot": "foley-desk-typing",
        "startSec": 9.2,
        "gainDb": -18,
        "pan": 0.2,
        "duckUnderVoice": true,
        "eq": { "highPassHz": 160, "midGainDb": -3, "highGainDb": -2 }
      }
    ]
  }
}
```

**(d) Tool calls:** `pin_asset` for `paper-rustle`, `cloth-swish`, and `typing` with `generator: { type: 'sfx', id, seed: 2215 }`, then `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`.

**(e) Weak vs considered:** A weak use plays `typing` continuously as generic office background even when no one touches a keyboard. A considered use places `paper-rustle` on the lifted page, `cloth-swish` on the wiping hand, and `typing` only during the visible catalog entry, with `midGainDb: -3` to protect the voice.

### Example 3 — Fabric, steps, and a door for a fitting scene

**(a) Raw one-line user message:** `"Follow a tailor preparing a jacket for its first fitting"`

**(b) `assets[]` slot declaration:**

```json
{
  "assets": [
    {
      "id": "foley-tailor-cloth",
      "kind": "audio_sfx",
      "query": "soft wool fabric swish on a sleeve",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    },
    {
      "id": "foley-tailor-steps",
      "kind": "audio_sfx",
      "query": "hard-floor footsteps approaching a fitting room",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    },
    {
      "id": "foley-tailor-knock",
      "kind": "audio_sfx",
      "query": "wooden double knock on a fitting room door",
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
    "bpm": 90,
    "t0": 0.0,
    "masterGainDb": -1.2,
    "fadeOutSec": 1.1,
    "seed": 3317,
    "loudnessTargetLufs": -14,
    "exportStems": true,
    "foleyHits": [
      { "id": "sleeve-brush", "fx": "roll", "atSec": 5.4, "dur": 0.35, "vel": 64, "pitch": 0.96, "pan": -0.12 },
      { "id": "chalk-tap", "fx": "doubleclick", "atSec": 8.2, "dur": 0.16, "vel": 70, "pitch": 1.06, "pan": 0.1 }
    ],
    "stems": [
      {
        "id": "foley-jacket-sleeve",
        "role": "sfx",
        "assetSlot": "foley-tailor-cloth",
        "startSec": 5.4,
        "gainDb": -15,
        "pan": -0.12,
        "duckUnderVoice": true,
        "eq": { "lowPassHz": 7000, "highGainDb": -2 }
      },
      {
        "id": "foley-approach-steps",
        "role": "sfx",
        "assetSlot": "foley-tailor-steps",
        "startSec": 10.5,
        "gainDb": -14,
        "pan": 0.25,
        "jCutLeadSec": 0.3,
        "duckUnderVoice": true,
        "eq": { "highPassHz": 100, "lowGainDb": -1 }
      },
      {
        "id": "foley-fitting-knock",
        "role": "sfx",
        "assetSlot": "foley-tailor-knock",
        "startSec": 12.1,
        "gainDb": -11,
        "pan": 0.35,
        "lCutTrailSec": 0.45,
        "duckUnderVoice": true,
        "eq": { "lowPassHz": 6500, "lowGainDb": 1 }
      }
    ]
  }
}
```

**(d) Tool calls:** `pin_asset` for `cloth-swish`, `footstep-tap`, and `door-knock` with `generator: { type: 'sfx', id, seed: 3317 }`, then `resolve_asset_slots` and `inspect_locker({ kind: 'audio_sfx' })`.

**(e) Weak vs considered:** A weak use adds a graphic `whoosh` for the jacket sleeve and leaves the knock bone dry. A considered use chooses `cloth-swish` for real fabric, lets `footstep-tap` lead the picture cut with `jCutLeadSec` so the room arrives before the door, and gives `door-knock` a `lCutTrailSec` tail in the same space.

---

## 7. Craft Parameters and Tuning Guide

| Field | Range / values | Meaning and good starting point | Overuse sign |
|---|---|---|---|
| `stems[].gainDb` | dB, e.g. `-20` to `-9` | Level of the contact stem before mastering. Start `-14` for steps and paper, `-11` for a clear knock. | Contacts louder than the spoken line |
| `foleyHits[].vel` | `1`–`127` | Velocity or hit strength. Start `65`–`90`; vary neighboring steps by roughly 8–18 points so a gait feels human. | Every hit pinned at `127`, or random jumps that break the rhythm |
| `foleyHits[].pitch` | `0.5`–`2.0` multiplier | Pitch shift around the base sound. Keep `0.92`–`1.08` for the same material; go lower for heavier weight, higher for lighter surfaces. | Pitch swings make the same floor change material |
| `foleyHits[].pan` | `-1` to `1` | Stereo position matched to the object's side of frame. Keep a body's steps moving with its screen travel. | Knock comes from the opposite side of the door |
| `foleyHits[].atSec` | seconds aligned to picture | Exact frame of the contact. Place heel strikes on the frame the foot lands, not when it lifts. | Sound leads or trails the visible touch |
| `foleyHits[].dur` | seconds | Length of the single procedural hit. Keep it close to the real contact plus its short decay. | Long tails smear into the next step |
| `foleyHits[].fx` | `tick`, `click`, `doubleclick`, `pop`, `ding`, `chime`, `sparkle`, `whoosh`, `revswell`, `roll`, `boing`, `thud` | Fixed procedural hit name. Use `thud` for weight, `tick`/`click` for small contacts, `roll` for soft fabric or paper settling. | A `boing` or `sparkle` in a grounded scene |
| `stems[].eq.highPassHz` | 20–2000 Hz | Clears low rumble from paper and cloth; start `110`–`240` for steps and rustles. | Footsteps lose their floor weight |
| `stems[].eq.lowPassHz` | 500–20000 Hz | Softens sharp fabric or paper tops; start `6500`–`8000` for close desk work. | Paper sounds like sandpaper |
| `stems[].eq.lowGainDb` / `midGainDb` / `highGainDb` | `-12` to `+12` dB | Band shaping. Lift `lowGainDb` slightly on `door-knock`; cut `midGainDb` when contact overlaps speech. | Boomy knocks or hissy rustles |
| `stems[].jCutLeadSec` / `lCutTrailSec` | seconds ≥ 0 | Leads incoming footsteps across a cut or lets a knock's room tail carry past it. Use to hold spatial continuity. | Two rooms' footsteps overlap into a double step |
| `stems[].duckUnderVoice` | `true` / `false` | RMS-linked attenuation against the active voice envelope. Set `true` on repeated contacts. | Footsteps obscure sentences |
| `audio.loudnessTargetLufs` | `-14` / `-16` / `-23` | Integrated target; mixer soft-limits true peak to `≤ -1.0 dBTP`. Choose by delivery channel before setting foley levels. | `-23` web mix makes subtle foley inaudible |

---

## 8. Two Versions That Stay on Brief

**Shared invariants:** the same contact events at the same frames, the same `fx` choices and generator IDs, the same floor and material identity, the same `bpm`, `t0`, `seed`, room bed, and `credits.json`.

**Version 1 — Close and dry.** Contacts at `-15` to `-13` dB, `pan` close to center, `highGainDb: -2`, short `lCutTrailSec`. The viewer feels beside the object, with little room around it.

**Version 2 — Roomier and more physical.** The same contacts raised slightly, steps panned along the walking path, a slightly longer `lCutTrailSec` on `door-knock`, and `lowGainDb: 1` to give wood more body. The room becomes part of the performance without adding new hits.

---

## 9. Voice, Beat, and Silence

Stage 6 records real `movementTimings` (`startSec`, `pauseStartSec`, `endSec`, `pauseIntent`) from the rendered voice. Foley belongs to the physical world, so it must yield to speech without disappearing:

- **During spoken phrases:** set `duckUnderVoice: true` on contact stems and cut `midGainDb` slightly; keep repeated footsteps quiet enough to read as presence, not competition.
- **During intentional pauses** (`thought_settle`, `emphasis_hold`, `scene_drift`, `cadence_close`): let the page turn, cloth brush, or knock carry the room's truth. A deliberate footstep in a quiet pause often says more than a line of text.
- **Stage 7** uses `movementTimings` as a reference and keeps acts retimeable so a contact can track a revised footfall without rebuilding motion.
- **Stage 8** locks the final master clock: every `atSec` and `startSec` is checked against the final picture frame and mastered voice, and the room bed holds across cuts.
- **Silence rule:** when no one touches anything, do not invent foley. Let `room-tone` hold the space.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Using `whoosh` for a sleeve or `impact` for a door | The sound reads as graphic design, not a real object | Choose `cloth-swish` or `door-knock` and match the material |
| Setting all `foleyHits[].vel` to the same value | Footsteps sound like a machine | Vary `vel` within a human range and shift `pitch` slightly |
| Running `typing` under a whole scene as filler | The viewer hears a keyboard that is not on screen | Place `typing` only over visible keystrokes, with `duckUnderVoice: true` |
| Changing the floor sound between shots of the same room | Spatial continuity breaks | Keep the same generator ID and EQ family across the space |
| Placing the heel strike when the foot lifts | Contact feels off by a beat | Align `atSec` to the frame of touchdown |
| Mixing foley completely dry over a reverberant picture | The room feels fake | Add a `room-tone` ambience stem and a modest `lCutTrailSec` |
| Asking for `kind: 'audio_foley'` in `assets[]` | Illegal kind, slot fails validation | Use `kind: 'audio_sfx'`; foley is a discipline, not a schema kind |
| Confusing `audio.foleyHits[].fx` with generator IDs | Silent hit or generator "not found" | `pin_asset` uses `footstep-tap` / `paper-rustle` / `cloth-swish` / `door-knock` / `typing`; `foleyHits[].fx` uses `thud`, `tick`, `roll`, `click`, `doubleclick` … |

---

## 11. Audit Gates and Final Check Before Handoff

**10 Stage-1 motion/continuity gates** — foley makes the physical world believable:
1. Frame-0 Hero Presence — the first visible contact, if any, is ready at Frame 0.
2. Persistent Cross-Beat Actors — one consistent material identity follows the person or object across beats.
3. **Velocity/Morph Match Links — direct visual partner for contact timing:** step and hand velocity carry across linked cuts.
4. Multi-Plane Depth Parallax — `pan` and room tail match the subject's depth in frame.
5. Living Camera & Zero Dead Holds — real contacts replace dead air with lived presence.
6. Kinetic Typography Choreography — contacts belong to bodies, not to word reveals.
7. Motion Primitive Diversity — steps, paper, cloth, and wood each carry their own texture.
8. OkLab Color & Optical Post-FX — acoustic warmth matches the room's light and grade.
9. **Procedural Score & Audio Sync — the direct gate for this subcategory:** real audio events and beat markers tied to `audio.bpm`, `audio.t0`, and the locked program.
10. Closing Resolution Hold & Breath — the last contact settles with its natural room tail inside the closing hold.

**6 Stage-2 media/audio/licensing gates:**
1. `asset-manifest-pinned` — every `required: true` foley slot resolves to a SHA-256 blob or procedural entry.
2. `license-attribution-complete` — every library foley recording carries its license and required attribution.
3. `media-resolution-floor` — not applicable to audio; declared constraints still honored.
4. `video-fps-duration-fit` — not applicable to audio; equivalent check is that each contact stem covers its `startSec`–`endSec` span.
5. `audio-lufs-headroom` — mastered mix hits `loudnessTargetLufs` and keeps `≤ -0.5 dBTP` true peak.
6. `zero-network-at-render` — every resolved `localUri` is offline.

**Final check:**
- [ ] `credits.json` and `credits.md` list every used foley asset with exact attribution text.
- [ ] Every contact matches a visible touch on the exact frame in both versions.
- [ ] Every report sits at the exact path in §4.1 with `Status: Pending review | Approved`.
- [ ] Every `.md.json` sidecar says exactly the same things as its `.md` file.
- [ ] Approval obtained before handoff; nothing passed downstream while pending.
- [ ] Zero runtime, length, hit-count, or quota targets anywhere in reports or payloads.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

**Plain-language notes map to small patches:**
- "The footsteps feel robotic" → vary `vel` and `pitch` on the affected `foleyHits[]` or place a second generator stem with a different `seed`; call `plan_modification({ feedback, feedbackId?, timestampSec?, selectedVariantId?, project })` → `apply_modification({ project, plan, feedback?, feedbackId? })`, update the report and `.md.json`, and re-request approval.
- "The page turn is too loud" → lower that stem's `gainDb` or raise `eq.highPassHz` to reduce body; patch only that stem.
- "The knock is in the wrong place" → fix `pan` or `startSec` on that stem and check `lCutTrailSec` against the room.
- "It sounds like two different rooms" → align `eq.lowPassHz`, `lCutTrailSec`, and the `room-tone` bed across scenes.
- If a patch breaks sync, call `rollback_modification({ project, revisionId })` using an ID from `list_revisions({ project?, sessionId? })` and update the reports to match.

**"Make it sharper / 1080p" is not a foley change.** Re-render the **same locked `.mvn` package** at higher picture quality; the `.mvn` checksum, every `foleyHits[]` record, every contact stem, and `credits.json` stay identical. Never re-pick foley for a quality re-render.
