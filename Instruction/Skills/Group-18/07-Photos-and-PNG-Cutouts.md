# Skill 07 — Photos & PNG cutouts — Complete End-to-End Motion Film Guide

> **Subcategory:** Photos & PNG cutouts
> **Source category:** Visuals
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/`
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`

---

## 1. In Plain Words

Photographs are single moments held still. A PNG cutout is a photograph or render with its background removed, so the subject can be placed on a new surface. Cutouts let a real object sit inside a graphic world while still having real texture, light, and detail.

A still picture in a motion film is never truly frozen. It gets a reason to move: a slow crop that follows the eye, a cutout that settles onto a floor with a shadow, a grid of details that opens in sequence, or a tracked callout that locks to one point on the object.

**What the viewer should feel:** the weight of a real object in a real space, and the calm of a moment given room to be seen. The viewer should believe the cutout belongs where it sits, not that it was dropped on top.

**The one rule that governs it:** never place a flat cutout without light direction, ground contact, and a focal reason for the camera to move.

---

## 2. Rules That Never Change

1. **You decide everything.** Pick the photographs, the cutouts, the crop, the mask, the shadow, and the pacing yourself. Give a short reason in the report. Never ask the user to pick an image or a look.
2. **The idea sets the extent.** Stop when the point has landed. Never put a runtime target, scene count, word count, or quota in notes, reports, examples, or tool payloads.
3. **Two finished films by default** from one brief. Same message, same facts, same ending; different making. Use 1, 3, or 4 only when the user explicitly asks.
4. **Normal delivery is already chosen silently:** 480p / 30 fps / `normal` / 16:9. Higher quality is a later re-render of the same locked `.mvn` package with the same checksum.
5. **Assets are author-owned.** Choose every source, license, background removal, and treatment; give a short reason in the report.
6. **Slot-first authoring.** Declare every still and cutout in `assets[]` with an abstract `id`, `kind: 'image'`, semantic `query`, `constraints`, and `license`. Reference only via `assetSlot`. No remote URLs, keys, or local paths inside an `MV2` document or actor payload.
7. **Determinism.** Same time + same `.mvn` → identical frame and audio. No `Math.random()`, no wall clock, no network at render time.
8. **Voice is the clock.** Stage 6 renders voice and records `movementTimings`; Stage 7 is voice-considering; Stage 8 owns the final master-clock lock.
9. **Visible approved reports.** Every stage writes under `<session-id>/REPORT/`, begins `Status: Pending review`, becomes `Status: Approved` only after approval, and never passes a pending report downstream. Every `.md.json` sidecar says exactly the same things as its `.md` file.
10. **Plain wording** in reports and in the film; explain a technical term in the same sentence when needed.

Subcategory hard rules:

11. **Alpha is declared, never assumed.** Any cutout slot sets `constraints.requireAlpha: true` and is resolved only from a transparent PNG or WebP. A JPEG with a white background is not a cutout.
12. **One light direction per frame.** Read the highlight side of every photo and cutout. If the light disagrees, flip with `edit.flipX` only when the scene allows it, or re-grade with `edit.grade` / choose a different plate.
13. **No floating objects.** Every cutout gets ground contact: a soft cast shadow, a surface reflection, or a shared horizon with the background plate.
14. **Stills still move.** Give each still a purpose-built `focalPoint` and `kenBurns` move, or place it in a `media_grid` with staggered `wipeDelaySec`. A still with zero motion outside the closing hold fails Gate 5.
15. **Crop around the subject, not the frame.** Set `focalPoint` and `crop` before `kenBurns` so fingers, labels, and edges stay inside bounds at every zoom step.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

**Leads** when the brief is about objects, products, people in portraits, editorial stills, archival photographs, collages, or a still-life mood: a camera, a chair, a ceramic cup, a historical print, a botanical study. The still is the hero, and the motion comes from camera work and layered depth.

**Supports** when real movement belongs elsewhere: a keyed photo of a founder beside a talking-head video, product stills inside an app launch, documentary photographs over an ambience bed, a `media_grid` of detail shots beside a hero plate.

**Stays out** when the brief is driven by live action, a UI walkthrough, or pure typography and vector marks. Do not turn a real scene into a slideshow of photos.

**Decision test from the brief:** if you can name one physical object or one frozen moment the viewer must study, this subcategory leads or supports. If the viewer needs to watch an action unfold in real time, use Skill 06 instead.

