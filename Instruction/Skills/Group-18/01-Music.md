# Skill 01 — Music — Complete End-to-End Motion Film Guide

> **Subcategory:** Music
> **Source category:** Sound
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/` (for example `01-Method-Narrative.md` + `07-Purpose-Documentary.md`); Stage 2 locks the actual pair from the request
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`

---

## 1. In Plain Words

Music is the emotional floor under the film. It tells the viewer what to feel before anyone explains anything. A bed of instruments carries the mood from the first frame. Small rises and releases mark the turn. One final chord lets the ending settle.

Music must never compete with the voice. **Sidechain ducking** means the music lowers itself while someone speaks and comes back on the pauses. When the music is right, the viewer cannot name it, but the silence before the turn feels loaded.

**What the viewer should feel:** held gently by one continuous mood, then lifted at the turn and released at the end.
**The one rule that governs it:** the score follows the voice and the picture, never its own clock.

---

## 2. Rules That Never Change

1. **The director decides everything.** Pick the instrumentation, tempo, key, entry point, ducking depth, loudness target, and whether the score is procedural or licensed. Give a short reason in the report. Never ask the user to choose.
2. **No length, tempo-count, or quota targets.** Judge the extent of the score by what the content requires. Do not write duration goals, bar counts, or extent buckets in scripts, notes, or tool payloads. `bpm`, `t0`, LUFS, and `gainDb` are technical settings, not length targets.
3. **Normal delivery is already chosen silently:** 480p / 30 fps / `normal` / 16:9. A sharper re-render is a later render of the same locked `.mvn` package with the same checksum.
4. **Two finished films by default.** Same message, same facts, same ending; different score making. 1–4 only when explicitly requested.
5. **Assets are author-owned.** Choose the source and license yourself and give a short reason in the report.
6. **Slot-first authoring.** Declare music in `assets[]` with abstract `id`, `kind`, `query`, `constraints`, and `license`; reference it only through `assetSlot`. Never put remote URLs, API keys, or local paths in `MV2` or actor payloads. Resolve via `resolve_asset_slots` into SHA-256 blobs in `AssetLocker`.
7. **Determinism.** Same time + same `.mvn` → the same audio every time. A procedural score uses `audio.bpm`, `audio.t0`, and `audio.seed`; no `Math.random()`, no wall clock, no network at render time.
8. **Voice is the clock.** Stage 6 records real `movementTimings`. Stage 7 paces visuals against them. Stage 8 binds the final score and cuts to them.
9. **Visible approved reports.** Every stage writes its report under `<session-id>/REPORT/`, begins `Status: Pending review`, changes to `Status: Approved` only after approval, and never passes a pending report downstream. `.md.json` sidecars say exactly the same things as their `.md` files.
10. **Plain wording** in every report and in the film.
11. **Sixteen audit gates** (10 Stage-1 motion/continuity + 6 Stage-2 media/audio/licensing). Every used asset needs a valid license, attribution, fit, offline local URI, and `credits.json` + `credits.md`.

**Music-specific hard rules:**

- **Never** let a licensed track dictate the edit. If a track forces a cut, choose a different track or use a procedural bed.
- **Never** place a musical hit on top of a spoken word that carries the meaning. Put hits on intentional pauses and picture cuts.
- **Never** leave a score at one flat dynamic level. It thins under speech, rises toward the turn, and resolves after the last line.
- **Never** use two competing melodic themes in one film. One bed, one motif, varied in density.
- **Never** leave an unlicensed or NC-restricted track in the manifest. `commercialSafeOnly: true` on resolution.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

**Leads** when the brief sells a feeling before a fact: a product launch built on atmosphere, a tribute, a place portrait, a mood piece, or any story whose change is emotional rather than informational. Here the score carries the emotional arc and the voice speaks over a wide, quiet space.

**Supports** when the brief explains, reports, or argues. The score becomes a low rhythmic floor: steady pulse, heavy ducking, no melody that repeats words in the ear. In a lesson or formal brief, the score mostly proves its worth by disappearing.

