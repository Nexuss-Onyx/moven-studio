# Skill 06 — Video footage & green screen — Complete End-to-End Motion Film Guide

> **Subcategory:** Video footage & green screen
> **Source category:** Visuals
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/`
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`

---

## 1. In Plain Words

Video footage is real motion captured by a camera or generated as a moving plate. It gives the film weight that a still picture cannot: hands turning a handle, rain crossing a window, a person shifting their weight before they speak. Green screen (chroma key) is the craft of removing one flat background color from a plate so the subject can sit in a different place.

A hero plate is the shot the viewer is meant to watch. B-roll is the shot that supports what the voice is saying while the hero is off screen. Both are real pictures; they have different jobs.

**What the viewer should feel:** that something is truly happening in a real place, with real light and real timing. The viewer should trust the space and stop noticing the cut.

**The one rule that governs it:** let real movement carry the moment, and keep every cut, trim, speed change, and key inside the deterministic edit spec so the same time in the same film always draws the same frame.

---

## 2. Rules That Never Change

1. **You decide everything.** Pick the plates, the trims, the speed, the key color, the look, and the framing yourself. Give a short reason in the report. Never ask the user to choose a shot or a setting.
2. **The idea sets the extent.** Stop when the point has landed. Never write a target runtime, a scene count, a word count, or a quota in notes, reports, examples, or tool payloads.
3. **Two finished films by default** from one brief. Same message, same facts, same ending; different making. Use 1, 3, or 4 only when the user explicitly asks.
4. **Normal delivery is already chosen silently:** 480p / 30 fps / `normal` / 16:9. A sharper export is a later re-render of the same locked `.mvn` package with the same checksum, never a new program.
5. **Assets are author-owned.** You choose every source, license, and treatment and give a short reason in the report.
6. **Slot-first authoring.** Declare every plate in `assets[]` with an abstract `id`, `kind: 'video'`, semantic `query`, `constraints`, and `license`. Reference it only through `assetSlot`. No remote URLs, keys, or local paths inside an `MV2` document or actor payload.
7. **Determinism.** Same time + same `.mvn` → identical frame and audio. No `Math.random()`, no wall clock, no network at render time.
8. **Voice is the clock.** Stage 6 renders voice and records `movementTimings`; Stage 7 is voice-considering; Stage 8 owns the final master-clock lock.
9. **Visible approved reports.** Every stage writes its report under `<session-id>/REPORT/`, begins `Status: Pending review`, and becomes `Status: Approved` only after approval. Never pass a pending report downstream. Every `.md.json` sidecar says exactly the same things as its `.md` file.
10. **Plain wording** in reports and in the film. Explain a technical term in the same sentence if needed.

Subcategory hard rules:

11. **Classify each plate once.** A shot is either a hero plate or B-roll in a given beat. Never let two hero plates compete for the same focal point in one beat.
12. **All edits are non-destructive.** `trimInSec`, `trimOutSec`, `playbackRate`, `loop`, `freezeAtSec`, `holdFirstFrame`, `holdLastFrame`, and `speedRamp` live in `payload.edit` (`MediaEditSpec`). The locked blob in `AssetLocker` is never rewritten.
13. **One frame map for preview and export.** Headless Remotion `<OffthreadVideo>` and preview playback share the same frame-mapping function. Never add a preview-only trim or speed trick.
14. **Video is mute by default.** Set `muted: true` on B-roll. All sound comes from `audio.stems[]` so loudness, ducking, and mastering stay deterministic.
15. **Key only clean plates.** Use `chromaKey` on evenly lit green or blue screens with a flat backdrop, no matching clothing, and no hard shadow on the screen. Match the keyed subject to the new background with `edit.grade` before judging the edge.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

**Leads** when the brief names real motion: a person doing something, a place changing, machinery, weather, a craft in progress, a presenter standing in front of a keyed backdrop, or a real event being documented. The plate sets the camera language and the cut rhythm.

**Supports** when the main subject is a product, a service, or an idea, and real footage gives it context: hands using the product, a workshop, customers moving through a space. The plates are B-roll; the message still comes from the voice, type, or app screen.

**Stays out** when the brief is a pure graphic explanation, a data story, a UI walkthrough, or a logo animation with no real-world action. Do not add stock B-roll to fill empty space. Leave `kind: 'video'` out of `assets[]` entirely.

**Decision test from the brief:** name the subject and one action it performs. If the action is real and visible, footage leads or supports. If the action only exists as text, a number, or a screen state, this subcategory stays out or takes one supporting plate.

