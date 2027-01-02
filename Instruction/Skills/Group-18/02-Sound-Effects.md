# Skill 02 — Sound Effects — Complete End-to-End Motion Film Guide

> **Subcategory:** Sound effects
> **Source category:** Sound
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/` (for example `02-Method-Descriptive.md` + `05-Purpose-Product-Ad.md`); Stage 2 locks the actual pair from the request
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`

---

## 1. In Plain Words

Sound effects are the designed sounds that point the eye: a sweep before a wipe, a clean click on a button, a low hit when the picture turns, a bell when the ending settles. They are not recorded objects in a room — they are graphic marks made of sound.

One effect should land on one visible action. **J-cut** means the sound starts before the picture cut; **L-cut** means it carries past the cut. That lead and trail make an edit feel connected instead of snapped together.

**What the viewer should feel:** every cut and reveal has weight, and no sound arrives without a reason.
**The one rule that governs it:** an effect marks a real picture event at its exact frame, never decorates an empty gap.

---

## 2. Rules That Never Change

1. **The director decides everything.** Choose every effect, its level, pan, EQ, lead, and trail yourself, and give a short reason in the report. Never ask the user to pick sounds.
2. **No length, count, or quota targets.** Judge how many effects a film needs by its visible actions. Do not write effect-count goals, timing budgets, or extent buckets in notes or payloads. `gainDb`, `jCutLeadSec`, `lCutTrailSec`, and `vel` are technical settings, not length targets.
3. **Normal delivery is already chosen silently:** 480p / 30 fps / `normal` / 16:9. Higher quality is a later re-render of the same locked `.mvn` package with the same checksum.
4. **Two finished films by default.** Same message, same facts, same ending, different sound making. 1–4 only when explicitly requested.
5. **Assets are author-owned.** Select the source and license yourself and give a short reason in the report.
6. **Slot-first authoring.** Declare effects in `assets[]` with abstract `id`, `kind: 'audio_sfx'`, `query`, `constraints`, and `license`; reference only via `assetSlot` on `audio.stems[]`. Resolve via `resolve_asset_slots` into SHA-256 blobs in `AssetLocker`. Never embed remote URLs, keys, or paths.
7. **Determinism.** Same time + same `.mvn` → identical audio. Generator SFX use `pin_asset` with a fixed `seed`; `audio.foleyHits[]` are fixed event records driven by `audio.bpm`, `audio.t0`, and `audio.seed`. No `Math.random()`, wall clock, or network at render time.
8. **Voice is the clock.** Stage 6 records real `movementTimings`; Stage 8 locks effect accents against them so no hit lands on the spoken word that carries the meaning.
9. **Visible approved reports.** Every stage writes under `<session-id>/REPORT/`, starts `Status: Pending review`, changes to `Status: Approved` only after approval, and never passes a pending report downstream. `.md.json` sidecars agree exactly with `.md` files.
10. **Plain wording** in reports and in the film.
11. **Sixteen audit gates** (10 Stage-1 motion/continuity + 6 Stage-2 media/audio/licensing). Every used asset needs a valid license, attribution, fit, offline local URI, and `credits.json` + `credits.md`.

**Sound-effects-specific hard rules:**

- **Never** stack two effects on one picture cut. One clear accent beats a pile of layers.
- **Never** let an effect cover a key spoken word. Move the accent to the pause or the cut instead.
- **Never** use a rise or impact as a substitute for a weak transition. Fix the transition first.
- **Never** fill every beat with a tick. Restraint makes the important hit land.
- **Never** export an unresolved or NC-licensed effect into the final mix.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

**Leads** when the brief is about an interface, a kinetic title, a system coming alive, or a graphic transformation. Here effects are the main audible texture: clicks and pops make the screen feel touchable, sweeps bind one layout to the next, and one clean resolve marks the end.

**Supports** when the brief is a story, lesson, or documentary. Effects become sparse punctuation: a single sweep across a scene change, a low hit on the turn, a soft chime at the resolve. Under narration they sit well below the voice.

