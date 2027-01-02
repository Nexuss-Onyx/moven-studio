# Skill 08 — Logos, icons & vectors — Complete End-to-End Motion Film Guide

> **Subcategory:** Logos, icons & vectors
> **Source category:** Visuals
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/`
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`

---

## 1. In Plain Words

Logos, icons, and vectors are drawings made from paths instead of pixels. A path is a set of points and curves that a computer can redraw at any size without blur. That makes a brand mark sharp at any zoom and lets you animate the drawing itself: trace a line, bend one shape into another, or grow an icon out of a single stroke.

Safe ingest is the unglamorous half of the craft. An SVG file can carry scripts and outside links, so every file pinned into `AssetLocker` is cleaned first and reduced to canonical geometry that the renderer can animate deterministically.

**What the viewer should feel:** clarity and precision. A mark draws itself with purpose, one shape becomes the next without a cut, and every label points at the exact thing it names.

**The one rule that governs it:** every vector enters through safe ingest, becomes canonical `svgPaths[]`, and is animated from that geometry — never from raw untrusted markup or a rasterized screenshot.

---

## 2. Rules That Never Change

1. **You decide everything.** Choose the mark, the icon set, the stroke weight, the morph pairs, the reveal order, and the label style yourself. Give a short reason in the report. Never ask the user to supply a preference menu.
2. **The idea sets the extent.** Stop when the point has landed. Never write a target runtime, scene count, word count, or quota in notes, reports, examples, or tool payloads.
3. **Two finished films by default** from one brief. Same message, same facts, same ending; different making. Use 1, 3, or 4 only when the user explicitly asks.
4. **Normal delivery is already chosen silently:** 480p / 30 fps / `normal` / 16:9. Higher quality is a later re-render of the same locked `.mvn` package with the same checksum.
5. **Assets are author-owned.** Choose every source, license, and vector treatment; give a short reason in the report.
6. **Slot-first authoring.** Declare every mark and icon in `assets[]` with an abstract `id`, `kind: 'svg'`, semantic `query`, `constraints`, and `license`. Reference it only through `assetSlot`. No remote URLs, keys, or local paths inside an `MV2` document or actor payload.
7. **Determinism.** Same time + same `.mvn` → identical frame and audio. No `Math.random()`, no wall clock, no network at render time.
8. **Voice is the clock.** Stage 6 renders voice and records `movementTimings`; Stage 7 is voice-considering; Stage 8 owns the final master-clock lock.
9. **Visible approved reports.** Every stage writes under `<session-id>/REPORT/`, begins `Status: Pending review`, becomes `Status: Approved` only after approval, and never passes a pending report downstream. Every `.md.json` sidecar says exactly the same things as its `.md` file.
10. **Plain wording** in reports and in the film; explain a technical term in the same sentence if needed.

Subcategory hard rules:

11. **Clean ingest is mandatory.** Every pinned SVG passes through pure-TypeScript `svgIngest.ts` before it reaches a slot. Never bypass it with a raw file URI or an inline `<svg>` string inside an actor payload.
12. **Respect the brand mark.** Keep the user's real mark proportionally accurate, with its clear space intact. If the brief supplies no mark, design a simple geometric one yourself and say why in the report.
13. **One stroke language per family.** Icons used together share stroke width, corner treatment, and optical size. Mixing a thin outline icon with a heavy solid one makes the film look assembled from scraps.
14. **Morph only between clean, single-focus shapes.** `morphStates` works best when start and end paths have similar visual mass and one clear silhouette. Never morph a logo into a detailed illustration.
15. **Callouts are tracked, never pasted.** Use `callout` with `trackMediaActorId` so the leader line stays attached through zoom and parallax.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

**Leads** when the brief is a brand launch, an identity reveal, an icon vocabulary, a symbol changing meaning, or a diagram built from pictograms. The path itself is the hero, and its reveal is the story beat.

**Supports** when the main subject is a product, service, or app: a brand mark settles in the corner, icons label features next to a `media` plate, and a `callout` points from a pictogram to a real detail in a photo or screen.

**Stays out** when the brief is pure live action with no branding, a photographic essay, or a data story with no symbol system. Do not drop a logo into a frame just to sign it.

**Decision test from the brief:** if the viewer must recognize a mark, compare icons, or watch one shape become another, this subcategory leads or supports. If no symbol appears in the message, keep `kind: 'svg'` out of `assets[]`.

