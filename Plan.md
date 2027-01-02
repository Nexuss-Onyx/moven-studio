# Plan.md — Moven Studio · Stage 3 (End-to-End Director Pipeline, Simple Composer, and Clean Delivery)

> **Status:** Stage 3 execution plan (fresh, authoritative).
> **Date:** 2026-05-08 (workspace context).
> **Scope:** **Stage 3 ONLY.** Stage 1 (deterministic `.mvs` / `.mv` / `.mvn` engine, renderer, Remotion bridge) and Stage 2 (asset locker, real-media compositing, audio mixer, MVN2.3, 16-gate audit, workbench proofs) are complete. Do not reopen them except to wire, harden, or clean what Stage 3 needs.

---

## 0. What Stage 3 must deliver

Stage 1 and Stage 2 proved the engine: a film can be compiled from `.mvs` into `.mvn` and rendered/exported deterministically with real media and mastered audio. Stage 3 makes that engine serve the real Moven product.

After Stage 3, a user can:

1. Open Moven Studio.
2. Optionally attach files.
3. Write one freeform message.
4. Press Send.
5. Watch clear, honest stage progress.
6. Receive **two finished films by default** (1–4 only when the user asked for a count), with the same message, same facts, and same ending — different making.
7. Ask for a change in plain words and receive a new revision that keeps the same `.mvn`-first truth.

The normal delivery is chosen silently by the system: **480p, 30 fps, normal quality, 16:9**. Better quality is a later re-render of the same fixed `.mvn` program.

---

## 1. The laws (non-negotiable)

1. **Composer-only input.** The real user surface is: optional attachments + one freeform composer + Send. No forms, no pickers, no settings menus, no template shelf.
2. **Never ask the user to direct.** Never ask about method, purpose, voice, BPM, style, resolution, fps, duration, word count, or “how long should it be”. The director decides. `question` is only for a genuine blocker (missing file, unreadable attachment, real contradiction).
3. **No runtime/word targets anywhere.** No minute marks, second targets, word quotas, “under 2 min”, “short/long”, “target duration”, or pacing numbers in prompts, code, tool descriptions, UI, docs, reports, or examples.
4. **Content decides extent.** A small idea gets a small film. A rich idea gets a rich film. The system never pads, never compresses, never counts toward a clock.
5. **No hardcoded demo stories.** No preset story branches, no sample prompts, no timed/BPM Fountain scripts in live search, no AGI demo catalog in live API, no brand marks stamped by renderers.
6. **`.mvn` is the source of truth.** Preview, export, re-render, and revision all read the same deterministic package.
7. **Reports are visible proof.** Every stage writes `REPORT/STAGE-N-*.md` (and `.md.json` where required). The UI shows short plain summaries from real report state — never fake progress.
8. **Two films, one message.** Default 2 variants. Same facts and ending. Only the making differs (method, visual path, pacing shape, scene design, sound design choices). 1–4 only if the user asked.
9. **The 10/14 tools stay real.** `server/tools/registry.ts` remains the source of truth. New pipeline tools must be registered there and in `Instruction/TOOLS.md` with parity tests.
10. **Determinism survives.** Same `.mvn` + same assets + same quality settings = same result.

---

## 2. What already exists (reuse, do not rebuild)

| Area | Reuse |
|---|---|
| Contracts and instructions | `Instruction/System-Prompt.md`, `Instruction/01-11*.md`, `Instruction/TOOLS.md`, `Instruction/SKILLS_*.md` |
| Tool runtime | `server/tools/registry.ts` (14 tools), `/api/tools/*`, report/question stores, modify planner/engine/rollback |
| Stage 1/2 engine | `.mvs/.mv/.mvn` compile/validate, renderer, compositor, Remotion, export service, locker, resolver, mixer, auditor |
| Asset system | `/api/v1/*` search/locker/resolve, `AssetLibraryPanel`, `src/services/assetsApi.ts` |
| Proofs | `archive/stage1-v2-proof/`, `archive/stage2-proof/`, proof scripts |

Gaps Stage 3 closes:

- No real end-to-end pipeline run from the composer.
- No stage-progress UI backed by real reports.
- No 2-variant film delivery from one request.
- No plain-language feedback → ModifyPlan → recompile/re-render loop in the main UI.
- Demo/legacy runtime-target content still exists in live code and docs.

---

## 3. Stage 3 architecture