**In the two variants:**
- **Version 1 — Close and human.** Soft directional light, `contain` cutouts grounded by a single soft shadow, subtle `1.0 → 1.08` focal drift, editorial negative space, calm `media_grid` `2-up` details.
- **Version 2 — Wider and bolder.** Layered cutouts across distinct `zDepth` planes, `squircle` and `pill` masks with crisp edges, `bento-4` detail grids with staggered wipes, stronger `grade` contrast and a visible `lutStrength`.

---

## 4. The Film From Start to Finish (All 11 Stages)

Read every approved upstream report with `read_report` (`READ`) before working; refuse any `Status: Pending review` input. `<session-id>` comes from the runtime; never invent one.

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

**1. Analyze Request.** Read the raw brief and attachments. Name the object or moment the viewer must study and whether it arrives as a photo, an archival print, or a transparent cutout. Restate in plain words ("You want this…"). Use `question` only for a genuine blocker: empty brief, unreadable attachment, missing required asset, contradiction, or rewrite confirmation. Write `STAGE-1-Analyze-Request.md`, show the restatement, and wait for approval.

**2. Decide Methods & Config.** Lock one Method and one Purpose skill. Decide whether stills lead or support, choose the light direction and negative-space plan, and write the two making directions. Set 480p / 30 fps / `normal` / 16:9 silently. Write `STAGE-2-Decide-Methods-and-Config.md` + `.md.json` with matching decisions and reasons; approve.

**3. Research & Information Gathering.** Verify product appearance, model names, historical dates, and any user-supplied photographs before they become hero objects. A wrong detail in a hero still is more visible than a wrong detail in a background. Write `STAGE-3-Research-and-Information-Gathering.md`; approve.

**4. End-to-End Plan.** Give each beat one still-life job: hero object, detail grid, portrait, or archival plate. Record the light direction, the ground surface, the target `focalPoint`, and how one object carries across beats so the world feels continuous. Write `Design.md`, `Plan.md`, `Todo.md`, and `Plan.json` inside `STAGE-4-End-to-End-Plan/`; approve the bundle.

**5. End-to-End Scripting (Voice & Clips).** Pair each spoken phrase with one visible detail of the object: a seam, a label, a worn edge, a hand relation. Never write a line about a feature the photo does not show. Mark where a cutout settles and where a detail grid opens. Write `voice.md`, `Clips.md`, and `Script.json` inside `STAGE-5-Continuous-Script/`; approve.

**6. Voice & Mastering.** Render voice and record `movementTimings` in `STAGE-6-Voice-and-Mastering.md.json` (`voiceProduction` + `movementTimings`). Those timings set when a cutout settles, when a crop drifts, and when a detail grid wipes. Write the `.md` and matching `.md.json`; approve.

**7. Clips & Motion.** Declare every photo and PNG cutout in `MV2.assets[]` with `kind: 'image'`, `minWidth`/`minHeight` at display size, `requireAlpha: true` for cutouts, and `license`. Author `media` actors with `mediaKind: 'image'`, `fit`: `cover` or `contain`, `edit.focalPoint`, `edit.crop`, `edit.kenBurns`, `edit.maskShape`, `edit.alphaMatteAssetSlot` when a separate matte is cleaner, `edit.grade`, and `callout` actors with `trackMediaActorId` to lock labels to the object. Author `media_grid` actors with `cells[]`, per-cell `edit`, and `wipeDelaySec`. Write `STAGE-7-Clips-and-Motion.md` + `.md.json` (`clipDirection` + `timingReference`); approve.

**8. Integrate & Sync.** Call `search_assets`, `pin_asset`, and `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`. Check alpha channels on every `requireAlpha` slot, verify shadow alignment and resolution floors, and write `credits.json` + `credits.md`. Write `STAGE-8-Integrate-and-Sync.md` + `.md.json` (`integration` + `programs`); approve.

**9. Review & Ingestion.** Inspect every composite for white halos, wrong light direction, flat contact, dead holds, type fighting the subject, and cropped labels. Fix only real failures. Write `STAGE-9-Review-and-Ingestion.md` + `.md.json` (`summary` + `findings`); approve.

**10. Production Prep.** Render both versions from the locked `.mvn` at 480p / 30 fps / `normal` / 16:9. Check frame one, the final hold, shadow stability during zoom, and exact replay parity. Write `STAGE-10-Production-Prep.md` + `.md.json` (`production` + `deliverables`); approve.

