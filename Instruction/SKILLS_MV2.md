# SKILLS_MV2 — Continuous Cinema & Pro Motion Language (`MV2`)

`MV2` replaces slide-based timelines with **one persistent 2.5D world** where actors live across dramatic beats, morph continuously, react to synthesized 48 kHz audio envelopes, and render deterministically from `frame(t) = f(bundle, t)`.

## Core Authoring Contract
1. **Persistent Actors (`actors[]`)**: Define actors once with `enterSec..exitSec`, `zDepth`, `parentId`, `motion[]`, `boil`, and `secondary.squashStretch`. Keep key heroes/world elements alive across multiple beats.
2. **Shared-Element Match Links (`matchLinks[]`)**: Connect consecutive dramatic beats with `morph`, `velocity_handoff`, `iris_portal`, or `object_wipe`.
3. **2.5D Camera (`camera`)**: Animate `x`, `y`, `z`, `zoom`, `rollDeg`, `focusDepth`, `aperture`, `shake[]`, and subtle perpetual `driftAmp`/`driftFreq`.
4. **Perceptual Color & Post-FX**: Always set `color.space: "oklab"` or `"oklch"`, enable `post.bloom`, subtle `grainAmount` (`0.015..0.035`), `vignette` (`0.14..0.24`), and velocity-triggered `motionBlur`.
5. **Determinism Rules**: Forbidden in declarative programs: `Math.random`, `Date.now`, `performance.now`, `eval`, `new Function`, `fetch`.

## Actor Families (`kind`)
- `environment`: `sky_dome`, `parallax_skyline`, `room_frame`, `botanical_growth`, `ui_window`, `focus_desk`
- `light`: `radial_glow`, `lamp_cone`, `rim_light`, `sunrise_bloom`
- `rig`: `squircle_duo`, `teardrop_duo`, `minimal_orb`, `pointer_bot` with scheduled expressions, blinking, breathing, `bodyMorph`, and 2-bone IK `leftHandTarget`/`rightHandTarget`
- `kinetic_text`: `typewriter` (with backspace `edits[]`), `word_mask_slide`, `char_stagger_spring`, `baseline_rise`, `tracking_contract`, `blur_sharpen`
- `cursor`: `caret` or `pointer` with live collaborator `tag` and expanding `clicks[]` ripples
- `counter`: `integer`, `decimal1`, `percent`, `mm_ss`, `hh_mm_pm`, `unit`
- `waveform`: `bars`, `dots`, `ruler_ticks`, `radial_dial` with `visibleCountTrack`, `dialMorphTrack`, and live audio RMS reactivity
- `vector`: SVG paths + `flubber` morphing (`morphStates[]`) + `svg-path-properties` trim paths (`trimStart`/`trimEnd`/`trimOffset`)
- `squircle`: G² continuous superellipse (`exponent`) with gradients, glow, labels, icons
- `particles`: pre-baked fixed-dt (`1/120 s`) emitters (`burst`, `bubbles`, `blossom`, `stars`, `pollen`, `sparks`) with impulse `deflectors[]`
- `ribbon`: luminous spring-tension bridge between actors/coordinates with traveling energy beads
- `callout`, `media`, `caption`, `group`

## 10 Anti-Slideshow Audit Gates (`auditMv2Plan`)
1. Frame-0 Hero Presence
2. Persistent Cross-Beat Actors (`>= 35%`)
3. Velocity / Morph Match Links
4. Multi-Plane Depth Parallax (`>= 3` z-depth planes)
5. Living Camera & Zero Dead Holds
6. Kinetic Typography Choreography (`>= 80%`)
7. Motion Primitive Diversity (`>= 5` actor kinds)
8. OkLab Color & Optical Post-FX
9. Procedural Score & Audio Sync
10. Closing Resolution Hold (`>= 3.0s`)
