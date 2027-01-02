# Skill 11 — Headline & body fonts — Complete End-to-End Motion Film Guide

> **Subcategory:** Headline & body fonts
> **Source category:** Typography and color
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/`
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`.

---

## 1. In Plain Words

Headline and body fonts turn the spoken idea into something the viewer can read while the picture moves. The headline carries the turn — the one phrase the viewer should remember. The body carries the facts, names, and numbers. Captions carry the spoken line for viewers watching without sound.

The viewer should feel that the lettering was made for this exact subject: the weight of a headline that matches the weight of the moment, a body face that is easy to read over real footage, and a caption that lands on the word being spoken. Nothing should feel pasted on from a template.

**The one rule that governs it:** type follows the eye and the voice; it never fights the picture. If a line is hard to read against the real plate, move it, shade behind it, or shorten it. Never fix legibility by adding a glowing outline.

---

## 2. Rules That Never Change

1. The director owns the face, weight, size, placement, and reveal. The user gives words and optional attachments only. Give a short reason for each type choice in the report.
2. No runtime, length, word-count, scene-count, or quota targets anywhere. Judge a line by whether it lands, not by a count.
3. Composer only: optional attachments + freeform text + Send. Ask `question` only for a genuine blocker (empty brief, unreadable attachment, missing required font, contradiction, rewrite confirmation). Never ask about style, voice, look, or delivery settings.
4. Normal delivery is already chosen silently: 480p / 30 fps / `normal` / 16:9. Higher quality is a later re-render of the same locked `.mvn` package with the same checksum.
5. Two finished films from one brief by default (1–4 only when explicitly asked). Same message, same facts, same ending; different making.
6. Assets are author-owned. Every `font` slot is chosen, licensed, and explained by the director.
7. Slot-first authoring. Declare every face in `assets[]` with `kind: 'font'`, an abstract `id`, semantic `query`, `constraints`, `license`, and `required`. Reference faces in actor payloads by `assetSlot` or by the resolved family name — never put remote URLs, API keys, or local paths in an `MV2` document or actor payload.
8. Determinism. Same time + same `.mvn` → identical glyphs on every frame. No `Math.random()`, no wall clock, no network or font CDN at render time. Pin the woff2/ttf blob in `AssetLocker` before rendering so frame one uses the intended face, not a fallback.
9. Voice is the clock. Stage 6 records `movementTimings`; Stage 7 builds voice-considering type motion; Stage 8 locks the master clock.
10. Visible approved reports. Every stage writes to `<session-id>/REPORT/`, starts `Status: Pending review`, flips to `Status: Approved` only after approval, and never passes a pending report downstream. `.md.json` sidecars say exactly what the `.md` says.

**Typography-specific hard rules:**

- **Two families on screen at most:** one headline face and one body/caption face, with a clear visual contrast between them (for example a high-contrast serif against a neutral grotesk). A third family is a mistake unless the brief supplies a brand type system that requires it.
- **Contrast is measured over the real media:** 4.5:1 or better for body and captions, 3:1 or better for large headline text, checked against the brightest frame underneath the line — never against a clean palette swatch. Use negative space, a local scrim (`backgroundColor` + `bgOpacity`), or a darker plate region.
- **Safe zones are non-negotiable:** `caption.safeZoneBottomPct` stays in `0.08..0.12`; headlines keep clear of the same bottom band and of the platform edge. Never place type across a tracked face, a product hero, or the focal point of a `callout`.
- **Every `kinetic_text` reveal is tied to a spoken word or a real visual turn.** Type does not wiggle, drift, or cycle for decoration.
- **License before pin.** Use OFL-1.1 or Apache-2.0 self-hostable faces; record author, license ID, and attribution text so `credits.json` and `credits.md` carry it. An unlocked commercial font is a hard block, not a warning.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

