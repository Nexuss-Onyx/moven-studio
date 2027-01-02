# Skill 16 — Light Leaks, Flares & Glows — Complete End-to-End Motion Film Guide

> **Subcategory:** Light leaks, flares & glows
> **Source category:** Textures and overlays
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/`
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`

---

## 1. In Plain Words

**Light leaks, flares, and glows are controlled light accents placed over a frame to suggest a real light source, a lens response, or a moment of emphasis.** They can add warmth, energy, depth, or a gentle reveal. They are not decoration sprayed on top.

This subcategory covers overlay slugs like warm/cool leaks, anamorphic flares, radial glows, prism streaks, cinematic vignette, soft bokeh, and CRT scanlines. The viewer should feel *direction, atmosphere, and focus*, not "a stock overlay was dropped in."

**What the viewer should feel:** light is coming from somewhere believable, and important moments feel brighter or more focused.

**What the viewer should take away:** a consistent light mood that supports the story's emotion and guides the eye.

**The one rule that governs it:** every light accent must have a reason — a source direction, a reveal moment, or a mood cue — and it must never hide the subject.

---

## 2. Rules That Never Change

1. **No runtime, length, word-count, scene-count, or quota targets anywhere.** Judge light accents by story beats and frame needs. Technical values like opacity, blend mode, fps, and resolution are fine.
2. **One composer-only user experience.** The director chooses overlay type, direction, opacity, and timing silently. Never ask the user to pick a flare style or blend mode.
3. **Normal delivery is already chosen silently:** 480p / 30 fps / `normal` / 16:9. Higher quality is a later re-render of the same locked `.mvn` package (same checksum), never a new program.
4. **Default 2 finished films** from one brief; 1–4 only when explicitly requested. Same message, same facts, same ending — different making.
5. **Assets are author-owned, not user-owned.** The director decides the overlay slug, source, license, placement, and reason, and records the reason in the report.
6. **`.mvs` = meaning/script; `.mv`/`.mv2` = motion/clip program; `.mvn` = final deterministic bundle.** Remotion is the deterministic preview/export core.
7. **Slot-first authoring.** Never embed remote URLs, API keys, or local filesystem paths in an `MV2` document. Declare overlays in `assets[]` and reference only by `assetSlot`.
8. **Determinism.** Same time + same `.mvn` = identical frame and audio. No `Math.random()`, no wall clock, no network at render time.
9. **Voice is the clock.** Stage 6 renders voice and records `movementTimings`; Stage 7 is voice-considering; Stage 8 owns the final master-clock lock. Light accents follow the locked beat; they do not set it.
10. **Visible approved reports + approval gates.** Every stage writes its report, begins `Status: Pending review`, changes to `Status: Approved` only after approval, and never passes a pending report downstream. `.md.json` says exactly the same things as its `.md`.
11. **Plain wording in reports and in the film.**
12. **16 audit gates.** Every used overlay asset needs valid license, attribution when required, resolution fit, offline local URI, and `credits.json` + `credits.md`.

**Subcategory-specific hard rules:**
- **Match light direction to the scene.** If the footage/key light comes from left, a flare should not blast in from an impossible right-side source unless the brief clearly calls for stylized unreality.
- **Use conservative opacity.** Light overlays usually sit around `0.08–0.28` depending on blend mode and frame brightness. If highlights clip or faces wash out, reduce opacity.
- **Choose blend mode by job.** `screen` is for additive light (leaks, flares, glows). `soft-light` is for gentle mood shaping. `overlay` is for stronger contrast pushes and should be used carefully.
- **Accents mark moments.** Use flares/glows at reveals, transitions, or emotional peaks. A constant full-strength flare across every scene becomes visual noise.
- **Protect readability.** Never place bright glow behind small text, thin icons, or key UI labels without checking contrast.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

### When it leads
Use light leaks/flares/glows as a lead choice when the brief asks for cinematic warmth, dreamy memory, premium reveal, music-energy, retro lens character, or a hopeful atmosphere. Examples: a brand film with sun-lit transitions, a launch reveal with a radial glow, a nostalgic montage with warm leaks.

### When it supports
Use as support when the main story is carried by footage or type but needs a small light cue: a soft radial glow behind a product, a vignette to focus attention, a subtle prism streak during a transition. The viewer should feel focus, not an effect.