**11. Present & Feedback.** Show both versions with short plain labels. Offer two actions only: pick one or give a note about a shot or object. Write `STAGE-11-Present-and-Feedback.md` + `.md.json` (`presentation` + `feedbackTranslation`); approve.

---

## 5. Asset Sourcing and Deterministic Generation Guide

**Catalog references (not runtime tools):** `tool-openverse-images`, `tool-wikimedia-commons`, `tool-unsplash-api` for photographs and archival stills; `tool-rembg`, `tool-birefnet` for background removal into transparent PNGs; `tool-qwen-image`, `tool-flux-3-klein` for generated product or editorial stills when no photo exists or a clean isolated object is required.

**Search workflow:**
```
search_assets({
  "query": "matte black espresso kettle side light on wood table",
  "category": "Photos & PNG cutouts",
  "kind": "image",
  "limit": 12,
  "commercialSafeOnly": true
})
```
Search separately for the cutout object with the word `isolated transparent` in the query, and confirm the resolved file actually carries alpha. Never trust a query label alone.

**Pin and resolve:**
```
pin_asset({
  "kind": "image",
  "slotId": "kettle_cutout",
  "provider": "tool-rembg",
  "pinned": true,
  "license": {
    "id": "CC0",
    "author": "catalog creator",
    "sourceUrl": "catalog source record",
    "attributionRequired": false,
    "attributionText": ""
  }
})
```
```
resolve_asset_slots({
  "mv2": "<declared MV2 with still and cutout slots>",
  "offlineOnly": true,
  "commercialSafeOnly": true,
  "useFileUris": true
})
```
Confirm with `inspect_locker({ kind: 'image' })` that every slot holds a 64-hex SHA-256 blob with an offline `localUri`, usable `width` × `height`, and intact transparency.

**Constraints that matter for stills and cutouts:**
- `requireAlpha: true`: mandatory on every cutout slot; Gate 13 and the resolver must reject an opaque plate before it enters the frame.
- `minWidth` / `minHeight`: set from the largest rendered box of the actor or the largest `media_grid` cell. Cutouts scaled up beyond their source soften edges and expose matte fringes.
- `aspect`: lock to the intended crop ratio when composing a hero still; leave it open for an isolated cutout whose box should follow the object.
- `commercialSafeOnly: true`: filters Non-Commercial stock before binding.
- `moodHex`: keep a color neighbor so `edit.grade` and `post.lutAssetSlot` need only a small adjustment.
- `alphaMatteAssetSlot`: point to a separate grayscale matte slot when edge cleanup in a single RGBA file is imperfect (hair, glass, fine fabric). The matte must be declared in `assets[]` too.

**Deterministic companions:** grade with `warm-editorial-daylight`, `portra-pastel-skin`, `kodak-2383-print`, `nordic-clean-saas`, `bleach-bypass-product`, or `fuji-eterna-soft`; add `noise-paper-fiber` or `noise-fine-35mm` to unify mixed photographs; use `overlay` `radial-glow` or `vignette-cinema` for light cohesion; pair contact moments with `audio_sfx` `paper-rustle`, `cloth-swish`, `click`, or `pop`.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example A — Product still life with a grounded cutout

**(a) Raw one-line user message:** `Show our new matte black kettle as a calm studio product piece with the handle and spout called out.`

**(b) `assets[]` slot declaration:**
```json
{
  "assets": [
    {
      "id": "kettle_cutout",
      "kind": "image",
      "query": "matte black gooseneck kettle isolated transparent side view",
      "source": "unresolved",
      "required": true,
      "constraints": { "minWidth": 1200, "minHeight": 1200, "requireAlpha": true, "commercialSafeOnly": true, "moodHex": "#2B2A27" },
      "license": { "id": "CC0", "author": "catalog creator", "attributionRequired": false, "attributionText": "" }
    },
    {
      "id": "kettle_matte",
      "kind": "image",
      "query": "kettle edge alpha matte grayscale",
      "source": "unresolved",
      "required": false,
      "constraints": { "minWidth": 1200, "minHeight": 1200, "requireAlpha": true, "commercialSafeOnly": true },
      "license": { "id": "CC0", "author": "catalog creator", "attributionRequired": false, "attributionText": "" }
    },
    {
      "id": "shadow_soft",
      "kind": "image",
      "query": "soft elliptical contact shadow transparent alpha",
      "source": "procedural",
      "required": false,
      "constraints": { "minWidth": 800, "minHeight": 300, "requireAlpha": true, "commercialSafeOnly": true }
    },
    {
      "id": "studio_lut",
      "kind": "lut",
      "query": "warm editorial daylight product look",
      "source": "procedural",
      "constraints": { "commercialSafeOnly": true }
    }
  ]
}
```

