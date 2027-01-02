# Skill 18 — Glitch & Displacement — Complete End-to-End Motion Film Guide

> **Subcategory:** Glitch & displacement
> **Source category:** Textures and overlays
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/`
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`

---

## 1. In Plain Words

**Glitch and displacement are controlled picture distortions.** They bend, split, ripple, or break an image for a moment to signal a shift: a digital hiccup, a tension spike, a transition, a memory fracture, or a stylized beat.

This subcategory covers displacement slugs (`wave-h`, `wave-v`, `turbulence`, `rgb-split-bars`, `pixel-blocks`, `radial-ripple`, `scan-glitch`, `chromatic-grid`), `post.displacementMap`, `edit.displacement` with `scalePx` and `progressTrack`, and optional `audio.foleyHits` `glitch` sync. The viewer should feel *a deliberate break with meaning*, not a random broken file.

**What the viewer should feel:** a moment of disruption that matches the story's tension, change, or digital character.

**What the viewer should take away:** the glitch marked something important — a shift, error, reveal, or impact.

**The one rule that governs it:** distortion must be justified by the story and used with restraint; never make the message hard to read or uncomfortable to watch.

---

## 2. Rules That Never Change

1. **No runtime, length, word-count, scene-count, or quota targets anywhere.** Judge distortion by beat and meaning. Technical values like `scalePx`, opacity, fps, seed, and dB are fine.
2. **One composer-only user experience.** The director chooses whether/where glitch is used silently. Never ask the user to pick displacement maps or intensity values.
3. **Normal delivery is already chosen silently:** 480p / 30 fps / `normal` / 16:9. Higher quality is a later re-render of the same locked `.mvn` package (same checksum), never a new program.
4. **Default 2 finished films** from one brief; 1–4 only when explicitly requested. Same message, same facts, same ending — different making.
5. **Assets are author-owned, not user-owned.** The director decides displacement slug, strength, timing, license, and reason.
6. **`.mvs` = meaning/script; `.mv`/`.mv2` = motion/clip program; `.mvn` = final deterministic bundle.** Remotion is the deterministic preview/export core.
7. **Slot-first authoring.** Never embed remote URLs, API keys, or local filesystem paths in an `MV2` document. Declare displacement assets in `assets[]` and reference by `assetSlot`.
8. **Determinism.** Same time + same `.mvn` = identical frame and audio. No `Math.random()`, no wall clock, no network at render time.
9. **Voice is the clock.** Stage 6 renders voice and records `movementTimings`; Stage 7 is voice-considering; Stage 8 owns the final master-clock lock. Glitch accents follow locked beats.
10. **Visible approved reports + approval gates.** Every stage writes its report, begins `Status: Pending review`, changes to `Status: Approved` only after approval, and never passes a pending report downstream. `.md.json` says exactly the same things as its `.md`.
11. **Plain wording in reports and in the film.**
12. **16 audit gates.** Every used asset needs valid license, attribution when required, resolution fit, offline local URI, and `credits.json` + `credits.md`.

**Subcategory-specific hard rules:**
- **Narrative justification required.** Every glitch/displacement moment must map to a story reason: error, impact, transition, memory break, signal interference, or stylized digital mood.
- **Accessibility restraint.** Avoid rapid flashing, extreme flicker, or violent shaking. Keep distortion brief and readable. Do not create strobe-like effects.
- **Protect the message.** Key text, faces, and product details must remain legible before/after the distortion. If a glitch obscures meaning, reduce `scalePx` or shorten the moment.
- **Use deterministic control.** Drive distortion with known assets, fixed seeds, explicit `scalePx`, and `progressTrack` values tied to timeline.
- **Audio sync is optional but precise.** When used, `audio.foleyHits` `glitch` must align to the same beat as the visual distortion and stay subtle in the mix.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

### When it leads
Lead when the brief's identity is digital, edgy, interrupted, cyber, experimental, or about error/recovery. The distortion is part of the visual language and appears at planned beats.

