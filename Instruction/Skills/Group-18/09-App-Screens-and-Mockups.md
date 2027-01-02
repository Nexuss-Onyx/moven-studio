# Skill 09 — App screens & mockups — Complete End-to-End Motion Film Guide

> **Subcategory:** App screens & mockups
> **Source category:** Visuals
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/`
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`

---

## 1. In Plain Words

App screens and mockups show a real product in a believable frame: a phone in a hand-like perspective, a laptop on a desk, a browser window with its address bar, a tablet at a slight angle. The frame gives the interface scale and context; the screen itself is the evidence.

The hardest part is truth. A screen shown close enough to read must match the brief, the attachments, or verified research. Inventing a dashboard, a price, a button label, or a result that the product does not have breaks trust faster than any weak transition.

**What the viewer should feel:** that they are watching a real tool do a real job, with a hand guiding the eye to the exact control that matters.

**The one rule that governs it:** show only product truth from the brief, attachments, or Stage 3 research, and move from device to fullscreen through a shared element so the viewer never loses their place.

---

## 2. Rules That Never Change

1. **You decide everything.** Choose the device, the capture, the angle, the reflection, the bridge, and the cursor treatment yourself. Give a short reason in the report. Never ask the user to pick a device or a style.
2. **The idea sets the extent.** Stop when the point has landed. Never write a runtime target, scene count, word count, or quota in notes, reports, examples, or tool payloads.
3. **Two finished films by default** from one brief. Same message, same facts, same ending; different making. Use 1, 3, or 4 only when the user explicitly asks.
4. **Normal delivery is already chosen silently:** 480p / 30 fps / `normal` / 16:9. Higher quality is a later re-render of the same locked `.mvn` package with the same checksum.
5. **Assets are author-owned.** Choose every capture, source, license, and treatment; give a short reason in the report.
6. **Slot-first authoring.** Declare every screen capture and device plate in `assets[]` with an abstract `id`, `kind: 'image'` or `'video'`, semantic `query`, `constraints`, and `license`. Reference it only through `assetSlot`. No remote URLs, keys, or local paths inside an `MV2` document or actor payload.
7. **Determinism.** Same time + same `.mvn` → identical frame and audio. No `Math.random()`, no wall clock, no network at render time.
8. **Voice is the clock.** Stage 6 renders voice and records `movementTimings`; Stage 7 is voice-considering; Stage 8 owns the final master-clock lock.
9. **Visible approved reports.** Every stage writes under `<session-id>/REPORT/`, begins `Status: Pending review`, becomes `Status: Approved` only after approval, and never passes a pending report downstream. Every `.md.json` sidecar says exactly the same things as its `.md` file.
10. **Plain wording** in reports and in the film; explain a technical term in the same sentence if needed.

Subcategory hard rules:

11. **No invented interface.** Every label, number, avatar, chart, URL, and result on screen traces to the brief, an attachment, or a verified Stage 3 fact. If a detail is unknown, show a different part of the real product or blur it deliberately.
12. **One readable screen at a time.** Put the screen the voice is naming at a legible size; place supporting screens in a `media_grid` only when the viewer is meant to compare them.
13. **Cursor and caption share one clock.** A `cursor` click lands on `movementTimings` and the matching `caption` cue highlights the word being spoken at that same instant.
14. **Bridge with the screen, not with a wipe to black.** Move between a `mockup` and a fullscreen `media` actor with `match_morph` (`matchLinks` `mode: 'morph'`) or `object_wipe` (`mode: 'object_wipe'`) so the screen's own rectangle carries the viewer across the cut.
15. **Give hardware honest light.** `reflection` and `bevel` belong to the frame, never to the screen content; a glossy glare over unreadable text is a defect, not a look.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

**Leads** when the brief is about software: an app walkthrough, a launch of a web tool, a dashboard explanation, a booking flow, a feature reveal, an onboarding lesson. The screen is the subject and the cursor is the actor's hand.

**Supports** when a real-world product or service has a companion interface: a camera app beside a photo, a booking screen beside a shop, a tracking screen beside a delivery. The plate and the screen each carry half the proof.

**Stays out** when no software appears in the brief and no attachment contains a screen. Do not fabricate a phone to add polish to a film about a physical object or an idea.

**Decision test from the brief:** name the exact screen state the viewer must see and where that truth comes from. If you cannot name a real source for the screen, this subcategory stays out or waits for a genuine blocker question.

