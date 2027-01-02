# Skill 10 — Backgrounds — Complete End-to-End Motion Film Guide

> **Subcategory:** Backgrounds
> **Source category:** Visuals
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/`
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`

---

## 1. In Plain Words

A background is the world behind the subject. It sets the place, the depth, and the contrast that lets type and the hero read. It can be a quiet solid field, a seamless pattern tile such as `dot-grid` or `blueprint-grid`, a layered procedural SVG such as `mesh-glow` or `wave-layers`, or a real room plate.

A background does its job when you barely notice it and the subject feels planted in a real space. Two or more background planes moving at different speeds give depth without needing 3D software. A little fine grain or matte breaks up flat color bands so gradients do not stripes on screen.

**What the viewer should feel:** space, calm, and clear hierarchy. The eye goes to the subject and the words first; the background holds them up.

**The one rule that governs it:** judge a background only after the film's LUT and grain are on, because a palette that looks clean before grading can turn into low contrast or banding after it.

---

## 2. Rules That Never Change

1. **You decide everything.** Pick the pattern, the gradient, the depth planes, the contrast, and the grain yourself. Give a short reason in the report. Never ask the user to choose a background or a color.
2. **The idea sets the extent.** Stop when the point has landed. Never write a runtime target, scene count, word count, or quota in notes, reports, examples, or tool payloads.
3. **Two finished films by default** from one brief. Same message, same facts, same ending; different making. Use 1, 3, or 4 only when the user explicitly asks.
4. **Normal delivery is already chosen silently:** 480p / 30 fps / `normal` / 16:9. Higher quality is a later re-render of the same locked `.mvn` package with the same checksum.
5. **Assets are author-owned.** Choose every source, generator, and treatment; give a short reason in the report.
6. **Slot-first authoring.** Declare every background plate, pattern, and matte in `assets[]` with an abstract `id`, concrete `kind`, semantic `query`, `constraints`, and `license`. Reference only via `assetSlot`. Generator URLs such as `backgroundSvgUrl` and `patternSvgUrl` are used to pin blobs into `AssetLocker`; never put a URL, key, or local path inside an `MV2` document or actor payload.
7. **Determinism.** Same time + same `.mvn` → identical frame and audio. No `Math.random()`, no wall clock, no network at render time.
8. **Voice is the clock.** Stage 6 renders voice and records `movementTimings`; Stage 7 is voice-considering; Stage 8 owns the final master-clock lock.
9. **Visible approved reports.** Every stage writes under `<session-id>/REPORT/`, begins `Status: Pending review`, becomes `Status: Approved` only after approval, and never passes a pending report downstream. Every `.md.json` sidecar says exactly the same things as its `.md` file.
10. **Plain wording** in reports and in the film; explain a technical term in the same sentence if needed.

Subcategory hard rules:

11. **Contrast is measured on the graded frame.** Check type and subject separation after `post.lutAssetSlot` and `post.lutStrength` are applied, not on the raw palette.
12. **Never let pattern compete with content.** Keep pattern opacity low enough that it reads as texture, not as a second subject. Remove it entirely behind dense text or data.
13. **Depth needs at least three planes.** Place background field, midground pattern or wash, and foreground vignette or light on distinct `zDepth` values so Gate 4 sees real parallax.
14. **Anti-banding is deliberate.** Smooth gradients and dark LUTs produce visible color steps; use a deterministic matte grain (`noise-micro-matte`, `noise-fine-35mm`) at low opacity rather than raising bit depth expectations.
15. **`lutStrength: 0` is a valid choice.** For a pure vector scene with exact brand colors, bypassing the LUT keeps colors faithful; decide from the frame, not from habit.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

**Leads** when the brief is about a place or a mood more than an object: a keynote backdrop, an editorial atmosphere, a calm studio field, a world that shifts from one state to another, or a branded environment that carries the whole film.

**Supports** every other visual subcategory. Footage, cutouts, icons, and app screens all need a ground to sit on. The background supplies negative space, depth, and contrast while staying subordinate.

**Stays out as a decorative layer**, never as an absence. Even a plain solid field is a background decision: its color, its matte, and its contrast against type still belong here. Do not add waves, dots, or glows just to fill a frame.

**Decision test from the brief:** name the color temperature, the depth cue, and what the hero must separate from. If those three are decided plainly, the background supports; if those three are the point of the brief, it leads.