**In the two variants:**
- **Version 1 — Close and human.** Closer hero plates, gentler trims, `playbackRate` near `1.0`, subtle focal Ken Burns, soft `grade`, clean cuts on real motion. One keyed presenter, if present, sits naturally in a real place.
- **Version 2 — Wider and bolder.** Wider plates, deliberate `speedRamp` into the turn, `media_grid` B-roll comparisons, tighter `chromaKey` composites with tracked callouts, stronger `lutStrength`. Same plates, same facts, different handling.

---

## 4. The Film From Start to Finish (All 11 Stages)

Every stage reads all approved upstream reports first with `read_report` (`READ`) and refuses any `Status: Pending review` input. `<session-id>` comes from the runtime; never invent one.

| Stage | Report path | JSON sidecar |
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

**1. Analyze Request.** Read the raw brief and any attachments. Name the real action, the place, and whether a person is keyed over a backdrop. Restate in plain words: "You want this…". Call `question` only for a genuine blocker: an empty brief, an unreadable attachment, a missing required plate, a contradiction, or a rewrite confirmation. Write `STAGE-1-Analyze-Request.md`, show the restatement, and wait for `Status: Approved`.

**2. Decide Methods & Config.** Lock one Method skill and one Purpose skill. Decide whether footage leads or supports, and write the two making directions. Set `normal` delivery silently. Write `STAGE-2-Decide-Methods-and-Config.md` and its `.md.json` with the same decisions and reasons; get approval.

**3. Research & Information Gathering.** Verify any place, process, person, or event named in the brief before it appears in a plate or a caption. Check that the action shown is the action described. Write `STAGE-3-Research-and-Information-Gathering.md` and get approval.

**4. End-to-End Plan.** Assign one job per beat: hero plate, B-roll plate, or keyed composite. Decide where `media_grid` earns a comparison and where a single hero frame is stronger. Name the focal point of every plate and the reason for each `trimInSec`/`trimOutSec` choice. Write `Design.md`, `Plan.md`, `Todo.md`, and `Plan.json` inside `STAGE-4-End-to-End-Plan/`; approve the bundle.

**5. End-to-End Scripting (Voice & Clips).** Pair each spoken beat with one visible action in a plate. Do not write a line that describes something no plate shows. Mark which actions need a cut on movement and which need a room-tone carry. Write `voice.md`, `Clips.md`, and `Script.json` inside `STAGE-5-Continuous-Script/`; approve the bundle.

**6. Voice & Mastering.** Render the voice and record `movementTimings` in `STAGE-6-Voice-and-Mastering.md.json` (`voiceProduction` + `movementTimings`). These timings are the only clock for the footage trims and speed ramps. Write the `.md` and matching `.md.json`; approve.

**7. Clips & Motion.** Declare every video slot in `MV2.assets[]` with `kind: 'video'` and `constraints` (`minWidth`, `minHeight`, `minDurationSec`, `commercialSafeOnly`, `aspect`). Build `media` actors with `mediaKind: 'video'`, `muted: true`, and `edit`: `trimInSec`, `trimOutSec`, `playbackRate`, `loop`, `freezeAtSec`, `speedRamp`, `focalPoint`, `kenBurns`, `grade`, and `chromaKey` where the plate is keyed. Build `media_grid` actors for parallel B-roll with per-cell `edit` and `wipeDelaySec`. Write `STAGE-7-Clips-and-Motion.md` and `.md.json` (`clipDirection` + `timingReference`); approve.

**8. Integrate & Sync.** Call `search_assets`, `pin_asset`, and `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`. Verify `<OffthreadVideo>` frame parity between preview and export, check `video-fps-duration-fit` against every trim and `playbackRate`, and write `credits.json` + `credits.md`. Write `STAGE-8-Integrate-and-Sync.md` and `.md.json` (`integration` + `programs`); approve.

**9. Review & Ingestion.** Check every cut against `movementTimings`, every keyed edge against the new backdrop, and every `media_grid` cell for focal clashes. Fix only real failures. Write `STAGE-9-Review-and-Ingestion.md` and `.md.json` (`summary` + `findings`); approve.

**10. Production Prep.** Render both versions from the locked `.mvn` at 480p / 30 fps / `normal` / 16:9. Check frame one, the final hold, sync, and exact replay parity. Write `STAGE-10-Production-Prep.md` and `.md.json` (`production` + `deliverables`); approve.

**11. Present & Feedback.** Show both versions with short plain labels. Offer two actions only: pick one or give a note about a shot. Write `STAGE-11-Present-and-Feedback.md` and `.md.json` (`presentation` + `feedbackTranslation`); approve before handoff.