**Stays out** when the brief asks for an unadorned observation of real people in a real place. In that case, hand the sound to ambience and foley and declare no `role: 'sfx'` stems. Record the choice in Stage 2 with a short reason.

**In the two versions:** the same visible actions get the same effect types and the same accent positions. Version 1 uses quieter, closer effects with minimal panning; Version 2 uses wider sweeps and a stronger low hit on the main turn, without adding new effect events.

---

## 4. The Film From Start to Finish (All 11 Stages)

**1. Analyze Request.** Read the raw brief for visible actions, cuts, reveals, and interface gestures. In the visible "You want this…" line, name what the viewer will see that should make a sound. Ask `question` only for a genuine blocker; never ask which effects to use. Write `<session-id>/REPORT/STAGE-1-Analyze-Request.md`; restate and get approval.

**2. Decide Methods & Config.** Lock one Method and one Purpose. Decide the effect vocabulary (for example clean UI ticks and soft sweeps, or cinematic risers and sub impacts), the two stems paths (generator WAVs vs `audio.foleyHits[]`), and the two version treatments. Write `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` + `.md.json` with a short reason for each choice; restate and get approval.

**3. Research & Information Gathering.** If the brief names a real product, device, or interface gesture, verify how it actually behaves so the sound matches the action. For licensed libraries, verify license terms and attribution. Write `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md`; restate and get approval.

**4. End-to-End Plan.** For every scene transition and reveal, name the one effect family and its job: lead into the cut, accent the cut, or trail out of it. Attach each to a transition's semantic motivation and velocity bridge, not to an arbitrary cue list. Write `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` (`Design.md`, `Plan.md`, `Todo.md`, `Plan.json`); restate and get approval.

**5. End-to-End Scripting (Voice & Clips).** In `Clips.md`, mark the exact visible action that each effect answers: a button press, a card arrival, a scene change, a title landing. Keep the spoken prose free of sound instructions. Write `<session-id>/REPORT/STAGE-5-Continuous-Script/` (`voice.md`, `Clips.md`, `Script.json`); restate and get approval.

**6. Voice & Mastering.** Render the voice and record real `movementTimings` in `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` + `.md.json`. Note the `pauseStartSec` windows where an accent can land without stepping on a key word. Restate and get approval.

**7. Clips & Motion.** Realize frame-level motion and transition timing, keeping acts retimeable. Align the exit velocity of each scene with the entry velocity of the next so a J-cut or L-cut effect has a real motion seam to bridge. Write `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` + `.md.json` with `clipDirection` + `timingReference`; restate and get approval.

**8. Integrate & Sync.** Declare `audio_sfx` slots in `assets[]`, pin generator WAVs or resolve library assets, and author `audio.stems[]` with `role: 'sfx'`, `startSec`, `gainDb`, `pan`, `eq`, `jCutLeadSec`, `lCutTrailSec`, and `duckUnderVoice` where speech is present. Use `audio.foleyHits[]` for procedural micro accents (`fx`, `atSec`, `dur`, `vel`, `pitch`, `pan`). Check every accent against the locked picture cut and final mastered voice. Write `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` + `.md.json` with `integration` + `programs`; restate and get approval.

**9. Review & Ingestion.** Watch and listen for an effect arriving early or late, a hit too loud over narration, a harsh high end, or a stereo sweep that jumps across the frame the wrong way. Patch only the failing stem or hit record. Write `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` + `.md.json` with `summary` + `findings`; restate and get approval.

**10. Production Prep.** Render both versions at 480p / 30 fps / `normal` / 16:9 from the locked `.mvn`. Verify cut sync, J/L seams, `loudnessTargetLufs`, true-peak headroom, `credits.json` + `credits.md`, and exact replay. Write `<session-id>/REPORT/STAGE-10-Production-Prep.md` + `.md.json` with `production` + `deliverables`; restate and get approval.

