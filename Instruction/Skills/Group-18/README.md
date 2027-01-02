# Group 18 — Complete Asset Craft Skills (End to End)

> **What this is:** 18 complete, self-contained skills — one for each production subcategory in the first four groups of the Moven asset catalog (`server/movenAssets/types.ts` → `CATEGORIES`).
> **Use with:** the 8 Method + Purpose skills in [`../`](../README.md), and always load `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, `Instruction/SKILLS_ASSETS.md`, and the active stage file in `Instruction/`.
> **Scope:** each skill takes one raw freeform user brief all the way through the 11 stages to two finished films. It tells you how to decide, source, generate, place, time, lock, audit, and revise its one subcategory.

---

## 1. The 18 skills

**Sound (5)**

1. [Music](01-Music.md) — score beds, musical arc, sidechain ducking, stems, loudness
2. [Sound effects](02-Sound-Effects.md) — hit accents, J/L cuts, pan, picture-cut synchronization
3. [Foley](03-Foley.md) — contact sounds (steps, paper, cloth, doors), velocity and pitch variation
4. [Ambience](04-Ambience.md) — room tone, outdoor beds, spatial continuity, transitions
5. [Voiceover](05-Voiceover.md) — speech performance, `movementTimings`, captions, master clock

**Visuals (5)**

6. [Video footage & green screen](06-Video-Footage-and-Green-Screen.md) — real motion plates, trims, speed ramps, keying
7. [Photos & PNG cutouts](07-Photos-and-PNG-Cutouts.md) — stills, alpha cutouts, masks, focal framing
8. [Logos, icons & vectors](08-Logos-Icons-and-Vectors.md) — safe SVG ingest, canonical paths, morph and trim animation
9. [App screens & mockups](09-App-Screens-and-Mockups.md) — device frames, live UI truth, match-morph bridges
10. [Backgrounds](10-Backgrounds.md) — procedural pattern plates, depth, contrast, anti-banding

**Typography and color (4)**

11. [Headline & body fonts](11-Headline-and-Body-Fonts.md) — type hierarchy, kinetic text, captions, legibility
12. [Variable fonts](12-Variable-Fonts.md) — weight/width/size interpolation tied to voice timings
13. [Palettes & gradients](13-Palettes-and-Gradients.md) — OkLab-consistent color systems, contrast, gradients
14. [LUTs](14-LUTs.md) — deterministic `.cube` 3D looks, global and per-clip grading

**Textures and overlays (4)**

15. [Grain, noise & paper](15-Grain-Noise-and-Paper.md) — film grain, paper texture, dither, optical cohesion
16. [Light leaks, flares & glows](16-Light-Leaks-Flares-and-Glows.md) — edge bleed, anamorphic streaks, bloom, vignette
17. [Smoke, dust & particles](17-Smoke-Dust-and-Particles.md) — atmospheric depth, dust, smoke, seeded particles
18. [Glitch & displacement](18-Glitch-and-Displacement.md) — UV displacement, tear bars, impact distortion

---

## 2. How to pick skills for one brief

1. **Start with the two craft skills.** Stage 2 picks one **Method** skill (how the film unfolds) and one **Purpose** skill (what the film is for) from the request. Never ask the user to choose.
2. **Then activate only the Group 18 skills the idea genuinely needs.** A calm documentary about tidepools may lean on Voiceover, Ambience, Video footage, Headline & body fonts, Palettes & gradients, LUTs, and Grain. A product launch film may lean on Music, Sound effects, App screens & mockups, Logos/icons/vectors, Variable fonts, and Light leaks.
3. **Load in layers.** Method + Purpose set the story and intent. Group 18 skills set the material, treatment, timing, and audit rules for each chosen subcategory. `SKILLS_ASSETS.md` and `TOOLS.md` stay the shared contract for slots, tools, and reports.
4. **Keep the rest out.** A subcategory that is not needed stays out of `assets[]`. Do not add particles, leaks, or glitches to fill space.

---

## 3. Which stages use which subcategories

- **Stage 1 — Analyze:** none from the catalog directly. Read the brief and attachments.
- **Stage 2 — Decide:** none directly. Choose Method, Purpose, voice, look, and which Group 18 skills lead.
- **Stage 3 — Research:** none directly. Verify facts and grounding.
- **Stage 4 — Plan:** all 18 as a **plan only** — name what the film needs and why; bind nothing.
- **Stage 5 — Script:** no catalog pull. Use the Stage 4 plan to align voice lines and visual/sound cues.
- **Stage 6 — Voice:** **1–5** (Sound), with **5 Voiceover** primary.
- **Stage 7 — Motion:** **6–18** (all visual, type/color, and texture skills), plus sound cues where motion needs them.
- **Stage 8 — Integrate:** **1–18**, only the selected set — resolve, pin, bind, and lock into `.mvn`.
- **Stage 9 — Review:** **1–18**, only the locked set — audit, no new selection.
- **Stage 10 — Export:** none directly. Render the locked `.mvn` at the chosen baseline.
- **Stage 11 — Present:** none directly. Handle feedback; revisions return to the owning stage.

---

## 4. Rules shared by all 18 skills

1. **The user gives words and optional attachments only.** The director decides every asset, source, treatment, and setting, and gives a short reason in the report.
2. **The idea sets the extent.** No runtime, length, word-count, scene-count, or quota targets — not in prompts, reports, notes, examples, or tools.
3. **Default 2 finished films** (1–4 only when explicitly asked). Same message, same facts, same ending; different making.
4. **Normal delivery is already chosen:** 480p, 30 frames per second, `normal`, 16:9. Higher quality is a later re-render of the same `.mvn` package, same checksum.
5. **Slot-first authoring.** Declare assets in `assets[]` with an abstract `id`, `kind`, semantic `query`, `constraints`, and `license`. Reference them only through `assetSlot` fields. Never put remote URLs, API keys, or local paths in an `MV2` program.
6. **Deterministic rendering.** Same `.mvn` and same moment in time produce the same frame and the same audio. No random choices, no wall clock, no network at render time.
7. **Voice is the clock.** Stage 6 produces `movementTimings`; Stage 7 builds voice-considering motion; Stage 8 locks the final master clock.
8. **Visible approved reports.** Every stage writes its report under `<session-id>/REPORT/`, starts `Status: Pending review`, and becomes `Status: Approved` only after approval. Never pass a pending report downstream. Every `.md.json` sidecar must say the same thing as its `.md` file.
9. **Plain, common words** in every instruction, report, and film line.
10. **16 audit gates** (10 motion/continuity + 6 media/audio/licensing). Every used asset carries valid license, attribution, resolution fit, offline local URI, and appears in `credits.json` and `credits.md`.

---

## 5. The 14 runtime tools these skills use

`question`, `read_report` (`READ`), `write_report`, `append_report`, `approve_report`, `list_reports`, `plan_modification`, `apply_modification`, `rollback_modification`, `list_revisions`, `search_assets`, `resolve_asset_slots`, `pin_asset`, `inspect_locker`.

`server/tools/registry.ts` is the single source of truth for names and schemas; `Instruction/TOOLS.md` mirrors them exactly.

**The core asset loop:**

1. `search_assets({ query, category, kind, limit, commercialSafeOnly: true })`
2. `pin_asset({ kind, generator | url, slotId, license })` for deterministic generators or allowlisted files
3. `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true })` to fill `AssetLocker` by SHA-256
4. `inspect_locker({ kind? })` to confirm pinned blobs and byte use
5. `credits.json` + `credits.md` written from the resolved manifest

---

## 6. Cross-skill orchestration (one brief, end to end)

- **Stage 2** writes the asset shortlist in `STAGE-2-Decide-Methods-and-Config.md` + `.md.json`: Method, Purpose, leading Group 18 skills, and the two making directions.
- **Stage 4** expands that shortlist into `STAGE-4-End-to-End-Plan/Design.md` and `Plan.md`: one job per scene, one sound/visual treatment per beat, and a short reason for each choice. No slot is bound yet.
- **Stage 6** runs the Sound skills (1–5). Voiceover sets `movementTimings` and the master clock.
- **Stage 7** runs the Visual, Type/Color, and Texture skills (6–18) against those timings, declaring every slot in `MV2.assets[]`.
- **Stage 8** calls `resolve_asset_slots`, pins every resolved SHA-256 into the `.mvn`, mixes stems, and writes `credits.json` and `credits.md`.
- **Stage 9** checks all 16 gates. Fix only real failures; keep prior revision artifacts intact.
- **Stage 10** renders at 480p / 30 fps / `normal` / 16:9 from the locked `.mvn`.
- **Stage 11** presents both versions. A change in plain words goes back through `plan_modification` → `apply_modification` to the owning stage; a quality note re-renders the same `.mvn` checksum at a higher profile.

---

## 7. Final check before handoff

- [ ] Every stage report exists, is approved, and its `.md.json` sidecar matches.
- [ ] Every `assets[]` slot has a valid `assetSlot` reference and a resolved SHA-256 hash in `AssetLocker`.
- [ ] No remote URLs, API keys, or local paths remain in the `.mvn` at render time.
- [ ] Every asset with required attribution is listed in `credits.json` and `credits.md`.
- [ ] Audio lands at the chosen LUFS target with true peak at or below `-1.0 dBTP`.
- [ ] Preview and export read the exact same `.mvn` and mastered WAV.
- [ ] Two finished films share the same message, facts, and ending; only the making differs.
- [ ] Higher quality was a re-render of the same `.mvn` checksum, not a new program.
