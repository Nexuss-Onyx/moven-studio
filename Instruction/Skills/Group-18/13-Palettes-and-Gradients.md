# Skill 13 — Palettes & gradients — Complete End-to-End Motion Film Guide

> **Subcategory:** Palettes & gradients
> **Source category:** Typography and color
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/`
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`.

---

## 1. In Plain Words

A palette is the film's set of colors and the jobs they do: what the background is, what the main subject is, what the accent points at, and what the words are printed in. A gradient is a controlled way to move between those colors across a surface, a scrim, or a light falloff.

The viewer should feel one coherent world from the first frame to the last, even when the footage changes from a bright street to a dim room. Color should guide the eye to the subject and the spoken line, never decorate every surface at once.

**The one rule that governs it:** every color decision is made in a perceptual color space (OkLab or OkLCH, where equal number steps look like equal visual steps) and checked against real pixels, not against clean swatches.

---

## 2. Rules That Never Change

1. The director owns the palette, gradient stops, contrast ratios, and fallback swatches. The user gives words and optional attachments only. Give a short reason for each color decision in the report.
2. No runtime, length, word-count, scene-count, or quota targets anywhere. Judge color by whether the frame reads clearly and holds together.
3. Composer only: optional attachments + freeform text + Send. Ask `question` only for a genuine blocker (empty brief, unreadable attachment, missing required asset, contradiction, rewrite confirmation). Never ask the user to pick a palette, style, look, or delivery setting.
4. Normal delivery is already chosen silently: 480p / 30 fps / `normal` / 16:9. Higher quality is a later re-render of the same locked `.mvn` package with the same checksum.
5. Two finished films from one brief by default (1–4 only when explicitly asked). Same message, same facts, same ending; different making.
6. Assets are author-owned. Choose every palette token, gradient, and texture yourself, and state why in the report.
7. Slot-first authoring. Declare overlays, noise, and images in `assets[]` with `kind`, abstract `id`, semantic `query`, `constraints`, `license`, and `required`. Reference via `assetSlot`; never put remote URLs, API keys, or local paths in an `MV2` document or actor payload.
8. Determinism. Same time + same `.mvn` → identical color on every frame. No `Math.random()`, no wall clock, no network at render time.
9. Voice is the clock. Stage 6 records `movementTimings`; Stage 7 builds voice-considering color changes; Stage 8 locks the master clock.
10. Visible approved reports. Every stage writes to `<session-id>/REPORT/`, starts `Status: Pending review`, flips to `Status: Approved` only after approval, and never passes a pending report downstream. `.md.json` sidecars say exactly what the `.md` says.

**Palette-specific hard rules:**

- **One locked palette map per film.** Write `color.space: 'oklab'` or `'oklch'` and a named `color.palette` token map in Stage 4, then reuse those exact hex values in both `MV2` programs. Both variants keep the same hue identities; only proportion, gradient geometry, and contrast intensity may change.
- **OkLab-consistent steps.** Choose lightness (`L`) and chroma (`C`) steps for contrast and hierarchy; use hue (`h`) only for meaning. Two swatches with the same OkLab lightness will not fight each other even if their hues differ.
- **Fallbacks belong to the palette.** `fallbackColor` and `fallbackAccent` on `assets[]`, `media`, and `media_grid.cells[]` must be tokens from the locked palette, never default gray or arbitrary bright color. They are the visible color while a slot is unresolved and the safety net if a plate fails.
- **Contrast is measured on real frames.** Body and captions reach 4.5:1; large headlines reach 3:1 against the brightest frame under the line. Use `bgOpacity` scrims or negative space, and re-check after any global LUT is applied.
- **Gradients are dithered, not smooth to a fault.** Smooth two-color ramps band on 8-bit 480p delivery. Keep stop changes monotonic in OkLab, limit hue travel, and finish with `noise-micro-matte` through `post.opticalOverlay` so the ramp breaks up cleanly.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