**(c) `MV2` actor and post JSON:**
```json
{
  "post": { "lutAssetSlot": "studio_lut", "lutStrength": 0.42 },
  "actors": [
    {
      "id": "kettle_ground_shadow",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 8,
      "zDepth": 20,
      "payload": {
        "kind": "media",
        "assetSlot": "shadow_soft",
        "mediaKind": "image",
        "fit": "contain",
        "edit": { "opacity": 0.24, "blurPx": 18, "blendMode": "multiply" }
      }
    },
    {
      "id": "kettle_hero",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 8,
      "zDepth": 60,
      "payload": {
        "kind": "media",
        "assetSlot": "kettle_cutout",
        "mediaKind": "image",
        "fit": "contain",
        "edit": {
          "focalPoint": { "x": 0.5, "y": 0.46 },
          "kenBurns": { "fromZoom": 1.0, "toZoom": 1.08, "fromX": 0.5, "fromY": 0.48, "toX": 0.5, "toY": 0.44, "easing": "easeInOut" },
          "alphaMatteAssetSlot": "kettle_matte",
          "grade": { "exposure": -0.03, "contrast": 0.08, "highlights": -0.06 }
        }
      }
    },
    {
      "id": "spout_callout",
      "kind": "callout",
      "enterSec": 2.6,
      "exitSec": 6.8,
      "payload": { "trackMediaActorId": "kettle_hero", "trackFocalPoint": { "x": 0.72, "y": 0.34 } }
    }
  ]
}
```

**(d) Tool calls:**
```
search_assets({ "query": "isolated transparent gooseneck kettle", "category": "Photos & PNG cutouts", "kind": "image", "limit": 10, "commercialSafeOnly": true })
pin_asset({ "kind": "image", "slotId": "kettle_cutout", "provider": "tool-rembg", "pinned": true, "license": { "id": "CC0", "attributionRequired": false, "attributionText": "" } })
resolve_asset_slots({ "mv2": "<MV2 with kettle slots>", "offlineOnly": true, "commercialSafeOnly": true, "useFileUris": true })
```

**(e) Weak vs considered.** Weak: a white-background kettle JPEG stretched to `fit: 'cover'` with no shadow and a label floating near it. Considered: a transparent cutout with `requireAlpha: true`, an explicit soft ground shadow on a nearer depth plane, a `callout` locked to the spout with `trackMediaActorId`, and a small `1.0 → 1.08` focal drift so the still breathes.

### Example B — Archival documentary photographs in an editorial grid

**(a) Raw one-line user message:** `Make a respectful documentary piece about the women who ran the town print shop using our archive photos.`

**(b) `assets[]` slot declaration:**
```json
{
  "assets": [
    {
      "id": "archive_press",
      "kind": "image",
      "query": "archival photograph letterpress workshop women working",
      "source": "unresolved",
      "required": true,
      "constraints": { "minWidth": 1600, "minHeight": 1000, "commercialSafeOnly": true },
      "license": { "id": "Wikimedia-Commons-CC-BY", "author": "named archive", "attributionRequired": true, "attributionText": "Town print shop archive, credited source" }
    },
    {
      "id": "archive_type",
      "kind": "image",
      "query": "archival photograph metal type trays close up",
      "source": "unresolved",
      "required": true,
      "constraints": { "minWidth": 1000, "minHeight": 800, "commercialSafeOnly": true },
      "license": { "id": "Wikimedia-Commons-CC-BY", "author": "named archive", "attributionRequired": true, "attributionText": "Metal type trays, credited source" }
    },
    {
      "id": "archive_proof",
      "kind": "image",
      "query": "archival photograph hand pulling print proof",
      "source": "unresolved",
      "required": false,
      "constraints": { "minWidth": 1000, "minHeight": 800, "commercialSafeOnly": true },
      "license": { "id": "Wikimedia-Commons-CC-BY", "author": "named archive", "attributionRequired": true, "attributionText": "Proof pull, credited source" }
    }
  ]
}
```