**In the two variants:**
- **Version 1 — Close and human.** One device at a time, soft `reflection`, `bevel` on, a calm `cursor` that pauses before each click, `match_morph` into fullscreen on the key reveal, captions syncing every word of the steps.
- **Version 2 — Wider and bolder.** `browser` or `laptop` framed in a `media_grid` beside a real plate, `object_wipe` between screens, faster cursor travel with `click` hits at each action, `urlBar` spelling out the real product address.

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

**1. Analyze Request.** Read the raw brief and every attachment. Note whether the user supplied a live URL, a screen recording, screenshots, or only a description. Restate plainly ("You want this…"). Call `question` only for a genuine blocker: empty brief, unreadable attachment, missing required screen, contradiction, or rewrite confirmation. Never ask which device or style to use. Write `STAGE-1-Analyze-Request.md` and wait for approval.

**2. Decide Methods & Config.** Lock one Method and one Purpose skill. Choose which device frames the truth (`phone`, `laptop`, `browser`, `tablet`), decide where a fullscreen bridge earns its place, and write the two making directions. Set 480p / 30 fps / `normal` / 16:9 silently. Write `STAGE-2-Decide-Methods-and-Config.md` + `.md.json` with reasons; approve.

**3. Research & Information Gathering.** Verify every real product claim, screen label, URL, number, and step against the brief, the attachments, or the supplied product. Record the source of each screen fact so Stage 9 can trace it. If a required screen cannot be obtained or verified, that is a genuine blocker for `question`. Write `STAGE-3-Research-and-Information-Gathering.md`; approve.

**4. End-to-End Plan.** Map each beat to one screen state, one device frame, one cursor action, and one bridge. Decide where `match_morph` grows the screen to fullscreen and where `object_wipe` passes the screen's rectangle to the next state. Write `Design.md`, `Plan.md`, `Todo.md`, and `Plan.json` inside `STAGE-4-End-to-End-Plan/`; approve the bundle.

**5. End-to-End Scripting (Voice & Clips).** Write the spoken steps against the real order of operations in the product. Pair each instruction ("tap here", "search for this") with a `cursor` move and a `caption` cue. Never narrate a control that is not on the captured screen. Write `voice.md`, `Clips.md`, and `Script.json` inside `STAGE-5-Continuous-Script/`; approve.

**6. Voice & Mastering.** Render voice and record `movementTimings` in `STAGE-6-Voice-and-Mastering.md.json` (`voiceProduction` + `movementTimings`). Those timings set cursor travel, click moments, caption `wordTimings[]`, and bridge start times. Write the `.md` and matching `.md.json`; approve.

**7. Clips & Motion.** Declare every screen capture in `MV2.assets[]` with `kind: 'image'` or `'video'`, `minWidth`, `minHeight`, and `license`. Author `media` actors with `mediaKind: 'image'` or `'video'`, `edit.mockup` (`kind`, `frameColor`, `bevel`, `reflection`, `urlBar`), `edit.focalPoint`, `edit.kenBurns`, and `edit.crop` where the screen needs reframing. Author `cursor` and `caption` actors from `movementTimings`, and `matchLinks` with `mode: 'morph'` or `mode: 'object_wipe'` to bridge device-to-fullscreen beats. Write `STAGE-7-Clips-and-Motion.md` + `.md.json` (`clipDirection` + `timingReference`); approve.

**8. Integrate & Sync.** Call `search_assets`, `pin_asset`, and `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`. Verify screen resolution against `media-resolution-floor`, check `video-fps-duration-fit` for any screen recording, confirm `urlBar` and `caption` text against Stage 3, and write `credits.json` + `credits.md`. Write `STAGE-8-Integrate-and-Sync.md` + `.md.json` (`integration` + `programs`); approve.

**9. Review & Ingestion.** Watch every click: the cursor must reach the control before the click sound and the caption word; every `urlBar` must match the real address; every `reflection` must stay off the readable text; every `match_morph` or `object_wipe` must land on one shared rectangle. Fix only real failures. Write `STAGE-9-Review-and-Ingestion.md` + `.md.json` (`summary` + `findings`); approve.

**10. Production Prep.** Render both versions from the locked `.mvn` at 480p / 30 fps / `normal` / 16:9. Check frame one, the final screen hold, caption safe zone, click sync, and exact replay parity. Write `STAGE-10-Production-Prep.md` + `.md.json` (`production` + `deliverables`); approve.

