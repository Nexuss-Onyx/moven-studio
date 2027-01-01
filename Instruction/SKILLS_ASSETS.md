# Moven Studio — Stage 2 Asset Pipeline & Real-Media Authoring (`SKILLS_ASSETS.md`)

> **Companion specs:** [`SKILLS_MVS.md`](SKILLS_MVS.md), [`SKILLS_MV.md`](SKILLS_MV.md), [`SKILLS_MVN.md`](SKILLS_MVN.md), and [`TOOLS.md`](TOOLS.md).
> **Applies to:** All Stage 2 `MV2` → `MVN2.3` programs combining real photography, B-roll video, sanitized SVG marks, `.cube` 3D LUTs, optical overlays, and multi-track 48 kHz audio stems.

---

## 1. Slot-First Authoring (Zero Hardcoded URLs)

Never embed remote HTTP/HTTPS URLs, API keys, or local filesystem paths inside an `MV2` film document or actor payload.

1. Declare every external or generated asset inside `assets[]` using an abstract slot ID (`id`), explicit `kind`, semantic `query`, `constraints`, and `license` metadata:
   - Allowed `kind` values: `image`, `video`, `svg`, `audio_music`, `audio_sfx`, `audio_ambience`, `audio_voice`, `font`, `lut`, `overlay`, `displacement`.
   - Mark mission-critical media `required: true` so the resolver and auditor fail loudly instead of silently rendering an empty box.
2. Reference slots exclusively via `assetSlot` on `media`, `media_grid`, `audio.stems[]`, and `post.lutAssetSlot` / `post.opticalOverlay.assetSlot` / `post.displacementMap.assetSlot`.
3. Resolve slots via `POST /api/v1/resolve-slots` or the `resolve_asset_slots` tool before compilation so every asset is content-addressed by SHA-256 inside the offline `AssetLocker`.

---

## 2. Stock Media vs. Procedural Generation

Choose real pinned media or deterministic generators based on visual truth:

| Need | Preferred Source | Rationale |
|---|---|---|
| Photography, editorial stills, B-roll footage | Pinned local upload or commercial-safe stock (`resolve_asset_slots`) | Authentic lighting, depth, and real-world texture |
| Brand marks, UI icons, morphable vector emblems | Sanitized SVG (`svgIngest.ts`) | Crisp at any zoom; extracts canonical `paths[]` for `flubber` morphing & trim paths |
| Color grading LUTs (`.cube`) | Built-in generator (`nordic-clean-saas`, `teal-orange-cinema`, `warm-editorial-daylight`, `noir-high-contrast`) or custom `.cube` | Zero-network, deterministic trilinear 3D lookup |
| Optical overlays, film grain, displacement maps | Procedural SVG generators (`dust-motes`, `anamorphic-flare`, `light-leak-warm`, `noise.svg`) | Seamless resolution scaling & deterministic seed |
| SFX hits, foley, subtle room ambience | Built-in 48 kHz WAV synthesizer or pinned audio stems | Exact timing locks, CC0 licensing, zero latency |

---

## 3. Non-Destructive Media Editing & Focal-Point Ken Burns

All clip adjustments live in `payload.edit` (`MediaEditSpec`) and never mutate the locked blob on disk:

- **Framing & Focal Point:** Specify normalized `focalPoint: { x, y }` (`0..1`) on the subject (face, product hero, headline). Ken Burns (`fromZoom`/`toZoom`, `fromX`/`fromY` → `toX`/`toY`) clamps smoothly inside source bounds with zero edge bleed.
- **Temporal Video Controls:** Use `trimInSec`, `trimOutSec`, `playbackRate` (`0.25..4.0`), `loop`, `freezeAtSec`, and optional `speedRamp` keyframes. Headless Remotion `<OffthreadVideo>` and preview playback share the exact frame-mapping function.
- **Masks & Cutouts:** Use `maskShape` (`none`, `circle`, `squircle`, `pill`, `path`), `squircleExponent`, and `cornerRadius`. For green/blue screens, enable `chromaKey` (`colorHex`, `similarity`, `smoothness`, `spill`).
- **Device Mockups:** Set `edit.mockup` (`phone`, `laptop`, `browser`, `tablet`, optional `urlBar`, `reflection`) to frame live image/video inside animated perspective hardware. Bridge `mockup ↔ fullscreen` beats with `match_morph` or `object_wipe`.

---

## 4. Color Grading, `.cube` LUTs & Optical Overlays

- Apply global film mood through `post.lutAssetSlot` + `post.lutStrength` (`0..1`). Strength `0` bypasses pixel readback completely so pure vector scenes retain full speed.
- Layer optical cohesion with `post.opticalOverlay` (`blendMode: 'screen' | 'soft-light' | 'overlay'`, conservative `opacity: 0.12..0.32`).
- Apply clip-specific exposure, contrast, saturation, temperature, tint, highlights, and shadows inside `edit.grade` to match disparate B-roll plates to a single OkLab palette.