**(c) `MV2` actor JSON:**
```json
{
  "actors": [
    {
      "id": "press_hero",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 7.2,
      "zDepth": 40,
      "payload": {
        "kind": "media",
        "assetSlot": "archive_press",
        "mediaKind": "image",
        "fit": "cover",
        "cornerRadius": 6,
        "edit": {
          "focalPoint": { "x": 0.36, "y": 0.48 },
          "crop": { "x": 0.04, "y": 0.08, "w": 0.88, "h": 0.84 },
          "kenBurns": { "fromZoom": 1.04, "toZoom": 1.12, "fromX": 0.34, "fromY": 0.5, "toX": 0.42, "toY": 0.46, "easing": "easeInOut" },
          "grade": { "exposure": -0.06, "contrast": 0.08, "saturation": -0.18, "vignette": 0.16 }
        }
      }
    },
    {
      "id": "archive_details",
      "kind": "media_grid",
      "enterSec": 7.2,
      "exitSec": 12.6,
      "payload": {
        "kind": "media_grid",
        "layout": "2-up",
        "gapPx": 14,
        "cornerRadius": 6,
        "cells": [
          {
            "id": "type_trays",
            "assetSlot": "archive_type",
            "mediaKind": "image",
            "label": "Type trays",
            "wipeDelaySec": 0,
            "edit": { "focalPoint": { "x": 0.5, "y": 0.55 }, "kenBurns": { "fromZoom": 1.0, "toZoom": 1.1, "fromX": 0.5, "fromY": 0.55, "toX": 0.46, "toY": 0.5 }, "grade": { "saturation": -0.16 } }
          },
          {
            "id": "proof_pull",
            "assetSlot": "archive_proof",
            "mediaKind": "image",
            "label": "First proof",
            "wipeDelaySec": 0.32,
            "edit": { "focalPoint": { "x": 0.62, "y": 0.42 }, "kenBurns": { "fromZoom": 1.06, "toZoom": 1.0, "fromX": 0.62, "fromY": 0.42, "toX": 0.56, "toY": 0.46 }, "grade": { "saturation": -0.16 } }
          }
        ]
      }
    }
  ]
}
```

**(d) Tool calls:**
```
search_assets({ "query": "archival letterpress women print workshop", "category": "Photos & PNG cutouts", "kind": "image", "limit": 12, "commercialSafeOnly": true })
pin_asset({ "kind": "overlay", "slotId": "paper_grain", "generator": { "type": "noise", "id": "noise-paper-fiber" }, "pinned": true })
resolve_asset_slots({ "mv2": "<MV2 with archive slots>", "offlineOnly": true, "commercialSafeOnly": true, "useFileUris": true })
```

**(e) Weak vs considered.** Weak: sepia filter at full strength on every photo, identical zoom on all three, attribution omitted. Considered: a mild desaturated `grade` with `noise-paper-fiber` knit across the plates, opposing `kenBurns` directions in the `2-up` grid, `crop` to remove a damaged border, and full `credits.md` attribution for every archive image.

### Example C — Portrait and object cutout layered in depth

**(a) Raw one-line user message:** `Introduce our furniture maker with a portrait and a floating cutout of the chair she built.`

**(b) `assets[]` slot declaration:**
```json
{
  "assets": [
    {
      "id": "maker_portrait",
      "kind": "image",
      "query": "portrait craftswoman in workshop natural window light",
      "source": "unresolved",
      "required": true,
      "constraints": { "minWidth": 1200, "minHeight": 900, "commercialSafeOnly": true },
      "license": { "id": "Unsplash-License", "author": "catalog creator", "attributionRequired": false, "attributionText": "" }
    },
    {
      "id": "chair_cutout",
      "kind": "image",
      "query": "wooden lounge chair isolated transparent three quarter view",
      "source": "unresolved",
      "required": true,
      "constraints": { "minWidth": 1100, "minHeight": 1100, "requireAlpha": true, "commercialSafeOnly": true },
      "license": { "id": "CC0", "author": "catalog creator", "attributionRequired": false, "attributionText": "" }
    },
    {
      "id": "shadow_soft",
      "kind": "image",
      "query": "soft elliptical contact shadow transparent alpha",
      "source": "procedural",
      "required": false,
      "constraints": { "minWidth": 800, "minHeight": 300, "requireAlpha": true, "commercialSafeOnly": true }
    }
  ]
}
```