---

## 5. Asset Sourcing and Deterministic Generation Guide

**Catalog references (not runtime tools):** `tool-pexels-api`, `tool-pixabay-api`, `tool-archive-video` for real plates; `tool-ltx-25`, `tool-wan-22`, `tool-matanyone` for generated motion plates when no real capture exists or an impossible camera move is required.

**Search workflow:**
```
search_assets({
  "query": "ceramicist hands glazing pottery workshop daylight",
  "category": "Video footage & green screen",
  "kind": "video",
  "limit": 12,
  "commercialSafeOnly": true
})
```
Use semantic queries that describe the action, light, and setting, not a filename. Search for the green screen plate separately from the B-roll so the key color stays under your control.

**Pin and resolve:**
```
pin_asset({
  "kind": "video",
  "slotId": "plate_presenter_green",
  "provider": "tool-pexels-api",
  "pinned": true,
  "license": {
    "id": "Pexels-License",
    "author": "named creator from catalog",
    "sourceUrl": "catalog source record",
    "attributionRequired": false,
    "attributionText": ""
  }
})
```
```
resolve_asset_slots({
  "mv2": "<declared MV2 with all video slots>",
  "offlineOnly": true,
  "commercialSafeOnly": true,
  "useFileUris": true
})
```
`resolve_asset_slots` writes content-addressed SHA-256 blobs into `AssetLocker`. Confirm with `inspect_locker({ kind: 'video' })` that every resolved entry has a 64-hex hash, an offline `localUri`, and a usable `fps` and `durationSec`.

**Constraints that matter for footage:**
- `minWidth` / `minHeight`: set to the rendered display size of the actor or the largest `media_grid` cell. A hero plate needs more pixels than a `pip` cell.
- `minDurationSec`: set from the beat that uses the plate, accounting for `trimInSec`, `trimOutSec`, and `playbackRate`. Use `loop: true` only when the motion genuinely repeats without a jump.
- `requireAlpha` is for still PNGs and vector overlays, not ordinary video; a keyed plate uses `chromaKey` or `alphaMatteAssetSlot`.
- `commercialSafeOnly: true` filters Non-Commercial plates out before they enter a film.
- `moodHex`: keep the palette neighbor close to the chosen LUT so `edit.grade` has less work to do.

**Deterministic companions:** grade with `lut` presets such as `teal-orange-cinema`, `kodak-2383-print`, `warm-editorial-daylight`, `nordic-clean-saas`, `bleach-bypass-product`, or `log-to-rec709-balanced`; add `overlay` (`light-leak-warm`, `vignette-cinema`, `bokeh-soft`) and `noise` (`noise-fine-35mm`, `noise-micro-matte`) to knit plates from different cameras together. Sync movement with `audio_sfx` generator IDs `whoosh`, `cloth-swish`, `footstep-tap`, `impact`, `paper-rustle`, and `audio_ambience` IDs `room-tone`, `rain-ambience`, `wind-ambience`, `city-hum`.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example A — Keyed presenter in a real workshop

**(a) Raw one-line user message:** `Introduce our ceramic studio with a presenter talking over the workshop and close-ups of glazing.`

**(b) `assets[]` slot declaration:**
```json
{
  "assets": [
    {
      "id": "presenter_green",
      "kind": "video",
      "query": "presenter speaking evenly lit green screen studio front view",
      "source": "unresolved",
      "required": true,
      "constraints": { "aspect": "16:9", "minWidth": 1280, "minHeight": 720, "minDurationSec": 8, "commercialSafeOnly": true },
      "license": { "id": "Pexels-License", "author": "catalog creator", "attributionRequired": false, "attributionText": "" }
    },
    {
      "id": "workshop_plate",
      "kind": "video",
      "query": "ceramic workshop hands applying glaze natural window light",
      "source": "unresolved",
      "required": true,
      "constraints": { "aspect": "16:9", "minWidth": 1280, "minHeight": 720, "minDurationSec": 6, "commercialSafeOnly": true },
      "license": { "id": "Pexels-License", "author": "catalog creator", "attributionRequired": false, "attributionText": "" }
    },
    {
      "id": "studio_lut",
      "kind": "lut",
      "query": "warm editorial daylight film look",
      "source": "procedural",
      "constraints": { "commercialSafeOnly": true }
    },
    {
      "id": "sfx_room_tone",
      "kind": "audio_ambience",
      "query": "quiet workshop room tone",
      "source": "procedural",
      "constraints": { "commercialSafeOnly": true }
    },
    {
      "id": "voice_master",
      "kind": "audio_voice",
      "query": "approved mastered voiceover from stage 6",
      "source": "local",
      "required": true,
      "constraints": { "commercialSafeOnly": true }
    }
  ]
}
```