### When it stays out
Stay out when the brief needs strict technical clarity, medical/legal seriousness, flat diagram readability, or a dark moody scene where added light would contradict the story. Also stay out when footage already contains strong natural lens flares.

### Decision by brief
- "Warm, hopeful, cinematic, premium reveal" → `radial-glow`, `light-leak-warm`, or `anamorphic-flare`.
- "Cool, tech, night, futuristic" → `light-leak-cool`, `prism-streak`, restrained `crt-scanlines` only when style fits.
- "Focus attention on center subject" → `vignette-cinema` or subtle `radial-glow`.
- "Documentary evidence, compliance, dashboard" → usually none; at most a very subtle vignette.

### Two-variant behavior
Version 1 can be cleaner and more natural (subtle vignette/radial glow). Version 2 can be more cinematic (warm leak or anamorphic flare) when the brief allows. Both keep the same story and ending.

---

## 4. The Film From Start to Finish (All 11 Stages)

### 1. Analyze Request
- **Decide/do:** Identify the emotional temperature (warm/cool), whether the brief implies real light sources, and which moments deserve emphasis. Note any small-text scenes that need protection.
- **Report path:** `<session-id>/REPORT/STAGE-1-Analyze-Request.md`
- **Approval gate:** "Here is what I understood…" Status `Pending review`.
- **Tool/report note:** Record light mood as a story observation.

### 2. Decide Methods & Config
- **Decide/do:** Lock Method + Purpose. Choose overlay slug(s), blend mode, opacity range, and where accents appear (global mood, reveal only, transition only). Give a short reason tied to source direction or emotional beat.
- **Report path:** `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` + `.md.json`
- **Approval gate:** "Here is what I made…" Pending review. `.md.json` matches `.md`.
- **Example decision:** "`radial-glow` in `screen` at low opacity behind the product reveal because the brief asks for a premium unveiling; no constant flare."

### 3. Research & Information Gathering
- **Decide/do:** Gather visual references for the light mood. If using stock footage, note where existing highlights already exist so overlays can match direction.
- **Report path:** `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md`
- **Approval gate:** Pending review then approved.
- **Tool:** `search_assets` for footage/overlay references when needed.

```js
await tools.opencode.search_assets({
  query: "warm cinematic light leak overlay",
  category: "textures-overlays",
  kind: "overlay",
  limit: 6,
  commercialSafeOnly: true
})
```

### 4. End-to-End Plan
- **Decide/do:** Map light accents to beats: opening mood, reveal accent, transition lift, ending settle. Assign one job per accent.
- **Report path:** `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` (`Design.md`, `Plan.md`, `Todo.md`, `Plan.json`)
- **Approval gate:** Pending review.

### 5. End-to-End Scripting (Voice & Clips)
- **Decide/do:** In `Clips.md`, mark reveal moments where glow/flare is allowed. Do not write overlay names in voice script.
- **Report path:** `<session-id>/REPORT/STAGE-5-Continuous-Script/` (`voice.md`, `Clips.md`, `Script.json`)
- **Approval gate:** Pending review.

### 6. Voice & Mastering
- **Decide/do:** Render voice and record `movementTimings`. Identify reveal words/pauses where a light accent can land.
- **Report path:** `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` + `.md.json` (`voiceProduction` + `movementTimings`)
- **Approval gate:** Pending review.

### 7. Clips & Motion
- **Decide/do:** Place overlay assets in `post.opticalOverlay` or as media layers. Set `blendMode` (`screen`/`soft-light`/`overlay`) and conservative opacity. Align direction with footage. Keep accents timed to reveal beats.
- **Report path:** `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` + `.md.json` (`clipDirection` + `timingReference`)
- **Approval gate:** Pending review.

### 8. Integrate & Sync
- **Decide/do:** Lock voice as clock. Sync accent peaks to approved beat moments. Confirm overlays are local and deterministic.
- **Report path:** `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` + `.md.json` (`integration` + `programs`)
- **Approval gate:** Pending review.

### 9. Review & Ingestion
- **Decide/do:** Check for washed-out faces, unreadable text, impossible light direction, and constant-flare fatigue. Fix only weak accents.
- **Report path:** `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` + `.md.json` (`summary` + `findings`)
- **Approval gate:** Pending review.

