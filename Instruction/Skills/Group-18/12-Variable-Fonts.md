# Skill 12 — Variable fonts — Complete End-to-End Motion Film Guide

> **Subcategory:** Variable fonts
> **Source category:** Typography and color
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/`
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`.

---

## 1. In Plain Words

A variable font is one font file that holds a whole range of shapes inside it. Instead of separate bold, condensed, and small-size files, one face can change its weight (`wght`), width (`wdth`), optical size (`opsz`), or slant (`slnt`) smoothly. In motion, that means a word can grow heavier as the voice gets firmer, narrow as the idea settles, or sharpen its small details as it shrinks into a caption — without jumping between unrelated files.

The viewer should feel the lettering breathe with the sentence, not flash between styles. Weight should carry emphasis, width should carry pressure or release, and optical size should keep small text crisp. Nothing should pulse on its own.

**The one rule that governs it:** every axis value comes from a deterministic time function tied to `movementTimings`; the same moment in the same `.mvn` always draws the same letter shapes.

---

## 2. Rules That Never Change

1. The director owns every axis decision, reveal, and timing. The user gives words and optional attachments only. Give a short reason for each axis treatment in the report.
2. No runtime, length, word-count, scene-count, or quota targets anywhere. Judge an axis move by what the spoken line needs.
3. Composer only: optional attachments + freeform text + Send. Ask `question` only for a genuine blocker (empty brief, unreadable attachment, missing required font, contradiction, rewrite confirmation). Never ask about style, voice, look, or delivery settings.
4. Normal delivery is already chosen silently: 480p / 30 fps / `normal` / 16:9. Higher quality is a later re-render of the same locked `.mvn` package with the same checksum.
5. Two finished films from one brief by default (1–4 only when explicitly asked). Same message, same facts, same ending; different making.
6. Assets are author-owned. Choose the variable file, the axis ranges, and the static fallback yourself, and explain the choice in the report.
7. Slot-first authoring. Declare the variable face in `assets[]` with `kind: 'font'`, abstract `id`, semantic `query`, `constraints`, `license`, and `required`. Reference only via `assetSlot` or the resolved family name. Never put remote URLs, API keys, or local paths in an `MV2` document or actor payload.
8. Determinism. Same time + same `.mvn` → identical axis values and identical pixels. No `Math.random()`, no wall clock, no network font fetch at render time, no CSS transitions driven by the browser's clock.
9. Voice is the clock. Stage 6 renders voice and records `movementTimings`; Stage 7 builds voice-considering axis motion; Stage 8 locks the final master clock.
10. Visible approved reports. Every stage writes to `<session-id>/REPORT/`, starts `Status: Pending review`, flips to `Status: Approved` only after approval, and never passes a pending report downstream. `.md.json` sidecars say exactly what the `.md` says.

**Variable-font-specific hard rules:**

- **Pin the variable file and its static fallback together.** A variable woff2 can fail to load on a narrow glyph subset; the fallback must be a real licensed static cut in the same family, not an unrelated system font.
- **Write only schema-declared fields in `MV2` actor JSON.** The `kinetic_text` and `caption` payloads carry one resolved `fontWeight` per actor; continuous size and width motion belong on `motion[]` tracks (`scale`, `scaleX`, `x`, `y`, `opacity`, `blur`), and stepped weight changes belong on consecutive actors that share a baseline and hand off velocity. Never invent undeclared axis keys in the JSON.
- **Quantize axis values on the frame grid.** Resolve weight to integer steps (multiples of 5 are calmer), width to whole percent steps, and optical size to whole pixels. Sub-unit values re-rasterize glyphs every frame and cause visible shimmer.
- **One semantic reason per axis move.** Weight follows emphasis, width follows pressure or release, optical size follows rendered pixel size. An axis that changes without a spoken or visual cause is removed.
- **Never let axis motion break the safe zone or reflow a caption.** Anchor the actor's center or baseline, and re-check `safeZoneBottomPct` (`0.08..0.12`) at the widest and narrowest axis states.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

