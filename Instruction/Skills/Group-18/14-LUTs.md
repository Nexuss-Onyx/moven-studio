# Skill 14 — LUTs — Complete End-to-End Motion Film Guide

> **Subcategory:** LUTs
> **Source category:** Typography and color
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/`
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`.

---

## 1. In Plain Words

A LUT (look-up table) is a small `.cube` file that maps every possible input color to a chosen output color. Think of it as a precise recipe for a film look: shadows lean a certain way, skin keeps a certain warmth, highlights roll off at a certain point. The same RGB input always produces the same RGB output, so the look holds from frame to frame and from preview to export.

The viewer should feel that unrelated B-roll plates belong to one world, and that the world has a deliberate mood — never that a filter was dropped over the whole picture.

**The one rule that governs it:** normalize each plate first, then apply one unifying look; never use a strong LUT to hide an exposure or white-balance mistake.

---

## 2. Rules That Never Change

1. The director owns the look, the per-clip corrections, the strength values, and the bypass points. The user gives words and optional attachments only. Give a short reason for each LUT in the report.
2. No runtime, length, word-count, scene-count, or quota targets anywhere. Judge a look by whether the plates agree and the subject reads clearly.
3. Composer only: optional attachments + freeform text + Send. Ask `question` only for a genuine blocker (empty brief, unreadable attachment, missing required asset, contradiction, rewrite confirmation). Never ask the user to pick a LUT, look, or delivery setting.
4. Normal delivery is already chosen silently: 480p / 30 fps / `normal` / 16:9. Higher quality is a later re-render of the same locked `.mvn` package with the same checksum.
5. Two finished films from one brief by default (1–4 only when explicitly asked). Same message, same facts, same ending; different making.
6. Assets are author-owned. Choose built-in deterministic LUTs or author a custom `.cube`, pin it, and explain it in the report.
7. Slot-first authoring. Declare every LUT in `assets[]` with `kind: 'lut'`, abstract `id`, semantic `query`, `constraints`, `license`, and `required`. Reference it only through `post.lutAssetSlot` or `edit.lutAssetSlot`. Never put remote URLs, API keys, or local paths in an `MV2` document or actor payload.
8. Determinism. Same time + same `.mvn` → identical RGB on every frame. Trilinear lookup is fixed math over a pinned `.cube` table hashed by SHA-256 in `AssetLocker`; no `Math.random()`, no wall clock, no network at render time.
9. Voice is the clock. Stage 6 records `movementTimings`; Stage 7 builds voice-considering grading changes; Stage 8 locks the master clock.
10. Visible approved reports. Every stage writes to `<session-id>/REPORT/`, starts `Status: Pending review`, flips to `Status: Approved` only after approval, and never passes a pending report downstream. `.md.json` sidecars say exactly what the `.md` says.

**LUT-specific hard rules:**

- **Use real catalog IDs or a valid `.cube`.** A `.cube` file must declare `LUT_3D_SIZE` of 17, 33, or 65 and contain exactly `size³ × 3` RGB floats in Adobe order (red fastest, green middle, blue slowest), with `DOMAIN_MIN`/`DOMAIN_MAX` where needed.
- **One global look, at most one per-clip look.** Never stack a strong per-clip LUT on top of a strong global LUT; the two transform skin and highlights twice.
- **`lutStrength: 0` is a deliberate bypass, not a forgotten setting.** At zero the renderer skips pixel readback completely, so pure vector and typography scenes stay fast and their exact palette colors are untouched. Use it for title-only programs or whenever the locked palette must be exact.
- **Grade in the right order:** per-clip `chromaKey` → `edit.grade` → `edit.lutAssetSlot`/`edit.lutStrength` → composite world and type → `post.opticalOverlay` → `post.lutAssetSlot`/`post.lutStrength` → `post.vignette` → `post.grainAmount`.
- **Check text and skin after the global pass.** A global LUT affects captions, headlines, and vector accents too. Verify the 4.5:1 contrast floor on the final graded frame, not before grading.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