**11. Present & Feedback.** Show both versions with short plain labels. Offer two actions only: pick one or give a note about a step, a frame, or a caption. Write `STAGE-11-Present-and-Feedback.md` + `.md.json` (`presentation` + `feedbackTranslation`); approve.

---

## 5. Asset Sourcing and Deterministic Generation Guide

**Catalog references (not runtime tools):** `tool-playwright` to capture real live UI states deterministically at a fixed viewport, `tool-frames-cli` to assemble screen recordings into clean frames, `tool-devices-css` for device shells. Built-in mockup slugs in the generator catalog: `iphone`, `macbook`, `browser-light`, `browser-dark`, `ipad`, `watch`, `window-frame`, `terminal`.

**Truth order for screens:**
1. User attachment or supplied live product (highest truth).
2. Verified Stage 3 research record with an explicit source.
3. Do not invent. If a needed state is unavailable, ask one blocker `question` or show a different verified state.

**Capture discipline:** fix the viewport size, zoom level, scroll position, and cursor state before capture so two frames of the same screen align exactly. Same time + same `.mvn` must produce the same pixels; a live browser capture is resolved into pinned blobs before compile and is never fetched at render time.

**Search workflow:**
```
search_assets({
  "query": "clean browser window mockup dark neutral hardware frame",
  "category": "App screens & mockups",
  "kind": "image",
  "limit": 10,
  "commercialSafeOnly": true
})
```

**Pin and resolve:**
```
pin_asset({
  "kind": "image",
  "slotId": "dashboard_capture",
  "provider": "tool-playwright",
  "pinned": true,
  "license": {
    "id": "Author-Supplied",
    "author": "user product / verified capture",
    "sourceUrl": "catalog source record",
    "attributionRequired": false,
    "attributionText": ""
  }
})
```
```
resolve_asset_slots({
  "mv2": "<declared MV2 with screen slots>",
  "offlineOnly": true,
  "commercialSafeOnly": true,
  "useFileUris": true
})
```
Confirm with `inspect_locker({ kind: 'image' })` that every captured screen has a 64-hex SHA-256 hash, an offline `localUri`, and `width` × `height` above the display floor.

**Constraints that matter for screens:**
- `minWidth` / `minHeight`: set to the largest fullscreen or `mockup` viewport size. Small captured screens become blurry when bridged to fullscreen with `match_morph`.
- `aspect`: match the device's real screen ratio; never stretch a phone capture into a tablet frame.
- `commercialSafeOnly: true` on any third-party device plate or browser shell.
- `requireAlpha` belongs to transparent cutout shells only, not screen captures.

**Deterministic companions:** pair cursor clicks with `audio_sfx` `click` or `pop`, a screen expansion with `whoosh`, a completed action with `chime`; keep beds ducked with `duckUnderVoice: true` and `audio.loudnessTargetLufs` at the chosen delivery target.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example A — Real browser walkthrough with synced cursor and captions

**(a) Raw one-line user message:** `Show how our order dashboard turns a new request into a scheduled delivery in a browser walkthrough.`

**(b) `assets[]` slot declaration:**
```json
{
  "assets": [
    {
      "id": "dashboard_screen",
      "kind": "image",
      "query": "verified product dashboard new order row and scheduling panel",
      "source": "unresolved",
      "required": true,
      "constraints": { "aspect": "16:9", "minWidth": 1600, "minHeight": 900, "commercialSafeOnly": true },
      "license": { "id": "Author-Supplied", "author": "user product capture", "attributionRequired": false, "attributionText": "" }
    },
    {
      "id": "scheduled_screen",
      "kind": "image",
      "query": "verified product dashboard scheduled delivery confirmation",
      "source": "unresolved",
      "required": true,
      "constraints": { "aspect": "16:9", "minWidth": 1600, "minHeight": 900, "commercialSafeOnly": true },
      "license": { "id": "Author-Supplied", "author": "user product capture", "attributionRequired": false, "attributionText": "" }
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
      "id": "sfx_click",
      "kind": "audio_sfx",
      "query": "clean click on cursor tap",
      "source": "procedural",
      "constraints": { "commercialSafeOnly": true }
    }
  ]
}
```

