# Skill 17 — Smoke, Dust & Particles — Complete End-to-End Motion Film Guide

> **Subcategory:** Smoke, dust & particles
> **Source category:** Textures and overlays
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/`
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`

---

## 1. In Plain Words

**Smoke, dust, and particles are moving atmosphere layers.** They add depth, air, and physical presence: dust floating in a light beam, smoke drifting behind a subject, embers rising from heat, or a restrained celebratory burst.

This subcategory covers overlay slugs (`dust-motes`, `smoke-plume`, `ember-sparks`, `starfield-drift`) and deterministic particle presets (`preset-particles-dust`, `preset-particles-network`, `preset-particles-launch-confetti`) or an explicit `particleEmitter` / `bakedParticles` recipe. The viewer should feel *space and motion in the air*, not a busy screen.

**What the viewer should feel:** the scene has depth and atmosphere, like air exists between the camera and subject.

**What the viewer should take away:** one clear mood cue (warmth, grit, wonder, celebration) that supports the message.

**The one rule that governs it:** particles must create depth or meaning; if they just add movement everywhere, remove them.

---

## 2. Rules That Never Change

1. **No runtime, length, word-count, scene-count, or quota targets anywhere.** Judge particle use by scene need and beat. Technical values like particle count, opacity, speed, fps, and seed are fine.
2. **One composer-only user experience.** The director chooses particle type, density, speed, and placement silently. Never ask the user to tune emitters.
3. **Normal delivery is already chosen silently:** 480p / 30 fps / `normal` / 16:9. Higher quality is a later re-render of the same locked `.mvn` package (same checksum), never a new program.
4. **Default 2 finished films** from one brief; 1–4 only when explicitly requested. Same message, same facts, same ending — different making.
5. **Assets are author-owned, not user-owned.** The director decides overlay/preset/source/license and records the reason.
6. **`.mvs` = meaning/script; `.mv`/`.mv2` = motion/clip program; `.mvn` = final deterministic bundle.** Remotion is the deterministic preview/export core.
7. **Slot-first authoring.** Never embed remote URLs, API keys, or local filesystem paths in an `MV2` document. Declare particle/overlay assets in `assets[]` and reference by `assetSlot`.
8. **Determinism.** Same time + same `.mvn` = identical frame and audio. No `Math.random()`, no wall clock, no network at render time. Particle motion must be seeded or baked.
9. **Voice is the clock.** Stage 6 renders voice and records `movementTimings`; Stage 7 is voice-considering; Stage 8 owns the final master-clock lock.
10. **Visible approved reports + approval gates.** Every stage writes its report, begins `Status: Pending review`, changes to `Status: Approved` only after approval, and never passes a pending report downstream. `.md.json` says exactly the same things as its `.md`.
11. **Plain wording in reports and in the film.**
12. **16 audit gates.** Every used asset needs valid license, attribution when required, resolution fit, offline local URI, and `credits.json` + `credits.md`.

**Subcategory-specific hard rules:**
- **Deterministic motion only.** Use `seed` for generators/presets, or baked particle data. Never use runtime random values.
- **Depth parallax is subtle.** Particles closer to camera can move slightly faster/larger; distant particles slower/smaller. Keep it gentle so it supports depth, not dizziness.
- **Restraint is mandatory.** Density, speed, and opacity must stay low enough that text and subjects remain clear.
- **Match physics to mood.** Dust drifts slowly, smoke rolls softly, embers rise, confetti falls/bursts briefly. Wrong motion breaks trust.
- **Protect readability and performance.** Avoid dense particle fields behind small text or detailed UI. Prefer overlays/presets over heavy custom simulations.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

### When it leads
Lead when atmosphere is central: a workshop with dust in light, a dramatic smoke-backed reveal, a celebratory launch confetti moment, a space/tech starfield mood. The particle layer is a named art-direction choice.

### When it supports
Support when the scene needs depth or life: faint dust motes over a still photo, subtle starfield drift behind a tech headline, light smoke behind a product hero. The effect should be felt more than seen.

### When it stays out
Stay out for clean data visuals, dense text screens, compliance/medical clarity, or when footage already has natural particles. Also avoid confetti/embers when the brief is serious.

### Decision by brief
- "Craft, workshop, archival, tactile" → `dust-motes` at low density.
- "Energy, heat, intensity" → `ember-sparks` sparingly.
- "Mystery, reveal, depth" → `smoke-plume` with slow drift.
- "Tech, wonder, night" → `starfield-drift` or `preset-particles-network`.
- "Celebration, launch milestone" → `preset-particles-launch-confetti` only at the moment of celebration.