**Stays out** when the brief asks for raw field documentation, unedited observation, or a voice-only statement where any musical framing would feel false. In that case declare no `audio_music` slot and let `room-tone` and voice carry the film. Even then, record the decision in Stage 2 with a short reason.

**In the two versions:** the score keeps the same `bpm`, `t0`, emotional shape, and resolution chord. Version 1 can use a sparse, close arrangement with softer low end; Version 2 can add a second percussion layer or wider harmonies. The two beds must never feel like two different films.

---

## 4. The Film From Start to Finish (All 11 Stages)

**1. Analyze Request.** Read the raw message for the feeling it names or implies, the subject, and the change. In the visible "You want this…" line, name the mood the score must hold. Ask `question` only for a genuine blocker (empty brief, unreadable attachment, contradiction); never ask about tempo, style, or music choice. Write `<session-id>/REPORT/STAGE-1-Analyze-Request.md`; restate and get approval.

**2. Decide Methods & Config.** Lock one Method and one Purpose, then decide the score identity: procedural or licensed, the `bpm`, `t0`, `loudnessTargetLufs`, and the ducking depth. Choose two different score treatments for the two versions. Write `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` + `.md.json` with the reason for each music choice; restate and get approval.

**3. Research & Information Gathering.** If the brief names a real song, artist, era, or genre, verify rights facts and source reliability. For factual subjects, check any historical music reference before using it as a cue. Write `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md`; restate and get approval.

**4. End-to-End Plan.** Map the emotional arc onto beats: where the bed enters, where it thins, where it rises into the turn, and where the final chord resolves. Bind each musical change to a scene's dramatic job, not to an invented bar count. Write `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` (`Design.md`, `Plan.md`, `Todo.md`, `Plan.json`); restate and get approval.

**5. End-to-End Scripting (Voice & Clips).** Write the spoken lines as continuous prose. Mark the words that carry the turn so the score can leave room for them. In `Clips.md`, name the picture cut where the score changes weight. Write `<session-id>/REPORT/STAGE-5-Continuous-Script/` (`voice.md`, `Clips.md`, `Script.json`); restate and get approval.

**6. Voice & Mastering.** Render the voice and record real `movementTimings` in `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` + `.md.json`. The voice's actual phrase and pause windows define where the score can breathe. Never alter the script to fit a musical phrase. Restate and get approval.

**7. Clips & Motion.** Build frame-level motion using the Stage 6 timings as a reference, keeping every act retimeable. Place visual turns where the score will rise, and keep cuts on movement so a later score swell can land on a real cut. Write `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` + `.md.json` with `clipDirection` + `timingReference`; restate and get approval.

**8. Integrate & Sync.** Lock the master clock to the mastered voice. Declare music slots in `assets[]`, resolve them, and author `audio.bpm`, `audio.t0`, `audio.ducking`, `audio.stems[]` with `role: 'music'`, `duckUnderVoice: true`, and `audio.loudnessTargetLufs`. Set `jCutLeadSec` / `lCutTrailSec` so the bed bridges scene cuts without a hard seam. Verify the mastered mix meets target LUFS and true-peak headroom. Write `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` + `.md.json` with `integration` + `programs`; restate and get approval.

**9. Review & Ingestion.** Listen for a bed that masks consonants, a rise that arrives before the turn, a loop seam, or a final chord that cuts off abruptly. Patch only those points in the `audio` block. Write `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` + `.md.json` with `summary` + `findings`; restate and get approval.

**10. Production Prep.** Render both versions at 480p / 30 fps / `normal` / 16:9 from the locked `.mvn`. Check first-frame audio readiness, ducking during speech, final `fadeOutSec`, `credits.json` + `credits.md`, and replay determinism. Write `<session-id>/REPORT/STAGE-10-Production-Prep.md` + `.md.json` with `production` + `deliverables`; restate and get approval.