| Brief signal | Role | What to do |
|---|---|---|
| A claim, a quote, a name, a number, instructions, or a lesson the viewer must read | **Leads** | Build the hierarchy first, then choose the plates that leave room for it |
| A story with a few exact moments worth naming (a place, a date, a turning line) | **Supports** | Use sparse place-and-moment labels and synchronized captions; let the picture carry the rest |
| Physical action where reading would interrupt the feeling, and no spoken line needs captioning | **Stays out** | Keep `font` slots out of `assets[]`; do not add an ornamental title to fill a gap |

**In the two variants:** both versions carry the same words, the same facts, and the same ending. Version 1 uses a quieter hierarchy — editorial serif headline, calmer reveal (`baseline_rise` or `word_mask_slide`), smaller size step, more air around the line. Version 2 uses a firmer hierarchy — a stronger display face, tighter tracking, a more physical reveal (`char_stagger_spring` or `tracking_contract`), and a bolder contrast against the plate. The headline text itself never changes between versions.

---

## 4. The Film From Start to Finish (All 11 Stages)

Each stage reads the exact approved upstream path before work begins via `read_report` (`READ`). `<session-id>` comes from the runtime; never invent it.

**1. Analyze Request.** Read the brief and attachments for names, quotes, numbers, and any brand type already supplied. In the visible "You want this…" line, name the words the film must carry. Ask `question` only if the text itself is unreadable or contradictory.
- Report: `<session-id>/REPORT/STAGE-1-Analyze-Request.md` — `Status: Pending review`, then `Approved` after approval.

**2. Decide Methods & Config.** Lock Method and Purpose. Choose the headline/body pairing and write one reason per face (for example: "a warm serif for the bakery's handmade feel, paired with a plain grotesk so the hours and address stay easy to read"). Name which Group 18 skills lead. Decide the two making directions for type without asking the user.
- Report: `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` + `.md.json` — approval gate before Stage 3.

**3. Research & Information Gathering.** Verify spellings, names, dates, numbers, and any supplied slogan before a single letter enters a scene. Note diacritics and non-Latin scripts so the chosen face actually has those glyphs.
- Report: `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md` — append the verification ledger with `append_report`; approval gate before Stage 4.

**4. End-to-End Plan.** Assign each reading moment one job and one place in the frame. Write the palette token map, the safe zone, the contrast plan for each plate type, and the fallback face. Name the two families in `Design.md`; bind no slot yet.
- Report bundle: `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` (`Design.md`, `Plan.md`, `Todo.md`) + `Plan.json` — approval gate before Stage 5.

**5. Continuous Script (Voice & Clips).** Write the spoken prose first. Then mark the exact words that deserve a headline or a body line in `Clips.md`. Never put a claim on screen before the voice has earned it.
- Report bundle: `<session-id>/REPORT/STAGE-5-Continuous-Script/` (`voice.md`, `Clips.md`) + `Script.json` — approval gate before Stage 6.

**6. Voice & Mastering.** Render the voice and record `movementTimings` with word boundaries in `STAGE-6-Voice-and-Mastering.md.json`. Derive `caption.cues[].words[]` (`word`, `startSec`, `endSec`) from these timings, never from a guessed reading speed.
- Report: `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` + `.md.json` (`voiceProduction` + `movementTimings`) — approval gate before Stage 7.

**7. Clips & Motion.** Declare font slots in `MV2.assets[]` and author `kinetic_text` and `caption` actors against `movementTimings`. Choose `revealMode`, `fontSize`, `fontWeight`, `lineHeight`, `letterSpacing`, `backgroundColor`, `bgOpacity`, `highlightActiveWord`, and `safeZoneBottomPct`. Check each line over the actual resolved plate, not a blank preview.
- Report: `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` + `.md.json` (`clipDirection` + `timingReference`) — approval gate before Stage 8.

