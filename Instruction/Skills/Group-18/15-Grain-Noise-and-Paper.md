# Skill 15 — Grain, Noise & Paper — Complete End-to-End Motion Film Guide

> **Subcategory:** Grain, noise & paper
> **Source category:** Textures and overlays
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/`
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`

---

## 1. In Plain Words

**Grain, noise, and paper are the quiet skin of a frame.** They add a fine, controlled texture on top of clean digital images so gradients do not look plastic, flat color does not band (show visible stripes where a smooth fade should be), and the picture feels like it belongs to one material world.

This subcategory covers three related jobs: film-style grain that makes motion feel photographic, micro noise that breaks up smooth digital gradients, and paper or fiber texture that makes a frame feel printed, tactile, or handmade. The viewer should feel *material and cohesion*, not "an effect was added."

**What the viewer should feel:** the frame feels finished and physical, like a real surface under light, without noticing a filter.

**What the viewer should take away:** one consistent visual finish that makes the whole film feel made from the same stock.

**The one rule that governs it:** texture supports the picture; if the viewer notices the grain before the subject, the grain is too strong.

---

## 2. Rules That Never Change

1. **No runtime, length, word-count, scene-count, or quota targets anywhere.** Judge texture by what the frame needs. Technical values like opacity, resolution, seed, fps, and LUFS are fine.
2. **One composer-only user experience.** The director chooses grain/noise/paper silently from the brief. Never ask the user to pick a preset, intensity slider, blend mode, or "film look."
3. **Normal delivery is already chosen silently:** 480p / 30 fps / `normal` / 16:9. Higher quality is a later re-render of the same locked `.mvn` package (same checksum), never a new program.
4. **Default 2 finished films** from one brief; 1–4 only when explicitly requested. Same message, same facts, same ending — different making. The two versions may use different texture character, but both must stay on brief.
5. **Assets are author-owned, not user-owned.** The director decides the generator preset, opacity, blend mode, and reason, and records the reason in the report.
6. **`.mvs` = meaning/script; `.mv`/`.mv2` = motion/clip program; `.mvn` = final deterministic bundle.** Remotion is the deterministic preview/export core.
7. **Slot-first authoring.** Never embed remote URLs, API keys, or local filesystem paths in an `MV2` document. Declare texture assets in `assets[]` and reference only by `assetSlot`.
8. **Determinism.** Same time + same `.mvn` = identical frame and audio. No `Math.random()`, no wall clock, no network at render time. Grain must come from a seeded generator or a pinned locked blob.
9. **Voice is the clock.** Stage 6 renders voice and records `movementTimings`; Stage 7 is voice-considering; Stage 8 owns the final master-clock lock. Texture never changes timing.
10. **Visible approved reports + approval gates.** Every stage writes its report, begins `Status: Pending review`, changes to `Status: Approved` only after approval, and never passes a pending report downstream. `.md.json` says exactly the same things as its `.md`.
11. **Plain wording in reports and in the film.**
12. **16 audit gates.** Every used texture asset needs valid license, attribution when required, resolution fit, offline local URI, and `credits.json` + `credits.md`.

**Subcategory-specific hard rules:**
- **Grain is global or scene-level, never random per frame.** Use a deterministic generator preset with an explicit `seed`, or a pinned overlay blob resolved through `AssetLocker`.
- **Use texture to solve a real problem.** The reason must name the problem: gradient banding, flat digital color, paper-story mood, archival feel, or material unity. "It looks cinematic" is not a reason.
- **Opacity stays conservative.** Start low. A fine grain overlay usually sits around `0.04–0.12` in `soft-light` or `overlay`; paper fiber can sit around `0.06–0.18` depending on artwork. If edges, faces, or small text look dirty, reduce it.
- **Match the texture to the image.** Fine 35mm-style grain fits clean footage and product shots. Coarse 16mm grain fits archival or rougher stories. Paper fiber fits editorial, collage, or print-inspired frames. Do not mix conflicting stocks without a reason.
- **Resolution must cover the frame.** A texture that tiles visibly or scales up blurry breaks the finish. Declare `minWidth`/`minHeight` constraints or use a procedural generator that scales cleanly.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