### When it supports
Support when a mostly clean film needs one or two small disruption cues: a quick scan glitch at a transition, a mild radial ripple on an impact, a tiny RGB split on a beat. The main story remains clear.

### When it stays out
Stay out for calm, trustworthy, medical, legal, children's, accessibility-sensitive, or premium-luxury briefs where distortion would feel cheap or confusing. Also stay out when the film has no narrative reason for breakage.

### Decision by brief
- "Tech glitch, signal error, cyber" → `scan-glitch`, `rgb-split-bars`, `pixel-blocks` (restrained).
- "Energy wave, impact ripple" → `radial-ripple`, `wave-h`/`wave-v`.
- "Organic distortion, dream/memory shift" → `turbulence` with low `scalePx`.
- "Clean corporate, health, finance trust" → usually none.

### Two-variant behavior
Version 1 can be almost clean with one subtle transition ripple. Version 2 can use a more visible but still controlled glitch accent at the same story beat. Same message, same facts, same ending.

---

## 4. The Film From Start to Finish (All 11 Stages)

### 1. Analyze Request
- **Decide/do:** Identify whether the brief contains tension, digital error, disruption, or stylized edge. If not, mark glitch as "stays out."
- **Report path:** `<session-id>/REPORT/STAGE-1-Analyze-Request.md`
- **Approval gate:** "Here is what I understood…" Status `Pending review`.

### 2. Decide Methods & Config
- **Decide/do:** Lock Method + Purpose. Choose displacement slug, where it appears, `scalePx` range, progress track plan, and whether a `glitch` foley hit is justified. Record reason.
- **Report path:** `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` + `.md.json`
- **Approval gate:** "Here is what I made…" Pending review.
- **Example:** "`scan-glitch` at the error-to-fix beat, `scalePx` small, one `glitch` foley hit at low gain to mark the shift."

### 3. Research & Information Gathering
- **Decide/do:** Confirm visual references for the intended glitch style. For real product UI stories, ensure distortion does not misrepresent actual interface behavior.
- **Report path:** `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md`
- **Approval gate:** Pending review.

### 4. End-to-End Plan
- **Decide/do:** Map distortion moments to story beats. Define entry/exit (quick in, quick out). Plan no-glitch zones for key text.
- **Report path:** `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` (`Design.md`, `Plan.md`, `Todo.md`, `Plan.json`)
- **Approval gate:** Pending review.

### 5. End-to-End Scripting (Voice & Clips)
- **Decide/do:** In `Clips.md`, mark exact beat for distortion. Keep voice clear and human; do not mention effect names.
- **Report path:** `<session-id>/REPORT/STAGE-5-Continuous-Script/` (`voice.md`, `Clips.md`, `Script.json`)
- **Approval gate:** Pending review.

### 6. Voice & Mastering
- **Decide/do:** Render voice and record `movementTimings`. Place any glitch accent on a beat that supports the spoken line.
- **Report path:** `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` + `.md.json` (`voiceProduction` + `movementTimings`)
- **Approval gate:** Pending review.

### 7. Clips & Motion
- **Decide/do:** Add `post.displacementMap` for global momentary distortion or `edit.displacement` for actor-level distortion. Set `scalePx` conservatively and animate via `progressTrack`. If used, add `audio.foleyHits` with `fx: "glitch"`.
- **Report path:** `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` + `.md.json` (`clipDirection` + `timingReference`)
- **Approval gate:** Pending review.

### 8. Integrate & Sync
- **Decide/do:** Lock voice clock. Align visual distortion and `glitch` foley hit to the same locked moment. Confirm assets resolve locally.
- **Report path:** `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` + `.md.json` (`integration` + `programs`)
- **Approval gate:** Pending review.

### 9. Review & Ingestion
- **Decide/do:** Check readability, flicker, comfort, and narrative clarity. Remove any distortion that feels random.
- **Report path:** `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` + `.md.json` (`summary` + `findings`)
- **Approval gate:** Pending review.