**11. Present & Feedback.** Show both versions with short plain labels. Turn a note like "the sweep is too sharp" into a targeted `gainDb`, `eq.highGainDb`, or `jCutLeadSec` patch, never a new cue sheet. Write `<session-id>/REPORT/STAGE-11-Present-and-Feedback.md` + `.md.json` with `presentation` + `feedbackTranslation`; restate and get approval.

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

**Built-in deterministic generator IDs** (pin with `pin_asset({ kind: 'audio_sfx', generator: { type: 'sfx', id, seed, durationSec? }, slotId, license? })`):
- `whoosh` — swept band-limited air for wipes, whips, card entrances.
- `impact` — low thump plus transient burst for a turning cut.
- `riser` — ascending harmonic sweep into a reveal or scene change.
- `pop` — clean short bubble for badge or tooltip arrivals.
- `click` — damped mechanical click for cursor actions and button presses.
- `glitch` — stepped digital stutter for error or data-break transitions.
- `typing` — deterministic keystroke cadence for terminal and search demos.
- `bass-drop` — smooth sub-bass descent for a reveal.
- `chime` — warm bell triad for confirmations and end cards.

These presets are CC0 (`{ id: 'CC0-1.0', author: 'Moven Procedural', attributionRequired: false }`), 44.1 kHz mono WAV, and pinned by SHA-256 with a fixed `seed`.

**Procedural micro-hit path:** `audio.foleyHits[]` uses the fixed `fx` names `tick`, `click`, `doubleclick`, `pop`, `ding`, `chime`, `sparkle`, `whoosh`, `revswell`, `roll`, `boing`, `thud`, with `atSec`, `dur`, `vel` (1–127), `pitch` (0.5–2.0), and `pan` (-1–1). This path is ideal for beat-locked UI accents that must follow `audio.bpm` and `audio.t0`. For recorded-object contact sounds, use the Foley skill instead.

**Library path:** `search_assets({ query, category: 'Sound effects', kind: 'audio_sfx', limit, commercialSafeOnly: true })`. Catalog references for this subcategory are `tool-sonniss-gdc`, `tool-freesound-api`, and `tool-kenney-audio` — catalog references, **not** runtime tools. Reject anything without a clear commercial license or author.

**Workflow:** declare `assets[]` with `kind: 'audio_sfx'`, `required: true`, `constraints: { commercialSafeOnly: true }`, and `license`; pin or resolve with `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`; confirm with `inspect_locker({ kind: 'audio_sfx' })`; verify `credits.json` + `credits.md` preserve any required attribution. Preview and export both read the same offline SHA-256 blob.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example 1 — Interface taps for an approval flow

**(a) Raw one-line user message:** `"Show users how a one-tap invoice approval works"`

**(b) `assets[]` slot declaration:**

```json
{
  "assets": [
    {
      "id": "sfx-ui-click",
      "kind": "audio_sfx",
      "query": "clean tactile click for button press",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    },
    {
      "id": "sfx-ui-pop",
      "kind": "audio_sfx",
      "query": "soft clean pop for approval badge arrival",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    },
    {
      "id": "sfx-resolve-chime",
      "kind": "audio_sfx",
      "query": "warm minimal bell chime for confirmed state",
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
    "bpm": 108,
    "t0": 0.0,
    "masterGainDb": -1.0,
    "fadeOutSec": 0.8,
    "seed": 512,
    "loudnessTargetLufs": -14,
    "exportStems": true,
    "foleyHits": [
      { "id": "tap-approve", "fx": "click", "atSec": 3.2, "dur": 0.08, "vel": 86, "pitch": 1.0, "pan": -0.1 },
      { "id": "badge-in", "fx": "pop", "atSec": 3.45, "dur": 0.14, "vel": 72, "pitch": 1.1, "pan": 0.15 }
    ],
    "stems": [
      {
        "id": "sfx-tap-button",
        "role": "sfx",
        "assetSlot": "sfx-ui-click",
        "startSec": 3.2,
        "gainDb": -9,
        "pan": -0.1,
        "eq": { "highPassHz": 180, "lowGainDb": -2, "midGainDb": 0, "highGainDb": 1 }
      },
      {
        "id": "sfx-approved",
        "role": "sfx",
        "assetSlot": "sfx-resolve-chime",
        "startSec": 3.45,
        "gainDb": -13,
        "pan": 0,
        "lCutTrailSec": 0.4,
        "duckUnderVoice": true,
        "eq": { "highPassHz": 120, "highGainDb": -2 }
      }
    ]
  }
}
```