**(c) `MV2` actor, stem, and post JSON:**
```json
{
  "post": { "lutAssetSlot": "studio_lut", "lutStrength": 0.55 },
  "audio": {
    "bpm": 92,
    "t0": 0,
    "masterGainDb": -1.5,
    "fadeOutSec": 0.6,
    "seed": 4182,
    "loudnessTargetLufs": -14,
    "stems": [
      { "id": "room", "role": "ambience", "assetSlot": "sfx_room_tone", "startSec": 0, "gainDb": -24, "pan": 0, "duckUnderVoice": true, "jCutLeadSec": 0.35 },
      { "id": "voice", "role": "voice", "assetSlot": "voice_master", "startSec": 0.2, "gainDb": 0, "pan": 0 }
    ]
  },
  "actors": [
    {
      "id": "workshop_bg",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 9,
      "payload": {
        "kind": "media",
        "assetSlot": "workshop_plate",
        "mediaKind": "video",
        "fit": "cover",
        "muted": true,
        "edit": {
          "trimInSec": 0.8,
          "trimOutSec": 9.6,
          "playbackRate": 1,
          "focalPoint": { "x": 0.42, "y": 0.55 },
          "kenBurns": { "fromZoom": 1.02, "toZoom": 1.12, "fromX": 0.42, "fromY": 0.55, "toX": 0.48, "toY": 0.52, "easing": "easeInOut" },
          "grade": { "exposure": -0.08, "contrast": 0.06, "temperature": 0.05, "vignette": 0.14 }
        }
      }
    },
    {
      "id": "presenter_keyed",
      "kind": "media",
      "enterSec": 0.2,
      "exitSec": 8.4,
      "payload": {
        "kind": "media",
        "assetSlot": "presenter_green",
        "mediaKind": "video",
        "fit": "contain",
        "muted": true,
        "edit": {
          "trimInSec": 0.4,
          "playbackRate": 1,
          "chromaKey": { "colorHex": "#00B140", "similarity": 0.34, "smoothness": 0.12, "spill": 0.22 },
          "grade": { "exposure": -0.04, "contrast": 0.05, "temperature": 0.04 },
          "focalPoint": { "x": 0.5, "y": 0.34 }
        }
      }
    }
  ]
}
```

**(d) Tool calls:**
```
search_assets({ "query": "presenter green screen speaking", "category": "Video footage & green screen", "kind": "video", "limit": 10, "commercialSafeOnly": true })
pin_asset({ "kind": "lut", "slotId": "studio_lut", "generator": { "type": "lut", "id": "warm-editorial-daylight" }, "pinned": true })
resolve_asset_slots({ "mv2": "<MV2 with assets above>", "offlineOnly": true, "commercialSafeOnly": true, "useFileUris": true })
```

**(e) Weak vs considered.** Weak: dropping the green screen presenter on top of the workshop with default `chromaKey` values, leaving a green fringe around the hair and mismatched window light. Considered: a `similarity` of `0.34` with `spill: 0.22`, a small negative `exposure` and warm `temperature` on both plates, and a single `lut` over the whole frame so the presenter belongs in the room.

### Example B — City courier with a speed ramp and B-roll grid

**(a) Raw one-line user message:** `Make a kinetic film about a bicycle courier crossing the city at dawn.`

**(b) `assets[]` slot declaration:**
```json
{
  "assets": [
    {
      "id": "courier_hero",
      "kind": "video",
      "query": "bicycle courier riding city street dawn motion",
      "source": "unresolved",
      "required": true,
      "constraints": { "aspect": "16:9", "minWidth": 1280, "minHeight": 720, "minDurationSec": 6, "commercialSafeOnly": true },
      "license": { "id": "Pexels-License", "author": "catalog creator", "attributionRequired": false, "attributionText": "" }
    },
    {
      "id": "street_detail_a",
      "kind": "video",
      "query": "wet cobblestone wheels close up morning light",
      "source": "unresolved",
      "required": false,
      "constraints": { "aspect": "16:9", "minWidth": 960, "minHeight": 540, "commercialSafeOnly": true },
      "license": { "id": "Pexels-License", "author": "catalog creator", "attributionRequired": false, "attributionText": "" }
    },
    {
      "id": "street_detail_b",
      "kind": "video",
      "query": "city traffic lights dawn empty intersection",
      "source": "unresolved",
      "required": false,
      "constraints": { "aspect": "16:9", "minWidth": 960, "minHeight": 540, "commercialSafeOnly": true },
      "license": { "id": "Pexels-License", "author": "catalog creator", "attributionRequired": false, "attributionText": "" }
    }
  ]
}
```