### 10. Production Prep
- **Decide/do:** Render both versions at normal delivery (480p, 30 fps, `normal`, 16:9). Verify no network assets, stable replay, and credits.
- **Report path:** `<session-id>/REPORT/STAGE-10-Production-Prep.md` + `.md.json` (`production` + `deliverables`)
- **Approval gate:** Pending review.

### 11. Present & Feedback
- **Decide/do:** Present with plain labels (for example "Soft glow" / "Cinematic flare"). Map feedback to opacity, slug, or placement changes.
- **Report path:** `<session-id>/REPORT/STAGE-11-Present-and-Feedback.md` + `.md.json` (`presentation` + `feedbackTranslation`)
- **Approval gate:** Pending review.

---

## 5. Asset Sourcing and Deterministic Generation Guide

### Built-in overlay slugs (preferred for determinism)
| Slug | Look | Best use |
|---|---|---|
| `light-leak-warm` | Warm edge leak | Nostalgia, hope, warm transitions |
| `light-leak-cool` | Cool edge leak | Tech, night, calm modern mood |
| `anamorphic-flare` | Horizontal cinematic flare | Premium reveal, lens character |
| `radial-glow` | Centered soft glow | Product/hero focus, reveal |
| `prism-streak` | Spectral streak | Creative energy, transition accent |
| `vignette-cinema` | Darkened edges | Focus, cinematic framing |
| `bokeh-soft` | Soft out-of-focus circles | Depth, gentle atmosphere |
| `crt-scanlines` | Scanline pattern | Retro screen mood (use sparingly) |

### Catalog/reference IDs
- `tool-remotion-effects` — motion/effect reference patterns.
- `tool-mixkit-overlays` — overlay reference/catalog source.

### Workflow
1. Search when you need an external overlay reference:
   ```js
   await tools.opencode.search_assets({
     query: "anamorphic lens flare overlay",
     category: "textures-overlays",
     kind: "overlay",
     limit: 6,
     commercialSafeOnly: true
   })
   ```
2. Pin a built-in generator overlay:
   ```js
   await tools.opencode.pin_asset({
     kind: "overlay",
     slotId: "overlay-glow-reveal",
     generator: { type: "overlay", id: "radial-glow", seed: 4401 },
     license: {
       "id": "Moven-Generated",
       "author": "Moven Studio",
       "attributionRequired": false
     }
   })
   ```
3. Resolve and inspect:
   ```js
   await tools.opencode.resolve_asset_slots({
     mv2: mv2Document,
     offlineOnly: true,
     commercialSafeOnly: true,
     useFileUris: true
   })
   await tools.opencode.inspect_locker({ kind: "overlay" })
   ```
4. Confirm manifest hash, local URI, and credits.

### Constraints
- Use `minWidth`/`minHeight` at or above delivery frame.
- Mark core mood overlays `required: true` when the look depends on them.
- `commercialSafeOnly: true` by default.
- If using a non-generated overlay, pin with license/author/source URL and attribution text when required.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example A — Premium product reveal with radial glow

**Raw user message (one line):**
> "Introduce our new wireless speaker with a calm premium reveal."

**`assets[]` slot declaration JSON:**
```json
[
  {
    "id": "overlay-glow-reveal",
    "kind": "overlay",
    "query": "soft radial glow behind premium product reveal",
    "source": "procedural",
    "required": true,
    "constraints": {
      "minWidth": 854,
      "minHeight": 480,
      "commercialSafeOnly": true
    },
    "license": {
      "id": "Moven-Generated",
      "author": "Moven Studio",
      "attributionRequired": false
    }
  },
  {
    "id": "img-speaker-hero",
    "kind": "image",
    "query": "wireless speaker studio hero photo",
    "source": "unresolved",
    "required": true,
    "constraints": {
      "aspect": "16:9",
      "minWidth": 1600,
      "minHeight": 900,
      "commercialSafeOnly": true
    },
    "license": { "id": "CC0-1.0" }
  }
]
```