```text
User message + optional attachments
        |
        v
  Composer (single input)
        |
        v
  Pipeline Run (server, persistent state)
    Stage 1  Analyze           -> REPORT/STAGE-1-ANALYSIS.md
    Stage 2  Decide            -> REPORT/STAGE-2-DECISION.md
    Stage 3  Research          -> REPORT/STAGE-3-RESEARCH.md
    Stage 4  Plan              -> REPORT/STAGE-4-PLAN.md
    Stage 5  Script (.mvs x2)  -> REPORT/STAGE-5-SCRIPT.md
    Stage 6  Voice/Mastering   -> REPORT/STAGE-6-VOICE.md
    Stage 7  Motion (.mv x2)   -> REPORT/STAGE-7-MOTION.md
    Stage 8  Integrate/Sync    -> REPORT/STAGE-8-INTEGRATION.md
    Stage 9  Review            -> REPORT/STAGE-9-REVIEW.md
    Stage 10 Production Prep   -> REPORT/STAGE-10-PRODUCTION.md
    Stage 11 Present/Feedback  -> REPORT/STAGE-11-PRESENTATION.md
        |
        v
  Two .mvn packages + two preview/export results
        |
        v
  Feedback -> plan_modification/apply_modification -> new revision
```

### Run state (server-owned)

Create a small run store (file-backed, deterministic IDs):
- `runId`, `createdAt`, `status` (`running|blocked|awaiting_approval|done|failed`)
- `brief`, `attachments[]`, `requestedVariantCount` (default 2, clamp 1–4 only when user asked)
- `stages[]`: `{ n, name, status, reportPath, summary, updatedAt }`
- `variants[]`: `{ id, label, mvsPath, mvPath, mvnPath, renderJobId, status }`
- `activeRevision`, `blocker` (only real blockers)

Store under `data/runs/<runId>/...` (gitignored data dir already exists). Reports stay visible and human-readable.

### The director call

For each stage, the server builds a strict prompt from:
- `Instruction/System-Prompt.md` + `Instruction/TOOLS.md` + stage file
- relevant `SKILLS_*` and `DECISION.md` (internal reference only)
- current run state + approved prior reports + attachments

The model uses the existing tool runtime for reports/questions/research. The server validates every stage handoff before moving on.

### Variant rule

- Default: 2 variants.
- Allowed: 1–4 only when the user explicitly asked for a count.
- Same input, same verified facts, same ending meaning.
- Different making: method choice, scene plan, visual grammar, motion style, sound shape.
- No “A/B test” jargon in UI; show plain labels like “Version 1” and “Version 2”.

---

## 4. Work packages

### WP-S3-0 — Doctrine cleanup (must land first)

Remove doctrine drift from live code and docs:
- Delete runtime/word-count targets from `src/engine/voice/skills.ts` (keep method/purpose craft guidance; replace `DURATION_SKILLS` with content-driven scope guidance that contains no numbers-as-targets).
- Stop exposing `durations` runtime labels from `/api/catalog` and stop persisting legacy `durationTarget` as a user-facing concept.
- Remove `DURATION_SEC_BY_TARGET` coupling in `src/engine/studio/assetSync.ts`; use actual film/scene material instead.
- Remove timed/BPM demo templates from `server/movenAssets/seed/presetsAndPlanning.ts` (or move to non-live test fixtures outside search index).
- Remove AGI demo catalog from `/api/catalog` and `src/engine/voice/agiDemos.ts` live path.
- Remove hardcoded aperture/logo stamp from `src/engine/render/renderPlan.ts` and the unused `drawMovenApertureMark` export.
- Fix stale/contradictory docs: `Instruction/README.md` done; also clean `DECISION.md` (remove dropdown/runtime/word tables or mark as historical, non-authoritative) and `stage1Api.ts` header/version drift.
- Keep low-level safety rules that are not content targets: no flashing >3/s, closing hold >= 3s, LUFS/peak audio safety, export baseline defaults.

Exit check: no live UI/API path contains runtime targets, demo story presets, or method/purpose/width/quantity pickers.

### WP-S3-1 — Pipeline run store and stage machine

- Add `server/pipeline/types.ts`, `store.ts`, `stageMachine.ts`.
- File-backed run state + revision history under `data/runs/`.
- Stage statuses: `pending | running | waiting_approval | approved | blocked | failed | done`.
- Real blocker object (plain reason + what is needed). No fake blocker.
- Approval gate support (`approve_report` already exists; wire it into stage transitions).
- Unit tests for transitions, default 2 variants, 1–4 clamp only when requested, and blocker handling.