| Brief signal | Role | What to do |
|---|---|---|
| Kinetic type is the main visual engine: a launch claim, a manifesto, a lesson built around words changing meaning | **Leads** | Make one variable family the hero; map `wght`/`wdth`/`opsz` to the voice's emphasis curve |
| A story with one or two emphasized words plus standard captions | **Supports** | Use stepped weight on the emphasized words only; keep captions on a fixed static cut |
| Physical footage carries the whole idea, with only a plain lower-third or no text | **Stays out** | Do not add axis animation or a variable slot just to show craft |

**In the two variants:** both versions keep the same words and the same axis meaning. Version 1 moves weight in gentle steps with a restrained width range and quiet optical-size compensation. Version 2 uses a wider weight span and a visible width contraction on the turn, still on the exact same `movementTimings` grid. Neither version changes the copy, facts, or ending.

---

## 4. The Film From Start to Finish (All 11 Stages)

Read every exact approved upstream path with `read_report` (`READ`) before work begins. `<session-id>` comes from the runtime; never invent it.

**1. Analyze Request.** Read the brief and attachments for the words that carry emphasis, pressure, or a change of scale. In the visible "You want this…" line, name that turning phrase. Ask `question` only if the supplied text is unreadable or contradictory.
- Report: `<session-id>/REPORT/STAGE-1-Analyze-Request.md` — `Status: Pending review`, then `Approved` after approval.

**2. Decide Methods & Config.** Lock Method and Purpose. Choose one variable family with declared axis ranges (for example `Roboto Flex` for a wide weight and width range, `Recursive` for a mono/sans and weight shift, `Fraunces` for optical-size warmth, `Inter` for restrained emphasis). Write down which axis carries which meaning, and the two versions' axis ranges.
- Report: `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` + `.md.json` — approval gate before Stage 3.

**3. Research & Information Gathering.** Verify the exact wording, names, numbers, and glyph coverage (including punctuation and non-Latin characters) against the axes of the chosen file. Confirm the variable file really exposes the axes claimed in the plan.
- Report: `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md` — append the ledger with `append_report`; approval gate before Stage 4.

**4. End-to-End Plan.** Write the axis map in `Design.md`: for each speaking beat, the target `wght`, `wdth`, `opsz`, the reason, and the handoff rule at the boundary. Set the quantization grid and the safe zone. Name both font slots; bind nothing yet.
- Report bundle: `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` (`Design.md`, `Plan.md`, `Todo.md`) + `Plan.json` — approval gate before Stage 5.

**5. Continuous Script (Voice & Clips).** Write spoken prose first, then mark the words that should gain weight or contract in `Clips.md`. A word gets an axis move only if the sentence itself changes there.
- Report bundle: `<session-id>/REPORT/STAGE-5-Continuous-Script/` (`voice.md`, `Clips.md`) + `Script.json` — approval gate before Stage 6.

**6. Voice & Mastering.** Render the voice and record `movementTimings` with word boundaries and pause boundaries in `STAGE-6-Voice-and-Mastering.md.json`. These timestamps become the only keyframe times for axis interpolation and `edits[]` (`TextEditStep`) entries.
- Report: `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` + `.md.json` (`voiceProduction` + `movementTimings`) — approval gate before Stage 7.

**7. Clips & Motion.** Author `kinetic_text` actors with resolved `fontFamily`, `fontSize`, `fontWeight`, `revealMode`, `revealStartSec`, `revealDurationSec`, and `edits[]`. Where continuous width or size motion is needed, keyframe `scaleX` / `scale` in `motion[]` on the `movementTimings` grid with `mode`, `velIn`/`velOut`, or spring `stiffness`/`damping`. Where weight changes, split into consecutive actors with matched baselines and velocity handoff. Keep caption actors on a stable static weight.
- Report: `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` + `.md.json` (`clipDirection` + `timingReference`) — approval gate before Stage 8.

**8. Integrate & Sync.** Call `search_assets`, pin the variable face and its static fallback with `pin_asset`, then `resolve_asset_slots({ mv2, offlineOnly: true, includeLive: false, commercialSafeOnly: true, useFileUris: true })`. Confirm the SHA-256 hashes, axis metadata, and licenses; write `credits.json` and `credits.md`. Lock the master clock and freeze the `.mvn` checksum.
- Report: `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` + `.md.json` (`integration` + `programs`) — approval gate before Stage 9.