**(c) `MV2` actor and audio JSON:**
```json
{
  "audio": {
    "bpm": 100,
    "t0": 0,
    "masterGainDb": -1.5,
    "fadeOutSec": 0.6,
    "seed": 3021,
    "loudnessTargetLufs": -14,
    "stems": [
      { "id": "voice", "role": "voice", "assetSlot": "voice_master", "startSec": 0.3, "gainDb": 0, "pan": 0 },
      { "id": "click_hits", "role": "sfx", "assetSlot": "sfx_click", "startSec": 3.2, "gainDb": -16, "pan": 0.15 }
    ]
  },
  "actors": [
    {
      "id": "browser_dashboard",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 9,
      "zDepth": 30,
      "payload": {
        "kind": "media",
        "assetSlot": "dashboard_screen",
        "mediaKind": "image",
        "fit": "contain",
        "edit": {
          "mockup": { "kind": "browser", "frameColor": "#1E2430", "bevel": true, "reflection": false, "urlBar": "app.verified-product.example/orders" },
          "focalPoint": { "x": 0.5, "y": 0.45 },
          "kenBurns": { "fromZoom": 1.0, "toZoom": 1.06, "fromX": 0.5, "fromY": 0.45, "toX": 0.52, "toY": 0.45 }
        }
      }
    },
    {
      "id": "fullscreen_confirmation",
      "kind": "media",
      "enterSec": 4.4,
      "exitSec": 9,
      "zDepth": 30,
      "payload": {
        "kind": "media",
        "assetSlot": "scheduled_screen",
        "mediaKind": "image",
        "fit": "cover",
        "edit": {
          "focalPoint": { "x": 0.5, "y": 0.42 },
          "kenBurns": { "fromZoom": 1.04, "toZoom": 1.0, "fromX": 0.5, "fromY": 0.42, "toX": 0.5, "toY": 0.45 }
        }
      }
    },
    {
      "id": "guided_cursor",
      "kind": "cursor",
      "enterSec": 1.2,
      "exitSec": 8.4,
      "zDepth": 60,
      "motion": [
        { "property": "x", "keyframes": [{ "t": 1.2, "v": 520 }, { "t": 3.1, "v": 980, "easing": "sleekInOut" }] },
        { "property": "y", "keyframes": [{ "t": 1.2, "v": 620 }, { "t": 3.1, "v": 430, "easing": "sleekInOut" }] }
      ],
      "payload": {
        "kind": "cursor",
        "style": "pointer",
        "color": "#F8FAFC",
        "clicks": [{ "atSec": 3.2, "radiusPx": 22, "color": "#38BDF8" }]
      }
    },
    {
      "id": "step_captions",
      "kind": "caption",
      "enterSec": 0.3,
      "exitSec": 9,
      "zDepth": 80,
      "payload": {
        "kind": "caption",
        "text": "Select the request, then set the delivery window.",
        "fontFamily": "Inter",
        "highlightActiveWord": true,
        "safeZoneBottomPct": 0.09,
        "cues": [
          {
            "id": "cue_select",
            "startSec": 0.3,
            "endSec": 4.4,
            "text": "Select the request, then set the delivery window.",
            "words": [
              { "word": "Select", "startSec": 0.3, "endSec": 0.9 },
              { "word": "the", "startSec": 0.9, "endSec": 1.1 },
              { "word": "request", "startSec": 1.1, "endSec": 2.0 },
              { "word": "then", "startSec": 2.0, "endSec": 2.4 },
              { "word": "set", "startSec": 2.4, "endSec": 3.1 },
              { "word": "the", "startSec": 3.1, "endSec": 3.3 },
              { "word": "delivery", "startSec": 3.3, "endSec": 4.0 },
              { "word": "window", "startSec": 4.0, "endSec": 4.4 }
            ]
          }
        ]
      }
    }
  ],
  "matchLinks": [
    {
      "id": "screen_confirm_bridge",
      "fromActorId": "browser_dashboard",
      "toActorId": "fullscreen_confirmation",
      "atSec": 4.4,
      "durationSec": 0.55,
      "mode": "object_wipe"
    }
  ]
}
```

**(d) Tool calls:**
```
pin_asset({ "kind": "image", "slotId": "dashboard_screen", "provider": "tool-playwright", "pinned": true, "license": { "id": "Author-Supplied", "attributionRequired": false, "attributionText": "" } })
pin_asset({ "kind": "sfx", "generator": { "type": "sfx", "id": "click" }, "slotId": "sfx_click", "pinned": true })
resolve_asset_slots({ "mv2": "<MV2 with dashboard slots>", "offlineOnly": true, "commercialSafeOnly": true, "useFileUris": true })
```