### Two-variant behavior
Version 1 uses calmer atmosphere (dust/starfield, lower density). Version 2 uses a stronger but still controlled cue (smoke/embers/confetti accent) when brief supports it. Same story, same facts, same ending.

---

## 4. The Film From Start to Finish (All 11 Stages)

### 1. Analyze Request
- **Decide/do:** Identify mood cues: gritty, warm, celebratory, dreamy, technical, serious. Decide if atmosphere adds depth or distracts.
- **Report path:** `<session-id>/REPORT/STAGE-1-Analyze-Request.md`
- **Approval gate:** "Here is what I understood…" Status `Pending review`.

### 2. Decide Methods & Config
- **Decide/do:** Lock Method + Purpose. Choose overlay slug or particle preset, density/speed/opacity, seed, and placement. Give plain reason.
- **Report path:** `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` + `.md.json`
- **Approval gate:** "Here is what I made…" Pending review.
- **Example:** "`dust-motes` at low opacity to add depth to workshop footage; seeded for deterministic replay."

### 3. Research & Information Gathering
- **Decide/do:** Confirm the real-world context (workshop dust is plausible; confetti only for celebration). Gather references if needed.
- **Report path:** `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md`
- **Approval gate:** Pending review.
- **Tool:** search for references when needed.

```js
await tools.opencode.search_assets({
  query: "subtle dust particles overlay",
  category: "textures-overlays",
  kind: "overlay",
  limit: 6,
  commercialSafeOnly: true
})
```

### 4. End-to-End Plan
- **Decide/do:** Assign particle job per scene: background depth, reveal accent, celebration beat. Plan parallax layer (near/far) where useful.
- **Report path:** `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` (`Design.md`, `Plan.md`, `Todo.md`, `Plan.json`)
- **Approval gate:** Pending review.

### 5. End-to-End Scripting (Voice & Clips)
- **Decide/do:** Mark beats where particles appear/disappear. Keep voice script human; no emitter terms.
- **Report path:** `<session-id>/REPORT/STAGE-5-Continuous-Script/` (`voice.md`, `Clips.md`, `Script.json`)
- **Approval gate:** Pending review.

### 6. Voice & Mastering
- **Decide/do:** Render voice and record `movementTimings`. Note celebration/reveal moments for confetti or ember accents.
- **Report path:** `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` + `.md.json` (`voiceProduction` + `movementTimings`)
- **Approval gate:** Pending review.

### 7. Clips & Motion
- **Decide/do:** Add overlay or particle actor. Use seeded deterministic settings. Keep motion slow and readable. Ensure particles do not cross key faces/text.
- **Report path:** `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` + `.md.json` (`clipDirection` + `timingReference`)
- **Approval gate:** Pending review.

### 8. Integrate & Sync
- **Decide/do:** Lock to voice clock. If confetti/ember burst marks a beat, align it to the locked timing. Confirm local deterministic assets.
- **Report path:** `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` + `.md.json` (`integration` + `programs`)
- **Approval gate:** Pending review.

### 9. Review & Ingestion
- **Decide/do:** Check for distraction, readability loss, wrong mood physics, and non-deterministic behavior. Reduce density first.
- **Report path:** `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` + `.md.json` (`summary` + `findings`)
- **Approval gate:** Pending review.

### 10. Production Prep
- **Decide/do:** Render both versions at normal delivery (480p, 30 fps, `normal`, 16:9). Verify deterministic replay and offline assets.
- **Report path:** `<session-id>/REPORT/STAGE-10-Production-Prep.md` + `.md.json` (`production` + `deliverables`)
- **Approval gate:** Pending review.

### 11. Present & Feedback
- **Decide/do:** Present plain labels (for example "Quiet dust" / "Celebration burst"). Map feedback to density/opacity/type changes.
- **Report path:** `<session-id>/REPORT/STAGE-11-Present-and-Feedback.md` + `.md.json` (`presentation` + `feedbackTranslation`)
- **Approval gate:** Pending review.

---

## 5. Asset Sourcing and Deterministic Generation Guide

### Built-in overlay slugs
| Slug | Look | Best use |
|---|---|---|
| `dust-motes` | Floating dust specks | Workshop, archival, warm light beams |
| `smoke-plume` | Soft drifting smoke | Depth, drama, reveal backdrop |
| `ember-sparks` | Rising sparks | Heat, energy, forge/campfire mood |
| `starfield-drift` | Slow drifting stars | Tech wonder, night sky, space metaphor |