**In the two variants:**
- **Version 1 — Close and human.** A drawn-on brand mark reveal with `trimStart`/`trimEnd`, a gentle settle, one `callout` to the key detail, quiet `click` and `chime` accents, soft `knockout` breathing room.
- **Version 2 — Wider and bolder.** `morphStates` from a simple geometric primitive through the brand mark to an icon, staggered icon grids, sharper easing, and a `callout` tracked across a moving `media` actor.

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

**1. Analyze Request.** Read the raw brief and attachments. Note whether a real brand mark was supplied, whether it must stay exact, and whether icons carry meaning or only decoration. Restate plainly ("You want this…"). Call `question` only for a genuine blocker: empty brief, unreadable attachment, missing required mark, contradiction, or rewrite confirmation. Write `STAGE-1-Analyze-Request.md` and wait for approval.

**2. Decide Methods & Config.** Lock one Method and one Purpose skill. Decide the mark's role, the stroke language, and the two making directions. Set 480p / 30 fps / `normal` / 16:9 silently. Write `STAGE-2-Decide-Methods-and-Config.md` + `.md.json` with reasons; approve.

**3. Research & Information Gathering.** Check the brand's real name, spelling, mark proportions, color values, and any trademark or usage rule before drawing or sourcing a mark. Verify icon meanings in the domain (an arrow for "send" is not an arrow for "export"). Write `STAGE-3-Research-and-Information-Gathering.md`; approve.

**4. End-to-End Plan.** Storyboard the vector beats: which mark draws on, which shapes morph, which icon family supports which spoken idea, and where a `callout` ties a symbol to a real subject. Record clear space and stroke weight for the whole family. Write `Design.md`, `Plan.md`, `Todo.md`, and `Plan.json` inside `STAGE-4-End-to-End-Plan/`; approve the bundle.

**5. End-to-End Scripting (Voice & Clips).** Pair each spoken phrase with one vector action: the stroke reaches its end as the name is spoken, the morph completes as the idea changes, the callout lands on the detail being named. Do not put a slogan before the mark has earned its reveal. Write `voice.md`, `Clips.md`, and `Script.json` inside `STAGE-5-Continuous-Script/`; approve.

**6. Voice & Mastering.** Render voice and record `movementTimings` in `STAGE-6-Voice-and-Mastering.md.json` (`voiceProduction` + `movementTimings`). These timings drive `trimEnd`, `morphStates` key times, and icon reveal order. Write the `.md` and matching `.md.json`; approve.

**7. Clips & Motion.** Declare every symbol in `MV2.assets[]` with `kind: 'svg'`, semantic `query`, `constraints`, and `license`. Author `media` actors with `mediaKind: 'svg'`, `morphStates` for shape transformation, and `motion` tracks for `trimStart`, `trimEnd`, and `trimOffset` for drawn-on reveals. Add `callout` actors with `trackMediaActorId` and `trackFocalPoint` for leader lines. Write `STAGE-7-Clips-and-Motion.md` + `.md.json` (`clipDirection` + `timingReference`); approve.

**8. Integrate & Sync.** Call `search_assets`, `pin_asset`, and `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`. Confirm `svgIngest.ts` produced clean `svgPaths[]`, normalized `viewBox`, and zero stripped executable tags; confirm 64-hex SHA-256 blobs and offline `localUri`. Write `credits.json` + `credits.md`. Write `STAGE-8-Integrate-and-Sync.md` + `.md.json` (`integration` + `programs`); approve.

**9. Review & Ingestion.** Inspect the mark at its smallest display size, check clear space, check every morph midpoint for ugly crossings or collapsed shapes, and verify every `callout` line stays on target during motion. Fix only real failures. Write `STAGE-9-Review-and-Ingestion.md` + `.md.json` (`summary` + `findings`); approve.

**10. Production Prep.** Render both versions from the locked `.mvn` at 480p / 30 fps / `normal` / 16:9. Check frame one, the final lockup hold, edge sharpness at zoom, and exact replay parity. Write `STAGE-10-Production-Prep.md` + `.md.json` (`production` + `deliverables`); approve.

**11. Present & Feedback.** Show both versions with short plain labels. Offer two actions only: pick one or give a note about a mark, icon, or label. Write `STAGE-11-Present-and-Feedback.md` + `.md.json` (`presentation` + `feedbackTranslation`); approve.