**(e) Weak vs considered.** Weak: a generic stock dashboard with a cursor that clicks empty space, a made-up URL in the bar, and captions that lag behind the voice. Considered: verified captures, a `urlBar` that matches the real address, cursor travel landing on the exact control on `movementTimings`, `click` at the click frame, and `wordTimings[]` highlighting the spoken step.

### Example B — Phone app expanded to fullscreen with match_morph

**(a) Raw one-line user message:** `Introduce our recipe app by showing a saved recipe opening from the phone into the full cooking view.`

**(b) `assets[]` slot declaration:**
```json
{
  "assets": [
    {
      "id": "saved_recipe_screen",
      "kind": "image",
      "query": "verified recipe app saved recipe card screen",
      "source": "unresolved",
      "required": true,
      "constraints": { "aspect": "9:16", "minWidth": 1080, "minHeight": 1920, "commercialSafeOnly": true },
      "license": { "id": "Author-Supplied", "author": "user product capture", "attributionRequired": false, "attributionText": "" }
    },
    {
      "id": "cooking_view_screen",
      "kind": "image",
      "query": "verified recipe app full cooking step view",
      "source": "unresolved",
      "required": true,
      "constraints": { "aspect": "16:9", "minWidth": 1600, "minHeight": 900, "commercialSafeOnly": true },
      "license": { "id": "Author-Supplied", "author": "user product capture", "attributionRequired": false, "attributionText": "" }
    }
  ]
}
```

**(c) `MV2` actor JSON:**
```json
{
  "actors": [
    {
      "id": "phone_recipe",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 5.2,
      "zDepth": 40,
      "payload": {
        "kind": "media",
        "assetSlot": "saved_recipe_screen",
        "mediaKind": "image",
        "fit": "contain",
        "edit": {
          "mockup": { "kind": "phone", "frameColor": "#202124", "bevel": true, "reflection": true },
          "focalPoint": { "x": 0.5, "y": 0.52 },
          "kenBurns": { "fromZoom": 1.0, "toZoom": 1.08, "fromX": 0.5, "fromY": 0.52, "toX": 0.5, "toY": 0.46 }
        }
      }
    },
    {
      "id": "fullscreen_confirmation",
      "kind": "media",
      "enterSec": 5.2,
      "exitSec": 10.0,
      "zDepth": 40,
      "payload": {
        "kind": "media",
        "assetSlot": "cooking_view_screen",
        "mediaKind": "image",
        "fit": "cover",
        "edit": {
          "focalPoint": { "x": 0.5, "y": 0.42 },
          "kenBurns": { "fromZoom": 1.02, "toZoom": 1.0, "fromX": 0.5, "fromY": 0.42, "toX": 0.5, "toY": 0.45 }
        }
      }
    },
    {
      "id": "tap_cursor",
      "kind": "cursor",
      "enterSec": 3.4,
      "exitSec": 5.2,
      "zDepth": 70,
      "payload": {
        "kind": "cursor",
        "style": "pointer",
        "color": "#FFFFFF",
        "clicks": [{ "atSec": 4.5, "radiusPx": 28, "color": "#F59E0B" }]
      }
    }
  ],
  "matchLinks": [
    {
      "id": "phone_to_cooking",
      "fromActorId": "phone_recipe",
      "toActorId": "fullscreen_confirmation",
      "atSec": 4.9,
      "durationSec": 0.6,
      "mode": "morph",
      "inheritVelocity": true
    }
  ]
}
```

**(d) Tool calls:**
```
search_assets({ "query": "iphone device frame neutral reflection", "category": "App screens & mockups", "kind": "image", "limit": 8, "commercialSafeOnly": true })
pin_asset({ "kind": "sfx", "generator": { "type": "sfx", "id": "whoosh", "durationSec": 0.75, "seed": 12 }, "slotId": "sfx_bridge", "pinned": true })
resolve_asset_slots({ "mv2": "<MV2 with recipe slots>", "offlineOnly": true, "commercialSafeOnly": true })
```

**(e) Weak vs considered.** Weak: a hard cut from a tilted phone to a fullscreen image with no shared geometry, so the viewer loses which screen they are looking at. Considered: `matchLinks` `mode: 'morph'` carrying the screen rectangle from `phone_recipe` to `fullscreen_confirmation` with `inheritVelocity: true`, a `tap_cursor` click before the bridge, and a `whoosh` on the expansion.

### Example C — Tablet briefing with two verified states in a grid

**(a) Raw one-line user message:** `Give our field teams a calm briefing on the new inspection checklist in the tablet app.`