**(c) `MV2` actor JSON:**
```json
{
  "actors": [
    {
      "id": "courier_push",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 5.2,
      "payload": {
        "kind": "media",
        "assetSlot": "courier_hero",
        "mediaKind": "video",
        "fit": "cover",
        "muted": true,
        "edit": {
          "trimInSec": 1.2,
          "trimOutSec": 7.4,
          "playbackRate": 1,
          "speedRamp": [
            { "t": 0, "v": 0.6 },
            { "t": 2.4, "v": 1.35 },
            { "t": 3.6, "v": 0.45 }
          ],
          "focalPoint": { "x": 0.54, "y": 0.58 },
          "kenBurns": { "fromZoom": 1.0, "toZoom": 1.18, "fromX": 0.48, "fromY": 0.6, "toX": 0.58, "toY": 0.55, "easing": "easeOut" },
          "grade": { "contrast": 0.12, "saturation": -0.06, "temperature": -0.05 }
        }
      }
    },
    {
      "id": "city_beat_grid",
      "kind": "media_grid",
      "enterSec": 5.2,
      "exitSec": 9.4,
      "payload": {
        "kind": "media_grid",
        "layout": "2-up",
        "gapPx": 12,
        "cornerRadius": 10,
        "cells": [
          {
            "id": "wheels",
            "assetSlot": "street_detail_a",
            "mediaKind": "video",
            "wipeDelaySec": 0,
            "edit": { "trimInSec": 0.5, "playbackRate": 0.7, "focalPoint": { "x": 0.35, "y": 0.7 }, "loop": true }
          },
          {
            "id": "lights",
            "assetSlot": "street_detail_b",
            "mediaKind": "video",
            "wipeDelaySec": 0.28,
            "edit": { "trimInSec": 2.0, "playbackRate": 1, "freezeAtSec": 1.4, "focalPoint": { "x": 0.62, "y": 0.36 } }
          }
        ]
      }
    }
  ]
}
```

**(d) Tool calls:**
```
search_assets({ "query": "bicycle courier dawn city riding", "category": "Video footage & green screen", "kind": "video", "limit": 12, "commercialSafeOnly": true })
pin_asset({ "kind": "sfx", "generator": { "type": "sfx", "id": "whoosh", "durationSec": 0.75, "seed": 22 }, "slotId": "sfx_whoosh", "pinned": true })
resolve_asset_slots({ "mv2": "<MV2 with courier slots>", "offlineOnly": true, "commercialSafeOnly": true })
```

**(e) Weak vs considered.** Weak: one continuous speeding plate from start to end with `playbackRate: 2.0` and a `2-up` grid of two similar traffic shots. Considered: a `speedRamp` that slows into the moment the courier turns, then a `2-up` grid where one cell holds a single frame with `freezeAtSec` while the other keeps rolling, so the two cells say different things.

### Example C — Calm restoration documentary with held plates

**(a) Raw one-line user message:** `Explain how a wooden boat is restored, quietly and with respect for the craft.`

**(b) `assets[]` slot declaration:**
```json
{
  "assets": [
    {
      "id": "hull_planing",
      "kind": "video",
      "query": "wooden boat hull hand planing craftsperson natural light",
      "source": "unresolved",
      "required": true,
      "constraints": { "aspect": "16:9", "minWidth": 1280, "minHeight": 720, "minDurationSec": 5, "commercialSafeOnly": true },
      "license": { "id": "Wikimedia-Commons-CC-BY", "author": "catalog creator", "attributionRequired": true, "attributionText": "Boat hull planing — credited creator" }
    },
    {
      "id": "workshop_room",
      "kind": "audio_ambience",
      "query": "quiet workshop room tone",
      "source": "procedural",
      "constraints": { "commercialSafeOnly": true }
    },
    {
      "id": "voice_master",
      "kind": "audio_voice",
      "query": "approved mastered voiceover from stage 6",
      "source": "local",
      "required": true,
      "constraints": { "commercialSafeOnly": true }
    }
  ]
}
```