**In the two variants:**
- **Version 1 — Close and human.** Warm quiet field (`mesh-glow` or `radial-spotlight`), a barely visible `dot-grid` or `noise-paper-fiber`, soft `vignette-cinema`, `lutStrength` around `0.35`, gentle parallax.
- **Version 2 — Wider and bolder.** Architectural structure (`perspective-grid`, `geometric-mosaic`, or `diagonal-aurora`), `blueprint-grid` or `isometric-mesh` pattern layer, stronger depth separation, `lutStrength` around `0.6`, visible matte grain.

---

## 4. The Film From Start to Finish (All 11 Stages)

Read all approved upstream reports with `read_report` (`READ`) before working; refuse any `Status: Pending review` input. `<session-id>` comes from the runtime; never invent one.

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

**1. Analyze Request.** Read the raw brief and attachments. Note any named place, weather, light, or brand color that the background must honor. Restate plainly ("You want this…"). Call `question` only for a genuine blocker: empty brief, unreadable attachment, missing required asset, contradiction, or rewrite confirmation. Write `STAGE-1-Analyze-Request.md` and wait for approval.

**2. Decide Methods & Config.** Lock one Method and one Purpose skill. Choose the background family (procedural pattern, layered SVG field, or real plate), the depth plan, and the two making directions. Set 480p / 30 fps / `normal` / 16:9 silently. Write `STAGE-2-Decide-Methods-and-Config.md` + `.md.json` with reasons; approve.

**3. Research & Information Gathering.** Verify any real location, brand color, or historical setting that sets the background palette. Check that the chosen pattern does not carry a meaning the brand rejects (for example, a technical grid in a craft film). Write `STAGE-3-Research-and-Information-Gathering.md`; approve.

**4. End-to-End Plan.** Assign each beat a background field, a midground depth cue, and a foreground optical layer. Record the contrast plan for type and hero subject, and where the background changes with the story rather than on a clock. Write `Design.md`, `Plan.md`, `Todo.md`, and `Plan.json` inside `STAGE-4-End-to-End-Plan/`; approve the bundle.

**5. End-to-End Scripting (Voice & Clips).** Pair each spoken turn with a background shift only when the meaning changes: a grid resolves when a process becomes clear, a warm wash replaces a cold one when the outcome arrives. Never script a color pulse behind every sentence. Write `voice.md`, `Clips.md`, and `Script.json` inside `STAGE-5-Continuous-Script/`; approve.

**6. Voice & Mastering.** Render voice and record `movementTimings` in `STAGE-6-Voice-and-Mastering.md.json` (`voiceProduction` + `movementTimings`). Those timings set when a background plane drifts, when a depth layer enters, and when a graded wash shifts. Write the `.md` and matching `.md.json`; approve.

**7. Clips & Motion.** Declare the background field, pattern tile, LUT, matte noise, and optical overlay in `MV2.assets[]` with exact `kind` (`image`, `overlay`, `lut`, `displacement`), `query`, `constraints`, and `license`. Author background `media` actors with `mediaKind: 'image'` or `'svg'`, `edit.kenBurns`, `edit.opacity`, `edit.blendMode`, and distinct `zDepth` values; set `post.lutAssetSlot`, `post.lutStrength`, and `post.opticalOverlay` for the final frame. Write `STAGE-7-Clips-and-Motion.md` + `.md.json` (`clipDirection` + `timingReference`); approve.

**8. Integrate & Sync.** Call `search_assets`, `pin_asset`, and `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`. Pin deterministic fields with `generator.type: 'background'` and matte with `generator.type: 'noise'` or `'overlay'`; confirm 64-hex SHA-256 blobs and offline `localUri`. Check `credits.json` + `credits.md`. Write `STAGE-8-Integrate-and-Sync.md` + `.md.json` (`integration` + `programs`); approve.

**9. Review & Ingestion.** Inspect graded frames for banding, pattern interference with type, washed-out subject edges, and parallax planes moving together. Fix only real failures. Write `STAGE-9-Review-and-Ingestion.md` + `.md.json` (`summary` + `findings`); approve.