**(b) `assets[]` slot declaration:**
```json
{
  "assets": [
    {
      "id": "checklist_screen",
      "kind": "image",
      "query": "verified inspection app checklist state",
      "source": "unresolved",
      "required": true,
      "constraints": { "aspect": "4:3", "minWidth": 1400, "minHeight": 1050, "commercialSafeOnly": true },
      "license": { "id": "Author-Supplied", "author": "user product capture", "attributionRequired": false, "attributionText": "" }
    },
    {
      "id": "signed_screen",
      "kind": "image",
      "query": "verified inspection app signed report state",
      "source": "unresolved",
      "required": true,
      "constraints": { "aspect": "4:3", "minWidth": 1400, "minHeight": 1050, "commercialSafeOnly": true },
      "license": { "id": "Author-Supplied", "author": "user product capture", "attributionRequired": false, "attributionText": "" }
    }
  ]
}
```

**(c) `MV2` actor JSON:**
```json
{
  "actors": [
    {
      "id": "tablet_checklist",
      "kind": "media",
      "enterSec": 0,
      "exitSec": 7.4,
      "zDepth": 30,
      "payload": {
        "kind": "media",
        "assetSlot": "checklist_screen",
        "mediaKind": "image",
        "fit": "contain",
        "edit": {
          "mockup": { "kind": "tablet", "frameColor": "#30343B", "bevel": true, "reflection": false },
          "focalPoint": { "x": 0.48, "y": 0.4 },
          "kenBurns": { "fromZoom": 1.0, "toZoom": 1.07, "fromX": 0.48, "fromY": 0.42, "toX": 0.52, "toY": 0.38 }
        }
      }
    },
    {
      "id": "before_after_grid",
      "kind": "media_grid",
      "enterSec": 7.4,
      "exitSec": 12.8,
      "zDepth": 30,
      "payload": {
        "kind": "media_grid",
        "layout": "2-up",
        "gapPx": 16,
        "cornerRadius": 12,
        "cells": [
          {
            "id": "open_checklist",
            "assetSlot": "checklist_screen",
            "mediaKind": "image",
            "label": "Open checklist",
            "wipeDelaySec": 0,
            "edit": { "focalPoint": { "x": 0.4, "y": 0.35 } }
          },
          {
            "id": "signed_report",
            "assetSlot": "signed_screen",
            "mediaKind": "image",
            "label": "Signed report",
            "wipeDelaySec": 0.35,
            "edit": { "focalPoint": { "x": 0.6, "y": 0.62 } }
          }
        ]
      }
    }
  ]
}
```

**(d) Tool calls:**
```
pin_asset({ "kind": "image", "slotId": "checklist_screen", "provider": "tool-playwright", "pinned": true, "license": { "id": "Author-Supplied", "attributionRequired": false, "attributionText": "" } })
pin_asset({ "kind": "overlay", "slotId": "matte_fade", "generator": { "type": "overlay", "id": "vignette-cinema" }, "pinned": true })
resolve_asset_slots({ "mv2": "<MV2 with tablet slots>", "offlineOnly": true, "commercialSafeOnly": true, "useFileUris": true })
```

**(e) Weak vs considered.** Weak: replacing both real states with a mock diagram so the briefing looks tidy, then showing them in a tiny grid where no text is readable. Considered: two verified captures at `1400×1050` or better, one `tablet` hero for the step being explained, and a `2-up` grid only for the before/after comparison with staggered `wipeDelaySec`.

---

## 7. Craft Parameters and Tuning Guide