| Brief signal | Role | What to do |
|---|---|---|
| A brand system, a mood driven by color, a data or product story with distinct states, or a film with many disparate plates | **Leads** | Build the OkLab token map and contrast ledger first, then source plates that fit it |
| A narrative or documentary where the world already has natural color | **Supports** | Use a restrained palette for type, scrims, and a small accent; let the plate own the rest |
| A single-subject film where no overlay, scrim, or graphic color is needed and the footage is already coherent | **Stays out** | Keep decorative gradient assets out of `assets[]`; do not tint the frame just to use a palette |

**In the two variants:** Version 1 uses a narrower chroma range, softer gradient angle, and quieter accent area. Version 2 pushes the lightness contrast further and uses a larger gradient field or a stronger accent edge. Hue identities, `fallbackColor`, `fallbackAccent`, and contrast floors stay identical across both.

---

## 4. The Film From Start to Finish (All 11 Stages)

Read every exact approved upstream path with `read_report` (`READ`) before work begins. `<session-id>` comes from the runtime; never invent it.

**1. Analyze Request.** Read the brief and attachments for place, time of day, brand colors, and any supplied hex values. In the visible "You want this…" line, name the color world the subject calls for. Ask `question` only if a supplied brand asset is unreadable or contradictory.
- Report: `<session-id>/REPORT/STAGE-1-Analyze-Request.md` — `Status: Pending review`, then `Approved` after approval.

**2. Decide Methods & Config.** Lock Method and Purpose. Choose the palette mood and write one reason (for example: "deep cobalt and pale bone carry cold water without making the divers look blue"). Name the leading Group 18 skills and the two making directions for color.
- Report: `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` + `.md.json` — approval gate before Stage 3.