### When it leads
Use grain/noise/paper as a lead visual choice when the brief clearly wants a tactile, printed, archival, analog, or handmade feeling: a brand manifesto on paper texture, a documentary memory with film grain, a product story that needs a premium matte finish, or a poster-like editorial frame. The texture becomes part of the art direction and is named in Stage 2.

### When it supports
Use it as a support layer when the main story is carried by footage, type, or UI, but the frame needs cohesion or gradient anti-banding. In this mode the texture is barely visible; it keeps large color fields smooth and unifies mixed media.

### When it stays out
Stay out when the brief needs crisp UI clarity, clinical precision, small data labels, code, medical/device accuracy, or a clean flat-vector look where texture would read as dirt. Also stay out when the source footage already has strong natural grain and another layer would make it noisy.

### Decision by brief
- "Warm, human, editorial, printed, handmade, archival, filmic" → consider paper fiber or fine/coarse grain.
- "Clean SaaS, dashboard, sharp product UI, technical diagram" → use micro-matte noise only for anti-banding, or none.
- "Luxury, tactile, premium material" → fine grain at low opacity, matched to grade.
- "Playful vector explainer" → usually none; if needed, micro-matte only.

### Two-variant behavior
Version 1 and Version 2 keep the same subject, message, and ending. Version 1 may use a quieter, cleaner finish (micro-matte or fine 35mm). Version 2 may use a more visible material character (paper fiber or coarse 16mm) if the brief supports it. If the brief is strict and technical, both versions stay subtle and differ in another making choice.

---

## 4. The Film From Start to Finish (All 11 Stages)

### 1. Analyze Request
- **Decide/do:** Read the brief for material cues: filmic, archival, printed, tactile, clean, digital, premium, handmade. Note any risk areas (small UI text, charts, faces) where texture must stay light.
- **Report path:** `<session-id>/REPORT/STAGE-1-Analyze-Request.md`
- **Approval gate:** Write "Here is what I understood…" and wait for approval. Status starts `Pending review`.
- **Tool/report note:** No asset tool call yet. Record the texture opportunity as a plain observation, not a setting.

### 2. Decide Methods & Config
- **Decide/do:** Lock Method + Purpose from the brief. Choose whether grain/noise/paper leads, supports, or stays out. Pick the exact generator preset (`noise-fine-35mm`, `noise-coarse-16mm`, `noise-paper-fiber`, or `noise-micro-matte`), blend mode (`soft-light` or `overlay`), starting opacity, and a deterministic seed. Give a short reason tied to the brief.
- **Report path:** `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` + `.md.json`
- **Approval gate:** "Here is what I made…" Status `Pending review` until approved. `.md.json` must match the `.md`.
- **Example decision record (inside report):** "Texture: `noise-micro-matte` at low opacity in `soft-light` to prevent gradient banding on the dark hero background; seed fixed for replay."

### 3. Research & Information Gathering
- **Decide/do:** Verify any visual reference claims (era, print style, film stock mood). If the brief references a real archival period, confirm the look is appropriate. Collect license-safe references for paper/film mood.
- **Report path:** `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md`
- **Approval gate:** Pending review, then approved before Stage 4 reads it.
- **Tool:** Use `search_assets` only when you need a real texture reference or an external overlay candidate; prefer built-in generators for noise.

### 4. End-to-End Plan
- **Decide/do:** Plan where texture appears: global post overlay, specific scene background, or paper surface behind type. Assign one job per use (anti-banding, material unity, archival cue). Write the two-version difference.
- **Report path:** `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` (`Design.md`, `Plan.md`, `Todo.md`, `Plan.json`)
- **Approval gate:** All Stage 4 files pending until approved. `Plan.json` must agree with the markdown plan.

### 5. End-to-End Scripting (Voice & Clips)
- **Decide/do:** In `Clips.md`, mark which scenes carry the texture and why. Keep voice wording free of technical filter names. In `Script.json`, keep texture as visual direction, not spoken content.
- **Report path:** `<session-id>/REPORT/STAGE-5-Continuous-Script/` (`voice.md`, `Clips.md`, `Script.json`)
- **Approval gate:** Pending review, then approved.