| Brief signal | Role | What to do |
|---|---|---|
| Mixed B-roll from phones, cameras, and archives; a film defined by a film stock or time of day; a brand look that must stay identical across sources | **Leads** | Build the plate-matching plan and the global look first, then lock both versions around it |
| Clean studio or screen recordings with a few stock inserts | **Supports** | Use gentle `edit.grade` on the inserts and one light global LUT, or bypass if the palette already matches |
| Pure vector, type-only, or diagram films with no raster plates | **Stays out** | Set `post.lutStrength: 0` or omit the LUT slot; do not tint vector color with a lookup table |

**In the two variants:** both versions use the same color target for the plates and the same ending. Version 1 uses a lower `post.lutStrength` and a neutral or softly warm global LUT so the real light leads. Version 2 uses a more characterful global LUT and a firmer strength, with per-clip corrections adjusted so skin and text still pass. Never give the two versions unrelated film stocks; that changes the brief.

---

## 4. The Film From Start to Finish (All 11 Stages)

Read every exact approved upstream path with `read_report` (`READ`) before work begins. `<session-id>` comes from the runtime; never invent it.

**1. Analyze Request.** Read the brief and attachments for time of day, location, supplied footage, and any visual reference. In the visible "You want this…" line, name the world the color should belong to. Ask `question` only if a reference image or attached plate is unreadable or contradictory.
- Report: `<session-id>/REPORT/STAGE-1-Analyze-Request.md` — `Status: Pending review`, then `Approved` after approval.

**2. Decide Methods & Config.** Lock Method and Purpose. Choose the look family and write one reason (for example: "a soft print look to unify phone footage with the interview camera without turning skin orange"). Name the two making directions for grading.
- Report: `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` + `.md.json` — approval gate before Stage 3.

**3. Research & Information Gathering.** Verify what the real subject looks like in honest light — a product's true paint, a uniform, a landscape, skin tones. If the brief names a film stock or a known look, check its actual character rather than guessing from the name.
- Report: `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md` — append the ledger with `append_report`; approval gate before Stage 4.

**4. End-to-End Plan.** Write the grading blueprint in `Design.md`: plate groups by white balance and exposure, the `edit.grade` correction plan for each group, the chosen per-clip LUT IDs, the single global LUT ID, the intended `lutStrength` range, and the explicit `lutStrength: 0` bypass points. Bind no slot yet.
- Report bundle: `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` (`Design.md`, `Plan.md`, `Todo.md`) + `Plan.json` — approval gate before Stage 5.

**5. Continuous Script (Voice & Clips).** Write the spoken prose first. In `Clips.md`, mark where a change of place, time of day, or memory calls for a different plate treatment; never mark a look change on a random beat.
- Report bundle: `<session-id>/REPORT/STAGE-5-Continuous-Script/` (`voice.md`, `Clips.md`) + `Script.json` — approval gate before Stage 6.

**6. Voice & Mastering.** Render the voice and record `movementTimings` in `STAGE-6-Voice-and-Mastering.md.json`. Use the word and pause boundaries as candidate points for any planned look transition between plate groups.
- Report: `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` + `.md.json` (`voiceProduction` + `movementTimings`) — approval gate before Stage 7.

**7. Clips & Motion.** Declare each LUT in `MV2.assets[]`. Set `edit.lutAssetSlot`, `edit.lutStrength`, and `edit.grade` on `media` and `media_grid.cells[]` actors to bring disparate plates to one target. Set `post.lutAssetSlot` and `post.lutStrength` once for the global pass. For any title-only program that must keep exact vector colors, set `post.lutStrength: 0` and leave the slot unused.
- Report: `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` + `.md.json` (`clipDirection` + `timingReference`) — approval gate before Stage 8.