**3. Research & Information Gathering.** Verify any brand hex codes, real object colors (a product's actual finish, a uniform, a landscape), and color meaning in the subject's culture. Do not invent a brand color that contradicts the supplied material.
- Report: `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md` — append the ledger with `append_report`; approval gate before Stage 4.

**4. End-to-End Plan.** Build the locked token map in `Design.md` using `color.space: 'oklab'` or `'oklch'` and `color.palette`: `bg`, `surface`, `text`, `muted`, `accent`, `accentText`, `scrim`. Record the OkLab lightness and chroma target for each token, the contrast pairs, the gradient stop list, the `fallbackColor`/`fallbackAccent` per slot, and the anti-banding finish. Bind no asset yet.
- Report bundle: `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` (`Design.md`, `Plan.md`, `Todo.md`) + `Plan.json` — approval gate before Stage 5.

**5. Continuous Script (Voice & Clips).** Write the spoken prose first. Mark the moments where color state should shift with a change in the story (warmth arriving, a warning, a resolve) in `Clips.md`. Color changes follow meaning, not arbitrary timecodes.
- Report bundle: `<session-id>/REPORT/STAGE-5-Continuous-Script/` (`voice.md`, `Clips.md`) + `Script.json` — approval gate before Stage 6.

**6. Voice & Mastering.** Render the voice and record `movementTimings` in `STAGE-6-Voice-and-Mastering.md.json`. Use word and pause boundaries as the candidate times for any planned palette shift.
- Report: `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` + `.md.json` (`voiceProduction` + `movementTimings`) — approval gate before Stage 7.

**7. Clips & Motion.** Apply the token map to `kinetic_text`, `caption`, `media`, and `media_grid` actors. Set `fallbackColor`/`fallbackAccent` from the same tokens. Author gradients with OkLCH-interpolated stops, and bind `post.opticalOverlay` using `noise-micro-matte` (or `noise-paper-fiber` for paper surfaces) to prevent banding. Use `edit.grade` to bring real plates toward the locked OkLab targets.
- Report: `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` + `.md.json` (`clipDirection` + `timingReference`) — approval gate before Stage 8.

**8. Integrate & Sync.** Call `search_assets`, pin the noise/overlay or gradient plate with `pin_asset`, then `resolve_asset_slots({ mv2, offlineOnly: true, includeLive: false, commercialSafeOnly: true, useFileUris: true })`. Confirm licenses, write `credits.json` and `credits.md`, and lock the master clock with the `.mvn` checksum.
- Report: `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` + `.md.json` (`integration` + `programs`) — approval gate before Stage 9.

**9. Review & Ingestion.** Check all 16 audit gates. Measure contrast on the actual rendered frames, including the worst bright frame and after the global LUT. Inspect dark gradients at delivery resolution for banding; raise `post.opticalOverlay.opacity` or add a dithered stop where bands appear. Fix only real failures.
- Report: `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` + `.md.json` (`summary` + `findings`) — approval gate before Stage 10.

**10. Production Prep.** Render both versions at 480p / 30 fps / `normal` / 16:9 from the locked `.mvn`. Verify frame one, the final hold, and that preview and export resolve identical palette tokens and gradient stops.
- Report: `<session-id>/REPORT/STAGE-10-Production-Prep.md` + `.md.json` (`production` + `deliverables`) — approval gate before Stage 11.

**11. Present & Feedback.** Show both films with plain labels, no palette picker and no settings menu. Offer only: pick one, or give a plain-language note about the colors. Route notes through `plan_modification`.
- Report: `<session-id>/REPORT/STAGE-11-Present-and-Feedback.md` + `.md.json` (`presentation` + `feedbackTranslation`) — approval gate before handoff.

### Exact report paths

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

---

## 5. Asset Sourcing and Deterministic Generation Guide

**Catalog tools (references, not runtime tools):**
- `gen-wcag-palette` — algorithmic primary/secondary/accent/neutral scale with exact WCAG contrast ratios, CSS variables, and a `DESIGN.md` block from a seed hex and mode (for example `mode=complementary`). Use it to generate the contrast-checked token scale.
- `tool-chroma-js` — OKLCH, Lab, and Bezier gradient interpolation for perceptual ramps; use it to compute gradient stops and check that lightness does not dip in the middle of a ramp.
- `tool-leonardo-color` — accessible contrast-ratio color scales for brand systems.
- `tool-uigradients`, `tool-thecolorapi` — reference palettes and hex validation when a brief asks for a known color family.
- Pair with LUTs skill 14 for global grading after the palette is locked.

**Procedural anti-banding assets (real generator IDs):**

```text
pin_asset({
  "kind": "overlay",
  "generator": { "type": "noise", "id": "noise-micro-matte", "seed": 42 },
  "slotId": "overlay-micro-matte",
  "pinned": true,
  "license": { "id": "CC0-1.0", "attributionRequired": false, "attributionText": "Procedural micro-matte noise, CC0" }
})
```

`noise-fine-35mm`, `noise-coarse-16mm`, and `noise-paper-fiber` are alternatives when the brief calls for film grain or paper stock. Overlay slugs such as `radial-glow`, `vignette-cinema`, `light-leak-warm`, and `light-leak-cool` are catalog references for optical color accents; use them sparingly and through `post.opticalOverlay`.

**Search for plates that already live near the palette:**

```text
search_assets({ "query": "cold blue ocean underwater diver natural light", "category": "visuals", "kind": "video", "limit": 20, "commercialSafeOnly": true })
```

**Checks before binding:**
- **Commercial safety and license:** `commercialSafeOnly: true`; procedural noise and overlays are CC0, stock plates carry their provider license and attribution text into `credits.json` and `credits.md`.
- **Resolution and alpha:** `constraints: { minWidth, minHeight, requireAlpha, moodHex }`. `moodHex` should be the locked palette's dominant token so the resolver favors plates that need less correction.
- **Offline parity:** `resolve_asset_slots({ mv2, offlineOnly: true, includeLive: false, commercialSafeOnly: true, useFileUris: true })`, then `inspect_locker({ kind: 'overlay' })` and `inspect_locker({ kind: 'image' })`. Confirm every `localUri` is local and every hash is 64-hex SHA-256.
- **Fallback color discipline:** for every `media` actor and `media_grid` cell, set `fallbackColor` to `bg` or `surface` and `fallbackAccent` to `accent` from the locked token map. This keeps a failed or loading plate inside the film's color world instead of flashing raw black or magenta.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example A — Cold-water reef restoration documentary

**(a) Raw one-line user message:** "Document the divers who grow coral in cold water and the winter storms that test their nurseries."

**(b) `assets[]` slot declarations:**

```json
[
  {
    "id": "plate-nursery",
    "kind": "video",
    "query": "cold blue ocean underwater coral nursery diver natural light",
    "source": "unresolved",
    "fallbackLabel": "Underwater nursery plate",
    "fallbackColor": "#0B1C2B",
    "fallbackAccent": "#7CE0C3",
    "required": true,
    "constraints": { "minWidth": 1280, "minHeight": 720, "commercialSafeOnly": true, "moodHex": "#0B1C2B" },
    "license": { "id": "CC0-1.0", "attributionRequired": false }
  },
  {
    "id": "overlay-micro-matte",
    "kind": "overlay",
    "query": "procedural micro matte noise anti banding",
    "source": "procedural",
    "fallbackLabel": "Micro-matte dither",
    "fallbackColor": "#0B1C2B",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "CC0-1.0", "attributionRequired": false, "attributionText": "Procedural micro-matte noise, CC0" }
  }
]
```

**(c) `MV2` color, actors, and post:**

```json
{
  "color": {
    "space": "oklch",
    "palette": {
      "bg": "#0B1C2B",
      "surface": "#133048",
      "text": "#EAF2F5",
      "muted": "#9AB6C4",
      "accent": "#7CE0C3",
      "scrim": "#07131D"
    },
    "grade": { "exposure": -0.1, "contrast": 1.08, "saturation": 0.92, "temperature": -0.12, "tint": 0.02 }
  },
  "post": {
    "grainAmount": 0.02,
    "vignette": 0.18,
    "opticalOverlay": { "assetSlot": "overlay-micro-matte", "blendMode": "soft-light", "opacity": 0.18 }
  },
  "actors": [
    {
      "id": "nursery-media",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 24,
      "zDepth": -1,
      "x": 960,
      "y": 540,
      "w": 1920,
      "h": 1080,
      "assetSlot": "plate-nursery",
      "mediaKind": "video",
      "fit": "cover",
      "fallbackLabel": "Underwater nursery plate",
      "fallbackColor": "#0B1C2B",
      "fallbackAccent": "#7CE0C3",
      "edit": { "grade": { "exposure": 0.05, "contrast": 1.05, "saturation": 0.9, "temperature": -0.08 } }
    },
    {
      "id": "reef-caption",
      "kind": "caption",
      "enterSec": 2,
      "exitSec": 20,
      "zDepth": 3,
      "x": 960,
      "y": 968,
      "w": 1400,
      "h": 84,
      "text": "In winter the nursery is tested by the swell.",
      "fontFamily": "Inter",
      "fontSize": 36,
      "color": "#EAF2F5",
      "bgColor": "#07131D",
      "bgOpacity": 0.7,
      "highlightActiveWord": true,
      "highlightColor": "#7CE0C3",
      "safeZoneBottomPct": 0.1
    }
  ]
}
```

**(d) Tool calls:** `gen-wcag-palette` with seed `#0B1C2B` and `mode=complementary` to verify `#EAF2F5` against `#07131D`; `tool-chroma-js` to check the `#0B1C2B → #133048` ramp is monotonic in OkLCH lightness; `pin_asset({ kind: 'overlay', generator: { type: 'noise', id: 'noise-micro-matte', seed: 42 }, slotId: 'overlay-micro-matte', pinned: true, license: { id: 'CC0-1.0', attributionRequired: false } })`; `search_assets`; `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`; `inspect_locker({ kind: 'overlay' })`.

**(e) Before / after.** Weak: saturated cyan gradient over blue footage with default gray fallback boxes and visible dark bands. Considered: a desaturated cobalt-to-slate ramp in OkLCH, palette-matched `fallbackColor`/`fallbackAccent`, a `soft-light` micro-matte at 0.18, and a caption scrim measured at 4.5:1 or better over the brightest swell frame.

---

### Example B — Neighborhood bakery with a split grid

**(a) Raw one-line user message:** "Show our bakery from the first dough mix to the line outside the door, with warm light and the morning price board."

**(b) `assets[]` slot declarations:**

```json
[
  {
    "id": "photo-dough",
    "kind": "image",
    "query": "hands kneading dough warm morning bakery flour",
    "source": "unresolved",
    "fallbackLabel": "Dough mixing still",
    "fallbackColor": "#2A1B15",
    "fallbackAccent": "#E9A35B",
    "required": true,
    "constraints": { "minWidth": 1280, "minHeight": 720, "commercialSafeOnly": true, "moodHex": "#E9A35B" },
    "license": { "id": "CC0-1.0", "attributionRequired": false }
  },
  {
    "id": "photo-line",
    "kind": "image",
    "query": "people waiting outside bakery morning sunlight",
    "source": "unresolved",
    "fallbackLabel": "Morning queue still",
    "fallbackColor": "#2A1B15",
    "fallbackAccent": "#E9A35B",
    "required": true,
    "constraints": { "minWidth": 1280, "minHeight": 720, "commercialSafeOnly": true, "moodHex": "#E9A35B" },
    "license": { "id": "CC0-1.0", "attributionRequired": false }
  },
  {
    "id": "overlay-micro-matte",
    "kind": "overlay",
    "query": "micro matte dither for warm gradients",
    "source": "procedural",
    "fallbackColor": "#2A1B15",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "CC0-1.0", "attributionRequired": false }
  }
]
```

**(c) `MV2` color, grid, and post:**

```json
{
  "color": {
    "space": "oklab",
    "palette": {
      "bg": "#2A1B15",
      "surface": "#4A2E22",
      "text": "#FFF6E8",
      "muted": "#D8BFA7",
      "accent": "#E9A35B",
      "scrim": "#1E130F"
    }
  },
  "post": {
    "grainAmount": 0.018,
    "vignette": 0.16,
    "opticalOverlay": { "assetSlot": "overlay-micro-matte", "blendMode": "soft-light", "opacity": 0.15 }
  },
  "actors": [
    {
      "id": "morning-grid",
      "kind": "media_grid",
      "enterSec": 3.0,
      "exitSec": 12.0,
      "zDepth": 0,
      "x": 960,
      "y": 500,
      "w": 1500,
      "h": 660,
      "layout": "2-up",
      "gapPx": 28,
      "cornerRadius": 16,
      "cells": [
        {
          "id": "cell-dough",
          "assetSlot": "photo-dough",
          "mediaKind": "image",
          "label": "04:00 — first mix",
          "fallbackColor": "#2A1B15",
          "fallbackAccent": "#E9A35B"
        },
        {
          "id": "cell-line",
          "assetSlot": "photo-line",
          "mediaKind": "image",
          "label": "06:30 — the line",
          "wipeDelaySec": 0.35,
          "fallbackColor": "#2A1B15",
          "fallbackAccent": "#E9A35B"
        }
      ]
    }
  ]
}
```

**(d) Tool calls:** `gen-wcag-palette` with `#E9A35B` to build the warm scale; `tool-leonardo-color` to verify `#FFF6E8` over `#1E130F`; `pin_asset({ kind: 'overlay', generator: { type: 'noise', id: 'noise-micro-matte', seed: 7 }, slotId: 'overlay-micro-matte', pinned: true })`; `search_assets` for both stills; `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`.

**(e) Before / after.** Weak: a bright orange-to-yellow gradient washing over both photos so flour and skin lose detail, with neutral gray fallbacks. Considered: the gradient stays in the dark scrim behind the labels, cells hold palette-matched fallbacks, and warm light comes from the real plates.

---

### Example C — Clinical SaaS product film

**(a) Raw one-line user message:** "Introduce our hospital scheduling tool — calm, exact, and trusted by nurses who work nights."

**(b) `assets[]` slot declarations:**

```json
[
  {
    "id": "background-field",
    "kind": "image",
    "query": "dark graphite soft radial gradient studio backdrop",
    "source": "unresolved",
    "fallbackLabel": "Graphite field",
    "fallbackColor": "#10151E",
    "fallbackAccent": "#6CC7D9",
    "required": true,
    "constraints": { "minWidth": 1280, "minHeight": 720, "commercialSafeOnly": true, "moodHex": "#10151E" },
    "license": { "id": "CC0-1.0", "attributionRequired": false }
  },
  {
    "id": "overlay-micro-matte",
    "kind": "overlay",
    "query": "micro matte dither dark gradient",
    "source": "procedural",
    "fallbackColor": "#10151E",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "CC0-1.0", "attributionRequired": false }
  }
]
```

**(c) `MV2` color and post:**

```json
{
  "color": {
    "space": "oklch",
    "palette": {
      "bg": "#10151E",
      "surface": "#1B2433",
      "text": "#F3F7FA",
      "muted": "#A8B8C8",
      "accent": "#6CC7D9",
      "scrim": "#0A0E15"
    },
    "grade": { "exposure": 0, "contrast": 1.06, "saturation": 0.9, "temperature": -0.05 }
  },
  "post": {
    "grainAmount": 0.015,
    "vignette": 0.2,
    "opticalOverlay": { "assetSlot": "overlay-micro-matte", "blendMode": "overlay", "opacity": 0.14 }
  },
  "actors": [
    {
      "id": "field-media",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 18,
      "zDepth": -2,
      "x": 960,
      "y": 540,
      "w": 1920,
      "h": 1080,
      "assetSlot": "background-field",
      "mediaKind": "image",
      "fit": "cover",
      "fallbackLabel": "Graphite field",
      "fallbackColor": "#10151E",
      "fallbackAccent": "#6CC7D9"
    }
  ]
}
```

**(d) Tool calls:** `gen-wcag-palette` with `#6CC7D9` to check accent and text pairs; `tool-chroma-js` to keep the graphite-to-slate gradient monotonic in OkLCH lightness; `pin_asset({ kind: 'overlay', generator: { type: 'noise', id: 'noise-micro-matte', seed: 19 }, slotId: 'overlay-micro-matte', pinned: true })`; `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`; `inspect_locker({ kind: 'overlay' })`.

**(e) Before / after.** Weak: a neon blue-to-purple hero gradient that bands across the dark field and makes small UI text unreadable. Considered: a near-neutral graphite ramp with one muted cyan accent, `noise-micro-matte` at 0.14, and text held at `#F3F7FA` over `#0A0E15`.

---

## 7. Craft Parameters and Tuning Guide

| Field | Good range | Meaning and plain guidance |
|---|---|---|
| `color.space` | `'oklab'` or `'oklch'` | Perceptual space so lightness and chroma steps look even across hues |
| `color.palette` | Named tokens `bg`, `surface`, `text`, `muted`, `accent`, `scrim` | One map shared by every actor and both versions; never invent a one-off hex |
| `color.grade` | `exposure` -2..2, `contrast` 0.5..1.8, `saturation` 0..2, `temperature` -1..1, `tint` -1..1 | Small corrections only (`exposure` ±0.2, `saturation` 0.85–1.1); large values destroy the palette |
| `edit.grade` | Same ranges, per clip and per cell | Normalize disparate plates to the locked lightness and temperature before the global look |
| `fallbackColor`, `fallbackAccent` | Palette `bg`/`surface` and `accent` | Set on `assets[]`, `media`, and `media_grid.cells[]`; must match the locked tokens |
| `constraints.moodHex` | Dominant palette token hex | Guides `search_assets` toward plates that already sit near the color world |
| `post.opticalOverlay.blendMode`, `opacity` | `soft-light` / `overlay` / `screen`; `0.12..0.32` | `soft-light` at 0.14–0.20 is the usual anti-banding finish |
| `post.grainAmount` | `0.015..0.035` | Adds fine dither; above this the picture looks noisy rather than clean |
| `post.vignette` | `0.14..0.24` | Subtle edge darkening that helps center the eye without crushing the corners |
| Contrast pairs | 4.5:1 body/caption; 3:1 large headline | Verify over the brightest real frame and after the global LUT |

**Gradient banding fixes, in order:**
1. Keep the ramp monotonic in OkLab lightness and avoid more than two hue turns.
2. Reduce the lightness span of a dark gradient instead of stretching one stop across a wide area.
3. Add `noise-micro-matte` through `post.opticalOverlay` (`soft-light` or `overlay`, `0.12..0.32`).
4. Add subtle `post.grainAmount` (`0.015..0.035`) if the banding persists after encoding.

**Overuse signs:** an accent used on every element; two gradients in one frame; a scrim so opaque the plate disappears; a hue shift between scenes that has no story reason; `fallbackColor` set to a color absent from `color.palette`; banding visible at delivery resolution.

---

## 8. Two Versions That Stay on Brief

| Element | Version 1 — Restrained field | Version 2 — Stronger graphic color |
|---|---|---|
| Palette tokens | Identical `color.palette` map | Identical `color.palette` map |
| Gradient geometry | Soft radial falloff, low chroma span | Directional or broader sweep, stronger lightness contrast |
| Accent use | Small point of attention on the subject or active word | Larger shape or firmer edge on the same moment |
| Scrim | Lighter `bgOpacity` where the plate allows | Firmer `bgOpacity` for bolder type separation |
| Anti-banding | `noise-micro-matte`, `soft-light` 0.14–0.18 | Same noise asset, `overlay` 0.18–0.24 |
| Fallbacks | Same `fallbackColor` and `fallbackAccent` | Same `fallbackColor` and `fallbackAccent` |

**Shared invariants:** identical token map, identical palette continuity across scenes, identical contrast floors, identical safe zone, same licensed assets in `AssetLocker`, same facts and ending.

---

## 9. Voice, Beat, and Silence

Stage 6 records `movementTimings` with word and pause boundaries. A planned palette shift — warmth entering the frame, an accent arriving on a decision — lands on a spoken turn or a deliberate silence, never on an arbitrary elapsed time.

Stage 7 builds voice-considering color motion: the eye is led to the active word by the accent token, then returns to the subject as the line settles. Color stays still during a quiet hold so the silence has room; no idle hue cycling.

Stage 8 locks the master clock together with the palette tokens and the global LUT. After the lock, any contrast or gradient fix is an edit to the locked program checked against the same rendered frames. If the voice changes in a revision, re-check the timing of any color shift against the new `movementTimings` before approval.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Designing swatches in sRGB and trusting the numbers | Equal RGB steps look uneven in lightness and chroma | Build the scale in OkLab/OkLCH with `gen-wcag-palette` or `tool-chroma-js` |
| Arbitrary `fallbackColor` / `fallbackAccent` | A loading or failed plate flashes a color that does not belong to the film | Use tokens from the locked `color.palette` on every slot, media actor, and grid cell |
| Checking contrast on a swatch | Real footage has bright highlights that swallow the type | Measure over the brightest frame under the line; raise `bgOpacity` or move the line |
| Smooth dark gradient without dither | Visible staircase bands at 480p delivery | Add `noise-micro-matte` via `post.opticalOverlay` at `0.12..0.32` |
| Mixing a hue shift into every scene | The film loses continuity and reads as unrelated clips | Hold one token map across all scenes; shift only proportion and lightness with story meaning |
| Heavy `edit.grade` plus heavy global LUT | Color gets crushed twice and skin turns unnatural | Normalize plates gently in `edit.grade`, then apply one unifying look in `post` |
| Accent on headlines, captions, borders, and shapes at once | Nothing is the point of attention | Reserve `accent` for one job per frame, usually the active word or the subject |
| Two versions with different palettes | The user is comparing two color schemes, not two makings | Keep the token map identical; vary gradient energy and accent area only |

---

## 11. Audit Gates and Final Check Before Handoff

**10 motion/continuity gates — palettes and gradients' part:**
- Frame-0 hero presence: frame one carries the locked palette, including its fallbacks and anti-banding finish.
- Persistent cross-beat actors: palette tokens stay constant as actors pass between beats.
- Velocity/morph match links: a color shift coincides with the handoff, not halfway through a move.
- Multi-plane depth: gradient depth reinforces the z-depth planes without flattening them.
- Living camera and zero dead holds: color responds to voice and camera moves, never cycles idly.
- Kinetic typography choreography: accent highlights follow the active word from `movementTimings`.
- Motion primitive diversity: gradients support media, type, and vectors rather than replacing them.
- OkLab color and optical post-FX: `color.space` is `'oklab'`/`'oklch'`, with optical overlay and grain set.
- Procedural score and audio sync: color cues share the master clock with the mix.
- Closing resolution hold: the final palette state holds steadily to the end.

**6 media/audio/licensing gates — palettes and gradients' part:**
- `asset-manifest-pinned`: every `required: true` gradient plate or overlay resolves to a 64-hex SHA-256.
- `license-attribution-complete`: procedural noise marked CC0 with attribution text; stock plates carry author, source, and license into `credits.json` and `credits.md`.
- `media-resolution-floor`: background gradients meet declared `minWidth`/`minHeight` without upscale blur.
- `video-fps-duration-fit`: color shifts and plate durations cover their actor extents.
- `audio-lufs-headroom`: color work never touches the mastered WAV or true peak.
- `zero-network-at-render`: every resolved overlay and plate `localUri` is local; zero remote URLs.

**Final check before handoff:**
- [ ] Every report exists at its exact path and has `Status: Approved`; pending reports never move downstream.
- [ ] Every `.md.json` sidecar says exactly what its `.md` report says.
- [ ] Both versions share one locked token map, the same `fallbackColor`/`fallbackAccent`, and the same ending.
- [ ] Contrast passes on real frames after the global LUT; dark gradients show no banding at delivery resolution.
- [ ] Preview and export read the same `.mvn` and resolve identical colors.
- [ ] No runtime, length, word-count, or scene-count targets appear in any report or note.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

Plain-language color notes map to small, exact edits through `plan_modification` → `apply_modification`:

| User note (plain words) | `plan_modification` target | `apply_modification` result |
|---|---|---|
| "The blue feels too cold" | Stage 4/7 palette token and `color.grade.temperature` | Warm the `surface` token within the locked hue family and ease `temperature`, then re-check contrast |
| "There are rings in the dark background" | Stage 7/9 anti-banding finish | Raise `post.opticalOverlay.opacity` with `noise-micro-matte` or add `post.grainAmount`, keeping stops monotonic in OkLCH |
| "The text disappears on the bright shot" | Stage 7 scrim and placement | Raise `bgOpacity` or move the line to a darker region; verify 4.5:1 on the brightest frame |
| "The two versions look like different brands" | Stage 2/8 variant rules | Restore the shared token map and change only gradient geometry and accent area |
| "The missing photo flashed gray" | Stage 7 `fallbackColor` / `fallbackAccent` | Replace with locked `bg`/`surface` and `accent` tokens on every matching slot and cell |

After `apply_modification`, rewrite the affected report and its `.md.json`, set `Status: Pending review`, get approval, then flip to `Status: Approved`. Prior snapshots stay visible in `list_revisions({ project, sessionId })`; `rollback_modification({ project, revisionId })` restores an earlier state if a color change hurts the film.

A note like "make it sharper" or "1080p" re-renders the **same locked `.mvn` package with the same checksum** at the higher quality profile. Palette tokens, gradient stops, dither, and fallbacks stay identical; only output resolution changes.