### 6. Voice & Mastering
- **Decide/do:** Render voice and record `movementTimings`. Texture does not affect voice, but note any quiet archival/paper mood that the voice pacing should respect.
- **Report path:** `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` + `.md.json` (`voiceProduction` + `movementTimings`)
- **Approval gate:** Pending review. Stage 7 may not start until approved.

### 7. Clips & Motion
- **Decide/do:** Place the texture asset as a global `post.opticalOverlay` or as a `media` layer with `blendMode`/`opacity` in `edit`. Keep it behind legible text. Confirm focal points and small type remain clean.
- **Report path:** `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` + `.md.json` (`clipDirection` + `timingReference`)
- **Approval gate:** Pending review.

### 8. Integrate & Sync
- **Decide/do:** Lock the voice as the clock. Ensure texture does not flicker (deterministic seed) and does not compete with motion. Confirm the overlay resolves to a local locked URI in the final program.
- **Report path:** `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` + `.md.json` (`integration` + `programs`)
- **Approval gate:** Pending review.

### 9. Review & Ingestion
- **Decide/do:** Check for visible tiling, crawling noise, dirty edges on text, over-grain on faces, and banding that still remains. Fix the weakest texture decision only.
- **Report path:** `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` + `.md.json` (`summary` + `findings`)
- **Approval gate:** Pending review.

### 10. Production Prep
- **Decide/do:** Render both versions at normal delivery (480p, 30 fps, `normal`, 16:9). Verify deterministic replay, offline asset resolution, credits, and that texture looks the same on re-render.
- **Report path:** `<session-id>/REPORT/STAGE-10-Production-Prep.md` + `.md.json` (`production` + `deliverables`)
- **Approval gate:** Pending review.

### 11. Present & Feedback
- **Decide/do:** Show both versions with short plain labels (for example "Cleaner finish" / "Paper finish"). If feedback asks for "more texture" or "less grain," map it to a small opacity/preset edit via `plan_modification`.
- **Report path:** `<session-id>/REPORT/STAGE-11-Present-and-Feedback.md` + `.md.json` (`presentation` + `feedbackTranslation`)
- **Approval gate:** Pending review.

---

## 5. Asset Sourcing and Deterministic Generation Guide

### Preferred source: built-in deterministic generators
For noise/grain/paper, prefer `pin_asset` with `generator.type: 'noise'`. This is deterministic, offline, license-clean, and scales to the needed resolution.

| Generator ID | Look | Best use |
|---|---|---|
| `noise-fine-35mm` | Fine, even photographic grain | Product films, clean live action, premium matte finish |
| `noise-coarse-16mm` | Larger, rougher grain | Archival, documentary memory, gritty human stories |
| `noise-paper-fiber` | Soft fiber/pulp texture | Editorial, print-inspired, collage, manifesto cards |
| `noise-micro-matte` | Very subtle dither-like matte noise | Gradient anti-banding on flat backgrounds and UI |

### Catalog/reference IDs (for search or reference only)
- `tool-ambientcg-textures` — texture reference/catalog source.
- `tool-texture-labs` — paper/film texture reference source.
- `tool-ffmpeg-noise` — deterministic noise generation reference.

### Workflow
1. **Search (when needed):** `search_assets({ query: "paper fiber texture subtle", category: "textures-overlays", kind: "overlay", limit: 6, commercialSafeOnly: true })`
2. **Pin deterministic generator:**
   ```json
   {
     "kind": "overlay",
     "slotId": "texture-grain-main",
     "generator": {
       "type": "noise",
       "id": "noise-fine-35mm",
       "seed": 202701
     },
     "license": {
       "id": "Moven-Generated",
       "author": "Moven Studio",
       "attributionRequired": false
     }
   }
   ```
3. **Declare the slot in `MV2.assets[]`:** abstract ID, semantic query, constraints, license.
4. **Resolve:** `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`
5. **Inspect:** `inspect_locker({ kind: "overlay" })` to confirm the blob is pinned and local.
6. **Credits:** ensure `credits.json` and `credits.md` include the generated asset entry.