**9. Review & Ingestion.** Check all 16 audit gates. Step through consecutive frames at the weight and width boundaries to catch shimmer, baseline jumps, reflow in the safe zone, or late `edits[]`. Fix only real failures.
- Report: `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` + `.md.json` (`summary` + `findings`) — approval gate before Stage 10.

**10. Production Prep.** Render both versions from the locked `.mvn` at 480p / 30 fps / `normal` / 16:9. Verify frame one uses the pinned variable face, and that preview and export produce the same axis values at the same frame index.
- Report: `<session-id>/REPORT/STAGE-10-Production-Prep.md` + `.md.json` (`production` + `deliverables`) — approval gate before Stage 11.

**11. Present & Feedback.** Show both finished films with plain labels, no settings menu, no axis sliders. Offer only: pick one, or give a plain-language note about the lettering. Route notes through `plan_modification`.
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

**Catalog reference:** `tool-fontsource-api` indexes open-source variable families (`Roboto Flex`, `Recursive`, `Inter`, `Fraunces`) under OFL-1.1 / Apache-2.0, with woff2 files suitable for self-hosting.

```text
search_assets({ "query": "variable font wght wdth opsz OFL woff2", "category": "typography-color", "kind": "font", "limit": 20, "commercialSafeOnly": true })
search_assets({ "query": "variable serif optical size OFL woff2", "category": "typography-color", "kind": "font", "limit": 20, "commercialSafeOnly": true })
```

**Pin variable and static together:**

```text
pin_asset({
  "kind": "font",
  "url": "resolvedVariableWoff2Url",
  "slotId": "font-variable-hero",
  "provider": "fontsource",
  "pinned": true,
  "license": { "id": "OFL-1.1", "author": "Fontsource contributors", "attributionRequired": false, "attributionText": "Variable hero face under SIL Open Font License 1.1" }
})
pin_asset({
  "kind": "font",
  "url": "resolvedStaticCaptionWoff2Url",
  "slotId": "font-static-caption",
  "provider": "fontsource",
  "pinned": true,
  "license": { "id": "OFL-1.1", "author": "Fontsource contributors", "attributionRequired": false, "attributionText": "Static caption face under SIL Open Font License 1.1" }
})
```

**Checks before binding:**
- **Axis range truth:** read the font's declared axis minimum, maximum, and default values from the catalog record. Never request `wght: 950` from a face whose range stops at 800; clamping at render time makes the motion stall without warning.
- **Glyph and script coverage:** verify every word in the approved script, including digits and punctuation used in `edits[]`.
- **Licensing and attribution:** `commercialSafeOnly: true`; record the exact license ID and author for `credits.json` and `credits.md`.
- **Offline parity:** `resolve_asset_slots({ mv2, offlineOnly: true, includeLive: false, commercialSafeOnly: true, useFileUris: true })`, then `inspect_locker({ kind: 'font' })`. Confirm both the variable blob and the static fallback carry 64-hex SHA-256 hashes and local file URIs.

**Deterministic interpolation recipe:** read the keyframe times from `movementTimings` (not frame guesses). For any axis value between two keyframes, compute the normalized fraction from the global clock, apply the declared easing, then quantize (`wght` to steps of 5, `wdth` to whole percent, `opsz` to whole pixels) before writing the actor state. Because the clock and the quantization rule are fixed in the `.mvn`, frame `t` resolves identically in preview and export. Keep `fontWeight` fixed within a single `kinetic_text` actor; step it at actor boundaries and use `motion[]` `scaleX` / `scale` tracks for continuous width and size change.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example A — Electric scooter launch claim

**(a) Raw one-line user message:** "Launch our electric city scooter — the line is 'Swap the wait for the ride' and the words should hit like the motor."

**(b) `assets[]` slot declarations:**