**8. Integrate & Sync.** Call `search_assets`, pin each LUT with `pin_asset({ kind: 'lut', generator: { type: 'lut', id, ... }, slotId, pinned: true, license })`, then `resolve_asset_slots({ mv2, offlineOnly: true, includeLive: false, commercialSafeOnly: true, useFileUris: true })`. Verify SHA-256 hashes and `.cube` grid size; write `credits.json` and `credits.md`. Lock the master clock and freeze the `.mvn` checksum.
- Report: `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` + `.md.json` (`integration` + `programs`) — approval gate before Stage 9.

**9. Review & Ingestion.** Check all 16 audit gates. Compare adjacent plates at their cut points for jumps in white balance, exposure, and saturation. Check skin tones and caption contrast on the final graded frames. Fix only failed plates or broken references.
- Report: `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` + `.md.json` (`summary` + `findings`) — approval gate before Stage 10.

**10. Production Prep.** Render both versions at 480p / 30 fps / `normal` / 16:9 from the locked `.mvn`. Verify the `lutStrength: 0` bypass on vector scenes, identical trilinear results between preview and export, and no clipped highlights.
- Report: `<session-id>/REPORT/STAGE-10-Production-Prep.md` + `.md.json` (`production` + `deliverables`) — approval gate before Stage 11.

**11. Present & Feedback.** Show both finished films with plain labels, no LUT dropdown and no strength slider. Offer only: pick one, or give a plain-language note about the look. Route notes through `plan_modification`.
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

**Built-in deterministic generators.** Use `pin_asset` with `generator: { type: 'lut', id: '<preset-id>' }`. These produce `.cube` files offline with zero network at render time. Catalog tool references for authoring or inspecting custom looks: `tool-gmic-luts`, `tool-rawtherapee-film`.

```text
pin_asset({
  "kind": "lut",
  "generator": { "type": "lut", "id": "warm-editorial-daylight" },
  "slotId": "lut-global",
  "pinned": true,
  "license": { "id": "CC0-1.0", "attributionRequired": false, "attributionText": "Built-in deterministic .cube LUT, CC0" }
})
```

**Real built-in LUT IDs and where they earn their place:**

| Family | Preset IDs | Best use |
|---|---|---|
| Cinema and print | `teal-orange-cinema`, `kodak-2383-print`, `fuji-eterna-soft`, `portra-pastel-skin` | Narrative and documentary footage that wants a print or cinema response; `portra-pastel-skin` when faces must stay gentle |
| Monochrome and archival | `monochrome-tri-x`, `noir-high-contrast`, `sepia-archival`, `cross-process-vintage` | Photo essays, memory beats, archive plates; keep monochrome on the plate, not the whole film, unless the brief asks for it |
| Product and clean commercial | `bleach-bypass-product`, `commercial-punch`, `nordic-clean-saas`, `cobalt-graphite-dark` | Product launches and software films where whites stay clean and edges stay crisp |
| Editorial and natural light | `warm-editorial-daylight`, `golden-hour-glow`, `daylight-warm-fix`, `tungsten-clean` | Mixed daylight and indoor footage; `tungsten-clean` cools warm lamps back toward neutral |
| Mood and place | `twilight-cobalt`, `moody-emerald-slate`, `desert-terracotta`, `muted-sage-editorial` | Location-led stories where the hour or landscape sets the look |
| Corrective and special | `log-to-rec709-balanced`, `broadcast-safe-neutral`, `matte-fade-studio`, `cyanotype-blueprint` | Log footage normalization, neutral grading baseline, lifted matte blacks, blue-print treatment |

**Custom `.cube` generation rules:** a generated table must declare `TITLE`, `LUT_3D_SIZE` (17, 33, or 65), optional `DOMAIN_MIN 0 0 0` / `DOMAIN_MAX 1 1 1`, then `size³` lines of three floats in `0..1`, ordered with red changing fastest, then green, then blue. Verify the float count before pinning; a short or misordered table shifts every color. Keep the transform smooth and bounded so trilinear interpolation between grid corners does not create hue steps.