**11. Present & Feedback.** Show both versions with short plain labels. Translate a note like "the music is too loud at the middle" into a specific `gainDb` or `audio.ducking.db` patch on the affected stem, never a new score. Write `<session-id>/REPORT/STAGE-11-Present-and-Feedback.md` + `.md.json` with `presentation` + `feedbackTranslation`; restate and get approval.

### 4.1 Where each report goes

| Stage | Markdown | JSON sidecar |
|---|---|---|
| 1 | `<session-id>/REPORT/STAGE-1-Analyze-Request.md` | — |
| 2 | `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` | `.md.json` |
| 3 | `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md` | — |
| 4 | `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` (`Design.md`, `Plan.md`, `Todo.md`) | `Plan.json` |
| 5 | `<session-id>/REPORT/STAGE-5-Continuous-Script/` (`voice.md`, `Clips.md`) | `Script.json` |
| 6 | `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` | `.md.json` (`voiceProduction` + `movementTimings`) |
| 7 | `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` | `.md.json` (`clipDirection` + `timingReference`) |
| 8 | `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` | `.md.json` (`integration` + `programs`) |
| 9 | `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` | `.md.json` (`summary` + `findings`) |
| 10 | `<session-id>/REPORT/STAGE-10-Production-Prep.md` | `.md.json` (`production` + `deliverables`) |
| 11 | `<session-id>/REPORT/STAGE-11-Present-and-Feedback.md` | `.md.json` (`presentation` + `feedbackTranslation`) |

`<session-id>` comes from the runtime. Never invent one. Every stage's restatement and approval follow `Instruction/TOOLS.md`.

---

## 5. Asset Sourcing and Deterministic Generation Guide

**Two legal sources for music:**

- **Procedural score:** generated inside the engine from `audio.bpm`, `audio.t0`, `audio.seed`, and the `score` program. Deterministic, CC0, offline, exact beat alignment, and free of third-party attribution. Best when the story's emotional arc must change with the edit or when the two versions need different density on the same beat grid.
- **Licensed music:** real recordings found through `search_assets({ query, category: 'audio_music', kind: 'audio_music', commercialSafeOnly: true })`. Catalog references for this subcategory are `tool-jamendo-api`, `tool-openverse-audio`, `tool-ace-step-15`, and `tool-librosa` — these are catalog references, **not** runtime tools. Pin a chosen result into `AssetLocker` via `pin_asset` with full `license` metadata (`id`, `author`, `sourceUrl`, `attributionRequired`, `attributionText`), then attach `pinnedSha256` to the slot. Use only when the brief genuinely calls for a specific recorded sound.

**Workflow:**
1. Declare the slot in `assets[]` with `kind: 'audio_music'`, `query` describing mood and instrumentation, `constraints: { commercialSafeOnly: true }`, `required: true`, and `license` (or `CC0-1.0` for procedural).
2. If the slot is licensed, call `search_assets` with `commercialSafeOnly: true` and reject anything Non-Commercial or with unclear attribution.
3. Pin or resolve with `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`.
4. Inspect with `inspect_locker({ kind: 'audio_music' })` to confirm the blob is present and offline.
5. Verify `credits.json` and `credits.md` carry the exact attribution text when `attributionRequired: true`.

**Constraints and offline parity:** a music stem must cover the span declared in `audio.stems[]` (with `trimInSec` / `trimOutSec` / `loop: true` accounted for). Check `constraints.minDurationSec` against the resolved asset. A procedural bed needs no external blob and has zero network risk; a licensed track must resolve to a local offline URI or the `zero-network-at-render` gate fails. Preview playback and final export both read the same resolved SHA-256 blob and the same `audio` block.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example 1 — Warm procedural bed for a kitchen app

**(a) Raw one-line user message:** `"Show what our new kitchen app feels like on a busy morning"`

**(b) `assets[]` slot declaration:**

