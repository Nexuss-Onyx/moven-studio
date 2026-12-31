# TODO.md — Moven Studio · Next Backend Work

**Scope:** This file lists **only the backend work that remains**. The written prompt layer (`Instruction/System-Prompt.md`, `Instruction/TOOLS.md`, `DECISION.md`, the 11 stage instructions, the 8 skills, and both READMEs) is complete and pushed. Do not redo it.

**North-star acceptance (user directive):**
> All tools listed in `Instruction/TOOLS.md` must be **real and exposed**, with their exact schemas recorded in `TOOLS.md`. Everything listed in `TOOLS.md` must exist in the runtime; every exposed tool must be documented there. The multi-turn **Modify** system (patch / rewrite / restage + revision history + rollback) is part of that work.

---

## 1. Tools to Build (10 + Schema Discovery)

| Tool | Kind | Existing code | Backend work required |
|---|---|---|---|
| `question` | Agent ↔ user clarification | None | Question store + HTTP + answer resume |
| `READ` (`read_report`) | Artifact read | None | Session-scoped report reader, path guard, `Status: Approved` check |
| `write_report` | Artifact write (`.md` + `.md.json`) | None | Report store writer, atomic write, markdown↔JSON parity |
| `append_report` | Multi-turn accumulation (Stage 3 research) | None | Append without losing prior findings + turn log |
| `approve_report` | Approval gate | None | Flip `Status: Pending review` → `Approved`, record approver and time |
| `list_reports` | Artifact discovery | None | List `STAGE-N-*` + sidecars + status |
| `plan_modification` | Multi-turn edit planning | `POST /api/studio/refine-feedback` is a 2-sentence stub | Gemini structured `ModifyPlan` (patch / rewrite / restage) |
| `apply_modification` | Deterministic edit apply | Partial: `applyReviewUpgradeToProject()` in `src/engine/studio/sync.ts` | Full op union + revision record + derived rebuilds |
| `rollback_modification` | Undo a revision | None | Restore creative snapshot, record rollback revision |
| `list_revisions` | Multi-turn history | None | Revision log from project |
| `GET /api/tools/schemas` | Schema discovery | None | Expose registry JSON Schemas (single source of truth) |

**Parity rule:** `server/tools/registry.ts` is the single source of truth for tool name, description, JSON Schema, and handler. `Instruction/TOOLS.md` must mirror those schemas **exactly** (same field names, enums, required arrays). Today `TOOLS.md` names only `question` and `READ`; add the other 8 schemas when the registry lands. Add a test that every registered tool has a schema + handler and every tool in `TOOLS.md` exists in the registry.

---

## 2. Backend Files

### 2.1 New

| File | Responsibility |
|---|---|
| `src/engine/studio/modifyTypes.ts` | `ModifyStrategy`, `ModifyOp` union, `ModifyPlan`, `RevisionRecord`, snapshots |
| `src/engine/studio/modify.ts` | Pure `applyModifyPlan`, `rollbackToRevision`, `buildModifyContext`, op validation and clamps |
| `src/engine/studio/modify.test.ts` | Patch / rewrite / rollback / clamp / skip tests |
| `server/tools/reportStore.ts` | `<session-id>/REPORT/` store (read / write / append / list / approve) |
| `server/tools/questionStore.ts` | Pending and answered clarification requests (file-backed optional) |
| `server/tools/modifyPlanner.ts` | Gemini high-thinking structured planner + sanitizer |
| `server/tools/registry.ts` | Tool registry: schemas + handlers |
| `server/tools/router.ts` | Express router mounted at `/api/tools` |

### 2.2 Edit

| File | Change |
|---|---|
| `server.ts` | Mount tools router; upgrade `/api/studio/refine-feedback` to return `{ suggestion, plan }`; add `/api/studio/modify` |
| `src/engine/studio/types.ts` | Add `revisions?: RevisionRecord[]` (import type from `modifyTypes.ts`); update `PipelineStageId` / `PIPELINE_STAGES` to 11 stages |
| `.gitignore` | Add `.moven-sessions/` |
| `Instruction/TOOLS.md` | Record all 10 exact tool schemas so they match `registry.ts` |

---

## 3. Data Model (Authoritative Sketch)