---

## 5. Asset Sourcing and Deterministic Generation Guide

**Catalog references (not runtime tools):** `tool-dicebear-shapes` for geometric symbol primitives, `tool-iconify-api` and `tool-simple-icons` for consistent icon families, `tool-undraw` for vector scenes when a diagram needs more than a pictogram. A user-supplied brand mark is pinned as an allowlisted local asset through `pin_asset`; never paste its markup into `MV2`.

**What `svgIngest.ts` guarantees before a slot is resolved:**
- Strips `<script>`, unsafe `<style>` (`@import`, external `url(...)`, `expression`), `<foreignObject>`, `<iframe>`, `<object>`, `<embed>`, all `on*` event attributes, `javascript:`/`vbscript:`/`data:` URIs, and external `href` / `xlink:href` (local `#fragment` references stay).
- Rejects oversized input above the byte ceiling (default 512 KB).
- Normalizes `viewBox` and converts `<path>`, `<rect>`, `<circle>`, `<ellipse>`, `<line>`, `<polyline>`, and `<polygon>` into centered canonical `d` strings stored as `svgPaths[]` with `bounds` and `warnings`.
- Those canonical `svgPaths[]` feed `flubber` for `morphStates` interpolation and `svg-path-properties` for `trimStart`/`trimEnd` sampling. Preview and export read the same canonical array.

**Search workflow:**
```
search_assets({
  "query": "minimal outline icon set shipping logistics consistent stroke",
  "category": "Logos, icons & vectors",
  "kind": "svg",
  "limit": 12,
  "commercialSafeOnly": true
})
```

**Pin and resolve:**
```
pin_asset({
  "kind": "svg",
  "slotId": "brand_mark",
  "provider": "tool-dicebear-shapes",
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
  "mv2": "<declared MV2 with all svg slots>",
  "offlineOnly": true,
  "commercialSafeOnly": true,
  "useFileUris": true
})
```
Confirm with `inspect_locker({ kind: 'svg' })` that every slot is pinned by 64-hex SHA-256, has an offline `localUri`, and reports zero dangerous tags stripped from a trusted brand asset. If `strippedCount` is nonzero on a supposed brand original, inspect the source before using it.

**Constraints that matter for vectors:**
- `commercialSafeOnly: true` keeps trademark-restricted or Non-Commercial icon packs out.
- `moodHex` keeps the icon color near the film's OkLab palette.
- `minWidth` / `minHeight` are less critical for SVG than for raster, but declare them when a mark sits beside a raster plate so the layout has a predictable box.
- Do not set `requireAlpha` on an SVG; canonical paths already carry their own transparency.
- Pair stroke reveals with `audio_sfx` `click`, `pop`, `chime`, `impact`, or `whoosh` generator IDs, and keep `audio.loudnessTargetLufs` at the chosen delivery target.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example A — Brand mark reveal through a drawn stroke

**(a) Raw one-line user message:** `Launch our new architectural practice with a clean reveal of our mark and a calm line about designing for daylight.`

**(b) `assets[]` slot declaration:**
```json
{
  "assets": [
    {
      "id": "brand_mark",
      "kind": "svg",
      "query": "geometric arch and sun line mark architectural studio",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true, "moodHex": "#202A32" },
      "license": { "id": "CC0", "author": "author-designed mark", "attributionRequired": false, "attributionText": "" }
    },
    {
      "id": "daylight_icon",
      "kind": "svg",
      "query": "minimal outline sunlight through window icon",
      "source": "unresolved",
      "required": false,
      "constraints": { "commercialSafeOnly": true, "moodHex": "#D9A15B" },
      "license": { "id": "CC0", "author": "catalog creator", "attributionRequired": false, "attributionText": "" }
    },
    {
      "id": "voice_master",
      "kind": "audio_voice",
      "query": "approved mastered voiceover from stage 6",
      "source": "local",
      "required": true,
      "constraints": { "commercialSafeOnly": true }
    },
    {
      "id": "sfx_chime",
      "kind": "audio_sfx",
      "query": "soft chime at completed brand mark",
      "source": "procedural",
      "constraints": { "commercialSafeOnly": true }
    }
  ]
}
```