```json
{
  "assets": [
    {
      "id": "score-kitchen-warm",
      "kind": "audio_music",
      "query": "warm acoustic piano and soft brushed rhythm, busy morning kitchen feeling",
      "source": "procedural",
      "required": true,
      "fallbackLabel": "Warm acoustic bed",
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    }
  ]
}
```

**(c) `MV2` audio block:**

```json
{
  "audio": {
    "bpm": 104,
    "t0": 0.0,
    "masterGainDb": -1.2,
    "fadeOutSec": 1.1,
    "seed": 1842,
    "loudnessTargetLufs": -14,
    "exportStems": true,
    "ducking": { "db": -8, "attackSec": 0.07, "releaseSec": 0.32 },
    "stems": [
      {
        "id": "music-kitchen-bed",
        "role": "music",
        "assetSlot": "score-kitchen-warm",
        "startSec": 0.0,
        "gainDb": -12,
        "pan": 0,
        "loop": true,
        "fadeInSec": 0.2,
        "fadeOutSec": 1.0,
        "duckUnderVoice": true,
        "eq": { "highPassHz": 95, "lowGainDb": -2, "midGainDb": -3, "highGainDb": 0 }
      }
    ]
  }
}
```

**(d) Tool calls:** `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })` and `inspect_locker({ kind: 'audio_music' })`.

**(e) Weak vs considered:** A weak use loops a bright stock track at full level and lets the chorus talk over "the line started moving." A considered use keeps a soft acoustic pulse under the narration, dips it by `audio.ducking.db` on the spoken line, and lets the bed open slightly when the queue clears on screen.

### Example 2 — Licensed documentary bed with an earned arc

**(a) Raw one-line user message:** `"Tell the story of the people who rebuilt the harbor"`

**(b) `assets[]` slot declaration:**

```json
{
  "assets": [
    {
      "id": "score-harbor-licensed",
      "kind": "audio_music",
      "query": "restrained documentary strings and felt piano, hopeful resolve",
      "source": "unresolved",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": {
        "id": "CC-BY-4.0",
        "author": "Catalog Artist",
        "attributionRequired": true,
        "attributionText": "Score by Catalog Artist, CC BY 4.0"
      }
    }
  ]
}
```

**(c) `MV2` audio block:**

```json
{
  "audio": {
    "bpm": 88,
    "t0": 1.2,
    "masterGainDb": -1.0,
    "fadeOutSec": 1.6,
    "seed": 771,
    "loudnessTargetLufs": -23,
    "exportStems": true,
    "ducking": { "db": -10, "attackSec": 0.1, "releaseSec": 0.45 },
    "stems": [
      {
        "id": "music-harbor-main",
        "role": "music",
        "assetSlot": "score-harbor-licensed",
        "startSec": 0.0,
        "gainDb": -14,
        "pan": 0,
        "trimInSec": 0.0,
        "loop": false,
        "fadeInSec": 0.4,
        "fadeOutSec": 1.6,
        "jCutLeadSec": 0.35,
        "lCutTrailSec": 0.6,
        "duckUnderVoice": true,
        "eq": { "highPassHz": 80, "lowGainDb": -1, "midGainDb": -2, "highGainDb": -1 }
      }
    ]
  }
}
```

**(d) Tool calls:** `search_assets({ query: "restrained documentary strings felt piano", category: "audio_music", kind: "audio_music", limit: 12, commercialSafeOnly: true })`, then `pin_asset` with the selected `license` block and `slotId: "score-harbor-licensed"`, then `resolve_asset_slots`.

**(e) Weak vs considered:** A weak use drops in a triumphant anthem that announces the harbour's rebirth before the film has shown the damage. A considered use holds a thin piano under the opening observation, lets the strings enter on the turn, and carries the last chord past the final picture with `lCutTrailSec`.

### Example 3 — Low rhythmic floor for a billing lesson

**(a) Raw one-line user message:** `"Explain how our billing system actually works to new staff"`

**(b) `assets[]` slot declaration:**