---

## 5. Safe SVG Ingest & Vector Morphing

Every SVG pinned into `AssetLocker` passes through pure-TS `svgIngest.ts`:

- Strips `<script>`, unsafe `<style>`, `<foreignObject>`, `<iframe>`, `on*` event handlers, `javascript:`/`data:` URIs, and external `href`/`xlink:href`.
- Normalizes `viewBox` and converts primitives (`<rect>`, `<circle>`, `<ellipse>`, `<line>`, `<polyline>`, `<polygon>`, `<path>`) into centered canonical `d` strings stored in `svgPaths[]`.
- Animate `svgPaths[]` via `morphStates` (`flubber`) or `trimStart`/`trimEnd` tracks.

---

## 6. Editorial Media Grids, Tracked Callouts & Captions

- **Media Grids (`media_grid`):** Choose `2-up`, `3-up`, `bento-4`, or `pip` with staggered `wipeDelaySec` and independent per-cell focal Ken Burns.
- **Tracked Callouts (`callout`):** Set `trackMediaActorId` (and optional `trackFocalPoint`) so leader lines lock automatically to the subject across camera zoom and parallax.
- **Synced Captions (`caption`):** Author `.srt`/`.vtt` cues or `wordTimings[]` with `highlightActiveWord: true` inside the bottom safe zone (`safeZoneBottomPct: 0.08..0.12`).

---

## 7. Multi-Track Audio, J/L Cuts, Sidechain Ducking & Loudness

Declare stems in `audio.stems[]` with role `'music' | 'ambience' | 'sfx' | 'voice'`:

- **J-Cut / L-Cut:** Use `jCutLeadSec` to bring incoming ambience/voice ahead of a picture cut, and `lCutTrailSec` to let audio decay smoothly past the cut.
- **Sidechain Ducking:** Set `duckUnderVoice: true` on music and ambience stems. RMS-linked attenuation dips beds cleanly during active `voice` envelopes and restores smoothly on pauses.
- **Loudness Mastering:** Set `audio.loudnessTargetLufs`:
  - `-14`: Web / YouTube / SaaS launch films (default)
  - `-16`: Mobile / social vertical delivery
  - `-23`: Broadcast / documentary standards
- **Stems & Reactive Envelopes:** `mixer.ts` measures ITU-R BS.1770 LUFS + true peak (soft-limiting to `≤ -1.0 dBTP`), exports optional isolated WAV stems (`exportStems: true`), and recomputes 60 Hz RMS/band envelopes from the **final mastered mix**.

---

## 8. Licensing, Attribution & `credits.md`

- Default to `commercialSafeOnly: true` during slot resolution so Non-Commercial (NC) assets are hard-filtered out.
- Preserve provider, author, `sourceUrl`, and `licenseId` on every pinned asset.
- Every export writes both `credits.json` and human-readable `credits.md`. Never strip attribution text when `attributionRequired: true`.

---

## 9. The 6 Stage 2 Media Audit Gates (`MVN2.3` — 16 Total)

Alongside Stage 1 v2's 10 Motion & Continuity gates, `auditMv2Plan()` enforces 6 media/audio/licensing gates:

1. **`asset-manifest-pinned`** — Every `required: true` slot has a resolved entry with a valid 64-hex SHA-256 hash.
2. **`license-attribution-complete`** — Every asset requiring attribution has non-empty author/source/license attribution metadata.
3. **`media-resolution-floor`** — Resolved images/videos meet declared `minWidth` × `minHeight` floors without excessive upscale distortion.
4. **`video-fps-duration-fit`** — Video assets cover required actor duration (accounting for `trimInSec`/`trimOutSec`/`playbackRate` or `loop: true`).
5. **`audio-lufs-headroom`** — Mastered audio lands within target LUFS tolerance and preserves true-peak headroom (`≤ -0.5 dBTP`).
6. **`zero-network-at-render`** — No resolved `localUri` leaks remote `http://` or `https://` URLs at render time (100% offline-ready).

---

## 10. Stage 2 Agent Tools

| Tool | Purpose |
|---|---|
| `search_assets` | Query the shared catalog index with category, kind, and commercial-safety filters |
| `resolve_asset_slots` | Resolve `MV2.assets[]` into a pinned `ResolvedAssetManifest` + `credits.md` |
| `pin_asset` | Pin an allowlisted remote URL or built-in procedural generator into `AssetLocker` |
| `inspect_locker` | Inspect locked blobs, byte usage, quota, and pinned counts |