**(c) `MV2` actor and stem JSON:**
```json
{
  "audio": {
    "bpm": 72,
    "t0": 0,
    "masterGainDb": -2,
    "fadeOutSec": 1.2,
    "seed": 9031,
    "loudnessTargetLufs": -16,
    "stems": [
      { "id": "room", "role": "ambience", "assetSlot": "workshop_room", "startSec": 0, "gainDb": -26, "pan": 0, "duckUnderVoice": true, "lCutTrailSec": 0.8 },
      { "id": "voice", "role": "voice", "assetSlot": "voice_master", "startSec": 0.4, "gainDb": 0, "pan": 0 }
    ]
  },
  "actors": [
    {
      "id": "planing_hero",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 7.6,
      "payload": {
        "kind": "media",
        "assetSlot": "hull_planing",
        "mediaKind": "video",
        "fit": "cover",
        "muted": true,
        "edit": {
          "trimInSec": 2.1,
          "trimOutSec": 9.8,
          "playbackRate": 0.85,
          "holdLastFrame": true,
          "focalPoint": { "x": 0.38, "y": 0.62 },
          "kenBurns": { "fromZoom": 1.04, "toZoom": 1.1, "fromX": 0.36, "fromY": 0.62, "toX": 0.42, "toY": 0.6, "easing": "easeInOut" },
          "grade": { "exposure": -0.03, "contrast": 0.04, "saturation": -0.08, "vignette": 0.1 }
        }
      }
    }
  ]
}
```

**(d) Tool calls:**
```
search_assets({ "query": "wooden boat restoration hand planing", "category": "Video footage & green screen", "kind": "video", "limit": 8, "commercialSafeOnly": true })
pin_asset({ "kind": "sfx", "generator": { "type": "sfx", "id": "room-tone", "durationSec": 5, "seed": 17 }, "slotId": "workshop_room", "pinned": true })
resolve_asset_slots({ "mv2": "<MV2 with hull slot>", "offlineOnly": true, "commercialSafeOnly": true, "useFileUris": true })
```

**(e) Weak vs considered.** Weak: a fast montage of unrelated wooden objects with loud music over the voice. Considered: one steady plate at `playbackRate: 0.85` with `holdLastFrame: true` so the last shaving settles as the voice ends, room tone ducked under speech, and attribution carried into `credits.md`.

---

## 7. Craft Parameters and Tuning Guide

- **`trimInSec` / `trimOutSec`:** source seconds kept for the actor. Start on an action already in motion and end after it settles. Keep `trimOutSec - trimInSec` inside the resolved `durationSec` after `playbackRate` is applied, or Gate 14 fails. Use `loop: true` only for seamless repeating motion.
- **`playbackRate` (`0.25..4.0`):** constant speed multiplier. `0.75..0.9` lets a hand or a turn breathe; `1.15..1.5` gives urgency. Above `2.0` reads as a gag unless the plate is deliberately stylized.
- **`speedRamp`:** keyframes `{ "t": <clock time in seconds>, "v": <rate> }` that vary the playback rate across the actor. Place the rate change where the voice turns or the action peaks, not at random beats. Two or three keyframes are usually enough; more than that makes motion feel nervous.
- **`freezeAtSec`:** source time held as a still frame. Use it to turn a moving plate into a point of emphasis. Combine with a short `kenBurns` push so the frame stays alive and Gate 5 does not see a dead hold.
- **`holdFirstFrame` / `holdLastFrame`:** hold the first or last source frame at the actor edge. `holdLastFrame: true` is good for a quiet ending; `holdFirstFrame: true` prevents a jump into a moving frame at Frame 0.
- **`focalPoint: { x, y }`:** normalized `0..1` position of the subject (face, hands, wheel). Set this before `kenBurns` so crop and zoom keep the subject inside bounds and never show an edge bleed.
- **`kenBurns: { fromZoom, toZoom, fromX, fromY, toX, toY, easing }`:** gentle `1.0 → 1.12` drift reads as a camera breathing with the scene; `1.0 → 1.35` starts to feel like a push-in for a decision. Move `fromX/fromY` toward `toX/toY` only along the direction the subject is already moving.
- **`chromaKey: { colorHex, similarity, smoothness, spill }`:** all three numeric values are `0..1`. `colorHex` is the measured screen color, not a guess from the word "green". Start `similarity` around `0.28..0.4`, `smoothness` around `0.08..0.18`, `spill` around `0.15..0.3`. Raise `similarity` only until the backdrop disappears; higher eats hair and translucent fabric. Use `alphaMatteAssetSlot` when a pre-made alpha matte is cleaner than color keying.
- **`grade: { exposure, contrast, saturation, temperature, tint, highlights, shadows, vignette }`:** each numeric field runs `-1..1` except `vignette` (`0..1`). Use `edit.grade` to match disparate plates to one OkLab palette before the global `post.lutAssetSlot` and `post.lutStrength` (`0..1`, commonly `0.4..0.7` on real footage).
- **`fit` (`cover` | `contain` | `fill`):** `cover` for hero plates; `contain` for a keyed presenter whose edges must not be cropped; never `fill`, which distorts real bodies and wheels.
- **`maskShape`, `cornerRadius`, `squircleExponent`:** `none`, `circle`, `squircle`, `pill`, or `path` for B-roll panels and `media_grid` cells. Keep corners consistent across cells in one grid.
- **`muted` / `volume`:** `muted: true` on B-roll. If a hero plate's sound is truly part of the story, lift it into `audio.stems[]` as an `sfx` or `ambience` stem instead of relying on actor audio.
- **`audio.stems[]`:** `gainDb`, `duckUnderVoice`, `jCutLeadSec`, `lCutTrailSec`, `eq`, `loudnessTargetLufs` (`-14` web, `-16` mobile, `-23` broadcast). Bring room tone in ahead of a cut with `jCutLeadSec` and let it trail past with `lCutTrailSec` so a picture cut never feels like a mute button.