**(d) Tool calls:** `pin_asset({ kind: 'audio_sfx', generator: { type: 'sfx', id: 'click', seed: 512 }, slotId: 'sfx-ui-click' })`, `pin_asset({ kind: 'audio_sfx', generator: { type: 'sfx', id: 'chime', seed: 512 }, slotId: 'sfx-resolve-chime' })`, then `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`.

**(e) Weak vs considered:** A weak use fires three bright pops on one tap and adds a swoosh to a static screen. A considered use puts one `click` on the exact press frame, one `pop` when the badge appears, and lets the `chime` trail slightly past the cut with `lCutTrailSec`.

### Example 2 — Cut accents for a bold title sequence

**(a) Raw one-line user message:** `"Introduce our new research lab with a bold title film"`

**(b) `assets[]` slot declaration:**

```json
{
  "assets": [
    {
      "id": "sfx-title-riser",
      "kind": "audio_sfx",
      "query": "ascending tension sweep into a reveal",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    },
    {
      "id": "sfx-title-impact",
      "kind": "audio_sfx",
      "query": "low cinematic impact on the main picture cut",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    },
    {
      "id": "sfx-title-whoosh",
      "kind": "audio_sfx",
      "query": "smooth airy sweep for a graphic wipe",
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
    "bpm": 92,
    "t0": 0.0,
    "masterGainDb": -1.0,
    "fadeOutSec": 1.0,
    "seed": 907,
    "loudnessTargetLufs": -14,
    "exportStems": true,
    "stems": [
      {
        "id": "sfx-wipe-in",
        "role": "sfx",
        "assetSlot": "sfx-title-whoosh",
        "startSec": 2.4,
        "gainDb": -11,
        "pan": -0.35,
        "jCutLeadSec": 0.28,
        "lCutTrailSec": 0.2,
        "eq": { "highPassHz": 220, "lowGainDb": -3, "highGainDb": -1 }
      },
      {
        "id": "sfx-build",
        "role": "sfx",
        "assetSlot": "sfx-title-riser",
        "startSec": 4.1,
        "gainDb": -14,
        "pan": 0,
        "lCutTrailSec": 0.15,
        "eq": { "lowPassHz": 9000, "highGainDb": -3 }
      },
      {
        "id": "sfx-cut-hit",
        "role": "sfx",
        "assetSlot": "sfx-title-impact",
        "startSec": 6.2,
        "gainDb": -7,
        "pan": 0,
        "eq": { "highPassHz": 30, "lowGainDb": 2, "midGainDb": -1, "highGainDb": -2 }
      }
    ]
  }
}
```

**(d) Tool calls:** `pin_asset` for `riser`, `impact`, and `whoosh` with `generator: { type: 'sfx', id, seed: 907 }`, then `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`.

**(e) Weak vs considered:** A weak use lands the impact a frame late and puts a riser on every title card. A considered use leads the whoosh in with `jCutLeadSec` so it matches the wipe's entrance velocity, cuts the riser cleanly at the turn, and gives the single `impact` a raised low end on the exact picture cut.

### Example 3 — Restrained accents under a documentary turn

**(a) Raw one-line user message:** `"Tell the story of a night shift dispatcher who gets the call that changes everything"`

**(b) `assets[]` slot declaration:**