```ts
// modifyTypes.ts
export type ModifyStrategy = 'patch' | 'rewrite' | 'restage';

export type ModifyOp =
  | { op: 'mastering_set'; value: Partial<MasteringSettings> }
  | { op: 'mastering_adjust'; deltas: Partial<Record<'warmthDb'|'presenceDb'|'airDb'|'deEsserAmount'|'compressionAmount'|'roomMix'|'bedLevel'|'bedDucking'|'outputTrimDb', number>> }
  | { op: 'bpm_set'; value: number }
  | { op: 'bpm_adjust'; delta: number }
  | { op: 'aspect_set'; value: '16:9' | '9:16' | '1:1' }
  | { op: 'voice_set'; voiceName: GeminiVoiceName; ttsModel?: TtsEngineModel }
  | { op: 'style_set'; motionStyle?: MotionStylePreset }
  | { op: 'program_meta_set'; title?: string; subtitle?: string }
  | { op: 'act_set'; actIndex?: number; actId?: string; patch: {
      title?: string; subtitle?: string; role?: MvnSceneAct['role'];
      transitionIn?: TransitionType; start?: number; end?: number;
    } }
  | { op: 'closing_extend'; seconds: number }
  | { op: 'movement_set'; movementIndex?: number; movementId?: string; patch: {
      spokenText?: string; displayText?: string; voiceStyle?: string;
      emotionalIntensity?: number; pace?: ProsodicMovement['pace'];
      intentionalPauseMs?: number; pauseIntent?: PauseIntent;
      craftNote?: string; crossfadeMs?: number; label?: string;
    } }
  | { op: 'movements_replace'; movements: ProsodicMovement[] }   // full script rewrite
  | { op: 'script_meta_set'; title?: string; subtitle?: string; creativeDirection?: Partial<VoiceScriptPlan['creativeDirection']> }
  | { op: 'decision_set'; value: Partial<Pick<ProductionDecision, 'method'|'purpose'|'durationTarget'|'motionStyle'|'aspect'|'voiceName'|'bpm'>> }
  | { op: 'feedback_resolve'; feedbackId: string; status: 'open' | 'resolved' };

export interface ModifyPlan {
  id: string;
  turnId: string;                 // feedback/note id or `turn-${n}`
  strategy: ModifyStrategy;
  summary: string;                // one-line human description
  rationale: string;              // why patch vs rewrite vs restage
  affectedStages: number[];       // 1..11
  requiresTts: boolean;           // script prose/pause/voice changed
  requiresResync: boolean;        // script/acts changed -> re-run syncScriptToMvnProgram
  requiresRender: boolean;        // any visual/timing/mastering change
  restageFromStage?: number;      // strategy === 'restage'
  ops: ModifyOp[];
  questions?: ClarificationQuestion[]; // genuine blocker only (same schema as question tool)
  createdAt: string;
}

export interface RevisionRecord {
  id: string;
  turn: number;
  feedback: string;
  feedbackId?: string;
  strategy: ModifyStrategy;
  summary: string;
  planId: string;
  appliedOps: ModifyOp[];
  skippedOps: { op: ModifyOp; reason: string }[];
  checksumBefore: string;
  checksumAfter: string;
  requiresTts: boolean;
  requiresResync: boolean;
  createdAt: string;
  snapshot: ProjectCreativeSnapshot; // rollback point
}

export interface ProjectCreativeSnapshot {
  decision: ProductionDecision;
  script: VoiceScriptPlan;
  mvnProgram: MvnSourceProgram;
  planBeats: PlanBeat[];
  reviewFindings: VideoReviewFinding[];
  feedback: FeedbackNote[];
}
```

`revisions?: RevisionRecord[]` is optional on `StudioProject` so preset builders do not break.

---

## 4. Change Strategy Decision Tree

1. **`patch`** — local, reversible tweaks that keep claims, structure, and approved intent: DSP/EQ, BPM nudge, act title/subtitle/transition, closing hold, pause ms, typography copy on one card, resolve a note. → direct ops; no stage re-run beyond re-sync/re-render.
2. **`rewrite`** — the note requires changing spoken prose, movement structure, act sequence, metaphor execution, or variant direction, while `corePromise` and checked facts stay true. → `movements_replace` / act-level changes, then **re-sync** (`syncScriptToMvnProgram`), rebuild score/beats/audit, re-TTS affected/full plan, re-render. Keep locked `decision` unless the user explicitly overrides a setting.
3. **`restage`** — the note invalidates an upstream stage: new verified facts (Stage 3), changed audience/purpose/method (Stage 1/2), new reference material, or a contradiction in approved intent. → set `restageFromStage` (3 research / 4 plan / 5 script / 6 clips …); regenerate downstream artifacts through the approval loop; never silently patch a wrong fact.
4. **Blocker** — if feedback is genuinely ambiguous between two different films, return `questions[]` using the exact `question` tool schema (one or many at once, optional single `(Recommended)`); do not invent an interpretation.
5. **Multi-turn** — every applied plan appends a `RevisionRecord` with a creative snapshot. Each new turn receives compact revision history. Rollback restores a snapshot and itself records a rollback revision.

---

## 5. Deterministic Engine Rules (`modify.ts`)