**MV2 post + actor JSON:**
```json
{
  "post": {
    "lutAssetSlot": "lut-warm-editorial-daylight",
    "lutStrength": 0.22,
    "opticalOverlay": {
      "assetSlot": "overlay-glow-reveal",
      "blendMode": "screen",
      "opacity": 0.16
    }
  },
  "scenes": [
    {
      "id": "scene-reveal",
      "actors": [
        {
          "id": "speaker-hero",
          "kind": "media",
          "startSec": 0,
          "endSec": 5,
          "payload": {
            "kind": "media",
            "assetSlot": "img-speaker-hero",
            "mediaKind": "image",
            "fit": "cover",
            "edit": {
              "focalPoint": { "x": 0.5, "y": 0.48 },
              "kenBurns": {
                "fromZoom": 1.0,
                "toZoom": 1.05,
                "fromX": 0.5,
                "fromY": 0.5,
                "toX": 0.5,
                "toY": 0.48,
                "easing": "easeOutCubic"
              },
              "grade": {
                "exposure": 0.03,
                "contrast": 0.05,
                "highlights": -0.04
              }
            }
          }
        }
      ]
    }
  ]
}
```

**Tool calls:**
```js
await tools.opencode.pin_asset({
  kind: "overlay",
  slotId: "overlay-glow-reveal",
  generator: { type: "overlay", id: "radial-glow", seed: 4401 },
  license: { id: "Moven-Generated", author: "Moven Studio", attributionRequired: false }
})
await tools.opencode.resolve_asset_slots({
  mv2: mv2Document,
  offlineOnly: true,
  commercialSafeOnly: true,
  useFileUris: true
})
```

**Before/after:**
- **Weak:** drop a bright flare over the whole frame at `opacity: 0.6`; the speaker logo disappears.
- **Considered:** use `radial-glow` in `screen` at `0.16`, centered behind the product, so the reveal feels lit but readable.

### Example B — Warm documentary transition

**Raw user message (one line):**
> "Make a short film about a community garden coming back to life after winter."

**`assets[]` slot declaration JSON:**
```json
[
  {
    "id": "overlay-warm-leak",
    "kind": "overlay",
    "query": "warm light leak for hopeful seasonal transition",
    "source": "procedural",
    "required": true,
    "constraints": {
      "minWidth": 854,
      "minHeight": 480,
      "commercialSafeOnly": true
    },
    "license": {
      "id": "Moven-Generated",
      "author": "Moven Studio",
      "attributionRequired": false
    }
  },
  {
    "id": "vid-garden-hands",
    "kind": "video",
    "query": "hands planting seedlings in community garden spring",
    "source": "unresolved",
    "required": true,
    "constraints": {
      "aspect": "16:9",
      "minWidth": 1280,
      "minHeight": 720,
      "minDurationSec": 6,
      "commercialSafeOnly": true
    },
    "license": { "id": "CC0-1.0" }
  }
]
```

**MV2 JSON:**
```json
{
  "post": {
    "opticalOverlay": {
      "assetSlot": "overlay-warm-leak",
      "blendMode": "screen",
      "opacity": 0.14
    }
  },
  "scenes": [
    {
      "id": "scene-spring",
      "actors": [
        {
          "id": "garden-shot",
          "kind": "media",
          "startSec": 0,
          "endSec": 6,
          "payload": {
            "kind": "media",
            "assetSlot": "vid-garden-hands",
            "mediaKind": "video",
            "fit": "cover",
            "muted": true,
            "edit": {
              "trimInSec": 1.0,
              "trimOutSec": 7.0,
              "playbackRate": 1,
              "focalPoint": { "x": 0.52, "y": 0.58 },
              "kenBurns": {
                "fromZoom": 1.01,
                "toZoom": 1.04,
                "fromX": 0.5,
                "fromY": 0.55,
                "toX": 0.52,
                "toY": 0.58,
                "easing": "easeInOutSine"
              }
            }
          }
        }
      ]
    }
  ]
}
```

**Tool call:**
```js
await tools.opencode.pin_asset({
  kind: "overlay",
  slotId: "overlay-warm-leak",
  generator: { type: "overlay", id: "light-leak-warm", seed: 1203 },
  license: { id: "Moven-Generated", author: "Moven Studio", attributionRequired: false }
})
```

**Before/after:**
- **Weak:** use a cool blue leak over warm spring footage, making skin tones look strange.
- **Considered:** use `light-leak-warm` at low opacity so the light matches the story's return of warmth.