**8. Integrate & Sync.** Call `search_assets`, `pin_asset`, then `resolve_asset_slots({ mv2, offlineOnly: true, includeLive: false, commercialSafeOnly: true, useFileUris: true })`. Confirm the locked font blob, glyph coverage, and license metadata; write `credits.json` and `credits.md`. Lock the master clock and freeze the `.mvn` checksum.
- Report: `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` + `.md.json` (`integration` + `programs`) — approval gate before Stage 9.

**9. Review & Ingestion.** Check all 16 audit gates. Read every headline and caption at actual delivery resolution over the brightest frame of its plate. Fix only failed lines or broken attributions; keep prior revisions intact.
- Report: `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` + `.md.json` (`summary` + `findings`) — approval gate before Stage 10.

**10. Production Prep.** Render both versions from the locked `.mvn` at 480p / 30 fps / `normal` / 16:9. Verify frame one has no missing-glyph boxes or fallback font flash, and that preview and export draw identical glyphs.
- Report: `<session-id>/REPORT/STAGE-10-Production-Prep.md` + `.md.json` (`production` + `deliverables`) — approval gate before Stage 11.

**11. Present & Feedback.** Show both finished films with plain labels and no settings menu. Offer only: pick one, or give a plain-language note about the lettering. Route any note through `plan_modification` to the owning stage.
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

**Catalog references (not runtime tools):** `tool-fontsource-api` indexes open-source static and variable families with OFL-1.1 / Apache-2.0 licenses and woff2 files that can be self-hosted. Pair with Palettes & gradients (`tool-chroma-js`, `gen-wcag-palette`) for text color and scrim contrast.

**Search semantically, by job, not by trend:**

```text
search_assets({ "query": "warm editorial serif display high contrast", "category": "typography-color", "kind": "font", "limit": 20, "commercialSafeOnly": true })
search_assets({ "query": "plain geometric sans body text legible at small size", "category": "typography-color", "kind": "font", "limit": 20, "commercialSafeOnly": true })
```

**Pin the chosen face before it is ever rendered.** `pin_asset` takes an allowlisted URL from the catalog result; pass the resolved catalog URL value as `url`, not a literal string written into the `MV2`:

```text
pin_asset({
  "kind": "font",
  "url": "resolvedCatalogWoff2Url",
  "slotId": "font-headline",
  "provider": "fontsource",
  "pinned": true,
  "license": { "id": "OFL-1.1", "author": "Fontsource contributors", "attributionRequired": false, "attributionText": "Headline face, SIL Open Font License 1.1" }
})
```

**What to check before pinning:**

- **License and commercial safety:** `commercialSafeOnly: true`; no demo, personal-use, or unlicensed desk fonts. Record the exact license ID and author so `credits.json` and `credits.md` are complete.
- **Glyph coverage:** verify every character in the approved script, including apostrophes, em dashes, accents, currency marks, and any non-Latin script. A missing glyph on frame one is a gate failure.
- **Weight and style coverage:** pin only the weights actually used. A bold display cut and a regular body cut are better than faux-bold synthesized by the browser.
- **Offline parity:** `resolve_asset_slots({ mv2, offlineOnly: true, includeLive: false, commercialSafeOnly: true, useFileUris: true })` must return local file URIs and 64-hex SHA-256 hashes for font blobs. Then call `inspect_locker({ kind: 'font' })` to confirm pinned count and byte use.
- **Fallback discipline:** set `fallbackLabel` and `fallbackColor` on the slot and a familiar system stack in `fontFamily` as a last resort, but never accept a silent fallback into the final render. A fallback in the report means a real font problem to fix.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example A — Neighborhood bakery at dawn

**(a) Raw one-line user message:** "Make a film about our neighborhood bakery opening at dawn, the bread, the people in line, and how the first loaf comes out."

**(b) `assets[]` slot declarations:**