**(c) `MV2` actor and stem JSON:**
```json
{
  "audio": {
    "bpm": 84,
    "t0": 0,
    "masterGainDb": -1.5,
    "fadeOutSec": 0.8,
    "seed": 6110,
    "loudnessTargetLufs": -14,
    "stems": [
      { "id": "voice", "role": "voice", "assetSlot": "voice_master", "startSec": 0.6, "gainDb": 0, "pan": 0 },
      { "id": "chime_hit", "role": "sfx", "assetSlot": "sfx_chime", "startSec": 2.9, "gainDb": -14, "pan": 0.1 }
    ]
  },
  "actors": [
    {
      "id": "arch_mark_reveal",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 8.5,
      "zDepth": 40,
      "x": 760,
      "y": 380,
      "w": 400,
      "h": 400,
      "motion": [
        {
          "property": "trimEnd",
          "keyframes": [
            { "t": 0.2, "v": 0, "easing": "easeInOut" },
            { "t": 2.8, "v": 1, "easing": "easeOut" }
          ]
        },
        {
          "property": "scale",
          "keyframes": [
            { "t": 0.2, "v": 0.96 },
            { "t": 3.0, "v": 1, "easing": "sleekOut" }
          ]
        }
      ],
      "payload": {
        "kind": "media",
        "assetSlot": "brand_mark",
        "mediaKind": "svg",
        "fit": "contain"
      }
    },
    {
      "id": "mark_callout",
      "kind": "callout",
      "enterSec": 3.1,
      "exitSec": 7.4,
      "payload": { "trackMediaActorId": "arch_mark_reveal", "trackFocalPoint": { "x": 0.62, "y": 0.35 } }
    }
  ]
}
```

**(d) Tool calls:**
```
search_assets({ "query": "minimal outline sunlight window icon", "category": "Logos, icons & vectors", "kind": "svg", "limit": 8, "commercialSafeOnly": true })
pin_asset({ "kind": "svg", "slotId": "brand_mark", "provider": "tool-dicebear-shapes", "pinned": true, "license": { "id": "CC0", "attributionRequired": false, "attributionText": "" } })
pin_asset({ "kind": "sfx", "generator": { "type": "sfx", "id": "chime" }, "slotId": "sfx_chime", "pinned": true })
resolve_asset_slots({ "mv2": "<MV2 with brand slots>", "offlineOnly": true, "commercialSafeOnly": true })
```

**(e) Weak vs considered.** Weak: fading in a rasterized logo PNG with a glow, then dropping text beside it. Considered: canonical `svgPaths[]` traced with `trimEnd` timed to the spoken name, a restrained `scale` settle, a `chime` only when the stroke completes, and a `callout` locked to the mark's focal point.

### Example B — Icon morph illustrating a change of state

**(a) Raw one-line user message:** `Explain how our platform turns scattered orders into one clean delivery route.`

**(b) `assets[]` slot declaration:**
```json
{
  "assets": [
    {
      "id": "scattered_orders",
      "kind": "svg",
      "query": "scattered package boxes outline icon",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true, "moodHex": "#3563E9" },
      "license": { "id": "Apache-2.0", "author": "Simple Icons catalog", "attributionRequired": true, "attributionText": "Icons from the Simple Icons catalog" }
    },
    {
      "id": "route_mark",
      "kind": "svg",
      "query": "single connected delivery route pin outline icon",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true, "moodHex": "#3563E9" },
      "license": { "id": "Apache-2.0", "author": "Simple Icons catalog", "attributionRequired": true, "attributionText": "Icons from the Simple Icons catalog" }
    }
  ]
}
```

**(c) `MV2` actor JSON:**
```json
{
  "actors": [
    {
      "id": "orders_to_route",
      "kind": "media",
      "enterSec": 0.4,
      "exitSec": 9.2,
      "zDepth": 30,
      "x": 620,
      "y": 300,
      "w": 420,
      "h": 420,
      "payload": {
        "kind": "media",
        "assetSlot": "scattered_orders",
        "mediaKind": "svg",
        "fit": "contain",
        "morphStates": [
          { "t": 0.4, "path": "M40 80 L160 80 L160 200 L40 200 Z", "easing": "easeInOut" },
          { "t": 4.6, "path": "M60 190 C90 60 150 60 180 190", "easing": "sleekInOut" }
        ]
      }
    },
    {
      "id": "route_callout",
      "kind": "callout",
      "enterSec": 4.8,
      "exitSec": 8.6,
      "payload": { "trackMediaActorId": "orders_to_route", "trackFocalPoint": { "x": 0.72, "y": 0.24 } }
    }
  ]
}
```