```json
{
  "assets": [
    {
      "id": "sfx-dispatch-whoosh",
      "kind": "audio_sfx",
      "query": "soft airy transition sweep, restrained for narration",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    },
    {
      "id": "sfx-dispatch-impact",
      "kind": "audio_sfx",
      "query": "deep sub hit for the story's turn",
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
    "bpm": 76,
    "t0": 0.0,
    "masterGainDb": -1.5,
    "fadeOutSec": 1.4,
    "seed": 2280,
    "loudnessTargetLufs": -23,
    "exportStems": true,
    "ducking": { "db": -6, "attackSec": 0.09, "releaseSec": 0.4 },
    "stems": [
      {
        "id": "sfx-scene-bridge",
        "role": "sfx",
        "assetSlot": "sfx-dispatch-whoosh",
        "startSec": 8.6,
        "gainDb": -19,
        "pan": 0.1,
        "jCutLeadSec": 0.5,
        "lCutTrailSec": 0.55,
        "duckUnderVoice": true,
        "eq": { "highPassHz": 140, "lowGainDb": -2, "highGainDb": -4 }
      },
      {
        "id": "sfx-turn-hit",
        "role": "sfx",
        "assetSlot": "sfx-dispatch-impact",
        "startSec": 14.8,
        "gainDb": -15,
        "pan": 0,
        "duckUnderVoice": true,
        "eq": { "lowPassHz": 6000, "lowGainDb": 1, "highGainDb": -5 }
      }
    ]
  }
}
```

**(d) Tool calls:** `pin_asset` for `whoosh` and `impact` with fixed `seed: 2280`, then `resolve_asset_slots` and `inspect_locker({ kind: 'audio_sfx' })`.

**(e) Weak vs considered:** A weak use slams a cinematic boom over the dispatcher's first line about the call. A considered use holds the sub hit until the intentional pause after the line, with `highGainDb: -5` so it stays felt rather than sharp.

---

## 7. Craft Parameters and Tuning Guide

| Field | Range / values | Meaning and good starting point | Overuse sign |
|---|---|---|---|
| `stems[].gainDb` | dB, e.g. `-20` to `-7` | Level of the effect stem before mastering. Start `-12` for UI clicks, `-9` for a main cut impact, `-18` under narration. | Effect startles the listener or masks speech |
| `stems[].pan` | `-1` (left) to `1` (right) | Stereo position; match the on-screen direction of motion. A wipe moving left to right should sweep left to right. | Sound moves opposite to the picture |
| `stems[].jCutLeadSec` | seconds ≥ 0, e.g. `0.15`–`0.5` | Starts the effect before the picture cut so incoming space is felt first. Use for sweeps and incoming ambience-like tails. | Two effects overlap at the seam and smear |
| `stems[].lCutTrailSec` | seconds ≥ 0, e.g. `0.2`–`0.7` | Carries the effect past the picture cut so the outgoing action fades naturally. | Chime or whoosh rings into the next beat |
| `stems[].eq.highPassHz` | 20–2000 Hz | Removes low mud from clicks and whooshes; start `120`–`220` for UI sounds. | Click loses its body and sounds like a tick |
| `stems[].eq.lowPassHz` | 500–20000 Hz | Tames harsh tops on risers and impacts under voice; start `6000`–`9000` for documentary accents. | Air and consonants feel dull |
| `stems[].eq.lowGainDb` / `midGainDb` / `highGainDb` | `-12` to `+12` dB | Three-band shaping. Boost `lowGainDb` slightly on `impact`, cut `midGainDb` when the voice is near, cut `highGainDb` on `riser`. | Boomy low end or piercing sweeps |
| `stems[].trimInSec` / `trimOutSec` | seconds within source | Trim dead silence from a pinned WAV so `startSec` lands on the real transient, not on leading air. | Transient consistently arrives after the cut |
| `stems[].duckUnderVoice` | `true` / `false` | Enables RMS-linked attenuation against active voice. Set `true` on any effect that overlaps speech. | Effect covers a spoken word |
| `foleyHits[].fx` | `tick`, `click`, `doubleclick`, `pop`, `ding`, `chime`, `sparkle`, `whoosh`, `revswell`, `roll`, `boing`, `thud` | Fixed procedural accent name for beat-aligned micro hits. | Using a cartoon `boing` in a serious brief |
| `foleyHits[].vel` | `1`–`127` | Hit strength. Start `70`–`90` for UI ticks, `95`–`110` for a main accent. | Every hit at `127` flattens the dynamic range |
| `foleyHits[].pitch` | `0.5`–`2.0` multiplier | Pitch shift for variation without a new asset. Keep near `1.0` for UI consistency. | Random pitch changes make a system feel unstable |
| `foleyHits[].pan` | `-1` to `1` | Stereo place of the micro hit, matched to the actor's screen side. | Hit comes from the wrong side of the frame |
| `audio.loudnessTargetLufs` | `-14` / `-16` / `-23` | Integrated target; the mixer soft-limits true peak to `≤ -1.0 dBTP`. Pick by delivery channel, then set effect `gainDb` relative to it. | Changing LUFS without rechecking effect levels |