```json
[
  {
    "id": "font-variable-hero",
    "kind": "font",
    "query": "Roboto Flex variable wght wdth OFL woff2 latin",
    "source": "unresolved",
    "fallbackLabel": "Variable display sans",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "OFL-1.1", "author": "Fontsource contributors", "attributionRequired": false, "attributionText": "Roboto Flex under SIL Open Font License 1.1" }
  },
  {
    "id": "font-static-caption",
    "kind": "font",
    "query": "Inter static medium caption OFL woff2 latin",
    "source": "unresolved",
    "fallbackLabel": "Caption sans",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "OFL-1.1", "author": "Fontsource contributors", "attributionRequired": false, "attributionText": "Inter under SIL Open Font License 1.1" }
  }
]
```

**(c) `MV2` actors — weight stepped on spoken verbs, width carried by `motion[]`:**

```json
[
  {
    "id": "claim-swap",
    "kind": "kinetic_text",
    "enterSec": 3.2,
    "exitSec": 5.0,
    "zDepth": 2,
    "x": 960,
    "y": 360,
    "w": 1400,
    "h": 190,
    "text": "Swap the wait",
    "fontFamily": "Roboto Flex",
    "fontSize": 96,
    "fontWeight": 500,
    "lineHeight": 1.08,
    "letterSpacing": -0.02,
    "color": "#F1F5F9",
    "align": "center",
    "maxLines": 1,
    "revealMode": "word_mask_slide",
    "revealStartSec": 3.2,
    "revealDurationSec": 0.55,
    "backgroundColor": "#0A0F1C",
    "backgroundRadius": 14,
    "paddingX": 26,
    "paddingY": 12
  },
  {
    "id": "claim-ride",
    "kind": "kinetic_text",
    "enterSec": 5.0,
    "exitSec": 8.6,
    "zDepth": 2,
    "x": 960,
    "y": 360,
    "w": 1400,
    "h": 190,
    "text": "for the ride.",
    "fontFamily": "Roboto Flex",
    "fontSize": 96,
    "fontWeight": 850,
    "lineHeight": 1.08,
    "letterSpacing": -0.03,
    "color": "#F1F5F9",
    "align": "center",
    "maxLines": 1,
    "revealMode": "word_mask_slide",
    "revealStartSec": 5.0,
    "revealDurationSec": 0.45,
    "motion": [
      {
        "property": "scaleX",
        "keyframes": [
          { "t": 5.0, "v": 0.92, "mode": "ease" },
          { "t": 5.6, "v": 1.0, "mode": "ease", "velIn": 0.12 }
        ]
      }
    ],
    "backgroundColor": "#0A0F1C",
    "backgroundRadius": 14,
    "paddingX": 26,
    "paddingY": 12
  },
  {
    "id": "claim-edited-tag",
    "kind": "kinetic_text",
    "enterSec": 8.6,
    "exitSec": 11.4,
    "zDepth": 2,
    "x": 960,
    "y": 360,
    "w": 1200,
    "h": 140,
    "text": "No queue.",
    "fontFamily": "Roboto Flex",
    "fontSize": 68,
    "fontWeight": 650,
    "color": "#3DE0D0",
    "align": "center",
    "maxLines": 1,
    "revealMode": "typewriter",
    "revealStartSec": 8.6,
    "revealDurationSec": 0.7,
    "charsPerSec": 12,
    "edits": [
      { "atSec": 10.0, "deleteCount": 9, "insert": "Just go.", "charsPerSec": 11 }
    ]
  }
]
```

**(d) Tool calls:** `search_assets({ query: 'Roboto Flex variable wght wdth OFL', category: 'typography-color', kind: 'font', limit: 20, commercialSafeOnly: true })`, `pin_asset` for both slots, `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`, `inspect_locker({ kind: 'font' })`.

**(e) Before / after.** Weak: one word bouncing in weight every syllable, with axis values changing on every frame. Considered: weight 500 on the setup, 850 on the payoff, a single `scaleX` settle from 0.92 to 1.0, and a clean `edits[]` swap on the spoken tag.

---

### Example B — Tides lesson, optical size following rendered size

**(a) Raw one-line user message:** "Teach why the tide rises twice a day, starting with the moon's pull and ending with a harbor at low water."