### Deterministic particle presets / recipes
| ID / pattern | Use | Notes |
|---|---|---|
| `preset-particles-dust` | Subtle dust field | Seeded, low density, slow drift |
| `preset-particles-network` | Connected nodes/particles | Tech/data mood, keep sparse |
| `preset-particles-launch-confetti` | Short celebration burst | Use only at a clear win moment |
| `particleEmitter` | Custom deterministic emitter | Must include fixed seed and bounded count |
| `bakedParticles` | Precomputed particle frames/data | Best for exact replay and review |

### Catalog/reference IDs
- `tool-footagecrate` — particles/overlay reference source.
- `tool-tsparticles` — particle pattern reference (implementation must be deterministic/baked for Moven).

### Workflow
```js
await tools.opencode.pin_asset({
  kind: "overlay",
  slotId: "overlay-dust-main",
  generator: { type: "overlay", id: "dust-motes", seed: 7711 },
  license: { id: "Moven-Generated", author: "Moven Studio", attributionRequired: false }
})

await tools.opencode.resolve_asset_slots({
  mv2: mv2Document,
  offlineOnly: true,
  commercialSafeOnly: true,
  useFileUris: true
})

await tools.opencode.inspect_locker({ kind: "overlay" })
```

For preset-based particles, store the recipe in MV2 (deterministic fields) and pin any referenced generated overlay/texture asset. If using external stock particle footage, pin it with license metadata and require alpha/duration constraints.

### Constraints
- `minWidth`/`minHeight` >= delivery frame.
- `requireAlpha: true` when overlay must composite cleanly over footage.
- `minDurationSec` for video particle plates must cover the actor duration after trims/speed.
- `commercialSafeOnly: true` by default.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example A — Workshop craft film with dust motes

**Raw user message (one line):**
> "Show how our ceramic mugs are made by hand in our small studio."

**`assets[]` slot declaration JSON:**
```json
[
  {
    "id": "overlay-dust-main",
    "kind": "overlay",
    "query": "subtle floating dust motes in warm workshop light",
    "source": "procedural",
    "required": true,
    "constraints": {
      "minWidth": 854,
      "minHeight": 480,
      "requireAlpha": true,
      "commercialSafeOnly": true
    },
    "license": {
      "id": "Moven-Generated",
      "author": "Moven Studio",
      "attributionRequired": false
    }
  },
  {
    "id": "vid-ceramic-hands",
    "kind": "video",
    "query": "potter hands shaping ceramic mug in workshop",
    "source": "unresolved",
    "required": true,
    "constraints": {
      "aspect": "16:9",
      "minWidth": 1280,
      "minHeight": 720,
      "minDurationSec": 7,
      "commercialSafeOnly": true
    },
    "license": { "id": "CC0-1.0" }
  }
]
```

**MV2 actor + post JSON:**
```json
{
  "post": {
    "opticalOverlay": {
      "assetSlot": "overlay-dust-main",
      "blendMode": "screen",
      "opacity": 0.12
    }
  },
  "scenes": [
    {
      "id": "scene-workshop",
      "actors": [
        {
          "id": "workshop-shot",
          "kind": "media",
          "startSec": 0,
          "endSec": 7,
          "payload": {
            "kind": "media",
            "assetSlot": "vid-ceramic-hands",
            "mediaKind": "video",
            "fit": "cover",
            "muted": true,
            "edit": {
              "trimInSec": 2,
              "trimOutSec": 9,
              "playbackRate": 1,
              "focalPoint": { "x": 0.46, "y": 0.54 },
              "kenBurns": {
                "fromZoom": 1.02,
                "toZoom": 1.06,
                "fromX": 0.45,
                "fromY": 0.52,
                "toX": 0.47,
                "toY": 0.54,
                "easing": "easeInOutSine"
              },
              "grade": {
                "temperature": 0.08,
                "contrast": 0.05,
                "highlights": -0.06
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
  slotId: "overlay-dust-main",
  generator: { type: "overlay", id: "dust-motes", seed: 7711 },
  license: { id: "Moven-Generated", author: "Moven Studio", attributionRequired: false }
})
await tools.opencode.resolve_asset_slots({ mv2: mv2Document, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })
```