**(c) `MV2` actor JSON:**
```json
{
  "actors": [
    {
      "id": "portrait_plate",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 9,
      "zDepth": 10,
      "payload": {
        "kind": "media",
        "assetSlot": "maker_portrait",
        "mediaKind": "image",
        "fit": "cover",
        "edit": {
          "focalPoint": { "x": 0.62, "y": 0.38 },
          "kenBurns": { "fromZoom": 1.02, "toZoom": 1.1, "fromX": 0.62, "fromY": 0.4, "toX": 0.6, "toY": 0.36 },
          "grade": { "exposure": -0.1, "contrast": 0.05, "vignette": 0.18 },
          "blurPx": 1.2,
          "opacity": 0.92
        }
      }
    },
    {
      "id": "chair_foreground",
      "kind": "media",
      "enterSec": 1.2,
      "exitSec": 9,
      "zDepth": 70,
      "payload": {
        "kind": "media",
        "assetSlot": "chair_cutout",
        "mediaKind": "image",
        "fit": "contain",
        "edit": {
          "focalPoint": { "x": 0.5, "y": 0.56 },
          "kenBurns": { "fromZoom": 1.14, "toZoom": 1.0, "fromX": 0.52, "fromY": 0.52, "toX": 0.5, "toY": 0.56, "easing": "easeOut" },
          "grade": { "exposure": 0.04, "contrast": 0.06, "temperature": 0.04 }
        }
      }
    },
    {
      "id": "chair_shadow",
      "kind": "media",
      "enterSec": 1.2,
      "exitSec": 9,
      "zDepth": 55,
      "payload": {
        "kind": "media",
        "assetSlot": "shadow_soft",
        "mediaKind": "image",
        "fit": "contain",
        "edit": { "opacity": 0.26, "blurPx": 20, "blendMode": "multiply" }
      }
    }
  ]
}
```

**(d) Tool calls:**
```
search_assets({ "query": "wooden lounge chair isolated transparent", "category": "Photos & PNG cutouts", "kind": "image", "limit": 10, "commercialSafeOnly": true })
pin_asset({ "kind": "sfx", "generator": { "type": "sfx", "id": "paper-rustle", "seed": 31 }, "slotId": "sfx_settle", "pinned": true })
resolve_asset_slots({ "mv2": "<MV2 with portrait and chair slots>", "offlineOnly": true, "commercialSafeOnly": true, "useFileUris": true })
```

**(e) Weak vs considered.** Weak: cutting out the chair and dropping it on the portrait at full size with hard edges, so it looks pasted on and covers the maker's face. Considered: `zDepth` separation, a `blurPx` softening on the rear portrait, a soft shadow between the planes, and an `easeOut` settle that stops with the chair clear of the face.

---

## 7. Craft Parameters and Tuning Guide