- `structuredClone(project)`; never mutate input.
- Resolve targets by id **then** index; missing target → push to `skippedOps` with reason, never discard the whole plan.
- Clamps (align to `DECISION.md`):
  - warmth / presence / air `−4..+6`; deEsser / compression / bedDucking `0..1`; roomMix `0..0.45`; bedLevel `0..0.4`; outputTrim `−6..+4`.
  - BPM **82–130** (reconcile legacy `applyReviewUpgradeToProject` 76–140 to 82–130; keep its existing test green since it only checks 104→108).
  - pause ms 250–1500; emotionalIntensity 0–1; crossfade 25–90.
  - transition / space / bed / voice / pace / role enums validated against the same unions as `server.ts`.
- After script/movement ops or `requiresResync`: call `syncScriptToMvnProgram(program, script, { bpm, aspect, paletteKey: decision.motionStyle, brandName, collaboratorName, tagline })` — preserves act `role`/`transitionIn` by index and rebuilds timing, cues, score.
- After patch-only BPM/closing/act changes: rebuild score via `buildOptimisticScore(acts, duration, bpm, seed)`, update `program.duration`, `planBeats = buildPlanBeatsFromProject(...)`, `continuityAudit = analyzeContinuity(script)`.
- Checksums via `computeChecksum(JSON.stringify(stableProgramSubset))` from `src/engine/mvn/compiler.ts`.
- Keep `applyReviewUpgradeToProject` working: either leave it and have the HTTP layer call the new engine for plans, or reimplement it as a thin adapter mapping `finding.patch` → `ModifyOp[]` + `applyModifyPlan`. Its existing test must pass unchanged.
- Never add runtime or duration targets; `extendClosingSec` is a local hold adjustment, not a length target.

---

## 6. HTTP Surface (Real, Exposed)

Mount `createToolsRouter()` at `/api/tools` (Express JSON already 45 mb).

| Method + path | Body / query | Returns |
|---|---|---|
| `GET /api/tools/schemas` | — | `{ tools: ToolDefinition[] }` (name, description, JSON Schema) |
| `POST /api/tools/question` | `{ sessionId, questions, context? }` | `{ questionRequestId, status:'pending' }` |
| `GET /api/tools/question/pending` | `?sessionId=` | latest pending question request or null |
| `POST /api/tools/question/answer` | `{ sessionId, questionRequestId, answers }` | `{ ok:true }` |
| `GET /api/tools/reports/list` | `?sessionId=` | `{ reports: [{ name, stage, status, hasJson, updatedAt }] }` |
| `GET /api/tools/reports/read` | `?sessionId=&name=` | `{ name, markdown, json? }` |
| `POST /api/tools/reports/write` | `{ sessionId, name, markdown, json? }` | `{ ok, path }` (atomic tmp+rename; writes `.md.json` sidecar) |
| `POST /api/tools/reports/append` | `{ sessionId, name, markdown, turnLogRow? }` | `{ ok }` (Stage 3 cumulative) |
| `POST /api/tools/reports/approve` | `{ sessionId, name, approver? }` | `{ ok, status:'Approved' }` |
| `POST /api/tools/modify/plan` | `{ feedback, feedbackId?, timestampSec?, project, history?, selectedVariantId? }` | `{ plan: ModifyPlan, suggestion: string }` |
| `POST /api/tools/modify/apply` | `{ project, plan }` | `{ project, revision, skippedOps }` |
| `POST /api/tools/modify/rollback` | `{ project, revisionId }` | `{ project, revision }` |
| `GET /api/tools/modify/revisions` | project in body or id | `{ revisions: RevisionRecord[] }` |

Also upgrade existing `POST /api/studio/refine-feedback` to call `planModification()` and return `{ suggestion, plan }`, keeping `suggestion` as a 1–2 sentence summary for back-compat.

### 6.1 Report Store Safety

- Root: `process.env.MOVEN_REPORT_DIR || path.resolve(__dirname, '.moven-sessions')` (`server.ts` `__dirname` is project root in tsx).
- `sessionId` must match `/^[A-Za-z0-9_-]{1,80}$/`.
- Report `name` is REPORT-relative: flat `/^STAGE-\d{1,2}-[A-Za-z0-9-]+\.md(\.json)?$/` or bundle `/^STAGE-\d{1,2}-[A-Za-z0-9-]+\/[A-Za-z0-9._-]+\.(md|json)$/` (e.g. `STAGE-4-End-to-End-Plan/Plan.json`); allow `MODIFY-` reports later. Reject `..`, absolute paths, and backslashes; resolve and verify the real path stays inside `<root>/<sessionId>/REPORT/`.
- Add `.moven-sessions/` to `.gitignore`.

### 6.2 Gemini Planner Contract (`modifyPlanner.ts`)

