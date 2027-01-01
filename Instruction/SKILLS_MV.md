# `.mv` API & Motion Language Reference (`SKILLS_MV.md` — v1.0.0)

`.mv` (**Moven Motion Program**) is the declarative, deterministic **motion/clip source layer**. It describes *how* the film moves and compiles cleanly into `.mvn`.

## Determinism Rules (Hard Bans)
- No runtime code execution (`eval`, `new Function`, `renderFn`, `script`, `onFrame`, `callback`).
- No `Math.random()`, `Date.now()`, `performance.now()`, or `fetch()` inside `.mv`.
- Use `meta.seed` for deterministic variation only.
- `timeline.durationMode` MUST be `"content"` — duration is derived from scenes/cues, never capped.
- **Frame 0 rule:** `timeline.scenes[0].start === 0` and `preRollSec >= 0.25`.
- **Ending-hold rule:** closing scene duration must be `>= 3.0s`.

## Required Top-Level Structure (`MvProgram`)
| Field | Description |
|---|---|
| `mv` | `"MV1"` |
| `version` | `"1.0.0"` |
| `meta` | `{ id, title, subtitle, author?, seed, aspect, fps, resolution, stage, mvsRef? }` |
| `style` | `{ palette, typography, motionStyle, safeArea?, showChrome?, grainAmount? }` |
| `timeline` | `{ durationMode: "content", scenes: MvScene[] }` |
| `assets` | `MvAssetSlot[]` — every slot MUST define `fallback: { mode, label }` |
| `audio` | `{ voiceCues[], soundCues[], music? }` — `sceneId` & `trackSlot` refs validated |
| `exports` | `{ format: "mp4" \| "webm", quality, resolution, fps, includeAudio }` |

## Supported Layer Kinds (v1)
`video` · `image` · `text` · `shape` · `overlay` · `caption` · `group`

## Motion Primitives (`src/engine/mv/primitives/`)
- **Easing presets:** `linear`, `easeIn`, `easeOut`, `easeInOut`, `cubicIn`, `cubicOut`, `easeInOutCubic`, `easeOutQuart`, `easeInOutQuart`, `easeOutExpo`, `easeInExpo`, `sleekOut`, `sleekInOut`, `snappyPop`, `gentleIn`, `hold`, or `{ type: "bezier", x1, y1, x2, y2 }`.
- **Analytical springs:** `snappy`, `bouncy`, `sleek`, `critical`, `camera`, `micro`, `jelly` (closed-form, scrub-safe).
- **Motion properties:** `x`, `y`, `scale`, `scaleX`, `scaleY`, `rotationDeg`, `opacity`, `blur`, `progress`, `radius`.
- **Keyframe modes:** `ease`, `spring`, `hold`, `step` with optional `delaySec`, `staggerSec`, `staggerIndex`.
- **Camera moves:** `x`, `y`, `zoom` (clamped `[0.25..4.0]`), `rotationDeg`, `focusX`, `focusY`.
- **Transitions:** `cut`, `fade`, `crossfade`, `wipe_left`, `wipe_right`, `wipe_up`, `wipe_down`, `iris_open`, `iris_close`, `camera_handoff`, `morph_handoff`, plus MVN2 aliases (`emerald_wipe`, `iris_zoom_out`, `camera_pull`, `hard_obsidian`, `sunrise_bloom`, `iris_cream_clear`, `cross_morph`).

## Asset Slot Contract
Unresolved slots (`source: "unresolved"`) NEVER crash rendering. The renderer draws a visible architectural fallback frame and emits `MV_ASSET_FALLBACK` warning diagnostics until Stage 2 binds real local assets.

## Runtime API
- `buildMvFromMvs(mvsDoc, decisions?)` -> deterministic `MvProgram`
- `parseMv(raw)` / `validateMv(program)` -> strict schema + semantic + determinism diagnostics
- `serializeMv(program)` -> canonical byte-stable `.mv`
- `compileMvToRenderPlan(program)` -> `{ ok, plan: MotionRenderPlan, diagnostics }`
- `evaluateRenderPlanFrame(programOrPlan, timeSec)` -> pure `EvaluatedFrameState`