**Before/after:**
- **Weak:** fill the frame with fast bright particles so the hands disappear.
- **Considered:** low-density dust motes at `0.12` opacity with slow drift, adding air and depth while hands remain the subject.

### Example B — Launch celebration with deterministic confetti

**Raw user message (one line):**
> "Announce that our app reached one million users. Make it feel like a real celebration."

**`assets[]` slot declaration JSON:**
```json
[
  {
    "id": "overlay-confetti",
    "kind": "overlay",
    "query": "celebration confetti burst overlay transparent",
    "source": "procedural",
    "required": true,
    "constraints": {
      "minWidth": 854,
      "minHeight": 480,
      "requireAlpha": true,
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

**MV2 particle actor JSON (deterministic preset/recipe):**
```json
{
  "scenes": [
    {
      "id": "scene-celebration",
      "actors": [
        {
          "id": "confetti-burst",
          "kind": "particleEmitter",
          "startSec": 4.2,
          "endSec": 6.2,
          "payload": {
            "kind": "particleEmitter",
            "presetId": "preset-particles-launch-confetti",
            "seed": 1000001,
            "origin": { "x": 0.5, "y": 0.2 },
            "spread": 0.9,
            "count": 120,
            "gravity": 0.35,
            "velocity": 0.8,
            "opacity": 0.75,
            "blendMode": "normal"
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
  slotId: "overlay-confetti",
  generator: { type: "overlay", id: "ember-sparks", seed: 1000001 },
  license: { id: "Moven-Generated", author: "Moven Studio", attributionRequired: false }
})
```

**Before/after:**
- **Weak:** run confetti through the whole film, including serious setup lines.
- **Considered:** trigger a short confetti burst only at the milestone reveal, seeded for identical replay.

*Note:* choose the confetti-capable preset/recipe supported by the active runtime; if only overlay slugs are available, use a pinned celebratory overlay timed to the reveal beat.

### Example C — Tech product with starfield depth

**Raw user message (one line):**
> "Explain our data security platform in a calm, confident way."

**`assets[]` slot declaration JSON:**
```json
[
  {
    "id": "overlay-starfield",
    "kind": "overlay",
    "query": "subtle starfield drift dark tech background",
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

**MV2 post JSON:**
```json
{
  "post": {
    "lutAssetSlot": "lut-cobalt-graphite-dark",
    "lutStrength": 0.28,
    "opticalOverlay": {
      "assetSlot": "overlay-starfield",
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
  slotId: "overlay-starfield",
  generator: { type: "overlay", id: "starfield-drift", seed: 5202 },
  license: { id: "Moven-Generated", author: "Moven Studio", attributionRequired: false }
})
```

**Before/after:**
- **Weak:** add dense network particles and sparks over security copy, making it feel chaotic.
- **Considered:** very subtle starfield drift at low opacity to suggest depth while keeping the message calm.

---

## 7. Craft Parameters and Tuning Guide

| Parameter | Where | Meaning | Good starting point | Overuse sign |
|---|---|---|---|---|
| `opacity` | overlay/post or particle payload | Visibility of particles | `0.06–0.16` for dust/starfield; `0.12–0.24` for smoke; brief bursts higher for confetti | Subject obscured, noisy frame |
| `seed` | generator/preset/emitter | Deterministic motion pattern | Fixed integer per asset/scene | Untracked seed changes harm reproducibility |
| `count` | `particleEmitter.count` | Number of particles | Low to moderate; keep frame readable | Busy, flickery, hard to read |
| `velocity` | emitter/preset | Speed of movement | Slow for dust/smoke; medium for embers; burst for confetti | Distracting motion |
| `gravity` | emitter/preset | Pull direction/strength | Small positive for confetti, near zero/negative for embers/smoke | Unnatural motion |
| `spread` | emitter/preset | Emission width | Match scene composition | Particles cover wrong areas |
| `origin` | emitter/preset | Emission point | Place off-center or behind subject as needed | Burst blocks face/text |
| `blendMode` | overlay/emitter | Composite mode | `screen` for light specks; `normal` for confetti | Additive blowout |
| `requireAlpha` | `assets[].constraints` | Transparency needed | `true` for overlays/plates | Black boxes around particles |
| `minDurationSec` | `assets[].constraints` | Coverage for video plates | >= actor use after trim/speed | Particle plate ends early |

**Tuning order:** choose mood → choose slug/preset → set seed → lower density/opacity → check readability → check beat alignment.

---

## 8. Two Versions That Stay on Brief

**Version 1 — Quiet atmosphere.**
Uses `dust-motes` or `starfield-drift` with low opacity and slow movement. Depth is subtle.

**Version 2 — Expressive atmosphere.**
Uses `smoke-plume`, `ember-sparks`, or a short `preset-particles-launch-confetti` accent when appropriate. More visible energy, still controlled.

**Shared invariants:** same message, facts, scene meaning, ending, voice plan after Stage 6, and same locked package for rerenders.

---

## 9. Voice, Beat, and Silence

- **Stage 6:** Voice rendered; `movementTimings` recorded. Identify moments where a burst or atmospheric swell is justified.
- **Stage 7:** Motion is voice-considering. Particle movement should support spoken rhythm (slow during calm lines, brief lift at reveal).
- **Stage 8:** Final master-clock lock. Any burst is placed on locked time, not guessed.
- **Silence:** Particles can drift gently during a pause, but density should not increase to "fill" silence.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Simple fix |
|---|---|---|
| Too many particles | Hides subject and text | Reduce `count` and opacity first |
| Random/non-seeded motion | Breaks determinism | Use fixed `seed` or `bakedParticles` |
| Confetti during serious message | Tone mismatch | Reserve confetti for real celebration beats |
| Fast particles over calm voice | Visual rhythm fights audio | Slow velocity and reduce density |
| No alpha on particle plate | Black edges appear | Set `requireAlpha: true` and verify asset |
| Particles block faces or captions | Key information lost | Move origin/layer behind subject; keep safe zones clear |
| Using wrong physics | Feels fake | Dust drifts, embers rise, smoke rolls, confetti falls |
| External particle video not pinned | Offline render fails | Pin asset, resolve slots, inspect locker |

---

## 11. Audit Gates and Final Check Before Handoff

### Media/audio/licensing gates (6)
- **`asset-manifest-pinned`:** overlay/particle assets resolved with valid SHA-256.
- **`license-attribution-complete`:** license metadata present; attribution when required.
- **`media-resolution-floor`:** assets meet `minWidth`/`minHeight`.
- **`video-fps-duration-fit`:** particle video plates cover duration after trim/speed or loop intentionally.
- **`audio-lufs-headroom`:** no audio impact; master still passes.
- **`zero-network-at-render`:** local URIs only.

### Motion/continuity gates (10) support
- Deterministic motion (same frame every render).
- No readability loss.
- Particle mood matches story tone.
- Burst timing aligns to locked beat.
- Version 1/2 share same story.

### Final check
- [ ] Particle purpose is named plainly.
- [ ] Seed/preset is fixed and recorded.
- [ ] `assets[]` has no URLs/paths/keys.
- [ ] Resolve/inspect confirms local locker blobs.
- [ ] Density and opacity preserve readability.
- [ ] Motion physics matches mood.
- [ ] Reports and `.md.json` sidecars agree.
- [ ] Credits files include particle/overlay assets.
- [ ] No runtime/word-count/scene-count targets appear anywhere.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

| User says | Director interprets | Action |
|---|---|---|
| "Too much going on." | Density/opacity too high | Reduce count, slow velocity, lower opacity |
| "It feels flat." | Needs depth | Add subtle `dust-motes` or `starfield-drift` at low opacity |
| "The celebration should pop more." | Reveal accent too weak | Add short confetti burst at the milestone beat |
| "Particles cover the text." | Layering/readability issue | Move behind subject, reduce area, or remove on text scenes |
| "Make it sharper / 1080p." | Higher-quality re-render | Re-render the same locked `.mvn` checksum at higher quality |

```js
await tools.opencode.plan_modification({
  feedback: "The dust is distracting in the close-up. Make it calmer.",
  feedbackId: "fb-stage11-particles-01",
  timestampSec: 1.8,
  selectedVariantId: "v1",
  project: mvnProject
})

await tools.opencode.apply_modification({
  project: mvnProject,
  plan: modificationPlan,
  feedback: "The dust is distracting in the close-up. Make it calmer.",
  feedbackId: "fb-stage11-particles-01"
})

await tools.opencode.rollback_modification({ project: mvnProject, revisionId: "rev-previous" })
await tools.opencode.list_revisions({ project: mvnProject })
```

Rules: adjust only the affected particle layer; keep report/sidecar in sync; changed report returns to `Pending review` until re-approved; higher-quality requests re-render the same locked `.mvn` checksum.