```json
{
  "assets": [
    {
      "id": "score-lesson-pulse",
      "kind": "audio_music",
      "query": "clean minimal steady pulse, neutral instrumental bed for instruction",
      "source": "procedural",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    }
  ]
}
```

**(c) `MV2` audio block:**

```json
{
  "audio": {
    "bpm": 96,
    "t0": 0.0,
    "masterGainDb": -1.5,
    "fadeOutSec": 0.9,
    "seed": 3094,
    "loudnessTargetLufs": -14,
    "exportStems": true,
    "ducking": { "db": -11, "attackSec": 0.05, "releaseSec": 0.28 },
    "stems": [
      {
        "id": "music-lesson-bed",
        "role": "music",
        "assetSlot": "score-lesson-pulse",
        "startSec": 0.0,
        "gainDb": -16,
        "pan": 0,
        "loop": true,
        "fadeInSec": 0.15,
        "fadeOutSec": 0.9,
        "duckUnderVoice": true,
        "eq": { "highPassHz": 150, "lowGainDb": -3, "midGainDb": -4, "highGainDb": -2 }
      }
    ]
  }
}
```

**(d) Tool calls:** `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })` and `inspect_locker({ kind: 'audio_music' })`.

**(e) Weak vs considered:** A weak use puts a catchy synth loop under every definition, so the listener remembers the tune and misses the invoice rule. A considered use keeps a quiet pulse with `highPassHz: 150` and deeper ducking, so consonants in "invoice" and "due date" stay crisp.

---

## 7. Craft Parameters and Tuning Guide

| Field | Range / values | Meaning and good starting point | Overuse sign |
|---|---|---|---|
| `audio.bpm` | positive number, e.g. 80–120 for speech-led films | Beats per minute; sets the beat grid and the 60 Hz RMS/band envelopes the mixer measures. Pick a tempo that matches the speaking pace, not a dance tempo. | Beat hits fight the narrator's phrasing |
| `audio.t0` | seconds, often `0.0` | Beat-zero offset: where the first downbeat lands in film time. Shift `t0` to put the first downbeat on Frame 0 or on the opening picture event. | Downbeats consistently land between cuts |
| `audio.masterGainDb` | dB, e.g. `-3` to `0` | Gain applied to the final master before loudness mastering. Start near `-1.0`; let `loudnessTargetLufs` do the level work. | Master limiter pumps on every beat |
| `audio.seed` | integer | Fixes the procedural score's note and texture choices. Keep it constant for determinism; change it only when deliberately choosing a new score identity. | Two exports of the same `.mvn` differ |
| `audio.loudnessTargetLufs` | `-14` / `-16` / `-23` | Integrated loudness target (ITU-R BS.1770): `-14` web/SaaS default, `-16` mobile/social, `-23` broadcast/documentary. The mixer soft-limits true peak to `≤ -1.0 dBTP`; the audit gate requires `≤ -0.5 dBTP`. | Choosing `-23` for a web launch makes it sound muted |
| `audio.ducking.db` | negative dB, e.g. `-6` to `-12` | How far the bed drops under active voice. Start at `-8`; go deeper for dense facts or a low voice. | Voice still fights the bed, or bed vanishes between every word |
| `audio.ducking.attackSec` | seconds, e.g. `0.05`–`0.12` | How fast the dip begins. Fast enough to clear the first consonant, slow enough to avoid a click. | Abrupt pumping at each phrase start |
| `audio.ducking.releaseSec` | seconds, e.g. `0.25`–`0.5` | How smoothly the bed returns after speech. | Bed swells into the next sentence or feels absent |
| `stems[].gainDb` | dB, e.g. `-18` to `-8` for a music bed | Stem level before mastering. Start quiet and raise only if the room feels empty. | The bed is the loudest thing in the mix |
| `stems[].duckUnderVoice` | `true` / `false` | Enables RMS-linked attenuation against the active `voice` envelope. Set `true` on music and ambience beds. | Turning it off buries spoken words |
| `stems[].jCutLeadSec` / `lCutTrailSec` | seconds ≥ 0 | Leads the bed in before a picture cut / lets it decay past the cut. Use a modest lead to glue scene changes. | Overlapping two beds creates a phasey bump |
| `stems[].eq.highPassHz` | 20–2000 Hz, e.g. `80`–`150` | Cuts low rumble so the voice owns the low mids. Raise when the narrator sounds muddy. | Bed sounds thin and brittle |
| `stems[].eq.lowGainDb` / `midGainDb` / `highGainDb` | `-12` to `+12` dB | Three-band shaping. Start with small negative cuts in the voice band (`midGainDb: -2` to `-4`). | Over-carving kills the warmth of the instruments |
| `stems[].fadeInSec` / `fadeOutSec` | seconds | Smooth entry and exit of the stem. Give the final stem a tail that matches `audio.fadeOutSec`. | Hard cut at the start or an abrupt stop at the end |
| `stems[].pan` | `-1` to `1` | Stereo position. Keep the main music bed at `0`; pan only secondary layers. | Off-center bed pulls the eye away from the subject |