- Model `gemini-3.5-flash-lite`, `thinking_level: 'high'`, `store: false`, retry via existing `withRetry`.
- Compact context only (never send base64 audio): decision fields, script movements (`id,label,spokenText,displayText,pause`), acts (`index,id,title,subtitle,role,transitionIn,start,end`), review findings, last N revision summaries, feedback + timestamp + selected variant.
- System directive: classify strategy per §4; emit only whitelisted ops; preserve `corePromise` and checked facts; `product_ad` zero jargon; no runtime or length targets; if genuinely blocked emit `questions` instead of guessing.
- Response JSON Schema mirrors `ModifyPlan`; **sanitize** server-side: drop unknown ops/enums, clamp numerics, cap ops count (e.g. 60), validate movement/act references, recompute derived flags (`requiresResync` on movement/act-structure ops; `requiresTts` on spoken text/pause/voice changes).
- Never trust model-supplied checksums or snapshots.

---

## 7. Other Backend Gaps

1. **Stage 3 real research:** provide real web search/fetch + codebase/document read tools and persist the cumulative fact ledger through `append_report`.
2. **Stage model 10 → 11:** `PipelineStageId` / `PIPELINE_STAGES` in `src/engine/studio/types.ts` still encode 10 stages without Research.
3. **Residual client caps still in code:** remove/relax the `duration-envelope` ≤60 s warning gate in `src/engine/mvn/auditor.ts` and the 300 s asset clamp in `src/engine/studio/assetSync.ts`.
4. **Prompt/code drift:** dead/unwired clip prompt in `src/engine/agent/systemPrompt.ts` (wire the Anti-Slop Constitution or delete to avoid two sources of truth); deprecate fixed `TRANSITION_BY_ROLE` lookup in favor of semantic transition grammar; reconcile `ROLE_SEQUENCE` vs `VIDEO_TAXONOMY` arcs; propagate `analysis.recommendedVideoType` into `decision.videoArchetype` and drive Stages 4/7/8 visual direction.
5. **Question tool UX contract to serve:** one question visible at a time, answered question slides out, multiple packed per call, optional single `(Recommended)` first option omitted when unpredictable, no self-added free-form option.

---

## 8. Locked Backend Decisions (Do Not Re-Litigate)

1. UI = optional attachments + freeform composer + Send only; Stage 1 restructures; questions only for genuine blockers (plus conditional grounding-source question for niche subjects).
2. Default delivery `480p / 30 fps / normal / 16:9`, **2 variants** (dropdown 1–4); higher quality = later re-render of the same deterministic `.mvn`.
3. No runtime limits, clock targets, word quotas, or length recommendations anywhere — including tool schemas, planner prompts, and revision notes.
4. All 4 Gemini calls: `gemini-3.5-flash-lite` + `thinking_level: 'high'` + `store: false`; TTS models untouched.
5. `product_ad` carries zero technical jargon regardless of underlying stack; research facts must amplify story.
6. Approved artifacts are binding; multi-turn changes go through Modify plans + revisions + approval, never silent restarts.
7. Server time-limit removal already applied; do not re-add `durationSec` caps.

---

## 9. Build Order

1. `npm install` (`node_modules` absent; Node v18.19.1 / npm 9.2.0)
2. `modifyTypes.ts` → `modify.ts` → `modify.test.ts`
3. `reportStore.ts` / `questionStore.ts`
4. `registry.ts` + `router.ts`
5. `modifyPlanner.ts`
6. Mount router and upgrade `/api/studio/refine-feedback` in `server.ts`
7. Sync `Instruction/TOOLS.md` schemas with `registry.ts`
8. Lint + tests + manual route check
9. Client wiring (separate pass, after backend is green): `api.ts`, `App.tsx` plan/apply/discard/rollback handlers, `PresentFeedbackPanel` plan card + revision history

---

## 10. Tests & Verification

```bash
npm install                      # node_modules missing; npm 9 + node 18
npm run lint                     # tsc --noEmit
node --import tsx --test "src/**/*.test.ts"   # or: npx tsx --test src/engine/studio/modify.test.ts
```

`modify.test.ts` cases:
1. `mastering_adjust` + `bpm_adjust` clamp correctly and update `script.masteringPreset` + `program.bpm`.
2. `act_set` (title/subtitle/transition) resolves by index and rejects bad transition into `skippedOps`.
3. `movement_set` pause change + `movements_replace` set `requiresResync`; apply rebuilds acts/cues/score and keeps act count == movement count.
4. `closing_extend` grows duration and final act end.
5. Revision appended with before/after checksums; `rollbackToRevision` restores decision/script/program exactly.
6. Unknown op / missing target skipped, never throws.
7. Legacy `applyReviewUpgradeToProject` test stays green.
8. Registry parity: every registered tool has a schema + handler, and every tool named in `Instruction/TOOLS.md` exists in the registry.

Manual: `npm run dev` → check `GET /api/tools/schemas`, write/read/approve a report, ask/answer a question, submit feedback → plan card → apply → revision appears → rollback restores.

*End of TODO.md.*