```json
[
  {
    "id": "font-headline",
    "kind": "font",
    "query": "warm editorial serif display OFL woff2 latin",
    "source": "unresolved",
    "fallbackLabel": "Headline serif",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "OFL-1.1", "author": "Fontsource contributors", "attributionRequired": false, "attributionText": "Headline serif under SIL Open Font License 1.1" }
  },
  {
    "id": "font-body",
    "kind": "font",
    "query": "plain neutral sans body and caption OFL woff2 latin",
    "source": "unresolved",
    "fallbackLabel": "Body sans",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "OFL-1.1", "author": "Fontsource contributors", "attributionRequired": false, "attributionText": "Body sans under SIL Open Font License 1.1" }
  }
]
```

**(c) `MV2` actors (exact schema field names):**

```json
[
  {
    "id": "title-first-loaf",
    "kind": "kinetic_text",
    "enterSec": 2.4,
    "exitSec": 6.1,
    "zDepth": 2,
    "x": 960,
    "y": 300,
    "w": 1200,
    "h": 180,
    "text": "Before the street wakes",
    "fontFamily": "Fraunces",
    "fontSize": 86,
    "fontWeight": 600,
    "lineHeight": 1.1,
    "letterSpacing": -0.015,
    "color": "#FFF6E8",
    "align": "center",
    "maxLines": 2,
    "revealMode": "baseline_rise",
    "revealStartSec": 2.4,
    "revealDurationSec": 0.9,
    "backgroundColor": "#241A14",
    "backgroundRadius": 18,
    "paddingX": 28,
    "paddingY": 14
  },
  {
    "id": "spoken-caption",
    "kind": "caption",
    "enterSec": 2.0,
    "exitSec": 18.0,
    "zDepth": 3,
    "x": 960,
    "y": 968,
    "w": 1400,
    "h": 90,
    "text": "At four in the morning the oven is already warm.",
    "fontFamily": "Inter",
    "fontSize": 38,
    "fontWeight": 500,
    "color": "#FFF6E8",
    "bgColor": "#241A14",
    "bgOpacity": 0.68,
    "highlightActiveWord": true,
    "highlightColor": "#F2B26B",
    "safeZoneBottomPct": 0.1,
    "cues": [
      {
        "id": "cue-1",
        "startSec": 2.1,
        "endSec": 5.3,
        "text": "At four in the morning the oven is already warm.",
        "words": [
          { "word": "At", "startSec": 2.1, "endSec": 2.35 },
          { "word": "four", "startSec": 2.35, "endSec": 2.75 },
          { "word": "in", "startSec": 2.75, "endSec": 2.95 },
          { "word": "the", "startSec": 2.95, "endSec": 3.2 },
          { "word": "morning", "startSec": 3.2, "endSec": 3.75 },
          { "word": "the", "startSec": 3.75, "endSec": 4.0 },
          { "word": "oven", "startSec": 4.0, "endSec": 4.4 },
          { "word": "is", "startSec": 4.4, "endSec": 4.6 },
          { "word": "already", "startSec": 4.6, "endSec": 5.0 },
          { "word": "warm.", "startSec": 5.0, "endSec": 5.3 }
        ]
      }
    ]
  }
]
```

**(d) Tool calls:** `search_assets({ query: 'warm editorial serif display', category: 'typography-color', kind: 'font', limit: 20, commercialSafeOnly: true })`, then `pin_asset` for both slots, then `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`, then `inspect_locker({ kind: 'font' })`.

**(e) Before / after.** Weak: a bold generic sans headline centered over the bright oven doorway with a white stroke, captions timed by guess. Considered: a warm serif rising from the baseline over the dark brick wall, a local dark scrim behind the caption, and word highlights locked to `movementTimings`.

---

### Example B — Battery-swap delivery scooters

**(a) Raw one-line user message:** "Promote our battery-swap delivery scooters in Bengaluru — riders never wait for a charge."

**(b) `assets[]` slot declarations:**