---

## 8. Two Versions That Stay on Brief

**Shared invariants:** same `bpm`, same `t0`, same `seed` family, same emotional arc, same ducking contract under voice, same final resolution chord, same `loudnessTargetLufs`, same `credits.json`.

**Version 1 — Close and intimate.** Sparse arrangement (felt piano or soft plucked bed), low percussion density, `gainDb` near `-14`, `highPassHz: 120`, gentle `ducking.db: -7`. The music feels like it is in the room with the speaker.

**Version 2 — Wider and more defined.** Same motif with an added brushed rhythm or sustained pad layer, wider stereo secondary layer panned slightly off center, `ducking.db: -9` to hold back the extra density, a slightly more audible rise into the turn. The music has a visible hand without changing the story.

Both versions use the same locked voice, same facts, same scene order, and same ending.

---

## 9. Voice, Beat, and Silence

Stage 6 renders the voice and records `movementTimings` (`startSec`, `pauseStartSec`, `endSec`, `pauseIntent`). Those real windows are the only reliable map for score dynamics:

- **Active speech:** `duckUnderVoice: true` lowers the bed; keep `midGainDb` negative so consonants stay clear.
- **Intentional pauses** (`thought_settle`, `emphasis_hold`, `scene_drift`, `cadence_close`): let the bed rise gently into the space, or place a restrained musical lift just before the turn. Never fill every pause with a hit — a short clean silence before the turn is often the strongest choice.
- **Stage 7** reads `movementTimings` as a reference and keeps visual acts retimeable, so a score swell can be moved onto the final cut without rebuilding motion.
- **Stage 8** owns the master-clock lock: it binds act boundaries, transitions, and the score's rises and release to the final mastered voice. `audio.bpm` and `audio.t0` align the beat grid to that locked structure.
- **Silence rule:** if the score stops, it must be a chosen silence at a turn, never an accidental gap from an unlooped asset.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Picking a track before the script is locked | The edit bends to the music instead of the story | Decide the score identity in Stage 2, author the bed in Stage 8 against real `movementTimings` |
| Leaving `duckUnderVoice` off | The bed covers consonants and the listener tires | Set `duckUnderVoice: true` and start `audio.ducking.db` around `-8` |
| Using a licensed track with an NC license | Fails `license-attribution-complete` and cannot ship commercially | Resolve with `commercialSafeOnly: true`, or switch to a procedural bed |
| Putting a big riser over the key sentence | The musical peak steals the line's meaning | Move the rise into the `pauseStartSec` window before the line, not over it |
| Hard-looping a bed at a scene cut | An audible seam breaks the emotional floor | Use `loop: true`, `fadeInSec`, `fadeOutSec`, and `jCutLeadSec` / `lCutTrailSec` |
| Setting one flat `gainDb` from first frame to last | No emotional arc; the ending feels unearned | Thin the bed under narration, open slightly at the turn, resolve with `audio.fadeOutSec` |
| Choosing `-23` LUFS for a web piece by habit | The film sounds quiet next to normal web audio | Use `-14` for web/SaaS, `-16` for mobile, `-23` only for broadcast/documentary |
| Changing the score between Version 1 and Version 2 as if they were two briefs | The user cannot compare making quality | Keep the same motif, `bpm`, `t0`, and arc; change only density and stereo width |

