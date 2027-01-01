# `.mvn` Package Contract Reference (`SKILLS_MVN.md` — MVN2 v2.1.0)

`.mvn` (**Moven Package**) is the **compiled, deterministic, single-file film package**. It is never hand-authored as the creative source — it is produced from `.mv` (or legacy `MvnSourceProgram`) and consumed identically by preview and export.

## Envelope Format
```text
// MVN2 | MOVEN MOTION BUNDLE v2.1.0 | CHECKSUM <16-hex-fnv1a>
{ ...CompiledMvnFile JSON... }
```

## Key Contract Fields
| Field | Description |
|---|---|
| `magic` | `"MVN2"` (`"MVN1"` accepted on read and migrated cleanly) |
| `version` | `"2.1.0"` |
| `checksum` | 64-bit-folded FNV-1a hex over deterministic payload `{ program, renderPlan, ops, splines }` |
| `engineId` | `"moven-render-plan-v1"` |
| `program` | `MvnSourceProgram` compatibility envelope + optional `motionProgram` |
| `renderPlan` | Compiled `MotionRenderPlan` (authoritative frame-evaluable graph) |
| `assetManifest` | Resolved / procedural / fallback-warning asset slot entries |
| `captionTrack` | Normalized wrap-safe caption cues |
| `exportProfile` | Default `{ format, quality, resolution, fps, includeAudio }` |
| `scriptRef` | Optional lineage reference back to source `.mvs` |
| `ops` | Sorted bytecode timeline schedule (`O(n log n)`) |
| `splines` | Cached C² natural cubic spline coefficient tables |
| `audit` | Automated Stage 1 motion-readiness report (`score`, `passed`, `checks[]`) |
| `metrics` | Scene/layer/caption/cue/op/byte counts |

## Automated Quality Audit Checks
1. **Frame 0 Thumbnail Readiness** — opening scene starts at `0`, `preRollSec >= 0.25`, visible foreground layer.
2. **Scene Timing & Pacing Safety** — valid ranges, no scene `< 1.0s`, anti-flash pacing check.
3. **Closing Scene Hold** — closing scene `>= 3.0s`.
4. **Content-Driven Extent** — positive finite duration, no artificial runtime ceiling.
5. **Caption Readability & Bounds** — bounded timings, no excessively long strings.
6. **Transition & Camera Bounds** — transitions fit inside scene duration, camera zoom within `[0.25..4.0]`.
7. **Asset Slot & Fallback Readiness** — flags unresolved slots with safe fallback guidance.
8. **Export Profile Readiness** — valid format, resolution, and fps (`12..120`).
9. **Beat-Grid Score & Loudness Arc** — optional score audit.
10. **Listener-Friendly Chapters** — navigable chapter markers.

## Preview == Export Parity Guarantee
Both `<MvnPlayer>` (`@remotion/player`) and headless server export (`@remotion/renderer` via `server/render/exportService.ts`) mount `MvnComposition` (`src/remotion/MvnComposition.tsx`) and call `MovenRenderer.renderFrame(bundle, frame / fps, ctx, width, height)`. Same `.mvn` + same `timeSec` + same dimensions = identical frame output.

## Runtime API
- `compileMvToMvn(mvProgram, { scriptRef? })` -> `MvnCompileResult`
- `compileMvn(legacyProgram)` -> `MvnCompileResult` (synthesizes `MotionRenderPlan`)
- `serializeMvn(bundle)` / `deserializeMvn(raw)` -> round-trip safe, migrates `MVN1`
- `POST /api/render/compile` — server-side `.mvs -> .mv -> .mvn` compile endpoint
- `POST /api/render/jobs` — start validated headless Remotion MP4/WebM export job
- `GET /api/render/jobs/:id` & `GET /api/render/jobs/:id/file` — poll & download exported media