**(b) `assets[]` slot declarations:**

```json
[
  {
    "id": "font-variable-lesson",
    "kind": "font",
    "query": "variable serif opsz wght OFL woff2 latin",
    "source": "unresolved",
    "fallbackLabel": "Variable lesson serif",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "OFL-1.1", "author": "Fontsource contributors", "attributionRequired": false, "attributionText": "Variable lesson serif under SIL Open Font License 1.1" }
  },
  {
    "id": "font-static-caption",
    "kind": "font",
    "query": "plain sans caption medium OFL woff2 latin",
    "source": "unresolved",
    "fallbackLabel": "Caption sans",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "OFL-1.1", "author": "Fontsource contributors", "attributionRequired": false, "attributionText": "Caption sans under SIL Open Font License 1.1" }
  }
]
```

**(c) `MV2` actors — hero label contracts smoothly into a small diagram label:**

```json
[
  {
    "id": "moon-pull-hero",
    "kind": "kinetic_text",
    "enterSec": 1.8,
    "exitSec": 7.2,
    "zDepth": 2,
    "x": 420,
    "y": 240,
    "w": 960,
    "h": 160,
    "text": "The moon pulls",
    "fontFamily": "Fraunces",
    "fontSize": 88,
    "fontWeight": 640,
    "lineHeight": 1.15,
    "letterSpacing": -0.01,
    "color": "#E6F0FA",
    "align": "left",
    "maxLines": 1,
    "revealMode": "tracking_contract",
    "revealStartSec": 1.8,
    "revealDurationSec": 0.75,
    "motion": [
      {
        "property": "scale",
        "keyframes": [
          { "t": 1.8, "v": 1.0, "mode": "ease" },
          { "t": 5.4, "v": 0.82, "mode": "ease" },
          { "t": 6.2, "v": 0.82, "mode": "hold" }
        ]
      }
    ],
    "backgroundColor": "#0B1A2B",
    "backgroundRadius": 10,
    "paddingX": 20,
    "paddingY": 10
  },
  {
    "id": "tides-caption",
    "kind": "caption",
    "enterSec": 1.5,
    "exitSec": 19.0,
    "zDepth": 3,
    "x": 960,
    "y": 968,
    "w": 1400,
    "h": 82,
    "text": "The moon's gravity lifts the ocean on both sides of Earth.",
    "fontFamily": "Inter",
    "fontSize": 36,
    "fontWeight": 500,
    "color": "#E6F0FA",
    "bgColor": "#0B1A2B",
    "bgOpacity": 0.7,
    "highlightActiveWord": true,
    "highlightColor": "#8FD3FF",
    "safeZoneBottomPct": 0.1,
    "cues": [
      {
        "id": "tide-cue-1",
        "startSec": 1.8,
        "endSec": 5.2,
        "text": "The moon's gravity lifts the ocean on both sides of Earth.",
        "words": [
          { "word": "The", "startSec": 1.8, "endSec": 1.98 },
          { "word": "moon's", "startSec": 1.98, "endSec": 2.4 },
          { "word": "gravity", "startSec": 2.4, "endSec": 2.95 },
          { "word": "lifts", "startSec": 2.95, "endSec": 3.3 },
          { "word": "the", "startSec": 3.3, "endSec": 3.5 },
          { "word": "ocean", "startSec": 3.5, "endSec": 3.95 },
          { "word": "on", "startSec": 3.95, "endSec": 4.15 },
          { "word": "both", "startSec": 4.15, "endSec": 4.45 },
          { "word": "sides", "startSec": 4.45, "endSec": 4.75 },
          { "word": "of", "startSec": 4.75, "endSec": 4.9 },
          { "word": "Earth.", "startSec": 4.9, "endSec": 5.2 }
        ]
      }
    ]
  }
]
```

**(d) Tool calls:** `search_assets({ query: 'variable serif optical size OFL', category: 'typography-color', kind: 'font', limit: 20, commercialSafeOnly: true })`, `pin_asset` both slots, `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`.