- **`requireAlpha`:** slot constraint, boolean. Set `true` on every cutout. An opaque background defeats the composite and produces a visible rectangle the moment the background changes.
- **`alphaMatteAssetSlot`:** `edit` field pointing to a separate matte slot declared in `assets[]`. Use when halo removal or hair detail needs more control than the cutout's own alpha channel. Keep the matte aligned to the exact same crop and zoom as the color plate.
- **`fit` (`cover` | `contain` | `fill`):** `cover` for editorial photographs where edge cropping is deliberate; `contain` for cutouts so nothing is clipped; never `fill` on a person or product.
- **`focalPoint: { x, y }`:** normalized `0..1` point on the eye, the handle, the seam, or the object center. Set it before `crop` and `kenBurns` so both follow the same subject.
- **`crop: { x, y, w, h }`:** normalized `0..1` window into the source. Use it to remove a damaged photo border or to reframe an archival plate; do not crop a cutout's alpha box, which creates hard straight edges.
- **`kenBurns: { fromZoom, toZoom, fromX, fromY, toX, toY, easing }`:** `1.0 → 1.08` reads as attention; `1.0 → 1.18` reads as a push toward a detail; `1.14 → 1.0` pulls back to reveal context. Vary direction between adjacent stills so the film never drifts in one mechanical direction.
- **`maskShape` (`none` | `circle` | `squircle` | `pill` | `path`), `maskPath`, `cornerRadius`, `squircleExponent`:** use masks for editorial framing and `media_grid` cells, not to hide a bad cutout. Keep `cornerRadius` consistent within one grid.
- **`grade` (`exposure`, `contrast`, `saturation`, `temperature`, `tint`, `highlights`, `shadows`, `vignette`):** numeric `-1..1` except `vignette` `0..1`. For archival photos, `saturation` around `-0.15` and `contrast` around `0.08` keeps detail without a heavy sepia filter. For cutouts, match `temperature` and `exposure` to the background plate.
- **`blurPx` and `opacity`:** `blurPx: 1..3` on a background portrait separates depth without looking out of focus; higher values read as a dream state. Pair a cutout's shadow with `opacity: 0.18..0.3` and a `blurPx` that grows with the object's height above the ground.
- **`blendMode` (`source-over` | `screen` | `multiply` | `overlay` | `lighter` | `color-dodge` | `soft-light`):** `multiply` on a soft shadow grounds a light background; `soft-light` on a texture plate unifies stills; `screen` belongs to light, not to product cutouts.
- **`media_grid`:** `2-up`, `3-up`, `bento-4`, or `pip`; `gapPx` and `cornerRadius` set the editorial rhythm; `wipeDelaySec` staggers cell reveals in step with `movementTimings`.
- **`callout`:** `trackMediaActorId` and optional `trackFocalPoint` lock a leader line to the object through crop and zoom, so labels never slide off the detail they name.
- **`post.lutAssetSlot` + `post.lutStrength` (`0..1`):** one shared look over mixed photographs, typically `0.35..0.6`; higher flattens skin and product texture.

**Overuse signs:** every photo using the same zoom and easing; a white halo around cutouts; shadows at full opacity with hard edges; `saturation: -1` sepia on all archive plates; `media_grid` where one large still would carry more weight.

---

## 8. Two Versions That Stay on Brief

Both versions use the same photographs, the same cutout blobs, the same `movementTimings`, the same words, the same facts, and the same ending. Only the making changes.

| Element | Version 1 — Close and human | Version 2 — Wider and bolder |
|---|---|---|
| Hero still framing | `fit: 'contain'`, generous negative space, `1.0 → 1.08` drift | `fit: 'cover'`, tighter `focalPoint`, `1.0 → 1.18` push |
| Cutout treatment | One soft `multiply` ground shadow, minimal mask | Layered `zDepth` planes, `squircle` mask, stronger shadow and edge light |
| Detail pacing | One detail at a time, clean cuts | `media_grid` `bento-4` with `wipeDelaySec` stagger |
| Grade | `lutStrength` around `0.35`, mild `grade` | `lutStrength` around `0.55`, `contrast` and `vignette` more visible |
| Callouts | One tracked `callout` at the key detail | Two `callout` leader lines locked to different `trackFocalPoint` values |

**Shared invariants:** same slot IDs and SHA-256 hashes, same alpha constraints, same attribution in `credits.json` and `credits.md`, same master clock, same ending frame.

---

## 9. Voice, Beat, and Silence

Stage 6 renders voice and writes `movementTimings` into `STAGE-6-Voice-and-Mastering.md.json`. Stage 7 uses those times to decide when a cutout settles onto its surface, when a `kenBurns` drift starts, and when a `media_grid` cell wipes in. A phrase naming the handle should land as the drift reaches the handle, not before or after.

Stage 8 locks the final master clock. Because stills have no internal motion to cut on, continuity comes from carried objects and matched movement: the camera's drift speed at the end of one still becomes the wipe speed of the next grid, and `matchLinks` connect beats through the same `focalPoint` or object edge. That motion continuity is what keeps a still-driven film from failing Gates 2, 3, and 5.