**Checks before binding:**
- **License and attribution:** built-in LUTs are deterministic CC0; a custom `.cube` from an external source needs a clear commercial-safe license and author, recorded in `credits.json` and `credits.md`.
- **Offline parity:** `resolve_asset_slots({ mv2, offlineOnly: true, includeLive: false, commercialSafeOnly: true, useFileUris: true })`, then `inspect_locker({ kind: 'lut' })`. Confirm each LUT entry has a local file URI or inline `.cube` text and a 64-hex SHA-256 hash.
- **Trilinear lookup, in plain words:** for any input RGB pixel, the renderer finds the eight grid corners around it in the 3D cube, blends them by how far the pixel sits between those corners, then blends the result with the original pixel by `lutStrength`. The table is cached by SHA-256, so the same hash always yields the same pixel.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example A — Family story from mixed phone and camera footage

**(a) Raw one-line user message:** "Tell the story of our grandmother's kitchen on Sunday — we have old phone clips, a camera interview, and a few photos from the same afternoon."

**(b) `assets[]` slot declarations:**

```json
[
  {
    "id": "lut-warm-global",
    "kind": "lut",
    "query": "deterministic warm editorial daylight cube look",
    "source": "procedural",
    "fallbackLabel": "Warm editorial global look",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "CC0-1.0", "attributionRequired": false, "attributionText": "Built-in deterministic .cube LUT, CC0" }
  },
  {
    "id": "lut-daylight-fix",
    "kind": "lut",
    "query": "deterministic daylight white balance corrective cube",
    "source": "procedural",
    "fallbackLabel": "Daylight corrective LUT",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "CC0-1.0", "attributionRequired": false, "attributionText": "Built-in deterministic .cube LUT, CC0" }
  },
  {
    "id": "lut-tungsten-fix",
    "kind": "lut",
    "query": "deterministic tungsten clean corrective cube",
    "source": "procedural",
    "fallbackLabel": "Tungsten corrective LUT",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "CC0-1.0", "attributionRequired": false, "attributionText": "Built-in deterministic .cube LUT, CC0" }
  }
]
```

**(c) `MV2` post and per-clip edits:**

```json
{
  "post": { "lutAssetSlot": "lut-warm-global", "lutStrength": 0.42 },
  "actors": [
    {
      "id": "clip-kitchen-phone",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 9,
      "zDepth": -1,
      "x": 960,
      "y": 540,
      "w": 1920,
      "h": 1080,
      "assetSlot": "plate-kitchen-phone",
      "mediaKind": "video",
      "fit": "cover",
      "edit": {
        "trimInSec": 1.2,
        "trimOutSec": 10.2,
        "grade": { "exposure": 0.15, "contrast": 1.05, "saturation": 0.95, "temperature": -0.14 },
        "lutAssetSlot": "lut-daylight-fix",
        "lutStrength": 0.55
      }
    },
    {
      "id": "clip-interview-lamp",
      "kind": "media",
      "enterSec": 9,
      "exitSec": 19,
      "zDepth": -1,
      "x": 960,
      "y": 540,
      "w": 1920,
      "h": 1080,
      "assetSlot": "plate-interview-lamp",
      "mediaKind": "video",
      "fit": "cover",
      "edit": {
        "focalPoint": { "x": 0.46, "y": 0.42 },
        "grade": { "exposure": -0.08, "contrast": 1.04, "saturation": 0.92, "temperature": -0.1 },
        "lutAssetSlot": "lut-tungsten-fix",
        "lutStrength": 0.5
      }
    }
  ]
}
```

**(d) Tool calls:** `pin_asset({ kind: 'lut', generator: { type: 'lut', id: 'warm-editorial-daylight' }, slotId: 'lut-warm-global', pinned: true, license: { id: 'CC0-1.0', attributionRequired: false } })`, `pin_asset({ kind: 'lut', generator: { type: 'lut', id: 'daylight-warm-fix' }, slotId: 'lut-daylight-fix', pinned: true })`, `pin_asset({ kind: 'lut', generator: { type: 'lut', id: 'tungsten-clean' }, slotId: 'lut-tungsten-fix', pinned: true })`, `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`, `inspect_locker({ kind: 'lut' })`.