```json
[
  {
    "id": "font-headline",
    "kind": "font",
    "query": "bold geometric grotesk display OFL woff2",
    "source": "unresolved",
    "fallbackLabel": "Display sans",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "OFL-1.1", "author": "Fontsource contributors", "attributionRequired": false, "attributionText": "Display sans under SIL Open Font License 1.1" }
  },
  {
    "id": "font-body",
    "kind": "font",
    "query": "clean humanist sans UI body OFL woff2",
    "source": "unresolved",
    "fallbackLabel": "UI sans",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "OFL-1.1", "author": "Fontsource contributors", "attributionRequired": false, "attributionText": "UI sans under SIL Open Font License 1.1" }
  }
]
```

**(c) `MV2` actors:**

```json
[
  {
    "id": "swap-typing",
    "kind": "kinetic_text",
    "enterSec": 4.2,
    "exitSec": 11.0,
    "zDepth": 2,
    "x": 180,
    "y": 260,
    "w": 1100,
    "h": 220,
    "text": "Swap. Ride. Repeat.",
    "fontFamily": "Space Grotesk",
    "fontSize": 104,
    "fontWeight": 700,
    "lineHeight": 1.05,
    "letterSpacing": -0.03,
    "color": "#F8FAFC",
    "align": "left",
    "maxLines": 2,
    "revealMode": "typewriter",
    "revealStartSec": 4.2,
    "revealDurationSec": 1.8,
    "charsPerSec": 14,
    "edits": [
      { "atSec": 6.4, "deleteCount": 6, "insert": "Go.", "charsPerSec": 12 }
    ],
    "showCaret": true,
    "caretColor": "#22D3EE",
    "backgroundColor": "#0B1220",
    "backgroundRadius": 12,
    "paddingX": 24,
    "paddingY": 12
  },
  {
    "id": "swap-caption",
    "kind": "caption",
    "enterSec": 4.0,
    "exitSec": 14.0,
    "zDepth": 3,
    "x": 960,
    "y": 972,
    "w": 1400,
    "h": 80,
    "text": "A fresh battery in ninety seconds.",
    "fontFamily": "DM Sans",
    "fontSize": 36,
    "fontWeight": 600,
    "color": "#F8FAFC",
    "bgColor": "#0B1220",
    "bgOpacity": 0.72,
    "highlightActiveWord": true,
    "highlightColor": "#22D3EE",
    "safeZoneBottomPct": 0.09,
    "cues": [
      {
        "id": "swap-cue-1",
        "startSec": 4.3,
        "endSec": 6.6,
        "text": "A fresh battery in ninety seconds.",
        "words": [
          { "word": "A", "startSec": 4.3, "endSec": 4.45 },
          { "word": "fresh", "startSec": 4.45, "endSec": 4.8 },
          { "word": "battery", "startSec": 4.8, "endSec": 5.3 },
          { "word": "in", "startSec": 5.3, "endSec": 5.5 },
          { "word": "ninety", "startSec": 5.5, "endSec": 5.95 },
          { "word": "seconds.", "startSec": 5.95, "endSec": 6.6 }
        ]
      }
    ]
  }
]
```

**(d) Tool calls:** `search_assets({ query: 'bold geometric grotesk display', category: 'typography-color', kind: 'font', limit: 20, commercialSafeOnly: true })`, `pin_asset` for both slots with `provider: 'fontsource'`, `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`.

**(e) Before / after.** Weak: three stacked slogans in one face over moving traffic, all revealed at once. Considered: one large statement above the swap station with a clean typed edit on the spoken turn, and a separate readable caption anchored in the bottom safe zone.

---

### Example C — Coral nursery lesson

**(a) Raw one-line user message:** "Explain how coral nurseries regrow bleached reefs, with the steps a diver follows."

**(b) `assets[]` slot declarations:**

```json
[
  {
    "id": "font-headline",
    "kind": "font",
    "query": "clear grotesk display OFL woff2",
    "source": "unresolved",
    "fallbackLabel": "Lesson heading",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "OFL-1.1", "author": "Fontsource contributors", "attributionRequired": false, "attributionText": "Heading face under SIL Open Font License 1.1" }
  },
  {
    "id": "font-body",
    "kind": "font",
    "query": "monospace technical label OFL woff2",
    "source": "unresolved",
    "fallbackLabel": "Mono label",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "OFL-1.1", "author": "Fontsource contributors", "attributionRequired": false, "attributionText": "Mono face under SIL Open Font License 1.1" }
  }
]
```