- **`edit.mockup.kind` (`phone` | `laptop` | `browser` | `tablet`):** pick the frame that matches where the user truly uses the product. `phone` for a handheld app; `laptop` for a desktop workflow; `browser` for a web product where the address matters; `tablet` for field or shop-floor tools. Never frame a phone-only capture in a `laptop`.
- **`edit.mockup.frameColor`, `bevel`, `reflection`, `urlBar`:** `frameColor` follows the film's OkLab palette, not a default silver. `bevel: true` gives a light edge that makes hardware readable on dark backgrounds. `reflection: true` works best on a dark, quiet surface with `opacity` kept off the text. `urlBar` must spell the real verified address; omit it when the domain is not part of the story or not verified.
- **`fit` (`contain` | `cover`):** `contain` inside a `mockup` so the entire screen sits inside the bezel; `cover` on a fullscreen bridge where the screen fills the frame. Never `fill`.
- **`focalPoint`, `crop`, `kenBurns`:** set `focalPoint` on the control being named, and keep `kenBurns` drift toward that control (`1.0 → 1.06` is a calm nudge; `1.0 → 1.16` is a deliberate zoom into a button). Use `crop` only to trim dead margin outside the real UI.
- **`cursor` actor:** `style` (`pointer` | `caret`), `color`, `clicks: [{ atSec, radiusPx, color }]`. Put `motion` tracks on `x` and `y` with `sleekInOut` easing so travel has anticipation and a settle; arrive at the target before `atSec`, then click on the exact `movementTimings` beat.
- **`caption` actor:** `text`, `fontFamily`, `highlightActiveWord: true`, `safeZoneBottomPct` (`0.08..0.12`), and `cues[]` with `wordTimings[]` (`word`, `startSec`, `endSec`). Keep captions out of the click zone and inside the bottom safe zone; highlight the active word in step with the cursor's action.
- **`matchLinks` (`mode: 'morph' | 'object_wipe'`):** `fromActorId`, `toActorId`, `atSec`, `durationSec`, `easing`, `inheritVelocity`. Use `mode: 'morph'` (`match_morph`) when the screen rectangle grows from device to fullscreen; use `mode: 'object_wipe'` when one screen state replaces another through a shared edge. Both require matching geometry at the handoff so no rectangle jumps.
- **`media_grid`:** `2-up`, `3-up`, `bento-4`, or `pip` with `wipeDelaySec` for before/after comparisons; give each cell a different `focalPoint` so the viewer sees the change, not the same region twice.
- **`audio.stems[]`:** `click` at the tap, `pop` at a state change, `whoosh` on a `match_morph` expansion, `chime` on completion; `duckUnderVoice: true` on beds; `loudnessTargetLufs` at the chosen delivery target.

**Overuse signs:** a reflection over text; a cursor that clicks before it arrives; a `urlBar` with an invented address; morphing between screens with different aspect ratios; captions covering the button being described.

---

## 8. Two Versions That Stay on Brief

Both versions use the same verified screen blobs, the same `movementTimings`, the same product facts, the same words, and the same ending. Only the making changes.

| Element | Version 1 — Close and human | Version 2 — Wider and bolder |
|---|---|---|
| Device frame | One `phone` or `browser` at a time, `bevel: true`, soft `reflection` | `laptop` or `tablet` inside a `media_grid` with a real plate, crisp `frameColor` |
| Bridge | `match_morph` (`mode: 'morph'`) into fullscreen at the main reveal | `object_wipe` (`mode: 'object_wipe'`) between consecutive screen states |
| Cursor | Careful travel, `sleekInOut`, a pause before each click | Quicker travel, `click` and `pop` accents right on `movementTimings` |
| Captions | `highlightActiveWord` on step verbs, calm `safeZoneBottomPct: 0.1` | Same cues with tighter emphasis on the control word |
| Grade | `urlBar` shown only when the address matters, low `lutStrength` | `urlBar` visible as brand proof, stronger `contrast` on hardware |

**Shared invariants:** same captured screens and SHA-256 hashes, same cursor targets and click times, same caption text, same `credits.json` and `credits.md`, same master clock, same ending.

---

## 9. Voice, Beat, and Silence

Stage 6 renders voice and writes `movementTimings` into `STAGE-6-Voice-and-Mastering.md.json`. Stage 7 uses those times as the interface clock: the cursor begins moving before the phrase "tap the button" starts, reaches the button on the word "button", and clicks on the exact contact time. The `caption` cue's `wordTimings[]` use the same clock, so the highlighted word and the cursor action agree frame for frame.

Stage 8 locks the final master clock. Bridge times sit on the pause between two spoken steps: `atSec` for a `match_morph` or `object_wipe` lands in the breath after the first step finishes and before the next begins. If the voice says "and then you'll see the confirmation", the new screen must already be visible when "confirmation" is spoken.