**(e) Before / after.** Weak: shrinking the hero with `scale` alone, leaving thin hairlines blurry at small size. Considered: optical size rises as rendered size falls, with `tracking_contract` on the spoken cause and a static-weight caption pinned below.

---

### Example C — Documentary quote that narrows as it settles

**(a) Raw one-line user message:** "Tell the story of the clockmaker who kept the town clock running through two wars, using his own words from the interview."

**(b) `assets[]` slot declarations:**

```json
[
  {
    "id": "font-variable-quote",
    "kind": "font",
    "query": "variable grotesk wght wdth OFL woff2 latin",
    "source": "unresolved",
    "fallbackLabel": "Variable quote sans",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "OFL-1.1", "author": "Fontsource contributors", "attributionRequired": false, "attributionText": "Variable quote sans under SIL Open Font License 1.1" }
  },
  {
    "id": "font-static-caption",
    "kind": "font",
    "query": "plain sans caption OFL woff2 latin",
    "source": "unresolved",
    "fallbackLabel": "Quote caption",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "OFL-1.1", "author": "Fontsource contributors", "attributionRequired": false, "attributionText": "Quote caption under SIL Open Font License 1.1" }
  }
]
```

**(c) `MV2` actors:**

```json
[
  {
    "id": "quote-open",
    "kind": "kinetic_text",
    "enterSec": 6.0,
    "exitSec": 9.4,
    "zDepth": 2,
    "x": 960,
    "y": 410,
    "w": 1360,
    "h": 180,
    "text": "Someone had to keep the hands moving.",
    "fontFamily": "Roboto Flex",
    "fontSize": 72,
    "fontWeight": 460,
    "lineHeight": 1.2,
    "letterSpacing": 0.0,
    "color": "#F4EFE6",
    "align": "center",
    "maxLines": 2,
    "revealMode": "char_stagger_spring",
    "revealStartSec": 6.0,
    "revealDurationSec": 1.1,
    "motion": [
      {
        "property": "scaleX",
        "keyframes": [
          { "t": 6.0, "v": 1.0, "mode": "ease" },
          { "t": 8.2, "v": 0.96, "mode": "ease" }
        ]
      }
    ],
    "backgroundColor": "#17120F",
    "backgroundRadius": 12,
    "paddingX": 28,
    "paddingY": 14
  },
  {
    "id": "quote-settle",
    "kind": "kinetic_text",
    "enterSec": 9.4,
    "exitSec": 13.8,
    "zDepth": 2,
    "x": 960,
    "y": 410,
    "w": 1360,
    "h": 180,
    "text": "Someone had to keep the hands moving.",
    "fontFamily": "Roboto Flex",
    "fontSize": 72,
    "fontWeight": 620,
    "lineHeight": 1.2,
    "letterSpacing": -0.01,
    "color": "#F4EFE6",
    "align": "center",
    "maxLines": 2,
    "revealMode": "blur_sharpen",
    "revealStartSec": 9.4,
    "revealDurationSec": 0.5,
    "backgroundColor": "#17120F",
    "backgroundRadius": 12,
    "paddingX": 28,
    "paddingY": 14
  }
]
```

**(d) Tool calls:** `search_assets({ query: 'Roboto Flex variable OFL', category: 'typography-color', kind: 'font', limit: 20, commercialSafeOnly: true })`, `pin_asset` both slots, `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`, `inspect_locker({ kind: 'font' })`.

**(e) Before / after.** Weak: applying `boil` to the quote so the letter edges shimmer like film grain. Considered: a clean weight step on the spoken resolve, a slight `scaleX` narrowing, and a shared baseline so the two actors read as one continuous line.

---

## 7. Craft Parameters and Tuning Guide