**10. Production Prep.** Render both versions from the locked `.mvn` at 480p / 30 fps / `normal` / 16:9. Check frame one, the final hold, gradient smoothness, and exact replay parity. Write `STAGE-10-Production-Prep.md` + `.md.json` (`production` + `deliverables`); approve.

**11. Present & Feedback.** Show both versions with short plain labels. Offer two actions only: pick one or give a note about the backdrop, contrast, or texture. Write `STAGE-11-Present-and-Feedback.md` + `.md.json` (`presentation` + `feedbackTranslation`); approve.

---

## 5. Asset Sourcing and Deterministic Generation Guide

**Catalog references (not runtime tools):** `tool-paper-shaders`, `tool-haikei`, `tool-hero-patterns` for procedural backgrounds and SVG patterns.

**Two generator families, used correctly:**
- **Layered background fields** are produced by `generateBackgroundSvg` with these slugs: `wave-layers`, `mesh-glow`, `geometric-mosaic`, `radial-spotlight`, `diagonal-aurora`, `perspective-grid`, `orbital-rings`, `topographic-contours`. Pin them with `pin_asset({ kind: 'image', generator: { type: 'background', id: 'mesh-glow', color: '#1D4ED8' }, slotId, pinned: true })`. `backgroundSvgUrl` (built from the same slug and color by `buildProjectGeneratorUrls`) resolves the same deterministic SVG for pinning; it is never placed inside `MV2`.
- **Seamless pattern tiles** are produced by `generatePatternSvg` with these slugs: `dot-grid`, `blueprint-grid`, `diagonal-stripes`, `cross-hatch`, `isometric-mesh`, `scanlines`. Resolve them through the pattern generator (`patternSvgUrl`) into `AssetLocker` as repeating tiles with their own color and opacity, then reference the pinned slot via `assetSlot`. Pattern slugs are not `generator.type: 'background'` IDs.

**Search workflow:**
```
search_assets({
  "query": "subtle dark topographic contour background vector",
  "category": "Backgrounds",
  "kind": "image",
  "limit": 10,
  "commercialSafeOnly": true
})
```

**Pin and resolve:**
```
pin_asset({
  "kind": "image",
  "slotId": "bg_field",
  "generator": { "type": "background", "id": "mesh-glow", "color": "#1D4ED8" },
  "pinned": true
})
```
```
resolve_asset_slots({
  "mv2": "<declared MV2 with background, pattern, lut, and matte slots>",
  "offlineOnly": true,
  "commercialSafeOnly": true,
  "useFileUris": true
})
```
Confirm with `inspect_locker({ kind: 'image' })` and `inspect_locker({ kind: 'overlay' })` that every slot has a 64-hex SHA-256 hash and an offline `localUri`.

**Constraints that matter for backgrounds:**
- `commercialSafeOnly: true` on every third-party backdrop or paper texture.
- `moodHex` sets the palette anchor for the chosen LUT; keep it close to the hero subject's color family unless deliberate contrast is the point.
- `minWidth` / `minHeight` on a real background plate must cover the largest rendered frame plus parallax overscan, so a drifting plane never exposes an empty edge.
- Never set `requireAlpha` on a full-frame background field; transparent cutouts and matte overlays are a different slot.

**Deterministic companions:** LUT presets `cobalt-graphite-dark`, `nordic-clean-saas`, `warm-editorial-daylight`, `matte-fade-studio`, `bleach-bypass-product`, `twilight-cobalt`, `muted-sage-editorial`, `log-to-rec709-balanced`; matte noise `noise-micro-matte`, `noise-fine-35mm`, `noise-paper-fiber`, `noise-coarse-16mm`; optical overlays `vignette-cinema`, `radial-glow`, `light-leak-warm`, `bokeh-soft`, `dust-motes`, `starfield-drift`; displacement `wave-h`, `turbulence`, `radial-ripple` when a background needs a slow liquid or heat shift.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example A — Warm editorial field with anti-banding matte

**(a) Raw one-line user message:** `Present our hand-thrown stoneware as a warm, quiet studio film where the bowls sit in soft daylight.`