### Example C — Tech launch with controlled anamorphic flare

**Raw user message (one line):**
> "Show our new app launch with a sleek modern feel."

**`assets[]` slot declaration JSON:**
```json
[
  {
    "id": "overlay-anamorphic",
    "kind": "overlay",
    "query": "subtle anamorphic flare for modern app launch reveal",
    "source": "procedural",
    "required": false,
    "constraints": {
      "minWidth": 854,
      "minHeight": 480,
      "commercialSafeOnly": true
    },
    "license": {
      "id": "Moven-Generated",
      "author": "Moven Studio",
      "attributionRequired": false
    }
  },
  {
    "id": "img-app-mock",
    "kind": "image",
    "query": "mobile app interface screenshot clean modern",
    "source": "unresolved",
    "required": true,
    "constraints": {
      "aspect": "16:9",
      "minWidth": 1280,
      "minHeight": 720,
      "commercialSafeOnly": true
    },
    "license": { "id": "CC0-1.0" }
  }
]
```

**MV2 post JSON:**
```json
{
  "post": {
    "lutAssetSlot": "lut-nordic-clean-saas",
    "lutStrength": 0.3,
    "opticalOverlay": {
      "assetSlot": "overlay-anamorphic",
      "blendMode": "screen",
      "opacity": 0.1
    }
  }
}
```

**Tool call:**
```js
await tools.opencode.pin_asset({
  kind: "overlay",
  slotId: "overlay-anamorphic",
  generator: { type: "overlay", id: "anamorphic-flare", seed: 9910 },
  license: { id: "Moven-Generated", author: "Moven Studio", attributionRequired: false }
})
```

**Before/after:**
- **Weak:** add anamorphic flare and prism streak and scanlines together, turning a clean app launch into a noisy collage.
- **Considered:** one restrained anamorphic flare at reveal moment, low opacity, no competing overlays.

---

## 7. Craft Parameters and Tuning Guide

| Parameter | Where | Meaning | Good starting point | Overuse sign |
|---|---|---|---|---|
| `opacity` | `post.opticalOverlay.opacity` | Overlay visibility | `0.08–0.18` for flares/leaks; `0.12–0.24` for vignette/glow depending on frame | Highlights clip, faces wash out, text loses contrast |
| `blendMode` | `post.opticalOverlay.blendMode` | Blend math (how pixels combine) | `screen` for additive light; `soft-light` for mood; `overlay` for stronger contrast | `overlay` creates harsh hotspots |
| `assetSlot` | `post.opticalOverlay.assetSlot` | Which overlay is used | One primary overlay per look | Multiple stacked overlays create mud |
| `generator.id` | `pin_asset` overlay generator | Overlay character | Match to brief mood and light direction | Cool leak on warm scene feels wrong |
| `seed` | `pin_asset` generator | Deterministic variant | Fixed integer recorded in report | Untracked changes reduce audit clarity |
| `lutStrength` | `post.lutStrength` | Grade intensity interacting with glow | `0.2–0.45` | Heavy LUT plus bright flare crushes detail |
| `edit.grade.highlights` | media `edit.grade` | Highlight roll-off before overlay | `-0.1` to `0.0` | Bright areas blow out when flare added |
| `edit.grade.exposure` | media `edit.grade` | Overall brightness | `-0.05` to `0.05` | Overexposed scene + screen flare becomes white |
| `focalPoint` | media `edit.focalPoint` | Keeps subject as priority | Place on product/face | Glow pulls eye to empty corner |

**Tuning order:** choose direction/mood → pick one slug → set blend mode → start low opacity → check subject and text contrast → lock seed.

---

## 8. Two Versions That Stay on Brief

**Version 1 — Natural focus.**
Use `vignette-cinema` or a very subtle `radial-glow` in `soft-light`/`screen`. The light supports clarity and feels close to real.

**Version 2 — Cinematic accent.**
Use `light-leak-warm`, `light-leak-cool`, or `anamorphic-flare` as a reveal/transition accent with controlled opacity. More visible lens character, same story.

**Shared invariants:** same message, same facts, same scene meaning, same ending, same voice plan after Stage 6, same locked package for rerender.