**(e) Before / after.** Weak: one strong `teal-orange-cinema` at full strength over every clip, turning the kitchen green and grandma's face orange. Considered: correct each plate's light first with `edit.grade` plus a light corrective LUT, then unify with `warm-editorial-daylight` at 0.42 so the afternoon still feels like one room.

---

### Example B — Night delivery product ad with a vector title bypass

**(a) Raw one-line user message:** "Advertise our night-time package courier — rain, headlights, a clean product shot, and a sharp closing logo card."

**(b) `assets[]` slot declarations:**

```json
[
  {
    "id": "lut-global-night",
    "kind": "lut",
    "query": "deterministic teal orange cinema cube look",
    "source": "procedural",
    "fallbackLabel": "Night cinema global look",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "CC0-1.0", "attributionRequired": false, "attributionText": "Built-in deterministic .cube LUT, CC0" }
  },
  {
    "id": "lut-product-clip",
    "kind": "lut",
    "query": "deterministic bleach bypass product cube look",
    "source": "procedural",
    "fallbackLabel": "Product plate look",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "CC0-1.0", "attributionRequired": false, "attributionText": "Built-in deterministic .cube LUT, CC0" }
  }
]
```

**(c) `MV2` post and per-clip edits — plus the bypass program:**

```json
{
  "post": { "lutAssetSlot": "lut-global-night", "lutStrength": 0.48 },
  "actors": [
    {
      "id": "plate-rain-ride",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 11,
      "zDepth": -1,
      "x": 960,
      "y": 540,
      "w": 1920,
      "h": 1080,
      "assetSlot": "plate-rain-ride",
      "mediaKind": "video",
      "fit": "cover",
      "edit": {
        "focalPoint": { "x": 0.55, "y": 0.48 },
        "kenBurns": { "fromZoom": 1.02, "toZoom": 1.12, "fromX": 0.55, "fromY": 0.48, "toX": 0.52, "toY": 0.46 },
        "grade": { "exposure": 0.1, "contrast": 1.12, "saturation": 0.85, "temperature": -0.08 }
      }
    },
    {
      "id": "plate-product-hero",
      "kind": "media",
      "enterSec": 11,
      "exitSec": 18,
      "zDepth": 0,
      "x": 960,
      "y": 540,
      "w": 1280,
      "h": 720,
      "assetSlot": "plate-product-hero",
      "mediaKind": "image",
      "fit": "contain",
      "edit": {
        "grade": { "exposure": 0.05, "contrast": 1.06, "saturation": 0.9 },
        "lutAssetSlot": "lut-product-clip",
        "lutStrength": 0.45
      }
    }
  ]
}
```

The closing logo-card program keeps exact brand vector color by bypassing the lookup entirely:

```json
{ "post": { "lutStrength": 0 } }
```

**(d) Tool calls:** `pin_asset({ kind: 'lut', generator: { type: 'lut', id: 'teal-orange-cinema' }, slotId: 'lut-global-night', pinned: true })`, `pin_asset({ kind: 'lut', generator: { type: 'lut', id: 'bleach-bypass-product' }, slotId: 'lut-product-clip', pinned: true })`, `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`, `inspect_locker({ kind: 'lut' })`.

**(e) Before / after.** Weak: full-strength `teal-orange-cinema` over the brand logo card, shifting the exact brand blue and adding a pixel readback to a pure vector frame. Considered: the global look binds the rainy plates, `bleach-bypass-product` touches only the hero plate at 0.45, and `lutStrength: 0` bypasses the closing card so the logo is exact and fast.

---

### Example C — Archive documentary with modern interviews

**(a) Raw one-line user message:** "Make a documentary about the town's old film archive, mixing fifty-year-old reels with interviews shot last week."