**(b) `assets[]` slot declaration:**
```json
{
  "assets": [
    {
      "id": "bg_warm_field",
      "kind": "image",
      "query": "soft mesh gradient warm studio daylight field",
      "source": "procedural",
      "required": true,
      "constraints": { "minWidth": 1920, "minHeight": 1080, "commercialSafeOnly": true, "moodHex": "#D8C5AA" }
    },
    {
      "id": "bg_dot_pattern",
      "kind": "overlay",
      "query": "seamless dot-grid pattern low contrast warm",
      "source": "procedural",
      "required": false,
      "constraints": { "commercialSafeOnly": true }
    },
    {
      "id": "matte_grain",
      "kind": "overlay",
      "query": "fine micro matte grain anti-banding",
      "source": "procedural",
      "required": false,
      "constraints": { "commercialSafeOnly": true }
    },
    {
      "id": "studio_lut",
      "kind": "lut",
      "query": "warm editorial daylight film look",
      "source": "procedural",
      "constraints": { "commercialSafeOnly": true }
    }
  ]
}
```

**(c) `MV2` actor and post JSON:**
```json
{
  "post": {
    "lutAssetSlot": "studio_lut",
    "lutStrength": 0.38,
    "opticalOverlay": { "assetSlot": "matte_grain", "blendMode": "soft-light", "opacity": 0.16 }
  },
  "actors": [
    {
      "id": "warm_field_plane",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 9,
      "zDepth": -60,
      "payload": {
        "kind": "media",
        "assetSlot": "bg_warm_field",
        "mediaKind": "svg",
        "fit": "cover",
        "edit": {
          "kenBurns": { "fromZoom": 1.02, "toZoom": 1.1, "fromX": 0.5, "fromY": 0.5, "toX": 0.46, "toY": 0.48, "easing": "easeInOut" },
          "opacity": 1,
          "grade": { "exposure": -0.03, "contrast": 0.04, "vignette": 0.12 }
        }
      }
    },
    {
      "id": "quiet_dots",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 9,
      "zDepth": -30,
      "payload": {
        "kind": "media",
        "assetSlot": "bg_dot_pattern",
        "mediaKind": "svg",
        "fit": "cover",
        "edit": { "opacity": 0.1, "blendMode": "multiply" }
      }
    }
  ]
}
```

**(d) Tool calls:**
```
pin_asset({ "kind": "image", "slotId": "bg_warm_field", "generator": { "type": "background", "id": "mesh-glow", "color": "#D8C5AA" }, "pinned": true })
pin_asset({ "kind": "overlay", "slotId": "matte_grain", "generator": { "type": "noise", "seed": 11 }, "pinned": true })
pin_asset({ "kind": "lut", "slotId": "studio_lut", "generator": { "type": "lut", "id": "warm-editorial-daylight" }, "pinned": true })
resolve_asset_slots({ "mv2": "<MV2 with warm editorial background slots>", "offlineOnly": true, "commercialSafeOnly": true, "useFileUris": true })
```

**(e) Weak vs considered.** Weak: a flat beige fill with a heavy `radial-glow` and no matte, so the gradient bands and the bowls lose their edge. Considered: `mesh-glow` on a far `zDepth` plane, `dot-grid` at `opacity: 0.1` on a nearer plane, `lutStrength: 0.38`, and `noise` grain at `0.16` `soft-light` to kill banding without adding visible speckle.

### Example B — Technical blueprint depth with type contrast

**(a) Raw one-line user message:** `Explain our warehouse routing logic to new engineers with a clear technical look.`

**(b) `assets[]` slot declaration:**
```json
{
  "assets": [
    {
      "id": "bg_dark_field",
      "kind": "image",
      "query": "deep cobalt graphite clean technical field",
      "source": "procedural",
      "required": true,
      "constraints": { "minWidth": 1920, "minHeight": 1080, "commercialSafeOnly": true, "moodHex": "#0F172A" }
    },
    {
      "id": "bg_blueprint_pattern",
      "kind": "overlay",
      "query": "seamless blueprint-grid low opacity",
      "source": "procedural",
      "required": false,
      "constraints": { "commercialSafeOnly": true }
    },
    {
      "id": "bg_horizon_grid",
      "kind": "overlay",
      "query": "perspective-grid horizon lines low opacity",
      "source": "procedural",
      "required": false,
      "constraints": { "commercialSafeOnly": true }
    },
    {
      "id": "tech_lut",
      "kind": "lut",
      "query": "deep cobalt graphite technical look",
      "source": "procedural",
      "constraints": { "commercialSafeOnly": true }
    },
    {
      "id": "matte_grain",
      "kind": "overlay",
      "query": "micro matte grain anti-banding",
      "source": "procedural",
      "required": false,
      "constraints": { "commercialSafeOnly": true }
    }
  ]
}
```