**(c) `MV2` actors:**

```json
[
  {
    "id": "step-label",
    "kind": "kinetic_text",
    "enterSec": 8.0,
    "exitSec": 13.4,
    "zDepth": 2,
    "x": 132,
    "y": 180,
    "w": 780,
    "h": 120,
    "text": "Step 1 — Take a small fragment",
    "fontFamily": "IBM Plex Mono",
    "fontSize": 42,
    "fontWeight": 500,
    "lineHeight": 1.3,
    "letterSpacing": 0.01,
    "color": "#E8F4F2",
    "align": "left",
    "maxLines": 2,
    "revealMode": "word_mask_slide",
    "revealStartSec": 8.0,
    "revealDurationSec": 0.65,
    "backgroundColor": "#0A2229",
    "backgroundRadius": 10,
    "paddingX": 20,
    "paddingY": 10
  },
  {
    "id": "lesson-caption",
    "kind": "caption",
    "enterSec": 0.5,
    "exitSec": 22.0,
    "zDepth": 3,
    "x": 960,
    "y": 966,
    "w": 1420,
    "h": 84,
    "text": "A diver lifts one healthy branch from the reef.",
    "fontFamily": "IBM Plex Mono",
    "fontSize": 34,
    "fontWeight": 500,
    "color": "#E8F4F2",
    "bgColor": "#0A2229",
    "bgOpacity": 0.7,
    "highlightActiveWord": true,
    "highlightColor": "#7CE0C3",
    "safeZoneBottomPct": 0.11,
    "cues": [
      {
        "id": "coral-cue-1",
        "startSec": 8.1,
        "endSec": 10.9,
        "text": "A diver lifts one healthy branch from the reef.",
        "words": [
          { "word": "A", "startSec": 8.1, "endSec": 8.25 },
          { "word": "diver", "startSec": 8.25, "endSec": 8.7 },
          { "word": "lifts", "startSec": 8.7, "endSec": 9.05 },
          { "word": "one", "startSec": 9.05, "endSec": 9.3 },
          { "word": "healthy", "startSec": 9.3, "endSec": 9.8 },
          { "word": "branch", "startSec": 9.8, "endSec": 10.25 },
          { "word": "from", "startSec": 10.25, "endSec": 10.5 },
          { "word": "the", "startSec": 10.5, "endSec": 10.7 },
          { "word": "reef.", "startSec": 10.7, "endSec": 10.9 }
        ]
      }
    ]
  }
]
```

**(d) Tool calls:** `search_assets({ query: 'monospace technical label OFL', category: 'typography-color', kind: 'font', limit: 20, commercialSafeOnly: true })`, `pin_asset` both slots, `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`, `inspect_locker({ kind: 'font' })`.

**(e) Before / after.** Weak: a full paragraph of body text floating over bright coral footage. Considered: one short step label in a mono face near the diver's work, paired with a high-contrast caption band in the bottom safe zone.

---

## 7. Craft Parameters and Tuning Guide