**(b) `assets[]` slot declarations:**

```json
[
  {
    "id": "lut-archive",
    "kind": "lut",
    "query": "deterministic monochrome tri-x film cube look",
    "source": "procedural",
    "fallbackLabel": "Archive monochrome look",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "CC0-1.0", "attributionRequired": false, "attributionText": "Built-in deterministic .cube LUT, CC0" }
  },
  {
    "id": "lut-global-neutral",
    "kind": "lut",
    "query": "deterministic broadcast safe neutral cube look",
    "source": "procedural",
    "fallbackLabel": "Neutral global look",
    "required": true,
    "constraints": { "commercialSafeOnly": true },
    "license": { "id": "CC0-1.0", "attributionRequired": false, "attributionText": "Built-in deterministic .cube LUT, CC0" }
  }
]
```

**(c) `MV2` post and per-clip edits:**

```json
{
  "post": { "lutAssetSlot": "lut-global-neutral", "lutStrength": 0.3 },
  "actors": [
    {
      "id": "reel-clip",
      "kind": "media",
      "enterSec": 2,
      "exitSec": 10,
      "zDepth": -1,
      "x": 960,
      "y": 540,
      "w": 1600,
      "h": 900,
      "assetSlot": "plate-archive-reel",
      "mediaKind": "video",
      "fit": "contain",
      "edit": {
        "trimInSec": 4.0,
        "trimOutSec": 12.0,
        "grade": { "exposure": 0.12, "contrast": 1.1, "saturation": 0.7 },
        "lutAssetSlot": "lut-archive",
        "lutStrength": 0.65
      }
    },
    {
      "id": "interview-clip",
      "kind": "media",
      "enterSec": 10,
      "exitSec": 22,
      "zDepth": -1,
      "x": 960,
      "y": 540,
      "w": 1920,
      "h": 1080,
      "assetSlot": "plate-interview-today",
      "mediaKind": "video",
      "fit": "cover",
      "edit": {
        "focalPoint": { "x": 0.5, "y": 0.4 },
        "grade": { "exposure": 0, "contrast": 1.04, "saturation": 0.95 }
      }
    }
  ]
}
```

**(d) Tool calls:** `pin_asset({ kind: 'lut', generator: { type: 'lut', id: 'monochrome-tri-x' }, slotId: 'lut-archive', pinned: true })`, `pin_asset({ kind: 'lut', generator: { type: 'lut', id: 'broadcast-safe-neutral' }, slotId: 'lut-global-neutral', pinned: true })`, `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`, `inspect_locker({ kind: 'lut' })`.

**(e) Before / after.** Weak: one heavy `sepia-archival` across the whole film, making the present-day interview look like a costume drama. Considered: monochrome belongs only to the archive plates, modern interviews stay honest with light `edit.grade`, and `broadcast-safe-neutral` at 0.3 gives both groups a shared contrast envelope.

---

## 7. Craft Parameters and Tuning Guide

| Field | Good range | Meaning and plain guidance |
|---|---|---|
| `post.lutAssetSlot` | One pinned `lut` slot per program | The single global look applied after optical overlays and before vignette and grain |
| `post.lutStrength` | `0` = full bypass; `0.25..0.55` = typical global look | Start near 0.35–0.45; above 0.65 the look begins to overpower real light and text contrast |
| `edit.lutAssetSlot` | Optional pinned `lut` slot on `media` or `media_grid.cells[]` | Use only when a plate needs a distinct corrective or treatment before the global pass |
| `edit.lutStrength` | `0` = bypass; `0.35..0.7` for corrective looks | Keep per-clip strength moderate when a global LUT is also active |
| `edit.grade.exposure` | -2..2; practical -0.2..0.25 | Fix brightness before the LUT so highlights are not clipped by the table |
| `edit.grade.contrast` | 0.5..1.8; practical 0.95..1.15 | Lift flat plates gently; avoid crushing shadow detail |
| `edit.grade.saturation` | 0..2; practical 0.85..1.1 | Reduce before adding a stylized look, never after stacking two looks |
| `edit.grade.temperature`, `tint` | -1..1; practical -0.2..0.2 | Neutralize mixed daylight/tungsten plates to one white balance |
| `edit.grade.highlights`, `shadows`, `vignette` | Use only if the frame still needs local control after exposure and contrast | Small values; heavy shadow lift makes black levels float |
| `post.opticalOverlay.opacity` | `0.12..0.32` | Applied before the global LUT, so the look shapes the optical finish too |
| `post.grainAmount`, `post.vignette` | `0.015..0.035`, `0.14..0.24` | Applied after the global LUT; fine dither and edge control, never a substitute for grading |