**(c) `MV2` actor and post JSON:**
```json
{
  "post": {
    "lutAssetSlot": "tech_lut",
    "lutStrength": 0.45,
    "opticalOverlay": { "assetSlot": "matte_grain", "blendMode": "soft-light", "opacity": 0.12 }
  },
  "actors": [
    {
      "id": "deep_field",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 11,
      "zDepth": -80,
      "payload": {
        "kind": "media",
        "assetSlot": "bg_dark_field",
        "mediaKind": "svg",
        "fit": "cover",
        "edit": { "kenBurns": { "fromZoom": 1.0, "toZoom": 1.06, "fromX": 0.5, "fromY": 0.5, "toX": 0.5, "toY": 0.46 }, "grade": { "vignette": 0.22 } }
      }
    },
    {
      "id": "blueprint_plane",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 11,
      "zDepth": -45,
      "payload": {
        "kind": "media",
        "assetSlot": "bg_blueprint_pattern",
        "mediaKind": "svg",
        "fit": "cover",
        "edit": { "opacity": 0.16, "blendMode": "screen" }
      }
    },
    {
      "id": "horizon_plane",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 11,
      "zDepth": -15,
      "payload": {
        "kind": "media",
        "assetSlot": "bg_horizon_grid",
        "mediaKind": "svg",
        "fit": "cover",
        "edit": { "opacity": 0.22, "blendMode": "screen", "kenBurns": { "fromZoom": 1.08, "toZoom": 1.0, "fromX": 0.5, "fromY": 0.62, "toX": 0.5, "toY": 0.58 } }
      }
    }
  ]
}
```

**(d) Tool calls:**
```
pin_asset({ "kind": "image", "slotId": "bg_dark_field", "generator": { "type": "background", "id": "radial-spotlight", "color": "#1E3A8A" }, "pinned": true })
pin_asset({ "kind": "lut", "slotId": "tech_lut", "generator": { "type": "lut", "id": "cobalt-graphite-dark" }, "pinned": true })
pin_asset({ "kind": "overlay", "slotId": "matte_grain", "generator": { "type": "noise", "seed": 29 }, "pinned": true })
resolve_asset_slots({ "mv2": "<MV2 with blueprint background slots>", "offlineOnly": true, "commercialSafeOnly": true, "useFileUris": true })
```

**(e) Weak vs considered.** Weak: a bright full-strength `blueprint-grid` behind white code text with no matte, so the lines fight every letter and dark blues band. Considered: `blueprint-grid` at `opacity: 0.16`, a separate `perspective-grid` horizon on another `zDepth` plane moving at a different speed, `vignette: 0.22` to keep the center quiet for type, and `noise-micro-matte` at `0.12`.

### Example C — Layered moody backdrop for a keynote turn

**(a) Raw one-line user message:** `Build a keynote film where the backdrop opens from a dark horizon into warm light as the company's new direction is announced.`

**(b) `assets[]` slot declaration:**
```json
{
  "assets": [
    {
      "id": "bg_horizon_waves",
      "kind": "image",
      "query": "layered horizon waves dark cobalt backdrop",
      "source": "procedural",
      "required": true,
      "constraints": { "minWidth": 1920, "minHeight": 1080, "commercialSafeOnly": true, "moodHex": "#12213A" }
    },
    {
      "id": "bg_aurora_bands",
      "kind": "image",
      "query": "diagonal aurora warm gradient ribbons",
      "source": "procedural",
      "required": false,
      "constraints": { "minWidth": 1920, "minHeight": 1080, "commercialSafeOnly": true }
    },
    {
      "id": "vignette_layer",
      "kind": "overlay",
      "query": "cinema vignette soft edges",
      "source": "procedural",
      "required": false,
      "constraints": { "commercialSafeOnly": true }
    },
    {
      "id": "keynote_lut",
      "kind": "lut",
      "query": "twilight cobalt keynote look",
      "source": "procedural",
      "constraints": { "commercialSafeOnly": true }
    }
  ]
}
```