**Silence belongs to the object.** When the voice pauses, let the crop finish or the shadow settle; do not fill the gap with extra wipes. Add a small real sound only when something on screen makes it: `paper-rustle` on an archival plate reveal, `click` on a contact settle, `cloth-swish` on a wipe. Duck beds under speech with `duckUnderVoice: true`.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Declaring a cutout without `requireAlpha: true` | A JPEG rectangle slips in and destroys the composite | Set `constraints.requireAlpha: true` and verify transparency in `inspect_locker` after `resolve_asset_slots` |
| Floating a cutout with no shadow or surface | The object looks pasted on, with no weight | Add a soft `multiply` shadow or a shared horizon and align it with the light direction |
| Mixing light from left and right in one frame | The viewer senses the fake even without naming it | Match `grade.exposure`/`temperature`, use `edit.flipX` only when the scene allows, or pick another plate |
| Using `fit: 'cover'` on an isolated cutout | Handles, legs, or labels are cut off | Use `fit: 'contain'` and keep `crop` off cutouts |
| Setting `focalPoint` after `kenBurns` | The subject drifts out of frame or an edge appears | Fix `focalPoint` on the detail first, then keep `fromX/fromY` and `toX/toY` near it |
| Freezing stills with no camera move outside the closing hold | Gate 5 reports a dead hold; the film feels like a slideshow | Add a purposeful `kenBurns` drift, tracked `callout`, or staggered `media_grid` reveal tied to `movementTimings` |
| Heavy sepia or full `lutStrength` on archive photos | Texture and faces disappear into one tint | Reduce `saturation` mildly, keep `lutStrength` moderate, and add `noise-paper-fiber` for cohesion |
| Omitting archive attribution | Gate 12 fails and the credit record is incomplete | Store `attributionRequired`, `attributionText`, author, and source on the slot so `credits.json` and `credits.md` carry them |

---

## 11. Audit Gates and Final Check Before Handoff

**10 motion/continuity gates (Stage 1 v2):** a clear object hero at Frame 0 (1); stills that persist across beats rather than cutting away every moment (2); `matchLinks` carrying focal motion between stills (3); at least three `zDepth` planes of background, cutout, and shadow or foreground (4); living camera drift or staggered reveals with no dead holds (5); kinetic text reveals (6); varied actor families (7); OkLab color with optical post-FX (8); audio and beat sync (9); and a settled closing hold (10).

**6 media/audio/licensing gates (Stage 2):** every `required: true` image slot pinned with a 64-hex SHA-256 (11); author, source, license, and attribution text complete for archive or stock stills (12); every photo and cutout meeting `minWidth` × `minHeight` at its largest display box (13); video fit gate satisfied for any video companion in the beat (14); mastered stems at `loudnessTargetLufs` with true peak at or below `-1.0 dBTP` (15); and every `localUri` offline with zero network at render time (16).

- [ ] Every `requireAlpha` slot resolved to a real transparent blob; no opaque rectangle appears on any background plate.
- [ ] Every `alphaMatteAssetSlot` is declared in `assets[]`, resolved, and aligned with its color plate through the full `kenBurns` range.
- [ ] Shadows and reflections stay locked to the object across zoom and parallax; no shadow detaches during a move.
- [ ] `credits.json` and `credits.md` list every used photo, cutout, and matte with complete attribution.
- [ ] Every report sits at the exact path in §4, starts `Status: Pending review`, and is `Status: Approved` before handoff.
- [ ] Every `.md.json` sidecar says exactly the same things as its `.md` report.
- [ ] No runtime, length, word-count, scene-count, or quota target appears in any example or report.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

Turn a plain note about an object or photo into a narrow, exact edit:

1. Pin the moment with `timestampSec` and `selectedVariantId` when the user points to a specific frame.
2. Call `plan_modification({ feedback, feedbackId?, timestampSec?, selectedVariantId?, project })`. "The chair looks like it's floating" becomes a `patch` to shadow `opacity`, `blurPx`, and `zDepth`; "crop out the damaged border" becomes a `patch` to `edit.crop` and `edit.focalPoint`; "the archive looks too filtered" becomes a `patch` to `edit.grade.saturation` and `post.lutStrength`; "swap the portrait" becomes a `patch` to the slot's `query` and `assetSlot` followed by `resolve_asset_slots`.
3. Call `apply_modification({ project, plan, feedback?, feedbackId? })`, re-resolve if any slot changed, and re-check Gates 11–16 plus alpha integrity.
4. Update the owning report and its `.md.json` with `Status: Pending review`, state the exact changed fields, and wait for approval before setting `Status: Approved`. Record the snapshot with `list_revisions({ project?, sessionId? })`.
5. If the revision damages another beat, call `rollback_modification({ project, revisionId })` to restore the prior creative snapshot and append a reversible rollback revision.

**Quality note ("make it sharper", "render at 1080p"):** re-render the same locked `.mvn` checksum at the higher profile. Do not re-search photographs, change `requireAlpha`, or alter crops and shadows. Resolution changes; the program does not.

*Part of `Instruction/Skills/Group-18/`. Keep wording clear, common, and direct.*