| Field | Good range | Meaning and plain guidance |
|---|---|---|
| `fontSize` | Headlines ~56–112 px, body ~28–44 px, captions ~32–40 px on the 1920×1080 base | Set once per role and hold it across the film; big jumps between scenes feel accidental |
| `fontWeight` | Headlines 600–800, body 400–600, captions 500–600 | Use real pinned weights instead of synthesized bold |
| `lineHeight` | Headline 1.05–1.2, body and captions 1.35–1.55 | Tighter for display, looser for reading |
| `letterSpacing` | Headline -0.03–0.01 em, body 0–0.02 em | Tighten large display slightly; never tighten small body text |
| `align`, `maxLines` | `left` / `center` / `right`; 1–2 lines for a headline | Left-align beside a subject; center only when the plate is balanced |
| `revealMode` | `baseline_rise`, `word_mask_slide`, `char_stagger_spring`, `tracking_contract`, `blur_sharpen`, `typewriter` | Pick one family of reveal per film; match physical character to the Method |
| `revealStartSec`, `revealDurationSec`, `charsPerSec` | Start on the exact spoken word; reveal settles before the next turn | Fast reveal for a punch line, slower for a place or a name |
| `backgroundColor`, `bgOpacity`, `backgroundRadius`, `paddingX`, `paddingY` | `bgOpacity` 0.45–0.75; radius 8–20 px; padding 12–28 px | A local dark or light scrim beats a stroke; keep edges soft and consistent |
| `highlightActiveWord`, `highlightColor`, `color` | Highlight from the accent token; body from the text token | One highlight color per film; check the highlight against the scrim too |
| `safeZoneBottomPct` | `0.08..0.12` | Leave room for platform controls and lower-edge framing |
| `cues[].words[]` | `startSec`/`endSec` from Stage 6 `movementTimings` | Word timing must match the rendered voice, not the written script |

**Overuse signs:** two families competing at the same size; three type sizes on one frame; a scrim so dark it turns the plate into a card; captions that highlight every word; a different reveal mode in every beat; a headline that stays on screen after the voice has moved on.

---

## 8. Two Versions That Stay on Brief

| Element | Version 1 — Close and readable | Version 2 — Bolder and more graphic |
|---|---|---|
| Headline face | Editorial serif or humanist display | Geometric display or strong grotesk |
| Body / caption face | Neutral humanist sans, medium weight | Same or tighter grotesk, slightly firmer weight |
| Hierarchy step | Moderate size contrast between headline and body | Strong size and weight contrast |
| Reveal | `baseline_rise` or `word_mask_slide`, soft easing | `char_stagger_spring` or `tracking_contract`, crisp settle |
| Placement | In the plate's natural negative space, lighter scrim | Anchored to a stronger graphic edge, firmer scrim |
| Captions | Same words, same `words[]` timing, calmer highlight | Same words, same `words[]` timing, accent highlight |

**Shared invariants:** identical copy, identical facts, identical `movementTimings`, identical safe zone, identical contrast floor, identical licensed font blobs in `AssetLocker`, identical ending.

---

## 9. Voice, Beat, and Silence

Stage 6 renders the voice and writes `movementTimings` with word boundaries. That is the only source for `cues[].words[]` and for `revealStartSec`. When the speaker says "first loaf", the headline arrives on "first", not on a round time code guessed beforehand.

Stage 7 is voice-considering: a headline settles before the next clause begins, and a caption leaves when its cue ends. A pause in speech is a hold on the current line or a clean exit; it is never a moment for idle letter animation.

Stage 8 locks the final master clock. After that lock, moving a word highlight means moving the cue in the program, never re-timing the voice. If the voice is re-rendered in a later revision, every `words[]` entry must be regenerated from the new `movementTimings` before the type is approved.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Picking a face by trend instead of by the words | The lettering does not fit the subject or the reading job | Name the job of each line first, then choose one headline and one body face with a reason |
| Checking contrast on a palette swatch | Real footage is brighter or busier than the swatch | Check the worst frame under the line; add negative space or `bgOpacity` 0.45–0.75 |
| Faux-bold or missing glyphs | Uneven stroke weight and tofu boxes on frame one | Pin real weights and verify every script character before `resolve_asset_slots` |
| Remote font CDN or system-only font | Render is not deterministic or offline; a different machine draws another face | Pin the woff2 in `AssetLocker` and resolve with `offlineOnly: true` |
| Type placed across a face or product hero | The viewer reads the word instead of the subject | Move the line to negative space or anchor a `callout` beside the subject |
| Caption highlights driven by guessed timing | Highlight leads or lags the spoken word | Generate `words[]` from Stage 6 `movementTimings` |
| A different reveal in every beat | The film looks like a set of templates | Commit to one reveal language per version and vary only its intensity |
| Headline text changed between versions | The user is comparing two briefs, not two makings | Keep every word identical; change face, weight, reveal, and placement only |