**Overuse signs:** speed ramps on every cut; a `kenBurns` push on every plate in the same direction; `chromaKey.similarity` high enough to punch holes in the subject; `lutStrength` near `1.0` so every face takes the same color; grids used where one hero frame would say more.

---

## 8. Two Versions That Stay on Brief

Both versions use the same resolved video blobs, the same `movementTimings`, the same words, the same facts, and the same ending. Only the making changes.

| Element | Version 1 — Close and human | Version 2 — Wider and bolder |
|---|---|---|
| Hero plate framing | Tighter `focalPoint` on hands or face, `fromZoom` 1.0 → 1.08 | Wider `fit: 'cover'`, `fromZoom` 1.04 → 1.18 |
| Speed handling | `playbackRate` 0.85–1.0, one soft `speedRamp` at the turn | More decisive `speedRamp`, one `freezeAtSec` accent |
| B-roll structure | Single supporting plate per beat, clean cut on motion | `media_grid` `2-up` or `bento-4` with `wipeDelaySec` stagger |
| Keyed composite | Presenter set into a softly graded real room, `spill` 0.25 | Presenter against a deeper contrast plate with a tracked `callout` |
| Grade | `lutStrength` around 0.4, mild `grade` | `lutStrength` around 0.65, stronger `contrast`, `vignette` |
| Sound | Room tone close, music thin, wider `lCutTrailSec` | Tighter `jCutLeadSec`, `whoosh` hits on grid reveals |

**Shared invariants:** same slot IDs and SHA-256 hashes, same `trimInSec` truth of what is shown, same attribution, same master clock, same `credits.json` and `credits.md`.

---

## 9. Voice, Beat, and Silence

Stage 6 renders the voice and writes `movementTimings` into `STAGE-6-Voice-and-Mastering.md.json`. Those timings name when each phrase starts, when it lands, and where the pauses are. Stage 7 builds the footage against them: a `trimInSec` is chosen so the action begins just before the phrase that describes it, and a `speedRamp` peaks on the stress word, not between sentences.

Stage 8 owns the final master-clock lock. If a plate's trimmed action ends before the voice phrase ends, extend with `holdLastFrame` or a slow `kenBurns` drift rather than stretching the whole beat; if the action is still running after the phrase, cut on the next movement and let `lCutTrailSec` carry the room tone across the cut.

**Silence is a picture instruction.** A pause in speech is a moment to let a hand finish, a wheel settle, or a held frame breathe. Never fill silence with a grid reveal by default. Set `duckUnderVoice: true` on music and ambience stems so beds dip during speech and come back in the gap.