**(d) Tool calls:**
```
search_assets({ "query": "delivery route package icon outline", "category": "Logos, icons & vectors", "kind": "svg", "limit": 10, "commercialSafeOnly": true })
pin_asset({ "kind": "sfx", "generator": { "type": "sfx", "id": "pop", "seed": 9 }, "slotId": "sfx_pop", "pinned": true })
resolve_asset_slots({ "mv2": "<MV2 with icon slots>", "offlineOnly": true, "commercialSafeOnly": true, "useFileUris": true })
```

**(e) Weak vs considered.** Weak: cross-fading between two unrelated icons while a label changes, which hides the actual idea of consolidation. Considered: one canonical silhouette morph via `flubber` with a `sleekInOut` curve landing exactly on the voice's "one route", plus a `callout` that follows the destination point and attribution carried into `credits.md`.

### Example C — Geometric primitive becoming an emblem

**(a) Raw one-line user message:** `Make a bold identity sting for our solar cooperative built from simple shapes.`

**(b) `assets[]` slot declaration:**
```json
{
  "assets": [
    {
      "id": "coop_emblem",
      "kind": "svg",
      "query": "solar cooperative sun rays hexagon emblem",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true, "moodHex": "#E8A33D" },
      "license": { "id": "CC0", "author": "author-designed emblem", "attributionRequired": false, "attributionText": "" }
    },
    {
      "id": "solar_overlay",
      "kind": "overlay",
      "query": "soft radial glow warm",
      "source": "procedural",
      "constraints": { "commercialSafeOnly": true }
    }
  ]
}
```

**(c) `MV2` actor and post JSON:**
```json
{
  "post": { "opticalOverlay": { "assetSlot": "solar_overlay", "blendMode": "screen", "opacity": 0.18 } },
  "actors": [
    {
      "id": "emblem_morph",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 7.8,
      "zDepth": 50,
      "x": 720,
      "y": 300,
      "w": 480,
      "h": 480,
      "motion": [
        {
          "property": "rotationDeg",
          "keyframes": [
            { "t": 0, "v": -12 },
            { "t": 4.2, "v": 0, "easing": "easeOutExpo" }
          ]
        }
      ],
      "payload": {
        "kind": "media",
        "assetSlot": "coop_emblem",
        "mediaKind": "svg",
        "fit": "contain",
        "morphStates": [
          { "t": 0, "path": "M240 60 L420 160 L420 320 L240 420 L60 320 L60 160 Z", "easing": "easeInOut" },
          { "t": 3.8, "path": "M240 40 C330 40 440 150 440 240 C440 330 330 440 240 440 C150 440 40 330 40 240 C40 150 150 40 240 40 Z", "easing": "snappyPop" }
        ]
      }
    }
  ]
}
```

**(d) Tool calls:**
```
pin_asset({ "kind": "svg", "slotId": "coop_emblem", "provider": "tool-dicebear-shapes", "pinned": true, "license": { "id": "CC0", "attributionRequired": false, "attributionText": "" } })
pin_asset({ "kind": "overlay", "slotId": "solar_overlay", "generator": { "type": "overlay", "id": "radial-glow" }, "pinned": true })
resolve_asset_slots({ "mv2": "<MV2 with emblem slots>", "offlineOnly": true, "commercialSafeOnly": true })
```

**(e) Weak vs considered.** Weak: spinning a hexagon into place with a bright glow and a hard cut to the name. Considered: a clean hexagon-to-circle morph with a small `rotationDeg` settle, a restrained `radial-glow` at `opacity: 0.18`, and a held end state where the emblem reads clearly without optical noise.

---

## 7. Craft Parameters and Tuning Guide