### 10. Production Prep
- **Decide/do:** Render both versions at normal delivery (480p, 30 fps, `normal`, 16:9). Verify deterministic replay and offline assets.
- **Report path:** `<session-id>/REPORT/STAGE-10-Production-Prep.md` + `.md.json` (`production` + `deliverables`)
- **Approval gate:** Pending review.

### 11. Present & Feedback
- **Decide/do:** Present plain labels (for example "Subtle shift" / "Digital glitch"). Map feedback to scale/timing/preset changes.
- **Report path:** `<session-id>/REPORT/STAGE-11-Present-and-Feedback.md` + `.md.json` (`presentation` + `feedbackTranslation`)
- **Approval gate:** Pending review.

---

## 5. Asset Sourcing and Deterministic Generation Guide

### Built-in displacement slugs
| Slug | Look | Best use |
|---|---|---|
| `wave-h` | Horizontal wave distortion | Signal wobble, transition |
| `wave-v` | Vertical wave distortion | Scan interference, tension |
| `turbulence` | Organic noisy displacement | Memory shift, dreamlike break |
| `rgb-split-bars` | RGB split bars | Digital glitch accent |
| `pixel-blocks` | Blocky breakup | Data corruption cue |
| `radial-ripple` | Ripple from center | Impact, reveal pulse |
| `scan-glitch` | Scanline interruption | Tech/error moment |
| `chromatic-grid` | Grid-based chromatic distortion | Stylized digital system feel |

### Catalog/reference IDs
- `tool-gl-transitions` — transition/displacement reference.
- `tool-lygia-shaders` — shader/displacement reference (use only as catalog inspiration; final Moven assets must be deterministic and pinned).

### Workflow
```js
await tools.opencode.pin_asset({
  kind: "displacement",
  slotId: "disp-scan-main",
  generator: { type: "displacement", id: "scan-glitch", seed: 909 },
  license: { id: "Moven-Generated", author: "Moven Studio", attributionRequired: false }
})

await tools.opencode.resolve_asset_slots({
  mv2: mv2Document,
  offlineOnly: true,
  commercialSafeOnly: true,
  useFileUris: true
})

await tools.opencode.inspect_locker({ kind: "displacement" })
```

For audio sync, pin a built-in SFX if needed:
```js
await tools.opencode.pin_asset({
  kind: "audio_sfx",
  slotId: "sfx-glitch-hit",
  generator: { type: "sfx", id: "glitch", durationSec: 0.35, seed: 909 },
  license: { id: "Moven-Generated", author: "Moven Studio", attributionRequired: false }
})
```

### Constraints
- `minWidth`/`minHeight` at or above delivery frame.
- `commercialSafeOnly: true`.
- Displacement assets should be pinned and local before render.
- Keep `glitch` SFX short and low gain; it supports the visual beat, not a jump scare.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example A — Tech error-to-fix reveal

**Raw user message (one line):**
> "Explain how our app detects a sync error and fixes it automatically."