**Audio truth:** B-roll stays `muted: true`. A plate that shows a footstep or a door gets a matched `foleyHits` entry or an `sfx` stem at the exact contact frame from `movementTimings`.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Trimming a plate to a still frame and calling it motion | Gate 5 sees a dead hold; the film feels like a slideshow | Keep real movement inside the beat or add a gentle `kenBurns` on a `freezeAtSec` accent |
| Picking `trimInSec` from frame zero | The action starts late or ends mid-gesture | Search for the moment the movement begins and set `trimInSec` just ahead of it |
| Ignoring `video-fps-duration-fit` with `playbackRate: 2.0` | The plate runs out and the last frames repeat or vanish | Lower `playbackRate`, widen `trimOutSec`, or set `loop: true` only for seamless motion |
| Guessing `chromaKey.colorHex` | Green fringe or holes in hair and fabric | Sample the actual backdrop color; raise `similarity` slowly and keep `spill` `0.15..0.3` |
| Keying a presenter into a plate with different light direction | The subject looks pasted on | Match `grade.temperature` and `exposure` on both plates, then apply one shared `post.lutAssetSlot` |
| Setting `focalPoint` after zoom | The subject drifts out of frame or shows an edge | Set `focalPoint` on the subject first, then keep `kenBurns` `fromX/fromY` near that point |
| Using `media_grid` for two nearly identical plates | The viewer sees repetition, not comparison | Give each cell a different scale, subject, or time treatment, and stagger with `wipeDelaySec` |
| Leaving production audio on a B-roll actor | Loudness and ducking drift out of the master | Set `muted: true` and place the intended sound in `audio.stems[]` |

---

## 11. Audit Gates and Final Check Before Handoff

**10 motion/continuity gates (Stage 1 v2):** footage must give a visible foreground hero at Frame 0 (1); carry persistent actors across beat boundaries (2); connect beats with velocity or morph `matchLinks` (3); sit in at least three `zDepth` planes with background, plate, and foreground (4); keep camera life and avoid dead holds (5); keep text kinetic (6); draw on varied actor families (7); use OkLab color with optical post-FX (8); hold audio and beat sync (9); and land a clean closing resolution hold (10). A keyed presenter plus a parallax background plus a foreground light layer is a natural way to satisfy gate 4 with real plates.

**6 media/audio/licensing gates (Stage 2):** every `required: true` video slot is pinned with a 64-hex SHA-256 (11); every attribution-required plate has author, source, and license text (12); every raster/video plate meets `minWidth` × `minHeight` at its largest display size (13); every video covers its trimmed, rate-adjusted span at 15 fps or better, or declares `loop` / `freezeAtSec` (14); mastered stems hit `loudnessTargetLufs` with true peak at or below `-1.0 dBTP` (15); and every `localUri` is offline with zero network at render time (16).

- [ ] `<OffthreadVideo>` frame parity: preview and export read the same `.mvn` and resolve the same source frame for every `trimInSec`, `playbackRate`, `speedRamp`, and `freezeAtSec`.
- [ ] `credits.json` and `credits.md` list every used plate with author, source, license, and attribution text; no attribution was stripped.
- [ ] `inspect_locker({ kind: 'video' })` confirms pinned blobs, SHA-256 hashes, and byte use.
- [ ] Every report sits at the exact path in §4, starts `Status: Pending review`, and is `Status: Approved` before handoff.
- [ ] Every `.md.json` sidecar says exactly the same things as its `.md` report.
- [ ] No runtime, length, word-count, scene-count, or quota target appears in any example or report.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

Translate a plain note about footage into a small, exact edit, never a fresh start:

1. Read the note and pin the moment with `timestampSec` and `selectedVariantId` where the user pointed to a specific shot.
2. Call `plan_modification({ feedback, feedbackId?, timestampSec?, selectedVariantId?, project })`. A note like "the presenter looks pasted on" classifies as a `patch` to `edit.grade`, `edit.chromaKey`, and `post.lutStrength` on that actor only; "the courier feels too frantic" is a `patch` to `speedRamp` values; "use the other angle for the glazing shot" is a `patch` to `assets[]` and the actor's `assetSlot` followed by a fresh `resolve_asset_slots`.
3. Call `apply_modification({ project, plan, feedback?, feedbackId? })`, then re-run `resolve_asset_slots` if any slot changed and re-check Gates 11–16.
4. Update the owning stage report and its `.md.json` with `Status: Pending review`, show the exact changed fields, and wait for approval before marking `Status: Approved`. Log the snapshot with `list_revisions({ project?, sessionId? })`.
5. If the change hurts something else, call `rollback_modification({ project, revisionId })` to restore the prior creative snapshot and append a reversible rollback revision.

**Quality note ("make it sharper", "render at 1080p"):** this is not a creative change. Check out the same locked `.mvn` package with the same checksum and render at the higher profile. Do not touch `assets[]`, trims, keys, or timing. Preview and export still share the same `<OffthreadVideo>` frame map, so only pixel resolution changes.

*Part of `Instruction/Skills/Group-18/`. Keep wording clear, common, and direct.*