- **Safe ingest outputs:** `sanitizedSvg`, `paths` (canonical `svgPaths[]`), `bounds`, `viewBox`, `strippedCount`, `warnings`. Always inspect `strippedCount` and `warnings` after pinning a user-supplied mark. A nonzero count on a trusted brand original means the source contains active content and must be cleaned before use.
- **`morphStates` (`{ t, path, easing? }`):** `flubber` interpolates between consecutive canonical paths at the given clock times. Keep start and end silhouettes close in mass and center; use named shortcuts (`circle`, `pill`, `rect`, `star`, `squircle`) or canonical `d` strings from `svgPaths[]`. Easing presets such as `easeInOut`, `sleekInOut`, `easeOutExpo`, and `snappyPop` change the feel of the morph without changing geometry.
- **`motion` tracks `trimStart`, `trimEnd`, `trimOffset`:** values `0..1` along the path length. `trimEnd: 0 → 1` draws the mark on; `trimStart: 0 → 1` erases from the tail; `trimOffset` moves a visible segment along the path like a traveling pulse. Put keyframe `t` values on `movementTimings` so the line finishes on the word that names the brand.
- **`morphProgress`:** use when a morph needs its own timing curve separate from the actor's other motion tracks.
- **`fit` (`contain` | `cover`):** `contain` for every logo and icon so clear space and stroke proportions stay intact; never `cover` on a mark inside a fixed box.
- **`callout` (`trackMediaActorId`, `trackFocalPoint`):** names the `media` actor and the normalized point to follow. Leader lines stay attached through zoom, rotation, and parallax; a static label placed by hand drifts off the detail.
- **`opacity`, `blendMode`, `scale`, `rotationDeg`, `zDepth`:** keep opacity near `1` on brand marks so colors stay true; use `screen` or `soft-light` only for optical glow layers, never for the mark itself. Give icons and callouts a `zDepth` above the plate they annotate.
- **`post.opticalOverlay` (`blendMode`, `opacity`):** `0.12..0.32` for a warm halo behind a reveal; higher washes out thin strokes.
- **`audio.stems[]`:** `click` for a stroke start, `pop` for a shape lock, `chime` for the completed brand mark, `whoosh` for a morph sweep. Keep `gainDb` modest and `duckUnderVoice: true` on beds.

**Overuse signs:** tracing every stroke on screen at once; morphing between unrelated complex silhouettes; thick strokes beside hairline icons; orbiting glows around the logo; a callout line for every icon instead of one for the key detail.

---

## 8. Two Versions That Stay on Brief

Both versions use the same resolved `svgPaths[]`, the same brand colors, the same `movementTimings`, the same words, the same facts, and the same ending. Only the making changes.

| Element | Version 1 — Close and human | Version 2 — Wider and bolder |
|---|---|---|
| Mark reveal | Single `trimEnd` draw-on with `easeInOut` | Primitive-to-mark `morphStates` with `sleekInOut` |
| Icon family | One icon near the spoken idea, held still | Staggered icon row tied to consecutive voice phrases |
| Callouts | One `callout` on the defining detail | Two `callout` leader lines with `trackFocalPoint` on separate details |
| Optical layer | Clean background, no overlay on the mark | `radial-glow` at `opacity: 0.18`, `screen` blend behind the emblem |
| Sound | Soft `click` at the stroke start, `chime` at completion | `whoosh` on the morph, `impact` on the lock |

**Shared invariants:** same slot IDs and SHA-256 hashes, same mark proportions and clear space, same attribution, same master clock, same final lockup.

---

## 9. Voice, Beat, and Silence

Stage 6 renders voice and writes `movementTimings` into `STAGE-6-Voice-and-Mastering.md.json`. Stage 7 maps vector gestures onto those timings: `trimEnd` reaches `1` as the brand name lands, a `morphStates` key time falls on the word that names the new state, and a `callout` enters just before the phrase that explains the pointed-to detail.

Stage 8 locks the final master clock. Vector motion has no natural inertia, so give each reveal anticipation, a weighted move, and a small settle — an `easeOut` or `sleekOut` on `scale`, `rotationDeg`, or `morphProgress` makes a path feel drawn by a hand rather than switched on. Connect beats with `matchLinks` from the mark's last silhouette to the first icon of the next beat.