| Parameter | Good range | Meaning and plain guidance |
|---|---|---|
| `fontWeight` (resolved `wght`) | 400–500 for quiet setup, 620–750 for emphasis, 800–900 for a firm turn | Step on word boundaries from `movementTimings`; quantize to multiples of 5 |
| `scaleX` (`wdth` feel) | 0.94–1.04 for restrained films, 0.88–1.08 for bold films | Contract width on release, expand on declaration; return to 1.0 when the line settles |
| `scale` + `fontSize` (`opsz` pairing) | Pair every rendered size change with the matching optical size | Optical size tracks the pixel size on screen, not the actor's declared box |
| `revealMode` | `word_mask_slide`, `char_stagger_spring`, `tracking_contract`, `baseline_rise`, `blur_sharpen`, `typewriter` | One reveal language per film; `tracking_contract` suits width animation, `word_mask_slide` suits weight steps |
| `revealStartSec`, `revealDurationSec`, `charsPerSec` | Start on the measured word; settle before the next clause | Keep `charsPerSec` steady within one `typewriter` beat |
| `edits[]` (`TextEditStep`) | `{ atSec, deleteCount, insert, charsPerSec }` | Place `atSec` on a real spoken correction or a deliberate visual substitution; never on a random frame |
| `motion[].keyframes[]` | `t`, `v`, `mode` (`ease`/`spring`/`hold`/`step`), `velIn`/`velOut`, `stiffness`/`damping` | Use `velIn`/`velOut` or a shared `spline` so a handoff carries velocity across actors |
| `safeZoneBottomPct` | `0.08..0.12` | Re-check at the widest and narrowest width states |
| `caption` weight | Fixed `500`–`600` | Do not animate caption axis values; reading must stay stable |

**Overuse signs:** weight pumping on every syllable; width squeezing so far that letters collide; optical size left at its default while the headline shrinks; axis easing still running during a silent hold; a shimmering edge on small text; two actors with a visible baseline jump at the weight step.

---

## 8. Two Versions That Stay on Brief

| Element | Version 1 — Quiet emphasis | Version 2 — Visible force |
|---|---|---|
| Variable family | Humanist or optical-size serif with a calm weight range | Wide-range grotesk (`Roboto Flex` / `Recursive`) with a pronounced weight and width span |
| Weight movement | Two levels, stepped on the main turn | Three levels, stepped on setup, turn, and resolve |
| Width movement | 0.98–1.02, barely noticed | 0.90–1.06, contraction on the turn and release after |
| Optical size | Matched to rendered size throughout | Matched to rendered size throughout |
| Reveal | `word_mask_slide` or `baseline_rise` | `char_stagger_spring` or `tracking_contract` |
| `edits[]` | One measured substitution when the voice corrects itself | Same substitution, faster `charsPerSec` and firmer caret |

**Shared invariants:** identical text, identical `movementTimings` keyframe times, identical axis meaning, identical quantization grid, identical safe zone, same licensed font blobs, same ending.

---

## 9. Voice, Beat, and Silence

Stage 6 is the source of truth: `movementTimings` gives both the word boundaries and the pauses. A weight step lands on the stressed word, a width contraction follows the voice's release, and an `edits[]` substitution lands where the speaker actually says the replacement. No axis keyframe is placed at a round number chosen by eye.

Stage 7 builds voice-considering axis motion: every moving axis has stopped before the next clause begins, and a handoff between weight actors carries velocity (`velOut` on the first, `velIn` on the second) so the eye sees one line gaining force rather than two separate titles.

Stage 8 locks the final master clock. Once locked, shifting an axis keyframe means editing the program against the frozen timing reference, never nudging the voice. If a later revision re-renders the voice, every axis keyframe and every `edits[].atSec` must be recomputed from the new `movementTimings` before approval.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Animating axis values from `Date.now()` or `Math.random()` | Frames differ between preview, export, and replay | Derive every value from the global clock and `movementTimings` inside the `.mvn` |
| Sub-unit axis values every frame | Glyph rasterization changes constantly and edges shimmer | Quantize `wght` to steps of 5, `wdth` to whole percent, `opsz` to whole pixels |
| Requesting weight or width beyond the font's declared range | The axis clamps and the motion stalls silently | Read axis min/max from the catalog record before writing keyframes |
| Inventing undeclared axis keys in actor JSON | The renderer ignores them, so the film silently loses the design | Use declared `fontWeight`, `fontSize`, `motion[]` `scaleX`/`scale`, and `edits[]` |
| Weight step with a shifted baseline | The line visibly hops on the beat | Give consecutive actors the same `x`, `y`, `w`, `h`, `align`, and `lineHeight` |
| Optical size ignored when a headline shrinks | Small hairlines turn blurry at delivery resolution | Match optical size to rendered pixel size on every size keyframe |
| Axis animation on captions | Reading becomes tiring and the safe zone can shift | Hold captions at one static `fontWeight` and `fontSize` |
| Variable file pinned without its static fallback | A subset or platform failure drops to an unrelated system face | Pin both blobs and verify both SHA-256 hashes in `inspect_locker` |