---

## 11. Audit Gates and Final Check Before Handoff

**10 motion/continuity gates — typography's part:**
- Frame-0 hero presence: no blank screen while a font loads; the first frame uses the pinned face.
- Persistent cross-beat actors: keep the caption actor alive across beats instead of rebuilding it per scene.
- Velocity/morph match links: a headline handoff carries the exit velocity into the next line.
- Multi-plane depth: type sits on a foreground plane (`zDepth > 0`) with real depth behind it.
- Living camera and zero dead holds: type settles with the voice, never hangs alone.
- Kinetic typography choreography: every reveal is tied to a spoken word or visual turn.
- Motion primitive diversity: type works with media, vectors, and callouts, not instead of them.
- OkLab color and optical post-FX: text colors come from the locked OkLab palette and survive the global LUT.
- Procedural score and audio sync: word highlights follow the same clock as the audio mix.
- Closing resolution hold: the final line settles and stays readable.

**6 media/audio/licensing gates — typography's part:**
- `asset-manifest-pinned`: every `required: true` font slot resolves to a 64-hex SHA-256 in `AssetLocker`.
- `license-attribution-complete`: author and license ID on every font; attribution text preserved in `credits.json` and `credits.md`.
- `media-resolution-floor`: not applicable to fonts, but underline/ornament images still meet their floors.
- `video-fps-duration-fit`: caption actor `enterSec`/`exitSec` stays inside the mastered voice extent.
- `audio-lufs-headroom`: captions do not alter the mastered WAV or its true-peak headroom.
- `zero-network-at-render`: every resolved font `localUri` is a local file URI; no remote URL at render time.

**Final check before handoff:**
- [ ] Every report exists at its exact path and has `Status: Approved`; pending reports are never passed downstream.
- [ ] Every `.md.json` sidecar says exactly the same thing as its `.md` report.
- [ ] Both versions use the same copy, facts, `movementTimings`, and ending.
- [ ] Headline and caption contrast passes over the brightest real frame; safe zone is respected.
- [ ] Preview and export read the same `.mvn` and draw identical glyphs and word highlights.
- [ ] No runtime, length, word-count, or scene-count targets appear in any report or note.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

A plain note about the lettering maps to a small, exact edit on the owning stage. Never restart the film.

| User note (plain words) | `plan_modification` target | `apply_modification` result |
|---|---|---|
| "The headline is hard to read over the kitchen shot" | Stage 7 `kinetic_text` placement and scrim | Move the line into the dark wall region, raise `bgOpacity` within range, re-check contrast |
| "Captions are early" | Stage 8 cue timing against locked `movementTimings` | Shift `cues[].words[]` to the measured word boundaries; do not re-time the voice |
| "The title font feels too cold" | Stage 2/7 font slot | Swap the headline slot to a warm editorial face, re-pin, re-resolve, update `credits.json` and `credits.md` |
| "Less text in the middle" | Stage 5 script and Stage 7 actors | Remove the unearned line from both versions; keep the same facts and ending |

After `apply_modification`, write the updated report and its matching `.md.json`, set `Status: Pending review`, obtain approval, then flip to `Status: Approved`. Keep the previous revision visible in `list_revisions({ project, sessionId })`; if a change makes the film worse, call `rollback_modification({ project, revisionId })` to restore the earlier creative snapshot.

A note like "make it sharper" or "render at 1080p" is not a new program. Re-render the **same locked `.mvn` package with the same checksum** at the higher quality profile. Every pinned font blob, glyph placement, and word highlight stays bit-for-bit identical; only the output resolution changes.