**Silence is where the mark settles.** When the voice pauses after the name, hold the completed mark cleanly; do not start another icon trace during the breath. A quiet `chime` or a bed dip with `duckUnderVoice: true` gives that pause shape.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Pasting raw user SVG markup into an actor payload | Active tags and external links break determinism and safety | Pin the file through `pin_asset` and let `svgIngest.ts` produce canonical `svgPaths[]` |
| Ignoring `strippedCount` warnings on a trusted mark | Silent loss of gradients, clip paths, or brand detail | Inspect the ingest warnings, clean the source, and pin a verified canonical version |
| Morphing a detailed logo into a detailed illustration | `flubber` produces tangled midpoints and ugly crossings | Morph between close silhouettes with similar mass, or use `trimStart`/`trimEnd` instead |
| Scaling a logo with `fit: 'cover'` in a fixed box | Clear space disappears and the mark gets clipped | Use `fit: 'contain'` and give the mark a box with open margins |
| Mixing stroke weights across an icon family | The set looks assembled from unrelated sources | Re-sort from one catalog (`tool-iconify-api` or `tool-simple-icons`) and lock one stroke language |
| Hand-placing callout labels over a moving plate | Lines drift off the detail during zoom and parallax | Use `callout` with `trackMediaActorId` and `trackFocalPoint` |
| Tracing every icon on screen at the same time | The viewer sees decoration, not meaning | Reveal one symbol per spoken idea on `movementTimings` |
| Omitting attribution for an icon pack | Gate 12 fails and `credits.md` is incomplete | Store `attributionRequired` and `attributionText` on the SVG slot before `resolve_asset_slots` |

---

## 11. Audit Gates and Final Check Before Handoff

**10 motion/continuity gates (Stage 1 v2):** a readable vector hero at Frame 0 (1); marks or icons persisting across beats (2); `matchLinks` connecting the last silhouette of one beat to the first of the next (3); `zDepth` separation among background, mark, and callout planes (4); weighted motion without dead holds (5); kinetic text reveals (6); varied actor families (7); OkLab color with optical post-FX (8); beat-locked audio accents (9); and a clean closing lockup hold (10).

**6 media/audio/licensing gates (Stage 2):** every `required: true` SVG slot pinned with a 64-hex SHA-256 (11); complete license and attribution for icon packs (12); declared display boxes and resolution floors for any companion raster plate (13); video fit for any video companion (14); mastered stems at `loudnessTargetLufs` with true peak at or below `-1.0 dBTP` (15); and offline `localUri` with zero network at render time (16).

- [ ] Every SVG passed `svgIngest.ts`; no `<script>`, `on*` handler, `javascript:`/`data:` URI, or external `href` remains in any pinned blob.
- [ ] Every `morphStates` path and `trimStart`/`trimEnd` track draws from canonical `svgPaths[]`; preview and export interpolate the same geometry at the same clock time.
- [ ] Brand proportions, clear space, and stroke language match Stage 3 research across both versions.
- [ ] `credits.json` and `credits.md` list every used mark, icon, and pack with complete attribution.
- [ ] Every report sits at the exact path in §4, starts `Status: Pending review`, and is `Status: Approved` before handoff.
- [ ] Every `.md.json` sidecar says exactly the same things as its `.md` report.
- [ ] No runtime, length, word-count, scene-count, or quota target appears in any example or report.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

Turn a plain note about a mark or icon into an exact edit to the owning beat:

1. Pin the moment with `timestampSec` and `selectedVariantId` where the user pointed to a specific reveal.
2. Call `plan_modification({ feedback, feedbackId?, timestampSec?, selectedVariantId?, project })`. "The logo draws on too fast" becomes a `patch` to the `trimEnd` track keyframes on that actor; "the morph looks messy in the middle" becomes a `patch` to `morphStates` paths or easing; "the label is pointing at the wrong part" becomes a `patch` to `callout.trackFocalPoint`; "use the other icon set" becomes a `patch` to the slot's `query` and `assetSlot` followed by `resolve_asset_slots`.
3. Call `apply_modification({ project, plan, feedback?, feedbackId? })`, re-resolve if slots changed, and re-check safe ingest plus Gates 11–16.
4. Update the owning report and its `.md.json` with `Status: Pending review`, list the exact changed fields, and wait for approval before setting `Status: Approved`. Record the snapshot with `list_revisions({ project?, sessionId? })`.
5. If the edit hurts another beat, call `rollback_modification({ project, revisionId })` to restore the prior creative snapshot and append a reversible rollback revision.

**Quality note ("make it sharper", "render at 1080p"):** re-render the same locked `.mvn` checksum at the higher profile. Vector paths are already resolution independent; no re-ingest, no re-sourcing, no timing change. Only pixel resolution changes.

*Part of `Instruction/Skills/Group-18/`. Keep wording clear, common, and direct.*