**Overuse signs:** skin turns orange or green; whites clip into flat blocks; captions lose contrast after the global pass; two adjacent plates still jump at the cut; a strong per-clip LUT and a strong global LUT fighting each other; a vector title card shifted off-brand.

---

## 8. Two Versions That Stay on Brief

| Element | Version 1 — Natural unity | Version 2 — Characterful look |
|---|---|---|
| Global LUT | Neutral or soft daylight (`broadcast-safe-neutral`, `warm-editorial-daylight`) | Defined film response (`teal-orange-cinema`, `kodak-2383-print`, `twilight-cobalt`) |
| `post.lutStrength` | Lower end of the working range (around 0.25–0.38) | Firmer (around 0.42–0.55) |
| Per-clip grading | `edit.grade` does most of the plate matching | `edit.grade` plus a light per-clip corrective LUT where needed |
| Skin and text | Same contrast floor, warmer restraint | Same contrast floor, checked after the stronger global pass |
| Bypass points | Same vector and title programs at `lutStrength: 0` | Same vector and title programs at `lutStrength: 0` |

**Shared invariants:** identical plate order, identical corrections' intent, identical contrast floors, identical `.cube` hashes for any shared slot, identical facts and ending.

---

## 9. Voice, Beat, and Silence

Stage 6 records `movementTimings` with word and pause boundaries. A change of look between plate groups lands on a spoken turn or an intentional silence, so the color change feels caused by the story rather than by a random cut point.

Stage 7 is voice-considering: keep the grade steady while a sentence is being spoken, and let any stronger look arrive on the word that names the new place, hour, or memory. A silent beat is a clean place for an archive-to-present shift, not a place for idle color pulsing.

Stage 8 locks the master clock and the `.mvn` checksum with every LUT hash pinned. Only after that lock can the final contrast and skin checks be trusted. If a revision changes the voice timing, re-check any look boundary against the new `movementTimings` before approval.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Applying one strong LUT to every plate | Different white balances stay different, just tinted the same wrong way | Normalize with `edit.grade` first, then one unifying global LUT at moderate strength |
| Stacking a strong per-clip LUT and a strong global LUT | Colors transform twice; skin and highlights break | Keep one of the two light, or use `edit.grade` only on the clip |
| Leaving `post.lutStrength` above zero on a pure vector title card | Exact brand colors shift and pixel readback runs for no reason | Set `lutStrength: 0` on that program to bypass the pass completely |
| Unordered or short `.cube` values | Trilinear lookup reads wrong corners and shifts the whole frame | Verify `LUT_3D_SIZE` of 17/33/65, `size³ × 3` floats, Adobe order (r fastest) |
| Judging contrast before the global LUT | The final frame can fall below 4.5:1 for captions | Measure the rendered, fully graded frame |
| Using a stylized LUT to hide an exposure mistake | Clipped highlights cannot be recovered by a lookup table | Fix `edit.grade.exposure` and `temperature` first |
| Picking a LUT by name alone | A "warm" preset can push skin or a product finish off truth | Check the real subject color in the graded frame against Stage 3 research |
| Missing LUT attribution in credits | Fails `license-attribution-complete` on custom `.cube` assets | Record generator ID or author, license, and SHA-256 in `credits.json` and `credits.md` |