**Silence is a moment to read.** A pause after a screen reveal is where the viewer takes in the interface. Do not move the cursor or wipe to the next state during that read; let `duckUnderVoice: true` lift the bed gently instead.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Inventing a screen, a number, or a URL that is not in the brief or attachments | The product looks fake; Stage 3 truth is broken | Use verified captures only, or ask one blocker `question` when a required screen is missing |
| Putting `reflection: true` over a text-heavy dashboard | Thin text disappears under the glare | Set `reflection: false` on dense screens, or reserve reflection for the bezel on a quiet surface |
| Clicking before the cursor arrives | The action looks broken even though the timing math is right | End the `x`/`y` `motion` keyframes ahead of `clicks[].atSec` on `movementTimings` |
| Hard-cutting from a `mockup` to a different fullscreen aspect | The viewer loses the screen's place in space | Bridge with `matchLinks` `mode: 'morph'` or `object_wipe` and match the rectangle at handoff |
| Framing a phone capture in a `laptop` or `tablet` mockup | Stretched UI and wrong `aspect` | Match `edit.mockup.kind` to the real device ratio and declare `aspect` on the slot |
| Showing captions over the control being clicked | The viewer cannot see the action the words describe | Keep `safeZoneBottomPct: 0.08..0.12` and keep interactive controls above the bottom safe zone |
| Using low-resolution captures for a fullscreen bridge | Gate 13 fails and text softens on expansion | Set `minWidth`/`minHeight` to the fullscreen display size and re-capture at a fixed viewport |
| Adding a third-party browser shell with unclear license | Gate 12 fails and attribution is missing | Use built-in `edit.mockup` or a `commercialSafeOnly` pinned shell with complete license metadata |

---

## 11. Audit Gates and Final Check Before Handoff

**10 motion/continuity gates (Stage 1 v2):** a readable screen hero at Frame 0 (1); the screen persisting across beats instead of being replaced every moment (2); `matchLinks` carrying the screen rectangle and velocity across beats (3); `zDepth` separation among background, device, cursor, and caption (4); cursor motion and caption highlights keeping the frame alive (5); kinetic text reveals (6); varied actor families (7); OkLab color with optical post-FX (8); click sounds locked to the audio beat (9); and a settled closing screen hold (10).

**6 media/audio/licensing gates (Stage 2):** every `required: true` screen capture pinned with a 64-hex SHA-256 (11); complete license and attribution for any third-party device shell (12); every capture meeting `minWidth` × `minHeight` at its largest display size, including the fullscreen end of a `match_morph` (13); screen recordings fitting their trim and `playbackRate` at 15 fps or better, or declaring `loop`/`freezeAtSec` (14); mastered stems at `loudnessTargetLufs` with true peak at or below `-1.0 dBTP` (15); and all `localUri` values offline with zero network at render time (16).

- [ ] Every on-screen word, number, address, and result traces to a Stage 3 research entry or a user attachment.
- [ ] Every `cursor` click sits on `movementTimings` and the matching `caption` word highlight agrees with it.
- [ ] Every `match_morph` / `object_wipe` bridge shares geometry between `fromActorId` and `toActorId`; no rectangle jump or dead black frame.
- [ ] `credits.json` and `credits.md` list every capture and device shell with complete attribution.
- [ ] Every report sits at the exact path in §4, starts `Status: Pending review`, and is `Status: Approved` before handoff.
- [ ] Every `.md.json` sidecar says exactly the same things as its `.md` report.
- [ ] No runtime, length, word-count, scene-count, or quota target appears in any example or report.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

Turn a plain note about a screen or device into a narrow, exact edit:

1. Pin the moment with `timestampSec` and `selectedVariantId` where the user pointed to a specific step.
2. Call `plan_modification({ feedback, feedbackId?, timestampSec?, selectedVariantId?, project })`. "The click happens too early" becomes a `patch` to `cursor` `motion` and `clicks[].atSec`; "the caption hides the button" becomes a `patch` to `caption.safeZoneBottomPct` or `text`; "the phone glare makes it unreadable" becomes a `patch` to `edit.mockup.reflection`; "that screen is not our real UI" becomes a `patch` to `assets[]` and `assetSlot`, followed by a fresh capture and `resolve_asset_slots`.
3. Call `apply_modification({ project, plan, feedback?, feedbackId? })`, re-resolve if slots changed, and re-check Gates 11–16 plus screen truth against Stage 3.
4. Update the owning report and its `.md.json` with `Status: Pending review`, list the exact changed fields, and wait for approval before setting `Status: Approved`. Record the snapshot with `list_revisions({ project?, sessionId? })`.
5. If the edit breaks a bridge or a caption sync, call `rollback_modification({ project, revisionId })` to restore the prior creative snapshot and append a reversible rollback revision.

**Quality note ("make the text sharper", "render at 1080p"):** re-render the same locked `.mvn` checksum at the higher profile. Do not re-capture the screen, change `urlBar`, or move the cursor. Resolution changes; the program does not.

*Part of `Instruction/Skills/Group-18/`. Keep wording clear, common, and direct.*