### Constraints and checks
- Set `minWidth`/`minHeight` to the delivery frame size or higher so the texture does not upscale badly.
- Use `required: true` when the texture is part of the core look; use `required: false` only for optional polish.
- Prefer `commercialSafeOnly: true`.
- After resolve, confirm the manifest entry has a 64-hex SHA-256 hash and a local/offline URI.
- If using an external paper scan instead of a generator, pin it with `pin_asset` and record license/author/source URL.

### Offline parity
The resolved texture must be a local `AssetLocker` blob before compile. No remote URL may reach render time. The same seed + same generator ID must produce the same result.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example A — Premium product film with anti-banding

**Raw user message (one line):**
> "Make a clean product film for our aluminum water bottle. Calm, premium, no loud hype."

**Chosen texture decision:** `noise-micro-matte` as a global support layer to prevent gradient banding on dark studio backgrounds. Version 1 uses micro-matte; Version 2 uses fine 35mm at slightly more visible opacity but still quiet.

**`assets[]` slot declaration JSON:**
```json
[
  {
    "id": "texture-grain-main",
    "kind": "overlay",
    "query": "subtle micro matte noise texture for gradient anti-banding",
    "source": "procedural",
    "required": true,
    "constraints": {
      "minWidth": 854,
      "minHeight": 480,
      "commercialSafeOnly": true
    },
    "preferredProviders": ["generator"],
    "license": {
      "id": "Moven-Generated",
      "author": "Moven Studio",
      "attributionRequired": false,
      "attributionText": "Procedural noise texture generated in Moven Studio."
    }
  },
  {
    "id": "img-bottle-hero",
    "kind": "image",
    "query": "aluminum water bottle studio product photo dark background",
    "source": "unresolved",
    "required": true,
    "constraints": {
      "aspect": "16:9",
      "minWidth": 1280,
      "minHeight": 720,
      "commercialSafeOnly": true
    },
    "license": {
      "id": "CC0-1.0"
    }
  }
]
```

**MV2 post + actor JSON (exact field names):**
```json
{
  "post": {
    "lutAssetSlot": "lut-nordic-clean",
    "lutStrength": 0.35,
    "opticalOverlay": {
      "assetSlot": "texture-grain-main",
      "blendMode": "soft-light",
      "opacity": 0.06
    }
  },
  "scenes": [
    {
      "id": "scene-hero",
      "actors": [
        {
          "id": "hero-image",
          "kind": "media",
          "startSec": 0,
          "endSec": 6,
          "payload": {
            "kind": "media",
            "assetSlot": "img-bottle-hero",
            "mediaKind": "image",
            "fit": "cover",
            "edit": {
              "focalPoint": { "x": 0.5, "y": 0.45 },
              "kenBurns": {
                "fromZoom": 1.0,
                "toZoom": 1.04,
                "fromX": 0.5,
                "fromY": 0.45,
                "toX": 0.5,
                "toY": 0.47,
                "easing": "easeInOutSine"
              },
              "grade": {
                "contrast": 0.06,
                "saturation": -0.04,
                "highlights": -0.05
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
await tools.opencode.search_assets({
  query: "aluminum water bottle studio product photo dark background",
  category: "photos-png-cutouts",
  kind: "image",
  limit: 6,
  commercialSafeOnly: true
})

await tools.opencode.pin_asset({
  kind: "overlay",
  slotId: "texture-grain-main",
  generator: { type: "noise", id: "noise-micro-matte", seed: 202701 },
  license: {
    id: "Moven-Generated",
    author: "Moven Studio",
    attributionRequired: false,
    attributionText: "Procedural noise texture generated in Moven Studio."
  }
})

await tools.opencode.resolve_asset_slots({
  mv2: mv2Document,
  offlineOnly: true,
  commercialSafeOnly: true,
  useFileUris: true
})

await tools.opencode.inspect_locker({ kind: "overlay" })
```

**Before/after:**
- **Weak:** add a heavy grain overlay at `opacity: 0.35` in `overlay` mode "for a cinematic look." The bottle edges look dirty and the dark gradient shows crawling speckles.
- **Considered:** use `noise-micro-matte` at `opacity: 0.06` in `soft-light` with a fixed seed to smooth the gradient and unify the grade. The viewer feels a clean premium surface, not an effect.