---

## 9. Voice, Beat, and Silence

- **Stage 6:** Voice is rendered and `movementTimings` are recorded. Mark the reveal words where a glow can peak.
- **Stage 7:** Motion is voice-considering. A flare can rise on a key phrase but must not cover the subject while the line lands.
- **Stage 8:** Final master-clock lock owns timing. Light accents align to locked beat moments and remain deterministic.
- **Silence:** A brief visual glow can carry a pause only when the pause is intentional; otherwise let the frame settle quietly.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Simple fix |
|---|---|---|
| Using a bright flare over small text | Text becomes unreadable | Move accent away, lower opacity, or use vignette instead |
| Light direction conflicts with footage | Scene feels fake in a bad way | Match overlay direction to key light or choose neutral radial glow |
| Constant flare in every scene | Viewer gets tired and effect loses meaning | Reserve accents for reveals/transitions |
| Stacking many overlays | Muddy, overprocessed frame | Use one primary overlay and one clear job |
| Ignoring highlight clipping | Faces/products lose detail | Lower opacity, reduce exposure/highlights, keep `screen` subtle |
| Using stylized scanlines on serious brief | Tone mismatch | Pick neutral vignette/glow or no overlay |
| Unpinned overlay source | Non-deterministic/offline failure | Pin generator or licensed asset and resolve through locker |
| Missing license metadata | Audit gate fails | Record license/author/attribution in `assets[]` and pin call |

---

## 11. Audit Gates and Final Check Before Handoff

### Media/audio/licensing gates (6)
- **`asset-manifest-pinned`:** overlay slot resolves to valid SHA-256 manifest entry.
- **`license-attribution-complete`:** license/author/attribution present where required.
- **`media-resolution-floor`:** overlay meets frame constraints; no blurry upscale.
- **`video-fps-duration-fit`:** any video overlay covers required duration or loops intentionally.
- **`audio-lufs-headroom`:** visual accents do not disturb audio; mastered mix still passes.
- **`zero-network-at-render`:** local URI only.

### Motion/continuity gates (10) support
- Accents do not break subject continuity.
- Reveal timing matches voice beat.
- No flicker/randomness.
- Text/callouts remain readable.
- Version 1 and 2 keep same story structure.

### Final check
- [ ] Every accent has a plain reason (source direction or reveal beat).
- [ ] `assets[]` uses abstract IDs and no URL/path/key.
- [ ] Overlay is pinned/resolved and locker inspected.
- [ ] Blend mode and opacity are conservative.
- [ ] Light direction matches scene or is intentionally stylized and noted.
- [ ] Small text remains readable.
- [ ] Reports and `.md.json` sidecars agree.
- [ ] `credits.json` and `credits.md` are complete.
- [ ] No runtime/word-count/scene-count targets appear anywhere.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

| User says | Director interprets | Action |
|---|---|---|
| "The flare is too much." | Opacity/blend too strong | Lower opacity or switch from `overlay` to `screen`/`soft-light` |
| "It feels fake." | Direction or style mismatch | Match light direction, switch to `radial-glow`/`vignette-cinema`, or remove |
| "Can it feel warmer?" | Mood needs warm accent | Use `light-leak-warm` with low `screen` opacity |
| "I can't read the text." | Contrast lost under glow | Reduce opacity, reposition accent, or limit to non-text shots |
| "Make it sharper / 1080p." | Higher-quality re-render | Re-render the same locked `.mvn` checksum at higher quality |

```js
await tools.opencode.plan_modification({
  feedback: "The light flare is covering the headline in version 2.",
  feedbackId: "fb-stage11-light-01",
  timestampSec: 3.2,
  selectedVariantId: "v2",
  project: mvnProject
})

await tools.opencode.apply_modification({
  project: mvnProject,
  plan: modificationPlan,
  feedback: "The light flare is covering the headline in version 2.",
  feedbackId: "fb-stage11-light-01"
})

await tools.opencode.rollback_modification({ project: mvnProject, revisionId: "rev-previous" })
await tools.opencode.list_revisions({ project: mvnProject })
```

Rules: change only the affected accent; keep report/sidecar in sync; return changed report to `Pending review` until re-approved; higher-quality requests re-render the same locked `.mvn` checksum.