---

## 11. Audit Gates and Final Check Before Handoff

**10 Stage-1 motion/continuity gates** — music does not replace visual continuity, it supports it:
1. Frame-0 Hero Presence — the bed must be ready at Frame 0 with no awkward silence.
2. Persistent Cross-Beat Actors — one continuous bed mirrors one persistent world.
3. Velocity/Morph Match Links — score swells land on these linked cuts, not between them.
4. Multi-Plane Depth Parallax — wider stereo layers should follow visual depth, not contradict it.
5. Living Camera & Zero Dead Holds — a bed prevents accidental dead air, never masks a real hold.
6. Kinetic Typography Choreography — no musical stinger for every word reveal.
7. Motion Primitive Diversity — one score motif, varied in density, matches varied motion.
8. OkLab Color & Optical Post-FX — tonal warmth of the score matches the grade's mood.
9. **Procedural Score & Audio Sync — the direct gate for this subcategory:** real beat markers and audio events tied to `audio.bpm`, `audio.t0`, and the locked program.
10. Closing Resolution Hold & Breath — the final chord and `audio.fadeOutSec` settle with the closing picture.

**6 Stage-2 media/audio/licensing gates:**
1. `asset-manifest-pinned` — every `required: true` music slot resolves to a SHA-256 blob or procedural entry.
2. `license-attribution-complete` — every licensed track carries `id`, `author`, `sourceUrl`, and `attributionText` when required.
3. `media-resolution-floor` — not applicable to audio, but declared constraints must still be honored.
4. `video-fps-duration-fit` — not applicable to audio; the equivalent check is stem coverage across `startSec`–`endSec`.
5. `audio-lufs-headroom` — mastered mix hits `loudnessTargetLufs` within tolerance and preserves `≤ -0.5 dBTP` true peak.
6. `zero-network-at-render` — no resolved `localUri` may be a remote HTTP/HTTPS URL.

**Final check:**
- [ ] `credits.json` and `credits.md` list every used music asset with exact attribution text.
- [ ] Preview and export read the same locked `.mvn` and produce identical audio.
- [ ] Every report sits at the exact path in §4.1 with `Status: Pending review | Approved`.
- [ ] Every `.md.json` sidecar says exactly the same things as its `.md` file.
- [ ] Approval was obtained before handoff; nothing was passed downstream while pending.
- [ ] Zero runtime, length, word-count, or quota targets anywhere in reports or payloads.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

**Plain-language music notes map to small patches:**
- "The music is too loud over the narrator" → lower `stems[].gainDb` or deepen `audio.ducking.db` on the `music` stem; call `plan_modification({ feedback, feedbackId?, timestampSec?, selectedVariantId?, project })`, then `apply_modification({ project, plan, feedback?, feedbackId? })`, update the affected report and its `.md.json`, and re-request approval.
- "The ending feels abrupt" → extend `audio.fadeOutSec` and `stems[].fadeOutSec` on the closing stem; patch only those fields.
- "Version 2 feels too busy" → trim the added layer's `gainDb` or remove that layer from Version 2's `audio.stems[]` while keeping the shared `bpm`, `t0`, and arc.
- If a patch makes things worse, call `rollback_modification({ project, revisionId })` using an ID from `list_revisions({ project?, sessionId? })` and confirm the report reflects the restored state.

**"Make it sharper / 1080p" is not a music change.** Re-render the **same locked `.mvn` package** at higher picture quality; the `.mvn` checksum stays identical, and the mastered audio, `audio` block, stem levels, and `credits.json` stay identical. Never rebuild the score or resolve different assets for a quality re-render.
