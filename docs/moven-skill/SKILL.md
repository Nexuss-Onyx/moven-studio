# Moven Autonomous Motion Design Engine — Skill (`SKILL.md` v2.0)

This skill governs autonomous agents authoring deterministic, single-file **`.mvn` v2.0** motion films in Moven.

## Core Principles
1. **Pure Deterministic Evaluation**: Every frame is a pure function `render(bundle, t)`. Never mutate simulation state across frames or depend on `Date.now()` / unseeded `Math.random()`.
2. **Zero Quadratic Bottlenecks**: Rely exclusively on Moven's math core:
   - Gauss-Legendre 5-point Bézier arc-length LUT (`O(log n)` lookup + Newton polish)
   - Closed-form damped harmonic oscillators (`O(1)` at arbitrary `t`)
   - C² natural cubic splines via Thomas algorithm (`O(n)` precompute, `O(log n)` lookup)
   - OkLab / OkLCH perceptually uniform color ramps (`O(1)`)
   - Spatial Hash Grid (`O(n)`) and IntervalIndex sweep-line culling (`O(log n + m)`)
3. **Frame 0 Is the Thumbnail**: Pre-roll opening entrances (`preRollSec >= 0.25s`) so `t = 0` is already legible and iconic.
4. **Beat-Grid Original Score**: Phase musical BPM to visual cuts using `MovenScoreBuilder`, bind `MovenTypist.times` directly to `score.ticks()`, and export Standard MIDI (`.mid`) alongside `.mvn`.
5. **Automated Audit Gate**: Run `auditMvnProgram()` verifying Frame 0 readiness, WCAG anti-flash safety (`>= 1.0s` scenes, `<= 3 cuts/s`), `>= 3.0s` closing card hold, chapter coverage, and RMS loudness arc.
6. **External Ecosystem Contract**: Reference external assets via `MovenAssetResolver` (`https://moven-assets.wasmer.app/`) with procedural fallbacks so films stay runnable offline.