---

## 11. Audit Gates and Final Check Before Handoff

**10 motion/continuity gates — variable fonts' part:**
- Frame-0 hero presence: the pinned variable face is active on frame one, with no fallback flash.
- Persistent cross-beat actors: keep one typographic thread alive across weight steps where the same line continues.
- Velocity/morph match links: matched `velOut`/`velIn` across weight-step actors carries motion cleanly.
- Multi-plane depth: type holds a foreground `zDepth` over real plate motion.
- Living camera and zero dead holds: axis motion stops when the voice stops; no idle pumping.
- Kinetic typography choreography: every axis change is tied to a word or turn in `movementTimings`.
- Motion primitive diversity: variable type works alongside media, vectors, and callouts.
- OkLab color and optical post-FX: text color comes from the locked palette and survives the global LUT.
- Procedural score and audio sync: axis keyframes and `edits[]` share the master clock with the mix.
- Closing resolution hold: final axis state settles and stays fixed.

**6 media/audio/licensing gates — variable fonts' part:**
- `asset-manifest-pinned`: variable face and static fallback both resolve to 64-hex SHA-256 hashes.
- `license-attribution-complete`: OFL-1.1 / Apache-2.0 ID, author, and attribution text carried to `credits.json` and `credits.md`.
- `media-resolution-floor`: not applicable to fonts; decorative plates still meet their floors.
- `video-fps-duration-fit`: every `edits[].atSec` and `motion[]` keyframe time stays inside the mastered voice extent.
- `audio-lufs-headroom`: axis motion does not alter the mastered WAV or true-peak headroom.
- `zero-network-at-render`: both font `localUri` values are local file URIs; zero remote requests.

**Final check before handoff:**
- [ ] Every report exists at its exact path and has `Status: Approved`; pending reports never move downstream.
- [ ] Every `.md.json` sidecar matches its `.md` report exactly.
- [ ] Axis values are quantized, within declared font ranges, and reproducible from the `.mvn` clock.
- [ ] Both versions keep the same words, timing grid, meaning, and ending.
- [ ] Preview and export produce identical glyph shapes and `edits[]` states at the same frame.
- [ ] No runtime, length, word-count, or scene-count targets appear anywhere.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

Plain-language notes map to small, exact edits through `plan_modification` → `apply_modification`:

| User note (plain words) | `plan_modification` target | `apply_modification` result |
|---|---|---|
| "The big word should hit harder" | Stage 7 weight step on the payoff actor | Raise resolved `fontWeight` within the pinned axis range and re-check contrast and baseline |
| "The letters shimmer when they shrink" | Stage 7 quantization and optical-size pairing | Quantize axis values, pair `scale` with optical size, remove any `boil` on type |
| "That typed correction is too early" | Stage 8 `edits[].atSec` against locked `movementTimings` | Move the `TextEditStep` to the measured spoken substitution |
| "Keep the caption still" | Stage 7 caption actor | Remove axis or `motion[]` animation from the caption and hold one static weight |

After `apply_modification`, rewrite the affected report and its matching `.md.json`, set `Status: Pending review`, get approval, then mark `Status: Approved`. `list_revisions({ project, sessionId })` keeps prior snapshots; `rollback_modification({ project, revisionId })` restores the earlier creative state if a change hurts the film.

A note like "make it sharper" or "1080p" is a re-render of the **same locked `.mvn` package with the same checksum**, never a new program. Font blobs, axis keyframes, and `edits[]` stay bit-for-bit identical; only output resolution changes.
