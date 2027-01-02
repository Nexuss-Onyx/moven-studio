# TODO.md — Moven Studio · Stage 3 (End-to-End Director Pipeline)

> **Status:** Stage 3 complete.
> **Rule:** Stage 1 and Stage 2 are complete. Do not reopen them except for wiring, parity, or doctrine cleanup required by Stage 3.
> **Plan:** [`Plan.md`](Plan.md)

---

## Phase 0 — Doctrine cleanup (land first)

- [x] Remove runtime/word-count target model from `src/engine/voice/skills.ts` (delete/replace `DURATION_SKILLS` number targets and “Under X min / target seconds / min-max words” labels with content-driven scope guidance).
- [x] Remove live `durations` catalog exposure and legacy `durationTarget` persistence from `server.ts` and related types; keep internal plumbing only if required, but never user-facing.
- [x] Remove `DURATION_SEC_BY_TARGET` and duration-target asset heuristics from `src/engine/studio/assetSync.ts`; derive extent from actual material/plan.
- [x] Remove AGI demo catalog from live `/api/catalog` path (`src/engine/voice/agiDemos.ts` wiring).
- [x] Remove timed/BPM Fountain templates from live asset search seed (`server/movenAssets/seed/presetsAndPlanning.ts`) or move them out of the live index.
- [x] Remove hardcoded Moven aperture/logo stamp from `src/engine/render/renderPlan.ts`; delete unused `drawMovenApertureMark` dead export.
- [x] Clean stale doctrine docs: update `DECISION.md` to remove/retire runtime/word-count tables and picker/dropdown wording; fix version/header drift in `src/services/stage1Api.ts`.
- [x] Confirm no user-facing copy asks for method/purpose/voice/BPM/style/resolution/fps/duration/word count.

## Phase 1 — Run store and stage machine

- [x] Add `server/pipeline/types.ts` with run, stage, variant, blocker, and revision types.
- [x] Add file-backed `server/pipeline/store.ts` under `data/runs/` (create/read/update/list, atomic writes).
- [x] Add `server/pipeline/stageMachine.ts` with legal transitions and approval gates.
- [x] Enforce variant rule: default 2; allow 1–4 only when explicitly requested; clamp invalid values safely.
- [x] Add unit tests for run creation, transitions, approval/blocker states, and revision bumps.

## Phase 2 — Composer-only UI

- [x] Replace picker-heavy composer in `src/components/workspace/StudioEmptyState.tsx` with attachments + freeform text + Send only.
- [x] Remove Script/Target/Width/Quantity controls, starter chips, template shelf, demo placeholders, and simulated voice-cue note.
- [x] Add run list + current run status view backed by server run state (not localStorage-only drafts).
- [x] Show plain stage progress rows from real report/state data.
- [x] Keep the workbench as an internal/dev route only if still useful; do not expose it as the normal composer.

## Phase 3 — Real 11-stage execution

- [x] Add `server/pipeline/prompts.ts` to assemble System Prompt + TOOLS + stage instruction + skills + prior approved reports.
- [x] Add `server/pipeline/director.ts` to run stages 1–11 in order with tool access and report validation.
- [x] Add run API endpoints (create run, get run, list runs, approve stage, submit feedback) in `server.ts` or a pipeline router.
- [x] Stage 5 produces `.mvs` for each variant; Stage 7/8 compile `.mv` and final `.mvn`.
- [x] Stage 10 triggers existing export service with silent baseline `480p/30/normal/16:9`.
- [x] Persist report paths and artifact paths in run state.

## Phase 4 — Present and feedback

- [x] Show Version 1 / Version 2 (or requested count) cards with preview, status, and download.
- [x] Wire plain feedback box to `plan_modification` and `apply_modification`.
- [x] Re-run only affected stages; preserve prior revision artifacts.
- [x] Make “higher quality” requests re-render the same `.mvn`.

## Phase 5 — Asset and audio parity

- [x] Bind required resolved assets into every final `.mvn` manifest; surface unresolved required assets as real blockers.
- [x] Make preview audio use the same mastered mix/stem artifact as export.
- [x] Verify offline/zero-network export parity for delivered runs.
- [x] Keep credits/attribution in the delivered package.

## Phase 6 — Proof and hardening

- [x] Add focused tests for prompt cleanup (no runtime/word targets), stage machine, and modify/revision flow.
- [x] Add an end-to-end proof script for one freeform brief -> two films -> one feedback revision.
- [x] Save proof artifacts under `archive/stage3-proof/`.
- [x] Update `Instruction/TOOLS.md` only if new tools are added (keep registry parity tests green).
- [x] Final check: no picker/target/demo slop in live user paths; reports visible; two films delivered.