**(c) `MV2` actor and post JSON:**
```json
{
  "post": {
    "lutAssetSlot": "keynote_lut",
    "lutStrength": 0.55,
    "opticalOverlay": { "assetSlot": "vignette_layer", "blendMode": "multiply", "opacity": 0.28 }
  },
  "actors": [
    {
      "id": "wave_far_plane",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 10,
      "zDepth": -70,
      "payload": {
        "kind": "media",
        "assetSlot": "bg_horizon_waves",
        "mediaKind": "svg",
        "fit": "cover",
        "edit": { "kenBurns": { "fromZoom": 1.0, "toZoom": 1.12, "fromX": 0.5, "fromY": 0.6, "toX": 0.5, "toY": 0.52 }, "grade": { "exposure": -0.08 } }
      }
    },
    {
      "id": "aurora_reveal",
      "kind": "media",
      "enterSec": 4.2,
      "exitSec": 10,
      "zDepth": -35,
      "motion": [
        { "property": "opacity", "keyframes": [{ "t": 4.2, "v": 0 }, { "t": 6.0, "v": 0.72, "easing": "easeInOut" }] }
      ],
      "payload": {
        "kind": "media",
        "assetSlot": "bg_aurora_bands",
        "mediaKind": "svg",
        "fit": "cover",
        "edit": { "blendMode": "screen", "kenBurns": { "fromZoom": 1.06, "toZoom": 1.0, "fromX": 0.48, "fromY": 0.5, "toX": 0.5, "toY": 0.5 } }
      }
    }
  ]
}
```

**(d) Tool calls:**
```
pin_asset({ "kind": "image", "slotId": "bg_horizon_waves", "generator": { "type": "background", "id": "wave-layers", "color": "#1D4ED8" }, "pinned": true })
pin_asset({ "kind": "image", "slotId": "bg_aurora_bands", "generator": { "type": "background", "id": "diagonal-aurora", "color": "#F59E0B" }, "pinned": true })
pin_asset({ "kind": "lut", "slotId": "keynote_lut", "generator": { "type": "lut", "id": "twilight-cobalt" }, "pinned": true })
resolve_asset_slots({ "mv2": "<MV2 with keynote background slots>", "offlineOnly": true, "commercialSafeOnly": true, "useFileUris": true })
```

**(e) Weak vs considered.** Weak: cross-fading two full-screen gradients with no depth and no matte, producing a muddy middle frame with visible bands. Considered: two background planes on separate `zDepth` values with opposing `kenBurns` drift, an `opacity` ramp on the warm layer timed to the announcement in `movementTimings`, a `screen` blend, and `vignette-cinema` to hold the edges.

---

## 7. Craft Parameters and Tuning Guide

- **Procedural pattern slugs:** `dot-grid` (quiet texture, low opacity), `blueprint-grid` (technical structure), `diagonal-stripes` (directional energy, keep faint), `cross-hatch` (print or archival feel), `isometric-mesh` (systems and spatial logic), `scanlines` (screen or retro register). Resolve as seamless tiles through `patternSvgUrl` and pin into `AssetLocker`; keep pattern `edit.opacity` around `0.06..0.18` behind content.
- **Background field slugs:** `wave-layers`, `mesh-glow`, `geometric-mosaic`, `radial-spotlight`, `diagonal-aurora`, `perspective-grid`, `orbital-rings`, `topographic-contours`. Pin with `generator.type: 'background'`, `id`, and `color` (`c1` in the generated SVG). `backgroundSvgUrl` is the deterministic route used for pinning, not an `MV2` field.
- **`zDepth` and parallax:** background field at `-80..-50`, midground pattern or wash at `-45..-15`, hero subject near `0`, foreground vignette or light above `0`. Give adjacent planes different `kenBurns` directions or speeds so the separation reads without 3D.
- **`edit.opacity` and `edit.blendMode`:** `multiply` on shadows and dark patterns over light fields; `screen` on light bands and grids over dark fields; `soft-light` on grain and texture; `overlay` for stronger contrast shifts. Typical overlay opacity `0.1..0.3`; above `0.35`, patterns start to compete with type.
- **`post.lutStrength` (`0..1`):** `0` bypasses pixel readback and keeps pure vector brand colors exact; `0.3..0.45` gives quiet cohesion on editorial and product films; `0.55..0.7` gives a bold look on keynote and dark technical fields. Always check type and hero contrast **after** this value is set, because a LUT can darken a midtone field enough to swallow dark text or lift a dark backdrop behind white text.
- **`post.opticalOverlay` (`assetSlot`, `blendMode`, `opacity`):** `vignette-cinema` at `0.2..0.3` keeps the eye on center; `radial-glow` at `0.12..0.22` adds a soft focus point; grain/matte at `0.1..0.18` removes banding.
- **Grain and matte anti-banding:** `noise-micro-matte` for fine, almost invisible dither on smooth gradients and dark LUTs; `noise-fine-35mm` for a filmic texture on real plates; `noise-paper-fiber` for editorial paper; `noise-coarse-16mm` only for a deliberate rough look. Pin with `generator.type: 'noise'` and a fixed `seed` so every render gets the identical grain field.
- **`edit.grade` on a background:** `exposure`, `contrast`, `vignette` are the useful controls here. Keep `saturation` low on a backdrop that sits behind a colorful hero; use `vignette: 0.1..0.25` to quiet the edges where captions often sit.
- **Contrast check in plain terms:** read the smallest line of type and the edge of the hero against the graded frame. If either disappears, lower pattern opacity, raise `vignette`, shift the background `moodHex`, or raise contrast on the foreground — never brighten the whole LUT blindly.