---

## 8. Two Versions That Stay on Brief

**Shared invariants:** same effect events on the same visible actions, same `bpm`, `t0`, `seed`, `jCutLeadSec` / `lCutTrailSec` points, same `credits.json`, same voice and facts.

**Version 1 — Tight and close.** UI effects at `-13` to `-10` dB with `pan` near `0` and `highGainDb: -1`; the main turn impact gets a modest `lowGainDb: 1`. The film feels tactile and near at hand.

**Version 2 — Wider and bolder.** Same events with the sweep panned across the frame (`-0.35` → `0.1`), `gainDb` raised a few dB on the turn impact, and a slightly longer `lCutTrailSec` on the resolve chime. The cut accents carry more weight, with no extra cues.

---

## 9. Voice, Beat, and Silence

Stage 6 produces real `movementTimings` (`startSec`, `pauseStartSec`, `endSec`, `pauseIntent`) from the rendered voice. Effects are placed against those windows, not against guesses:

- **On the phrase:** keep `role: 'sfx'` stems low, `duckUnderVoice: true`, and `midGainDb` negative. Never put an accent on the word that carries the turn.
- **In the deliberate pause:** place the accent that marks a change. `emphasis_hold` and `thought_settle` windows are the natural homes for an `impact` or `chime`.
- **Stage 7** uses `movementTimings` as a reference and keeps motion retimeable, so an effect can follow the final cut without rebuilding the act.
- **Stage 8** performs the master-clock lock: it binds every accent to the final picture cut and the mastered voice, and checks that J-cut leads and L-cut trails do not collide across adjacent scenes.
- **Silence rule:** the absence of an effect is a choice. If a scene change needs no sound, leave it clean rather than adding a default whoosh.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Adding a whoosh to every cut | The film sounds like a template pack | Keep effects only on cuts with real velocity or a semantic turn |
| Landing the hit after the picture has already settled | The cut loses its weight | Set `startSec` to the exact cut, or use negative lead via `jCutLeadSec` on the preceding stem |
| Stacking riser + impact + bass-drop on one reveal | Three low-end peaks fight and clip | Choose one main accent; give supporting sounds a lower `gainDb` or remove them |
| Using `startSec` on a WAV with leading silence | The transient arrives late | Trim with `trimInSec` until the real attack sits on the cut |
| Panning a sweep against the wipe direction | The viewer feels two different motions | Match `pan` direction to the on-screen travel |
| Skipping `duckUnderVoice` on a mid-scene click | Clicks cover consonants | Set `duckUnderVoice: true` and cut `midGainDb` slightly |
| Using `foleyHits[].fx` values as `pin_asset` generator IDs (or the reverse) | Generator fails with "not found" or hit stays silent | Use audioGen IDs (`whoosh`, `impact`, `click`…) for `pin_asset`, and the fixed `fx` enum for `audio.foleyHits[]` |
| Confusing designed effects with real contact sounds | A graphic chime where a door should knock breaks belief | Send contact sounds to the Foley skill and `room-tone` / weather beds to Ambience |