### Example B — Archival documentary memory

**Raw user message (one line):**
> "Tell the story of our family bakery's first shop opening, using old photos and a warm voice."

**Chosen texture decision:** `noise-coarse-16mm` for Version 2 (archival memory) and `noise-fine-35mm` for Version 1 (gentle memory). Texture supports the story's age without hiding faces.

**`assets[]` slot declaration JSON:**
```json
[
  {
    "id": "texture-archive-grain",
    "kind": "overlay",
    "query": "coarse 16mm film grain for archival photo sequence",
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
    "id": "img-bakery-archive",
    "kind": "image",
    "query": "old bakery storefront black and white family photo",
    "source": "unresolved",
    "required": true,
    "constraints": {
      "aspect": "4:3",
      "minWidth": 1200,
      "minHeight": 900,
      "commercialSafeOnly": true
    },
    "license": {
      "id": "CC-BY-4.0",
      "author": "Archive contributor",
      "attributionRequired": true,
      "attributionText": "Archive photo by Archive contributor, CC BY 4.0."
    }
  }
]
```

**MV2 actor + post JSON:**
```json
{
  "post": {
    "lutAssetSlot": "lut-sepia-archival",
    "lutStrength": 0.45,
    "opticalOverlay": {
      "assetSlot": "texture-archive-grain",
      "blendMode": "overlay",
      "opacity": 0.1
    }
  },
  "scenes": [
    {
      "id": "scene-archive",
      "actors": [
        {
          "id": "archive-photo",
          "kind": "media",
          "startSec": 0,
          "endSec": 5.5,
          "payload": {
            "kind": "media",
            "assetSlot": "img-bakery-archive",
            "mediaKind": "image",
            "fit": "cover",
            "edit": {
              "focalPoint": { "x": 0.48, "y": 0.4 },
              "kenBurns": {
                "fromZoom": 1.02,
                "toZoom": 1.08,
                "fromX": 0.48,
                "fromY": 0.42,
                "toX": 0.52,
                "toY": 0.4,
                "easing": "easeInOutSine"
              },
              "grade": {
                "contrast": 0.08,
                "saturation": -0.25,
                "highlights": -0.08,
                "shadows": 0.05,
                "vignette": 0.12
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
  slotId: "texture-archive-grain",
  generator: { type: "noise", id: "noise-coarse-16mm", seed: 16016 },
  license: {
    id: "Moven-Generated",
    author: "Moven Studio",
    attributionRequired: false
  }
})
```

**Before/after:**
- **Weak:** use coarse grain over a small face photo at high opacity, making eyes and smiles hard to read.
- **Considered:** keep coarse grain at `0.10` in `overlay`, add a gentle vignette and sepia LUT, and keep the focal point on the faces so the memory feels old but human.

### Example C — Editorial paper manifesto

**Raw user message (one line):**
> "Create a bold manifesto film for a local print workshop. It should feel handmade and confident."

**Chosen texture decision:** `noise-paper-fiber` as a visible material layer. It leads the look because the brief says "print workshop" and "handmade."