---

## 11. Audit Gates and Final Check Before Handoff

**10 motion/continuity gates — LUTs' part:**
- Frame-0 hero presence: frame one opens in the locked look, not an ungraded plate.
- Persistent cross-beat actors: the global look stays stable so actors do not change color between beats.
- Velocity/morph match links: a look change lands on the handoff, not mid-motion.
- Multi-plane depth: grade preserves depth separation between foreground, subject, and background.
- Living camera and zero dead holds: no idle look pulsing during a quiet hold.
- Kinetic typography choreography: type stays readable inside the global look.
- Motion primitive diversity: LUTs support plates and type rather than replacing visual design.
- OkLab color and optical post-FX: LUT works together with the locked OkLab palette, optical overlay, and fine grain.
- Procedural score and audio sync: look boundaries share the master clock with the mix.
- Closing resolution hold: the final graded frame holds steadily.

**6 media/audio/licensing gates — LUTs' part:**
- `asset-manifest-pinned`: every `required: true` `lut` slot resolves to a 64-hex SHA-256 in `AssetLocker`.
- `license-attribution-complete`: CC0 for built-in deterministic LUTs; full author, license, and attribution for any custom `.cube`, carried into `credits.json` and `credits.md`.
- `media-resolution-floor`: still holds for every image and video plate passing through the LUT.
- `video-fps-duration-fit`: plate durations and `trimInSec`/`trimOutSec` cover their actor extents after grading.
- `audio-lufs-headroom`: grading never alters the mastered WAV or true-peak headroom.
- `zero-network-at-render`: every resolved LUT is a local file URI or inline `.cube` text; no remote fetch at render time.

**Final check before handoff:**
- [ ] Every report exists at its exact path and has `Status: Approved`; pending reports never move downstream.
- [ ] Every `.md.json` sidecar says exactly what its `.md` report says.
- [ ] Every LUT ID is a real catalog preset or a validated `.cube`, pinned by SHA-256.
- [ ] Adjacent plates match at their cuts; skin and caption contrast pass on the final graded frames.
- [ ] `lutStrength: 0` bypasses the pass on vector-only programs; preview and export produce identical pixels.
- [ ] Both versions keep the same message, facts, and ending.
- [ ] No runtime, length, word-count, or scene-count targets appear anywhere.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

Plain-language look notes map to small, exact edits through `plan_modification` → `apply_modification`:

| User note (plain words) | `plan_modification` target | `apply_modification` result |
|---|---|---|
| "The footage looks too orange" | Stage 7/8 `post.lutStrength` and global LUT slot | Lower `post.lutStrength` or switch to `broadcast-safe-neutral`; re-check plate continuity |
| "The old reels and new interview don't match" | Stage 7 `edit.grade` on the two plate groups | Align exposure, contrast, and temperature first, then reduce any conflicting per-clip LUT |
| "The logo color is off" | Stage 7 vector title program `post.lutStrength` | Set `lutStrength: 0` on that program to bypass pixel readback and restore exact brand color |
| "The shadows are crushed" | Stage 7 `edit.grade.contrast` / `shadows` | Ease contrast and lift shadows before the LUT, never after |
| "Version two looks like a different film" | Stage 2/8 variant grading rules | Keep one global look family across versions and change only `lutStrength` and per-clip correction depth |

After `apply_modification`, rewrite the affected report and its matching `.md.json`, set `Status: Pending review`, get approval, then flip to `Status: Approved`. Prior snapshots stay visible in `list_revisions({ project, sessionId })`; `rollback_modification({ project, revisionId })` restores an earlier look if a change hurts the film.

A note like "make it sharper" or "1080p" re-renders the **same locked `.mvn` package with the same checksum**, never a new program. Every `.cube` SHA-256, `lutStrength`, and per-clip grade stays identical; only output resolution changes.