**Overuse signs:** visible pattern lines behind body copy; two animated background planes moving in the same direction at the same speed; strong glow over a hero's face; banded gradients with no matte; `lutStrength` near `1` flattening every field to one tint.

---

## 8. Two Versions That Stay on Brief

Both versions use the same resolved background blobs, the same `movementTimings`, the same words, the same facts, and the same ending. Only the making changes.

| Element | Version 1 — Close and human | Version 2 — Wider and bolder |
|---|---|---|
| Field | `mesh-glow` or `radial-spotlight`, soft `moodHex` | `geometric-mosaic`, `diagonal-aurora`, or `perspective-grid` |
| Pattern | `dot-grid` or `noise-paper-fiber` at `opacity: 0.08..0.12` | `blueprint-grid` or `isometric-mesh` at `opacity: 0.14..0.18` |
| Parallax | Two planes with a gentle `1.0 → 1.08` drift | Three planes with opposing drifts and `vignette-cinema` |
| LUT and matte | `lutStrength` around `0.35`, `noise-micro-matte` at `0.14` | `lutStrength` around `0.6`, `noise-fine-35mm` at `0.18` |
| Contrast plan | Wide negative space around type, mild `vignette` | Tighter hero framing with a darker edge for bold type |

**Shared invariants:** same slot IDs and SHA-256 hashes, same hero and type contrast after grading, same attribution, same master clock, same ending frame.

---

## 9. Voice, Beat, and Silence

Stage 6 renders voice and writes `movementTimings` into `STAGE-6-Voice-and-Mastering.md.json`. Stage 7 uses those timings for background changes that carry meaning: a warm layer's `opacity` ramps up as the voice turns toward the outcome, a pattern fades out when a dense explanation begins, a horizon plane drifts while the listener takes in a pause. Background planes keep moving subtly so the frame stays alive, but they never change state on a blind beat.

Stage 8 locks the final master clock. A background shift may lead the voice slightly with `jCutLeadSec` on an ambience stem when the place changes before the line, and trail past with `lCutTrailSec` when the feeling settles. Keep `duckUnderVoice: true` on beds so the room stays under speech.