---

## 11. Audit Gates and Final Check Before Handoff

**10 Stage-1 motion/continuity gates** — effect timing must serve them:
1. Frame-0 Hero Presence — no effect needed on Frame 0 unless something actually arrives.
2. Persistent Cross-Beat Actors — let the same sound identity follow the persistent subject.
3. **Velocity/Morph Match Links — direct visual partner for cut accents:** a sweep or impact lands where motion carries across the cut.
4. Multi-Plane Depth Parallax — pan and EQ should match the depth of the moving layer.
5. Living Camera & Zero Dead Holds — J/L cuts bridge living motion, never hide a still frame.
6. Kinetic Typography Choreography — one restrained `tick` on a key reveal, not on every word.
7. Motion Primitive Diversity — vary effect families with the action, not at random.
8. OkLab Color & Optical Post-FX — bright visual flares get airy high end; dark turns get low weight.
9. **Procedural Score & Audio Sync — the direct gate for this subcategory:** real audio events and beat markers tied to `audio.bpm`, `audio.t0`, and the locked program.
10. Closing Resolution Hold & Breath — a final `chime` or soft decay settles inside the closing hold.

**6 Stage-2 media/audio/licensing gates:**
1. `asset-manifest-pinned` — every `required: true` `audio_sfx` slot resolves to a SHA-256 blob or procedural entry.
2. `license-attribution-complete` — every library effect carries its license ID and required attribution.
3. `media-resolution-floor` — not applicable to audio; declared constraints still honored.
4. `video-fps-duration-fit` — not applicable to audio; equivalent check is that the effect's transient sits inside its declared `startSec`–`endSec` span.
5. `audio-lufs-headroom` — mastered mix hits `loudnessTargetLufs` and keeps `≤ -0.5 dBTP` true peak with no clipped transients.
6. `zero-network-at-render` — every resolved `localUri` is offline.

**Final check:**
- [ ] `credits.json` and `credits.md` list every used effect with exact attribution text.
- [ ] Each accent matches one visible action, checked frame by frame in preview and export.
- [ ] Every report sits at the exact path in §4.1 with `Status: Pending review | Approved`.
- [ ] Every `.md.json` sidecar says exactly the same things as its `.md` file.
- [ ] Approval obtained before handoff; nothing passed downstream while pending.
- [ ] Zero runtime, length, effect-count, or quota targets anywhere in reports or payloads.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

**Plain-language notes map to exact field patches:**
- "The whoosh hits too late" → adjust `startSec` or `jCutLeadSec` on that `role: 'sfx'` stem, or `trimInSec` if the WAV has leading air. Use `plan_modification({ feedback, feedbackId?, timestampSec?, selectedVariantId?, project })` → `apply_modification({ project, plan, feedback?, feedbackId? })`, update the affected report and sidecar, and re-request approval.
- "The impact is harsh" → lower `stems[].gainDb`, add `eq.highGainDb: -3`, or lower `foleyHits[].vel`; patch only that accent.
- "The sound comes from the wrong side" → flip `pan` on that stem or hit to match the on-screen direction.
- "Too many clicks" → remove specific `foleyHits[]` entries rather than lowering every click to silence.
- If a patch creates a new seam, call `rollback_modification({ project, revisionId })` with an ID from `list_revisions({ project?, sessionId? })` and make the reports match the restored state.

**"Make it sharper / 1080p" is not a cue-sheet change.** Re-render the **same locked `.mvn` package** at higher picture quality; the `.mvn` checksum, all effect stems, `foleyHits[]`, and `credits.json` remain identical. Never re-pick or re-resolve effects for a quality re-render.