**`assets[]` slot declaration JSON:**
```json
[
  {
    "id": "disp-scan-main",
    "kind": "displacement",
    "query": "scan glitch displacement map for digital error moment",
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
    "id": "sfx-glitch-hit",
    "kind": "audio_sfx",
    "query": "short digital glitch hit",
    "source": "procedural",
    "required": false,
    "constraints": {
      "minDurationSec": 0.2,
      "commercialSafeOnly": true
    },
    "license": {
      "id": "Moven-Generated",
      "author": "Moven Studio",
      "attributionRequired": false
    }
  },
  {
    "id": "img-app-ui",
    "kind": "image",
    "query": "clean mobile app dashboard screenshot",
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

**MV2 actor + post + audio JSON:**
```json
{
  "post": {
    "displacementMap": {
      "assetSlot": "disp-scan-main"
    }
  },
  "scenes": [
    {
      "id": "scene-error-fix",
      "actors": [
        {
          "id": "ui-shot",
          "kind": "media",
          "startSec": 0,
          "endSec": 5,
          "payload": {
            "kind": "media",
            "assetSlot": "img-app-ui",
            "mediaKind": "image",
            "fit": "contain",
            "edit": {
              "focalPoint": { "x": 0.5, "y": 0.45 },
              "displacement": {
                "assetSlot": "disp-scan-main",
                "scalePx": 6,
                "progressTrack": [0, 0, 1, 0, 0]
              }
            }
          }
        }
      ]
    }
  ],
  "audio": {
    "bpm": 90,
    "t0": 0,
    "masterGainDb": -1,
    "fadeOutSec": 0.4,
    "seed": 909,
    "loudnessTargetLufs": -14,
    "foleyHits": [
      {
        "id": "hit-glitch-01",
        "fx": "glitch",
        "atSec": 2.1,
        "dur": 0.25,
        "vel": 0.35,
        "pitch": 1,
        "pan": 0
      }
    ],
    "stems": [
      {
        "id": "sfx-glitch-stem",
        "role": "sfx",
        "assetSlot": "sfx-glitch-hit",
        "startSec": 2.1,
        "gainDb": -18,
        "pan": 0,
        "loop": false,
        "fadeInSec": 0.01,
        "fadeOutSec": 0.08
      }
    ]
  }
}
```

**Tool calls:**
```js
await tools.opencode.pin_asset({
  kind: "displacement",
  slotId: "disp-scan-main",
  generator: { type: "displacement", id: "scan-glitch", seed: 909 },
  license: { id: "Moven-Generated", author: "Moven Studio", attributionRequired: false }
})
await tools.opencode.pin_asset({
  kind: "audio_sfx",
  slotId: "sfx-glitch-hit",
  generator: { type: "sfx", id: "glitch", durationSec: 0.35, seed: 909 },
  license: { id: "Moven-Generated", author: "Moven Studio", attributionRequired: false }
})
await tools.opencode.resolve_asset_slots({ mv2: mv2Document, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })
```

**Before/after:**
- **Weak:** shake and glitch the UI for half the film, making the product look broken.
- **Considered:** one small scan-glitch at the error moment (`scalePx: 6`), synced with a low `glitch` hit, then return to a clean stable frame.

### Example B — Documentary memory fracture

**Raw user message (one line):**
> "Tell a story about a city rebuilding after a blackout."

**`assets[]` slot declaration JSON:**
```json
[
  {
    "id": "disp-turbulence-main",
    "kind": "displacement",
    "query": "soft turbulence displacement map for memory shift",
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
  }
]
```

**MV2 JSON:**
```json
{
  "post": {
    "displacementMap": {
      "assetSlot": "disp-turbulence-main"
    }
  },
  "scenes": [
    {
      "id": "scene-blackout-memory",
      "actors": [
        {
          "id": "city-image",
          "kind": "media",
          "startSec": 0,
          "endSec": 4.5,
          "payload": {
            "kind": "media",
            "assetSlot": "img-city-night",
            "mediaKind": "image",
            "fit": "cover",
            "edit": {
              "focalPoint": { "x": 0.5, "y": 0.5 },
              "displacement": {
                "assetSlot": "disp-turbulence-main",
                "scalePx": 10,
                "progressTrack": [0, 0.3, 1, 0.2, 0]
              },
              "grade": {
                "contrast": 0.08,
                "saturation": -0.12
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
  kind: "displacement",
  slotId: "disp-turbulence-main",
  generator: { type: "displacement", id: "turbulence", seed: 313 },
  license: { id: "Moven-Generated", author: "Moven Studio", attributionRequired: false }
})
```

**Before/after:**
- **Weak:** use harsh pixel blocks on sensitive documentary footage.
- **Considered:** use low `turbulence` displacement briefly to suggest memory disruption, then settle into stable rebuilding shots.

### Example C — Music/event promo with radial ripple

**Raw user message (one line):**
> "Promote our campus music night with energetic but clear visuals."

**`assets[]` slot declaration JSON:**
```json
[
  {
    "id": "disp-ripple",
    "kind": "displacement",
    "query": "radial ripple displacement for beat impact",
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
  }
]
```

**MV2 JSON:**
```json
{
  "post": {
    "displacementMap": {
      "assetSlot": "disp-ripple"
    }
  },
  "scenes": [
    {
      "id": "scene-drop",
      "actors": [
        {
          "id": "poster-hero",
          "kind": "media",
          "startSec": 0,
          "endSec": 4,
          "payload": {
            "kind": "media",
            "assetSlot": "img-event-poster",
            "mediaKind": "image",
            "fit": "cover",
            "edit": {
              "displacement": {
                "assetSlot": "disp-ripple",
                "scalePx": 8,
                "progressTrack": [0, 1, 0.2, 0]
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
  kind: "displacement",
  slotId: "disp-ripple",
  generator: { type: "displacement", id: "radial-ripple", seed: 707 },
  license: { id: "Moven-Generated", author: "Moven Studio", attributionRequired: false }
})
```

**Before/after:**
- **Weak:** constant chromatic-grid distortion makes date/time unreadable.
- **Considered:** one radial ripple on the beat impact, then stable layout so event details remain clear.

---

## 7. Craft Parameters and Tuning Guide

| Parameter | Where | Meaning | Good starting point | Overuse sign |
|---|---|---|---|---|
| `scalePx` | `edit.displacement.scalePx` | Distortion strength in pixels | `4–10` subtle; `10–18` only for strong stylized moments | Text warps, faces bend unnaturally |
| `progressTrack` | `edit.displacement.progressTrack` | Distortion amount over time | `[0, 0, 1, 0, 0]` for a brief hit | Long high values create fatigue |
| `assetSlot` | `post.displacementMap` / `edit.displacement.assetSlot` | Which displacement map is used | One map per moment | Mixed maps feel random |
| `generator.id` | `pin_asset` displacement generator | Distortion character | Match story reason | Pixel blocks on calm brand film feels wrong |
| `seed` | generator | Deterministic variant | Fixed integer recorded in report | Untracked changes hurt reproducibility |
| `audio.foleyHits[].fx` | `audio.foleyHits` | SFX type | `"glitch"` only when justified | Random glitch sounds confuse |
| `audio.foleyHits[].vel` | `audio.foleyHits` | Hit intensity (0–1 style value) | `0.2–0.45` | Harsh, jumpy audio |
| `gainDb` | audio stem | SFX level | `-22` to `-14` dB under mix context | SFX dominates voice/music |
| `opacity` / `blendMode` (if layered) | media/edit or overlay | Visual intensity | Keep low and brief | Muddy, unreadable frame |

**Tuning order:** choose story beat → choose map → set small `scalePx` → shape short `progressTrack` → optionally add low glitch SFX → verify readability and comfort.

---

## 8. Two Versions That Stay on Brief

**Version 1 — Subtle disruption.**
Use `radial-ripple` or `turbulence` at low `scalePx` on one transition beat. Mostly clean.

**Version 2 — Bolder glitch accent.**
Use `scan-glitch`, `rgb-split-bars`, or `pixel-blocks` at a still-controlled `scalePx` on the same beat, optionally with a low `glitch` foley hit. Same message and ending.

**Shared invariants:** same facts, same scene meaning, same voice plan after Stage 6, same ending, same locked package for rerenders.

---

## 9. Voice, Beat, and Silence

- **Stage 6:** Voice renders and `movementTimings` are recorded. Pick a spoken beat where disruption means something.
- **Stage 7:** Motion is voice-considering. Glitch should land on a word/impact, not during important explanatory lines.
- **Stage 8:** Final master-clock lock. `progressTrack` and any `audio.foleyHits.atSec` align to locked time.
- **Silence:** A brief distortion can punctuate a pause, but avoid repeated flicker in silence.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Simple fix |
|---|---|---|
| Glitching without story reason | Feels random and cheap | Tie every distortion to a named beat meaning |
| High `scalePx` over text | Message becomes unreadable | Lower scale, shorten moment, keep text zones clean |
| Constant flicker/glitch | Fatiguing and accessibility risk | Use one or two brief accents with clear rest |
| Audio glitch hit too loud | Distracts from voice | Lower `vel` and set stem `gainDb` lower |
| Mismatched visual and audio timing | Feels sloppy | Align `atSec` to the same locked beat as `progressTrack` peak |
| Using glitch on trust-heavy brief | Undermines credibility | Remove distortion or use mild ripple only |
| Unpinned displacement asset | Non-deterministic/offline failure | Pin generator output and resolve slots |
| Missing license/credits metadata | Audit fails | Record license in assets and include credits |

---

## 11. Audit Gates and Final Check Before Handoff

### Media/audio/licensing gates (6)
- **`asset-manifest-pinned`:** displacement/SFX assets resolve with valid SHA-256.
- **`license-attribution-complete`:** license metadata present; attribution when required.
- **`media-resolution-floor`:** displacement maps meet frame constraints.
- **`video-fps-duration-fit`:** any time-based media used around effect covers needed duration.
- **`audio-lufs-headroom`:** glitch SFX does not push mix past target/true peak limits.
- **`zero-network-at-render`:** local URIs only.

### Motion/continuity gates (10) support
- Distortion is deterministic and repeatable.
- No accidental meaning change.
- Text/subject readability preserved.
- Timing aligned to voice/master clock.
- Accessibility restraint (no strobe-like behavior).

### Final check
- [ ] Every glitch/displacement has a plain story reason.
- [ ] `assets[]` uses abstract IDs; no URLs/paths/keys.
- [ ] Displacement/SFX assets pinned, resolved, inspected.
- [ ] `scalePx` and `progressTrack` are restrained.
- [ ] `audio.foleyHits` glitch (if used) is low and beat-aligned.
- [ ] No flicker-heavy or unreadable frames.
- [ ] Reports and `.md.json` sidecars agree.
- [ ] Credits files include used assets.
- [ ] No runtime/word-count/scene-count targets appear anywhere.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

| User says | Director interprets | Action |
|---|---|---|
| "The glitch is too strong." | Scale/time too high | Lower `scalePx`, shorten `progressTrack` peak |
| "It feels random." | No clear beat meaning | Move effect to a justified moment or remove |
| "I can't read the screen." | Distortion harms legibility | Reduce strength, avoid text area, or switch to radial ripple |
| "The sound is annoying." | SFX too loud or sharp | Lower `vel`/`gainDb`, shorten `dur`, or remove hit |
| "Make it sharper / 1080p." | Higher-quality re-render | Re-render the same locked `.mvn` checksum at higher quality |

```js
await tools.opencode.plan_modification({
  feedback: "The glitch effect makes the app screen hard to read. Tone it down.",
  feedbackId: "fb-stage11-glitch-01",
  timestampSec: 2.1,
  selectedVariantId: "v2",
  project: mvnProject
})

await tools.opencode.apply_modification({
  project: mvnProject,
  plan: modificationPlan,
  feedback: "The glitch effect makes the app screen hard to read. Tone it down.",
  feedbackId: "fb-stage11-glitch-01"
})

await tools.opencode.rollback_modification({ project: mvnProject, revisionId: "rev-previous" })
await tools.opencode.list_revisions({ project: mvnProject })
```

Rules: change only the affected distortion/sfx moment; keep report/sidecar in sync; changed report returns to `Pending review` until re-approved; higher-quality requests re-render the same locked `.mvn` checksum.