**Silence belongs to the field.** When the speaker pauses, let the background drift finish and the matte hold steady; this is the moment the viewer reads the frame. Do not trigger a new glow or pattern reveal during a quiet beat.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Building the pattern, then adding type without rechecking contrast | The graded LUT turns a readable field into a busy or muddy one | Check the smallest type and hero edge **after** `post.lutStrength` and `post.opticalOverlay`, then adjust pattern `opacity` or `moodHex` |
| Putting `backgroundSvgUrl` or `patternSvgUrl` directly into an `MV2` actor | Breaks slot-first authoring and determinism | Pin the generated SVG into `AssetLocker` and reference it only through `assetSlot` |
| Using `dot-grid` at full strength behind paragraphs | Pattern competes with letters | Drop pattern `opacity` to `0.06..0.18`, or remove the pattern behind dense copy |
| All background planes drifting the same way at the same speed | Gate 4 sees no real depth; the world looks flat | Split into three `zDepth` planes with different `kenBurns` directions or rates |
| Smooth dark gradients with no matte | Visible color steps (banding) appear in the graded export | Add `noise-micro-matte` or `noise-fine-35mm` with a fixed `seed` at `opacity: 0.1..0.18` `soft-light` |
| Putting `screen` light bands over a hero's face | The subject washes out and loses shape | Move the light layer behind the hero's `zDepth` or lower `opacity` below `0.2` |
| Calling `pin_asset` with `generator.type: 'background'` and a pattern slug like `dot-grid` | That generator only accepts layered background slugs; the pin fails | Resolve pattern slugs through `patternSvgUrl` and pin the tile, or use a valid field slug such as `mesh-glow` |
| Forcing `lutStrength` near `1` to unify mixed plates | Every face and brand color collapses to one tint | Match plates with `edit.grade` first, then use `lutStrength` around `0.35..0.65`, or set `0` for exact vector brand color |

---

## 11. Audit Gates and Final Check Before Handoff

**10 motion/continuity gates (Stage 1 v2):** a clear hero at Frame 0 against a distinct ground (1); background planes persisting across beats (2); `matchLinks` connecting background motion to foreground changes (3); at least three `zDepth` planes with real parallax separation (4); gentle camera and field life with no dead holds (5); kinetic text reveals with high contrast (6); varied actor families (7); OkLab color with optical post-FX and matte grain (8); beat-locked audio beds (9); and a settled closing field hold (10).

**6 media/audio/licensing gates (Stage 2):** every `required: true` background, pattern, matte, and LUT slot pinned with a 64-hex SHA-256 (11); complete license and attribution for any third-party paper or texture (12); real background plates meeting `minWidth` × `minHeight` including parallax overscan (13); video fit for any video background plate (14); mastered stems at `loudnessTargetLufs` with true peak at or below `-1.0 dBTP` (15); and all `localUri` values offline with zero network at render time (16).

- [ ] No `backgroundSvgUrl`, `patternSvgUrl`, remote URL, key, or local path appears in any `MV2` document or actor payload.
- [ ] Type and hero contrast were inspected on the graded frame after `post.lutStrength` and `post.opticalOverlay`.
- [ ] Gradients and dark LUT fields show no banding in the rendered export; matte grain uses a fixed `seed`.
- [ ] `credits.json` and `credits.md` list every used background plate, pattern, overlay, and matte with complete attribution.
- [ ] Every report sits at the exact path in §4, starts `Status: Pending review`, and is `Status: Approved` before handoff.
- [ ] Every `.md.json` sidecar says exactly the same things as its `.md` report.
- [ ] No runtime, length, word-count, scene-count, or quota target appears in any example or report.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

Turn a plain note about a backdrop into a narrow, exact edit:

1. Pin the moment with `timestampSec` and `selectedVariantId` where the user pointed to a specific frame.
2. Call `plan_modification({ feedback, feedbackId?, timestampSec?, selectedVariantId?, project })`. "The text is hard to read on that blue" becomes a `patch` to pattern `edit.opacity`, background `edit.grade.vignette`, or `post.lutStrength`; "the gradient has stripes" becomes a `patch` to the matte `opticalOverlay.opacity` or `seed`; "the background feels too busy" becomes a `patch` to pattern `opacity` or `zDepth` separation; "switch to a blueprint feel" becomes a `patch` to the pattern slot followed by `resolve_asset_slots`.
3. Call `apply_modification({ project, plan, feedback?, feedbackId? })`, re-resolve if slots changed, and re-check Gates 11–16 plus graded contrast.
4. Update the owning report and its `.md.json` with `Status: Pending review`, list the exact changed fields, and wait for approval before setting `Status: Approved`. Record the snapshot with `list_revisions({ project?, sessionId? })`.
5. If the change makes another beat unreadable, call `rollback_modification({ project, revisionId })` to restore the prior creative snapshot and append a reversible rollback revision.

**Quality note ("make it smoother", "render at 1080p"):** re-render the same locked `.mvn` checksum at the higher profile. Do not change the pattern, the matte `seed`, the LUT strength, or the parallax planes. Resolution changes; the program does not.

*Part of `Instruction/Skills/Group-18/`. Keep wording clear, common, and direct.*
