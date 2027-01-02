# Skill 05 — Voiceover — Complete End-to-End Motion Film Guide

> **Subcategory:** Voiceover
> **Source category:** Sound
> **Pair with:** one Method skill + one Purpose skill from `Instruction/Skills/` (for example `01-Method-Narrative.md` + `06-Purpose-Lesson-Lecture.md`); Stage 2 locks the actual pair from the request
> **Load with:** `Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `Instruction/README.md`, active stage file, `SKILLS_ASSETS.md`, `SKILLS_MVS.md`, `SKILLS_MV.md`, `SKILLS_MVN.md`, `DECISION.md`

---

## 1. In Plain Words

Voiceover is the human line that carries the film. It says what the picture cannot say alone, and its real rendered timing sets the clock for everything else. Every cut, camera move, score swell, and caption answers the voice — never the reverse.

**Prosody** means the music of speech: pace, emphasis, pitch rise and fall, warmth, and where the breath goes. **`movementTimings`** are the real start, pause, and end times measured from the rendered voice audio, not estimates from the script. **`wordTimings[]`** are the real start and end times of each spoken word, used to sync captions and word highlights.

**What the viewer should feel:** one person speaking close and clearly, with chosen pauses that let the picture and the meaning land.
**The one rule that governs it:** voice is the master clock. Everything else locks to it.

---

## 2. Rules That Never Change

1. **The director decides everything.** Choose the persona, delivery, prosody, breath and pause placement, synthesis model, mastering space, and caption treatment yourself, with a short reason in the report. Never ask the user to pick a voice.
2. **No length, word-count, or quota targets.** Write continuous prose that ends when the idea has landed. Never trim, speed up, or stretch the performance to hit a runtime or word target, and never write such targets in notes, reports, or payloads. Real `movementTimings` and `wordTimings[]` are sync measurements, not targets.
3. **Normal delivery is already chosen silently:** 480p / 30 fps / `normal` / 16:9. Higher quality is a later re-render of the same locked `.mvn` package with the same checksum.
4. **Two finished films by default.** Same message, same facts, same ending, same spoken prose — different making. 1–4 only when explicitly requested.
5. **Assets are author-owned.** Choose the synthesis model and any voice-bed asset yourself, with a short reason in the report.
6. **Slot-first authoring.** Declare the rendered voice in `assets[]` with abstract `id` and `kind: 'audio_voice'`; reference only via `assetSlot` on `audio.stems[]` with `role: 'voice'`, and bind word-level data through `audio.voiceTrack` and `caption` cues. Never embed remote URLs, keys, or paths in `MV2`.
7. **Determinism.** Same time + same `.mvn` → identical voice audio and caption timing. The Stage 6 render is fixed into the `.mvn` package; no network, wall clock, or random choice at render time.
8. **Voice is the clock.** Stage 6 renders voice and records real `movementTimings`; Stage 7 is voice-considering and keeps acts retimeable; Stage 8 owns the final master-clock lock.
9. **Visible approved reports.** Every stage writes under `<session-id>/REPORT/`, starts `Status: Pending review`, changes to `Status: Approved` only after approval, and never passes a pending report downstream. `.md.json` sidecars agree exactly with `.md` files.
10. **Plain wording** in reports and in the film.
11. **Sixteen audit gates** (10 Stage-1 motion/continuity + 6 Stage-2 media/audio/licensing). Every used asset needs a valid license, attribution, fit, offline local URI, and `credits.json` + `credits.md`.

**Voiceover-specific hard rules:**

- **Never** alter the approved Stage 5 prose during synthesis preparation. `displayText` must equal `spokenText` minus vocal tags.
- **Never** cut a sentence mid-thought to fit a picture cut. Move the cut to the phrase boundary.
- **Never** inject breath tags on a mechanical schedule. Place them at human inhale points where the thought turns, and let some phrases run without one.
- **Never** flatten the whole performance to one level. Match loudness to `emotionalCurve`: closer and quieter when reflective, fuller at the turn, settled at the resolve.
- **Never** hand off Stage 6 without real `movementTimings` covering every movement and a `.md.json` sidecar that agrees with the `.md` report.

---

## 3. When This Subcategory Leads, Supports, or Stays Out

**Leads** when the brief needs a human explanation, a testimony, an argument, or a guided lesson. The prose carries the structure, and the picture illustrates what the voice is saying right now.

**Supports** when the brief is a scene-led story or a mood piece. Here the voice stays sparse and close, leaving room for foley, ambience, and score to carry physical truth. A pause in speech becomes a pause or a turn in the picture, never dead air by accident.

**Stays out** when the brief asks for a wordless visual piece, pure field observation, or a title-only film. In that case declare no `audio_voice` slot, no `voice` stem, and no `audio.voiceTrack`; record the reason in Stage 2 and let Stage 6 note that no voice was synthesized.

**In the two versions:** both carry the exact same spoken prose, persona, breath placement, and `movementTimings`. Version 1 can use a quieter, closer mix with a `dry_booth` or `intimate_studio` space and minimal caption treatment; Version 2 can open the space slightly or change the visual rhythm around the same voice, never re-record different words.

---

## 4. The Film From Start to Finish (All 11 Stages)

**1. Analyze Request.** Read the raw message for who is speaking, to whom, and what the viewer must understand or feel. In the visible "You want this…" line, name the change or understanding the words must carry. Ask `question` only for a genuine blocker (empty brief, unreadable attachment, contradiction, rewrite confirmation); never ask about voice, tone, or pace. Write `<session-id>/REPORT/STAGE-1-Analyze-Request.md`; restate and get approval.

**2. Decide Methods & Config.** Lock one Method and one Purpose. Choose the TTS model (`gemini-3.8-flash-tts` as the main voice, `gemini-3.8-flash-lite-tts` when a lighter, quicker synthesis pass suits a crisp instructional delivery), the persona, prosody character, mastering space, `loudnessTargetLufs`, and caption plan. Write `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` + `.md.json` with a short reason for each choice; restate and get approval.

**3. Research & Information Gathering.** Verify names, numbers, and claims that will be spoken aloud. A voice sounds authoritative even when it is wrong, so every fact in `spokenText` traces back to this report. Write `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md`; restate and get approval.

**4. End-to-End Plan.** Define `voiceBeat` intents per scene: what the spoken material is *doing* at that moment (naming the friction, dropping into an aside before the turn, landing the resolve). Align the emotional curve and plan where intentional pauses let a visual transformation happen. Write `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` (`Design.md`, `Plan.md`, `Todo.md`, `Plan.json`); restate and get approval.

**5. End-to-End Scripting (Voice & Clips).** Write `voice.md` as continuous spoken prose with a human subject and active verbs, plus expression/pause tags at natural breath and thought boundaries. Write `Clips.md` pairing each spoken movement with one clear visual action and transition. Write `<session-id>/REPORT/STAGE-5-Continuous-Script/` (`voice.md`, `Clips.md`, `Script.json`); restate and get approval.

**6. Voice & Mastering.** This is the home stage for this subcategory. Read the approved Stage 5 bundle, confirm `displayText` / `spokenText` parity, and synthesize the exact prose with `gemini-3.8-flash-tts` or `gemini-3.8-flash-lite-tts` in one unified continuous pass where feasible (record `synthesisMode: 'unified_pass'` or `'stitched_movements'`). Build `expressionBlocks` with plain-language `styleAnnotation`, apply the DSP mastering chain, verify peak / RMS / estimated LUFS / crest factor / sample rate / channels, and run the continuity audit for robotic chops and breath realism. Record real `movementTimings` (`movementId`, `startSec`, `pauseStartSec`, `endSec`, `pauseIntent`) and word-level `wordTimings[]` against the rendered audio. Write `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` + `.md.json` (`voiceProduction` + `movementTimings`); restate the performance visibly and get approval.

**7. Clips & Motion.** Read the approved Stage 6 timings and pace motion acts and transitions against the real phrase and pause windows. Treat them as a creative reference, not a hard lock: keep every act retimeable for Stage 8. Write `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` + `.md.json` (`clipDirection` + `timingReference`); restate and get approval.

**8. Integrate & Sync.** Lock the mastered voice as the master clock. Declare the `audio_voice` slot, reference it via `audio.stems[]` with `role: 'voice'`, bind `audio.voiceTrack.wordTimings[]`, and author `caption` cues using the same `wordTimings[]` with `highlightActiveWord: true` and `safeZoneBottomPct: 0.09`. Set `audio.bpm`, `audio.t0`, `audio.ducking`, `audio.loudnessTargetLufs`, and `duckUnderVoice: true` on music and ambience stems. Write `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` + `.md.json` (`integration` + `programs`); restate and get approval.

**9. Review & Ingestion.** Listen for a clipped consonant, a robotic chop, an unnatural breath, a bed masking speech, a caption arriving late, or a visual cut landing mid-word. Patch the exact movement, stem, or cue rather than re-recording the whole film. Write `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` + `.md.json` (`summary` + `findings`); restate and get approval.

**10. Production Prep.** Render both versions at 480p / 30 fps / `normal` / 16:9 from the locked `.mvn`. Check voice↔visual alignment against `movementTimings`, caption sync against `wordTimings[]`, headroom, `credits.json` + `credits.md`, and exact replay. Write `<session-id>/REPORT/STAGE-10-Production-Prep.md` + `.md.json` (`production` + `deliverables`); restate and get approval.

**11. Present & Feedback.** Show both versions with short plain labels. Turn a note like "the pause before the turn feels rushed" into a targeted pause or cut patch on the affected movement, never a fresh script. Write `<session-id>/REPORT/STAGE-11-Present-and-Feedback.md` + `.md.json` (`presentation` + `feedbackTranslation`); restate and get approval.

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

`<session-id>` comes from the runtime. Never invent one. Restatement and approval follow `Instruction/TOOLS.md`.

---

## 5. Asset Sourcing and Deterministic Generation Guide

**Stage 6 synthesis models (the primary voice path):**
- `gemini-3.8-flash-tts` — main expressive voice for narrative, documentary, persuasive, and emotionally shaped delivery. Use when prosody, breath, and a dynamic loudness arc carry the film.
- `gemini-3.8-flash-lite-tts` — lighter pass for crisp, even instructional or informational delivery where clarity and quick iteration matter more than dramatic range.

Record the chosen `ttsModel` in the Stage 2 decision and Stage 6 report. Synthesize the locked `spokenText` in one unified continuous pass where feasible so breaths and phrase connections stay human; use `stitched_movements` only when separate expression blocks genuinely require it, and say so in `synthesisMode`.

**Catalog references (not runtime tools):** `tool-kokoro-tts`, `tool-qwen3-tts`, `tool-deepfilternet`, `tool-whisperx`, `gen-voiceover-plan`. These are catalog references for voice generation, denoising, alignment, and planning; the 14 runtime tools remain `question`, `read_report`/`READ`, `write_report`, `append_report`, `approve_report`, `list_reports`, `plan_modification`, `apply_modification`, `rollback_modification`, `list_revisions`, `search_assets`, `resolve_asset_slots`, `pin_asset`, and `inspect_locker`.

**Workflow:**
1. Declare the voice in `assets[]` with `kind: 'audio_voice'`, abstract `id` such as `voice-master`, `source: 'local'` after rendering, `required: true`, and `license` covering the synthetic voice's permitted use.
2. Declare any Stage 6 mastering bed (for example `room-tone`) as `kind: 'audio_ambience'` in its own slot; reference it through its own `role: 'ambience'` stem.
3. Resolve with `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })` and confirm the voice blob with `inspect_locker({ kind: 'audio_voice' })`.
4. Verify `credits.json` + `credits.md` include any required attribution for voice beds or library recordings.
5. Check offline parity: preview playback and final export read the same pinned SHA-256 voice blob and the same `audio.voiceTrack` / `caption` word timings.

---

## 6. Working Examples (Complete, Copy-Ready)

### Example 1 — Documentary testimony with chosen pauses and captions

**(a) Raw one-line user message:** `"Tell the story of the people who rebuilt the harbor"`

**(b) `assets[]` slot declaration:**

```json
{
  "assets": [
    {
      "id": "voice-harbor-master",
      "kind": "audio_voice",
      "query": "rendered documentary voiceover, close and measured delivery",
      "source": "local",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Studio TTS", "attributionRequired": false }
    },
    {
      "id": "voice-harbor-bed",
      "kind": "audio_ambience",
      "query": "subtle studio room tone under documentary voice",
      "source": "unresolved",
      "required": false,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Procedural", "attributionRequired": false }
    }
  ]
}
```

**(c) `MV2` audio + caption payload:**

```json
{
  "audio": {
    "bpm": 84,
    "t0": 0.0,
    "masterGainDb": -1.0,
    "fadeOutSec": 1.2,
    "seed": 1602,
    "loudnessTargetLufs": -23,
    "exportStems": true,
    "ducking": { "db": -9, "attackSec": 0.08, "releaseSec": 0.4 },
    "voiceTrack": {
      "ref": "voice-harbor-master",
      "wordTimings": [
        { "word": "At", "startSec": 0.35, "endSec": 0.52 },
        { "word": "dawn", "startSec": 0.52, "endSec": 0.88 },
        { "word": "the", "startSec": 0.88, "endSec": 1.02 },
        { "word": "quay", "startSec": 1.02, "endSec": 1.36 },
        { "word": "was", "startSec": 1.36, "endSec": 1.56 },
        { "word": "empty.", "startSec": 1.56, "endSec": 2.05 }
      ]
    },
    "stems": [
      {
        "id": "voice-harbor",
        "role": "voice",
        "assetSlot": "voice-harbor-master",
        "startSec": 0.0,
        "gainDb": 0,
        "pan": 0,
        "duckUnderVoice": false,
        "eq": { "highPassHz": 80, "lowGainDb": -1 }
      }
    ]
  },
  "caption": {
    "kind": "caption",
    "text": "At dawn the quay was empty.",
    "fontFamily": "Inter",
    "fontSize": 34,
    "highlightActiveWord": true,
    "safeZoneBottomPct": 0.09,
    "cues": [
      {
        "id": "cue-m1",
        "startSec": 0.35,
        "endSec": 2.05,
        "text": "At dawn the quay was empty.",
        "words": [
          { "word": "At", "startSec": 0.35, "endSec": 0.52 },
          { "word": "dawn", "startSec": 0.52, "endSec": 0.88 },
          { "word": "the", "startSec": 0.88, "endSec": 1.02 },
          { "word": "quay", "startSec": 1.02, "endSec": 1.36 },
          { "word": "was", "startSec": 1.36, "endSec": 1.56 },
          { "word": "empty.", "startSec": 1.56, "endSec": 2.05 }
        ]
      }
    ]
  }
}
```

**(d) Tool calls:** Stage 6 synthesizes with `gemini-3.8-flash-tts` and writes `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` + `.md.json` containing `voiceProduction.movementTimings`; Stage 8 calls `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })` and `inspect_locker({ kind: 'audio_voice' })`.

**(e) Weak vs considered:** A weak use reads every line at one even pace with a breath before every clause, so the harbor's turn feels flat. A considered use speaks close over the damaged quay, holds an intentional `emphasis_hold` pause before the rebuild is revealed, and syncs `wordTimings[]` so "empty." highlights at the exact word.

### Example 2 — Instructional voice with word-by-word highlight

**(a) Raw one-line user message:** `"Explain how our billing system actually works to new staff"`

**(b) `assets[]` slot declaration:**

```json
{
  "assets": [
    {
      "id": "voice-lesson-master",
      "kind": "audio_voice",
      "query": "rendered instructional voiceover, clear and steady delivery",
      "source": "local",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Studio TTS", "attributionRequired": false }
    }
  ]
}
```

**(c) `MV2` audio + caption payload:**

```json
{
  "audio": {
    "bpm": 96,
    "t0": 0.0,
    "masterGainDb": -1.2,
    "fadeOutSec": 0.8,
    "seed": 2440,
    "loudnessTargetLufs": -14,
    "exportStems": true,
    "ducking": { "db": -11, "attackSec": 0.05, "releaseSec": 0.28 },
    "voiceTrack": {
      "ref": "voice-lesson-master",
      "wordTimings": [
        { "word": "An", "startSec": 0.2, "endSec": 0.36 },
        { "word": "invoice", "startSec": 0.36, "endSec": 0.76 },
        { "word": "becomes", "startSec": 0.76, "endSec": 1.04 },
        { "word": "due", "startSec": 1.04, "endSec": 1.28 },
        { "word": "on", "startSec": 1.28, "endSec": 1.42 },
        { "word": "the", "startSec": 1.42, "endSec": 1.56 },
        { "word": "first.", "startSec": 1.56, "endSec": 1.94 }
      ]
    },
    "stems": [
      {
        "id": "voice-lesson",
        "role": "voice",
        "assetSlot": "voice-lesson-master",
        "startSec": 0.0,
        "gainDb": 0,
        "pan": 0,
        "duckUnderVoice": false,
        "eq": { "highPassHz": 85, "lowGainDb": -1 }
      }
    ]
  },
  "caption": {
    "kind": "caption",
    "text": "An invoice becomes due on the first.",
    "fontFamily": "Inter",
    "fontSize": 32,
    "highlightActiveWord": true,
    "highlightColor": "#F0C674",
    "safeZoneBottomPct": 0.1,
    "cues": [
      {
        "id": "cue-lesson-1",
        "startSec": 0.2,
        "endSec": 1.94,
        "text": "An invoice becomes due on the first.",
        "words": [
          { "word": "An", "startSec": 0.2, "endSec": 0.36 },
          { "word": "invoice", "startSec": 0.36, "endSec": 0.76 },
          { "word": "becomes", "startSec": 0.76, "endSec": 1.04 },
          { "word": "due", "startSec": 1.04, "endSec": 1.28 },
          { "word": "on", "startSec": 1.28, "endSec": 1.42 },
          { "word": "the", "startSec": 1.42, "endSec": 1.56 },
          { "word": "first.", "startSec": 1.56, "endSec": 1.94 }
        ]
      }
    ]
  }
}
```

**(d) Tool calls:** Stage 6 synthesizes with `gemini-3.8-flash-lite-tts` in `unified_pass`, measures `movementTimings` and `wordTimings[]`, and writes the Stage 6 report + sidecar; Stage 8 calls `resolve_asset_slots` and `inspect_locker({ kind: 'audio_voice' })`.

**(e) Weak vs considered:** A weak use paints captions from rough script estimates so "first." lights up before the voice says it. A considered use lifts `wordTimings[]` straight from the rendered audio into both `audio.voiceTrack` and `caption.cues[].words`, so the highlight tracks each word exactly and the diagram changes on "due".

### Example 3 — Persuasive delivery with an earned dynamic arc

**(a) Raw one-line user message:** `"Make the case for switching to a four-day week"`

**(b) `assets[]` slot declaration:**

```json
{
  "assets": [
    {
      "id": "voice-case-master",
      "kind": "audio_voice",
      "query": "rendered persuasive voiceover, grounded and warm, no announcer tone",
      "source": "local",
      "required": true,
      "constraints": { "commercialSafeOnly": true },
      "license": { "id": "CC0-1.0", "author": "Moven Studio TTS", "attributionRequired": false }
    }
  ]
}
```

**(c) `MV2` audio block:**

```json
{
  "audio": {
    "bpm": 90,
    "t0": 0.0,
    "masterGainDb": -1.0,
    "fadeOutSec": 1.1,
    "seed": 5028,
    "loudnessTargetLufs": -14,
    "exportStems": true,
    "ducking": { "db": -10, "attackSec": 0.07, "releaseSec": 0.35 },
    "voiceTrack": {
      "ref": "voice-case-master",
      "wordTimings": [
        { "word": "The", "startSec": 0.4, "endSec": 0.6 },
        { "word": "question", "startSec": 0.6, "endSec": 1.05 },
        { "word": "is", "startSec": 1.05, "endSec": 1.22 },
        { "word": "not", "startSec": 1.22, "endSec": 1.44 },
        { "word": "hours.", "startSec": 1.44, "endSec": 1.86 }
      ]
    },
    "stems": [
      {
        "id": "voice-case-main",
        "role": "voice",
        "assetSlot": "voice-case-master",
        "startSec": 0.0,
        "gainDb": 0,
        "pan": 0,
        "duckUnderVoice": false,
        "eq": { "highPassHz": 80, "midGainDb": 1, "highGainDb": 1 }
      }
    ]
  }
}
```

**(d) Tool calls:** Stage 6 writes `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` + `.md.json` with `voiceProduction.movementTimings` from the `gemini-3.8-flash-tts` render; Stage 8 calls `resolve_asset_slots({ mv2, offlineOnly: true, commercialSafeOnly: true, useFileUris: true })`.

**(e) Weak vs considered:** A weak use shouts the case like a trailer announcer with exclamation-driven delivery, so the argument feels false. A considered use starts close and slightly lower on the familiar friction, lifts presence at the turn, and settles warmly on the resolve — all measured in `movementTimings` and documented in `expressionBlocks`.

---

## 7. Craft Parameters and Tuning Guide

| Field / report value | Range / values | Meaning and good starting point | Overuse sign |
|---|---|---|---|
| `ttsModel` | `gemini-3.8-flash-tts` / `gemini-3.8-flash-lite-tts` | Stage 6 synthesis model. Use the main model for expressive range; use the lite model for clean, even instruction. | Picking the lite model for an emotional turn and losing nuance |
| `voiceProduction.synthesisMode` | `unified_pass` / `stitched_movements` | Whether the prose was rendered in one continuous pass or assembled from movement blocks. Prefer `unified_pass` for natural breath continuity. | Stitched seams audible between movements |
| `expressionBlocks[].styleAnnotation` | plain language | Acting direction per movement: pace, warmth, emphasis, pause intent. Write it so a person could perform it. | Vague notes like "professional" or "energetic" |
| `movementTimings[].pauseIntent` | `cadence_close` / `scene_drift` / `emphasis_hold` / `none` | Why the pause is there. Stage 7 paces transitions against it; Stage 8 locks cuts to it. | Every pause marked `none` so visual absorption has no cue |
| `voiceTrack.wordTimings[]` | `{ word, startSec, endSec }` | Real per-word windows measured from rendered audio. Feed the same values into `caption.cues[].words`. | Caption highlight drifts from the spoken word |
| `caption.highlightActiveWord` | `true` / `false` | Lights the word currently being spoken. Set `true` when captions carry key terms. | Highlighting every word in dense prose distracts from the picture |
| `caption.safeZoneBottomPct` | `0.08`–`0.12` | Bottom safe-zone margin as a fraction of frame height. Start `0.09`. | Captions collide with the frame edge or lower-third graphics |
| `masteringApplied.space` | `dry_booth` / `intimate_studio` / `warm_hall` / `documentary_stage` | Acoustic space of the voice. Match it to the depicted room: close for intimate narration, open for documentary. | A dry booth voice over a reverberant hall picture |
| `masteringApplied.bed` | `pure_voice` / `studio_room_tone` / `cinema_pad` / `warm_vinyl` | Stage 6 tonal bed under the voice; choose to match the script's world. | A `warm_vinyl` bed over a clean modern product film |
| `masteringApplied.warmthDb` / `presenceDb` / `airDb` | dB adjustment | Shaping of body, clarity around consonants, and top-end openness. Start small and adjust after listening. | Over-de-essed consonants or brittle top end |
| `metrics.estimatedLufs` / `crestFactorDb` | measured values | Loudness and dynamic range of the mastered voice. Keep a natural crest so the performance breathes. | Compressing the whole performance to one flat level |
| `audio.loudnessTargetLufs` | `-14` / `-16` / `-23` | Integrated target for the final mix: `-14` web/SaaS default, `-16` mobile/social, `-23` broadcast/documentary. Mixer soft-limits true peak to `≤ -1.0 dBTP`. | Picking a broadcast target for a web release |
| `audio.ducking.db` | negative dB, e.g. `-8` to `-12` | Bed attenuation while the voice is active. Deeper for dense facts, gentler for emotional scenes. | Beds still mask consonants, or ducking pumps on every word |
| `stems[].gainDb` | dB, `0` for the voice stem | Voice stem level relative to beds. Keep the voice stem at `0` and lower beds instead. | Raising the voice until the master limiter clips |

---

## 8. Two Versions That Stay on Brief

**Shared invariants:** identical `spokenText`, identical Stage 6 render and `movementTimings`, identical `wordTimings[]`, identical facts and ending, identical `audio.voiceTrack`, same `loudnessTargetLufs`, same `credits.json`.

**Version 1 — Close and quiet.** `dry_booth` or `intimate_studio` voice space, `pure_voice` or `studio_room_tone` bed, captions present but restrained with `safeZoneBottomPct: 0.09`, beds ducked firmly at `-9` dB. The viewer feels someone speaking right beside them.

**Version 2 — Wider framing around the same voice.** Same voice audio, with a slightly more open room bed and wider visual rhythm around the real pauses; `duckUnderVoice: true` holds the extra texture back during speech. If captions carry key terms, `highlightActiveWord: true` with a clear `highlightColor`. The words never change to suit the version.

---

## 9. Voice, Beat, and Silence

Voice is the master clock, and the chain is strict:

- **Stage 6** produces real `movementTimings` from the rendered audio (`startSec`, `pauseStartSec`, `endSec`, `pauseIntent`) plus word-level `wordTimings[]`. Record every movement; never estimate timing from the script.
- **Stage 7** reads those timings as a creative reference and paces visualization and transitions against real phrase and pause lengths, while keeping acts retimeable. A pause marked `emphasis_hold` gets a visual hold or turn, never dead air.
- **Stage 8** owns the final master-clock lock: it maps every movement to its visual act, resolves overlaps or mid-phrase cuts in favor of the voice, aligns `audio.bpm` and `audio.t0` to the locked structure, and binds every caption cue and bed duck to the mastered audio.
- **Silence rule:** an intentional silence is a choice with a `pauseIntent` and a visual absorption. Unintentional dead air is a defect to fix before approval.
- **Captions follow the voice, never lead it:** build `caption.cues[].words` from the same `wordTimings[]` as `audio.voiceTrack`, so the highlight and the spoken word are the same measurement.

---

## 10. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Asking the user to pick a voice, accent, or pace | Breaks their trust in the director | Decide the persona and prosody yourself and show the rendered result |
| Compressing or speeding the voice to fit a picture | Destroys the performance and proves the edit is wrong | Keep the voice intact and retime the visual cut to `movementTimings` |
| Using estimated script timings for captions | Words highlight before or after they are spoken | Copy real `wordTimings[]` from the Stage 6 render into `audio.voiceTrack` and `caption.cues[].words` |
| Inserting a breath tag before every clause | Sounds mechanical and breathless | Place breath cues at human inhale points where the thought turns; leave some phrases unbroken |
| Flattening loudness across reflective and turning lines | The emotional arc never lands | Follow `emotionalCurve` in `expressionBlocks` and mastering; keep a natural `crestFactorDb` |
| Letting rain, music, or room tone cover consonants | The viewer stops listening | Set `duckUnderVoice: true` on beds and start `audio.ducking.db` around `-9` |
| Passing a Stage 6 report with `Status: Pending review` downstream | Violates the approval gate | Obtain approval, set `Status: Approved`, and ensure `.md.json` agrees on every value |
| Writing `displayText` that differs from `spokenText` | Captions and narration contradict each other | Validate parity before synthesis; strip only vocal tags |

---

## 11. Audit Gates and Final Check Before Handoff

**10 Stage-1 motion/continuity gates** — the voice governs their timing:
1. Frame-0 Hero Presence — the opening picture is ready before the first spoken word, with no blank start.
2. Persistent Cross-Beat Actors — visual continuity carries across phrase boundaries, not only scene boundaries.
3. Velocity/Morph Match Links — cuts land on phrase edges and intentional pauses from `movementTimings`.
4. Multi-Plane Depth Parallax — framing depth reflects what the voice is describing right then.
5. Living Camera & Zero Dead Holds — deliberate pauses get visual absorption, never accidental stillness.
6. Kinetic Typography Choreography — type appears on the word that earns it, driven by `wordTimings[]`.
7. Motion Primitive Diversity — each `voiceBeat` gets its own concrete visual action.
8. OkLab Color & Optical Post-FX — tonal mood matches the voice's `emotionalCurve`.
9. **Procedural Score & Audio Sync — the direct gate for this subcategory:** real beat markers and audio events bound to the mastered voice and `audio.bpm` / `audio.t0`.
10. Closing Resolution Hold & Breath — the last line settles and the final picture holds inside the closing beat.

**6 Stage-2 media/audio/licensing gates:**
1. `asset-manifest-pinned` — the `required: true` `audio_voice` slot resolves to the offline pinned rendered blob with a SHA-256 hash.
2. `license-attribution-complete` — voice bed and any library recording carry valid license and required attribution.
3. `media-resolution-floor` — not applicable to audio; declared constraints still honored.
4. `video-fps-duration-fit` — not applicable to audio; the equivalent check is that the mastered voice, `voiceTrack`, and `caption` cues cover the same timed spans.
5. `audio-lufs-headroom` — mastered mix hits `loudnessTargetLufs` and preserves `≤ -0.5 dBTP` true peak with no clipped consonants.
6. `zero-network-at-render` — the voice blob and all beds resolve to local offline URIs.

**Final check:**
- [ ] Stage 6 `voiceProduction` + `movementTimings` sidecar agrees exactly with its `.md` report and covers every movement.
- [ ] `wordTimings[]` in `audio.voiceTrack` and `caption.cues[].words` agree on every word boundary.
- [ ] `credits.json` and `credits.md` list every used asset with exact attribution text.
- [ ] Every report sits at its exact path in §4.1 with `Status: Pending review | Approved`.
- [ ] Every `.md.json` sidecar says exactly the same things as its `.md` file.
- [ ] Approval obtained before handoff; nothing passed downstream while pending.
- [ ] Zero runtime, length, word-count, or quota targets anywhere in reports or payloads.

---

## 12. Feedback, Revision, and Higher-Quality Re-render Playbook

**Plain-language notes map to small, exact patches:**
- "The pause before the turn is too short" → adjust the visual cut and bed swell around the existing `pauseStartSec` window in Stage 8, or re-render only the affected movement in Stage 6 with a longer deliberate pause; use `plan_modification({ feedback, feedbackId?, timestampSec?, selectedVariantId?, project })` → `apply_modification({ project, plan, feedback?, feedbackId? })`, update the affected report + `.md.json`, and re-request approval.
- "The voice sounds flat in the middle" → revise that movement's `expressionBlocks[].styleAnnotation` and dynamic shaping, not the whole script.
- "The captions are out of sync" → recompute `wordTimings[]` from the rendered audio and update both `audio.voiceTrack` and `caption.cues[].words` together.
- "The music talks over the narrator" → deepen `audio.ducking.db` or lower the bed stem's `gainDb`; never lower the voice.
- If a patch hurts intelligibility or timing, call `rollback_modification({ project, revisionId })` with an ID from `list_revisions({ project?, sessionId? })` and make the reports match the restored state.

**"Make it sharper / 1080p" is not a voice change.** Re-render the **same locked `.mvn` package** at higher picture quality; the `.mvn` checksum, mastered voice blob, `movementTimings`, `wordTimings[]`, `caption` cues, and `credits.json` stay identical. Never re-synthesize the voice for a quality re-render.