### WP-S3-2 — Composer-only workspace UI

Replace the current picker-heavy empty state with a real Moven composer:
- Keep: attachment button, freeform text area, Send button, minimal film list/history.
- Remove: Script/Target/Width/Quantity pickers, starter chips, template shelf, demo placeholders, “Film options”, “Voice brief capture cue”, simulated director chrome.
- Landing page may keep marketing copy, but it must not teach users to pick method/purpose/BPM/duration.
- New workspace states: idle, running, blocked (real blocker only), ready.
- Show run progress as plain stage rows with honest status from the run store.

Exit check: the only controls in the composer are attach, type, send (and normal navigation).

### WP-S3-3 — Real 11-stage execution

- Add `server/pipeline/director.ts` (stage runner) and `server/pipeline/prompts.ts` (prompt assembly).
- Implement Stage 1-11 in order using existing instruction files and tool runtime.
- Stage 5 produces two `.mvs` variants (or requested count).
- Stage 7 compiles each to `.mv`/render plan using existing deterministic compiler.
- Stage 8 integrates real timings/assets and compiles final `.mvn` packages.
- Stage 10 uses existing export service and baseline `480p/30/normal/16:9` unless the same program is later re-rendered.
- Persist every report and artifact path in run state.

Exit check: one brief can run from Stage 1 to Stage 11 and produce two `.mvn` packages plus exports.

### WP-S3-4 — Present, preview, and feedback loop

- Film shelf shows Version 1/Version 2 cards with preview, download, and plain status.
- Feedback box (plain words) creates a ModifyPlan through existing `plan_modification`.
- Safe auto-apply path for low-risk patch/restage; explicit confirmation for rewrite-class changes (uses existing question/approval tools).
- Re-run only affected stages; bump revision; keep previous artifacts.
- “Higher quality” request means re-render same `.mvn` (no regeneration).

Exit check: a user can request a small change and get a revised film without losing the old revision.

### WP-S3-5 — Asset truth and audio parity

- Bind real selected assets into the `.mvn` manifest for every variant.
- Make preview audio use the same mastered mix/stem path as export (or make export and preview both read the same compiled audio artifact).
- Surface missing required assets as a real blocker, not a silent fallback.
- Keep offline/export parity and credits.

Exit check: preview and export agree on visuals and audio for the same `.mvn`.

### WP-S3-6 — Hardening, tests, and proof

- Unit tests: stage machine, prompt assembly (no runtime/word targets), variant count rules, cleanup regressions.
- Integration tests: run store + tool/report writes + modify flow.
- Proof script: one end-to-end brief -> two delivered films + reports + one feedback revision.
- Update `Instruction/README.md`/`TOOLS.md` only where needed; keep schemas exact.
- Record proof artifacts under `archive/stage3-proof/`.

Exit check: proof shows two films delivered from one freeform brief, one plain feedback change applied, and no doctrine violations in the touched surfaces.

---

## 5. Execution order

| Phase | Package | Exit |
|---|---|---|
| 0 | WP-S3-0 doctrine cleanup | Live surfaces/docs free of targets/pickers/demo slop |
| 1 | WP-S3-1 run store + stage machine | State transitions tested |
| 2 | WP-S3-2 composer-only UI | Composer has attach + text + Send only |
| 3 | WP-S3-3 11-stage execution | One brief produces two real `.mvn` films |
| 4 | WP-S3-4 feedback/revision loop | Plain feedback yields a new revision |
| 5 | WP-S3-5 asset/audio parity | Preview == export for same `.mvn` |
| 6 | WP-S3-6 proof/hardening | Archived end-to-end proof |

---

## 6. Definition of done

Stage 3 is done only when all of these are true:

- A normal user can make a film with attachments + freeform text + Send.
- No method/purpose/voice/BPM/style/resolution/fps/duration/word-count question is asked.
- The run produces two finished films by default, same message/facts/ending.
- Every stage has a real report and a plain summary.
- Feedback changes produce a revision through ModifyPlan, not a fresh random remake.
- Preview and export come from the same `.mvn`.
- No demo story/preset/catalog/runtime-target slop remains in live code paths.
- Proof artifacts are committed under `archive/stage3-proof/`.