**`assets[]` slot declaration JSON:**
```json
[
  {
    "id": "texture-paper-main",
    "kind": "overlay",
    "query": "paper fiber texture handmade print surface",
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

**MV2 post JSON:**
```json
{
  "post": {
    "lutAssetSlot": "lut-warm-editorial-daylight",
    "lutStrength": 0.28,
    "opticalOverlay": {
      "assetSlot": "texture-paper-main",
      "blendMode": "soft-light",
      "opacity": 0.14
    }
  }
}
```

**Tool call:**
```js
await tools.opencode.pin_asset({
  kind: "overlay",
  slotId: "texture-paper-main",
  generator: { type: "noise", id: "noise-paper-fiber", seed: 8081 },
  license: {
    id: "Moven-Generated",
    author: "Moven Studio",
    attributionRequired: false
  }
})
```

**Before/after:**
- **Weak:** place paper texture over every frame including small captions, making text look fuzzy.
- **Considered:** use paper fiber globally at `0.14` but keep caption backgrounds solid and high-contrast; the frame feels printed while words stay readable.

---

## 7. Craft Parameters and Tuning Guide

| Parameter | Where | Meaning | Good starting point | Overuse sign |
|---|---|---|---|---|
| `post.opticalOverlay.opacity` | `post.opticalOverlay` | How visible the texture layer is | `0.04–0.08` micro-matte, `0.06–0.12` fine grain, `0.08–0.16` paper fiber | Faces look dirty, text edges sparkle, viewer notices "filter" |
| `blendMode` | `post.opticalOverlay.blendMode` | How texture mixes with pixels | `soft-light` for gentle cohesion; `overlay` for stronger contrast texture | `overlay` blows out highlights or crushes shadows |
| `generator.id` | `pin_asset` generator | Texture character | `noise-micro-matte` for UI/clean work; `noise-fine-35mm` for photo; `noise-coarse-16mm` for archival; `noise-paper-fiber` for print | Coarse grain on clean UI looks broken |
| `seed` | `pin_asset` generator | Deterministic pattern selection | Any fixed integer recorded in report (e.g. `202701`) | Missing seed makes reruns harder to reason about; changing seed without note breaks audit clarity |
| `minWidth` / `minHeight` | `assets[].constraints` | Resolution floor | At least delivery frame size; larger for heavy zooms | Tiling, blur, or visible upscale |
| `lutStrength` | `post.lutStrength` | Grade intensity under texture | `0.2–0.5` for most looks | Strong LUT plus strong grain makes mud |
| `edit.grade.contrast` | media `edit.grade` | Local contrast before/with texture | `-0.05` to `0.1` | Too much contrast makes grain harsh |
| `edit.grade.saturation` | media `edit.grade` | Color intensity | `-0.3` to `0.1` depending on brief | Desaturated + heavy grain can look accidentally gloomy |
| `focalPoint` | media `edit.focalPoint` | Keeps subject priority | Set on faces/products before adding texture | Texture draws eye away from unfocused composition |

**Tuning order:** choose preset → set blend mode → set low opacity → check text/faces → check gradients → adjust grade → lock seed.

---

## 8. Two Versions That Stay on Brief

**Version 1 — Cleaner finish.**
Uses `noise-micro-matte` or `noise-fine-35mm` at lower opacity. The texture is mainly there for cohesion and anti-banding. Camera/type choices can be calmer.

**Version 2 — More material finish.**
Uses `noise-fine-35mm`, `noise-coarse-16mm`, or `noise-paper-fiber` (only when brief supports it) with slightly more visible texture. The frame feels more tactile or archival, but the same facts, message, and ending remain.

**Shared invariants:** same subject, same spoken message, same scene order meaning, same ending, same factual claims, same locked voice plan after Stage 6, same `.mvn` package for a given re-render request, same normal delivery defaults.

---

## 9. Voice, Beat, and Silence

Grain/noise/paper is visual finish, not timing. It must never drive pacing.

- **Stage 6:** Voice is rendered and `movementTimings` are recorded in the Stage 6 report sidecar. Texture decisions are already made, but they do not alter timing.
- **Stage 7:** Motion is voice-considering. If a line is quiet or intimate, a paper or fine-grain finish can support the mood, but the cut still follows the spoken beat.
- **Stage 8:** Final master-clock lock owns timing. The texture overlay remains constant/deterministic across the locked timeline; no animated noise that desyncs meaning.
- **Silence:** A pause in speech should feel intentional. Texture can remain steady during silence; it should not "fill" silence with visual busyness.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Simple fix |
|---|---|---|
| Adding heavy grain to every frame by default | Makes the film look dirty and hides detail | Start at low opacity and name the real problem the texture solves |
| Using coarse 16mm grain on crisp UI | Small text and lines look broken | Use `noise-micro-matte` or no texture on UI-heavy scenes |
| Mixing paper fiber and coarse film grain without reason | The material world feels confused | Pick one main texture character per film version |
| Leaving texture unpinned or remote | Breaks offline determinism and audit | Pin generator output and resolve through `AssetLocker` |
| No fixed seed recorded | Harder to reproduce and audit | Set `seed` in `pin_asset` and record it in Stage 2/8 reports |
| Texture hides faces in archival photos | The human moment is lost | Lower opacity, adjust `grade`, keep `focalPoint` on faces |
| Using texture to fake quality on bad footage | Noise draws attention to flaws | Fix source choice, grade, and framing first; texture is last polish |
| Forgetting `credits.md` for generated/pinned assets | Licensing audit fails | Keep generator license metadata and export credits files |

---

## 11. Audit Gates and Final Check Before Handoff

### Media/audio/licensing gates (6)
- **`asset-manifest-pinned`:** the texture slot is declared in `assets[]` and resolved to a manifest entry with valid 64-hex SHA-256.
- **`license-attribution-complete`:** generator or source texture has license metadata; attribution text present when required.
- **`media-resolution-floor`:** texture meets `minWidth`/`minHeight` and does not rely on blurry upscale.
- **`video-fps-duration-fit`:** if a texture is delivered as video overlay, duration covers use (procedural still overlays are usually safe); confirm no unintended end.
- **`audio-lufs-headroom`:** texture choice must not affect audio mix; verify overall master still passes.
- **`zero-network-at-render`:** resolved local URI is offline; no remote texture URL leaks into render.

### Motion/continuity gates (10) — how texture supports them
Texture must not break continuity: no flicker between frames (deterministic), no sudden style jump unless planned, no readability loss on captions/callouts, no subject-obscuring noise, and no mismatch between Version 1/2 story structure.

### Final check
- [ ] Texture purpose is named in plain words in Stage 2 report.
- [ ] `assets[]` slot uses abstract `id`, correct `kind: "overlay"`, and no URL/path/key.
- [ ] `pin_asset` used deterministic `noise` generator with fixed `seed` (or pinned licensed blob).
- [ ] `resolve_asset_slots` succeeded and `inspect_locker` confirms local blob.
- [ ] `post.opticalOverlay` or media `edit` uses the resolved `assetSlot` only.
- [ ] Opacity/blend mode is conservative and text remains readable.
- [ ] Both versions keep same message/facts/ending; texture difference is intentional.
- [ ] Stage report and `.md.json` sidecar agree exactly.
- [ ] `credits.json` and `credits.md` include the texture asset.
- [ ] No runtime/word-count/scene-count targets appear anywhere.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

### Plain-language feedback mapping
When the user gives feedback about texture, translate it into a small plan:

| User says | Director interprets | Action |
|---|---|---|
| "It looks too grainy." | Opacity too high or preset too coarse | Lower `post.opticalOverlay.opacity` or switch `noise-coarse-16mm` to `noise-fine-35mm` |
| "It looks too digital/flat." | Missing material cohesion or banding | Add `noise-micro-matte` or `noise-fine-35mm` at low opacity |
| "Make it feel more like paper." | Material cue missed | Use `noise-paper-fiber`, adjust warm grade, keep text readable |
| "The text is hard to read." | Texture interfering with legibility | Reduce opacity, move texture behind solid caption plate, or remove from text-heavy scenes |
| "Can you make it sharper / 1080p?" | Higher-quality re-render request | Re-render the same locked `.mvn` package at higher quality; same checksum, no new program |

### Revision tools
```js
await tools.opencode.plan_modification({
  feedback: "The grain feels too strong on the opening shot. Make it softer.",
  feedbackId: "fb-stage11-texture-01",
  timestampSec: 2.0,
  selectedVariantId: "v2",
  project: mvnProject
})

await tools.opencode.apply_modification({
  project: mvnProject,
  plan: modificationPlan,
  feedback: "The grain feels too strong on the opening shot. Make it softer.",
  feedbackId: "fb-stage11-texture-01"
})

await tools.opencode.rollback_modification({
  project: mvnProject,
  revisionId: "rev-previous"
})

await tools.opencode.list_revisions({ project: mvnProject })
```

### Rules for revision
- Change only the affected texture decision unless the feedback asks for more.
- Update the relevant stage report and its `.md.json` sidecar to say the same thing.
- Keep report status flow honest: a changed report returns to `Pending review` until re-approved.
- A higher-quality request is a re-render of the same locked `.mvn` checksum, not a new story, not a new asset plan, and not a new timing plan.
