# TODO.md — Moven Studio · Intelligence Completion & Real Tool Runtime

**Created:** 2026-12-30
**Scope decision (user):** Current focus is **markdown intelligence only**. The code/tool runtime work below is **fully specified here and deferred** — finish the intelligence layer first, implement tools later. This file is the handoff contract.

**North-star acceptance (user directive):**
> All tools listed in `Instruction/TOOLS.md` must be **real and exposed**, with their exact schemas recorded in `TOOLS.md`. Everything listed in `TOOLS.md` must exist in the runtime; every exposed tool must be documented there. The multi-turn **Modify** system (patch / rewrite / restage + revision history + rollback) is part of that work.

---

## 0. Current State Snapshot

### 0.1 Markdown intelligence (active work — mostly complete)
- `Instruction/README.md` — Shared Director Constitution (13 laws) + usage protocol.
- `Instruction/TOOLS.md` — **Contract-first** shared interaction layer: `question`, `READ`, `REPORT/` artifacts, `.md.json` sidecars, approval loop. Schemas/behaviors here are the **target runtime contract**, not yet implemented.
- `Instruction/01`–`11` — 11 stage instructions:
  1. Analyze Request (freeform composer + attachments; conditional grounding-source question; visible approved intent report)
  2. Decide Methods & Config (DECIDED / RECOMMENDED / INFERRED; MD + JSON sidecar; reads Stage 1 via `READ`)
  3. **Research & Information Gathering** (new — internet/codebase/docs grounding, traceable fact ledger, technicality calibration, product-ad zero-jargon, multi-turn cumulative report)
  4. End-to-End Plan
  5. Continuous Script (bound to Stage 3 ledger)
  6. Clips & Motion
  7. Voice & Mastering
  8. Integrate & Sync
  9. Review & Ingestion (checks against research ledger)
  10. Production Prep
  11. Present & Feedback
- `DECISION.md` — agent-centric Stage 2 catalog, client defaults (`480p / 30 fps / normal / 16:9`, 2 variants), 11-stage workflow, conflict rules, server time-limit removal record.

### 0.2 Code state (pre-existing + earlier server edits)
- **Uncommitted modified:** `server.ts`, `server/movenAssets/router.ts`, `server/movenAssets/security.ts`, `server/movenAssets/wasmerBridge.ts` (time-limit removal + model/thinking upgrades + content-driven voice prompt).
- **Untracked:** `DECISION.md`, `Instruction/`.
- Existing partial Modify machinery:
  - `src/engine/studio/types.ts` — `VideoReviewFinding.patch` (limited fields), `FeedbackNote`, `StudioProject`.
  - `src/engine/studio/sync.ts` — `applyReviewUpgradeToProject()` (clamped DSP/BPM/act/transition/closing patches; rebuilds score + plan beats + continuity audit).
  - `server.ts` — `POST /api/studio/refine-feedback` currently returns only a 2-sentence `{ suggestion }` (**stub — no structured plan, no apply**).
  - `src/App.tsx` — feedback notes in React state + localStorage; `handleApplyFinding` applies review patches; `handleRefineFeedback` only shows suggestion text.
  - `src/components/ReviewAndExportPanels.tsx` — `PresentFeedbackPanel` with note list, "Turn Into Edit" (suggestion only), "Apply Upgrade" per finding.
- `node_modules/` is **absent**. `bun.lock` exists but `bun` is not on PATH; Node v18.19.1 / npm 9.2.0. Install before typecheck/tests.
- No test script in `package.json`; `*.test.ts` use `node:test` + `node:assert`.

---

## 1. Tool Inventory — Contract vs Reality

| Tool (TOOLS.md) | Kind | Status now | Real implementation required |
|---|---|---|---|
| `question` | Agent ↔ user clarification | Doctrine only | Question store + HTTP + UI one-at-a-time slide-out + answer resume |
| `READ` (`read_report`) | Artifact read | Doctrine only | Session-scoped report reader with path-traversal guard + approval-status check |
| `write_report` | Artifact write (MD + `.md.json`) | Doctrine only | Report store writer, atomic write, sidecar parity |
| `append_report` | Multi-turn accumulation (Stage 3 research) | Doctrine only | Append/integrate without losing prior findings + turn log |
| `approve_report` | Approval gate | Doctrine only | Flip `Status: Pending review` → `Approved`, record approver/time |
| `list_reports` | Artifact discovery | Doctrine only | List `STAGE-N-*` + sidecars + status |
| `plan_modification` | Multi-turn edit planning | **Not built** (stub suggestion endpoint) | Gemini structured `ModifyPlan` (patch/rewrite/restage) |
| `apply_modification` | Deterministic edit apply | Partial (`applyReviewUpgradeToProject`) | Full op union + revision record + derived rebuilds |
| `rollback_modification` | Undo a revision | Not built | Restore creative snapshot |
| `list_revisions` | Multi-turn history | Not built | Revision log from project |
| `GET /api/tools/schemas` | Schema discovery | Not built | Expose registry JSON Schemas (single source of truth) |

**Rule:** when built, `server/tools/registry.ts` is the single source of tool name/description/JSON Schema/handler. `Instruction/TOOLS.md` §2–§4 and §8 must mirror those schemas **exactly** (same field names, enums, required arrays). Add a test that every registered tool has a schema + handler and that every tool named in `TOOLS.md` exists in the registry.

---

## 2. Full Modify Implementation (Deferred Code)

### 2.1 New / modified files

| File | Action | Responsibility |
|---|---|---|
| `src/engine/studio/modifyTypes.ts` | NEW | `ModifyStrategy`, `ModifyOp` union, `ModifyPlan`, `RevisionRecord`, snapshots |
| `src/engine/studio/modify.ts` | NEW | Pure `applyModifyPlan`, `rollbackToRevision`, `buildModifyContext`, op validation/clamps |
| `src/engine/studio/modify.test.ts` | NEW | Patch/rewrite/rollback/clamp/skip tests |
| `server/tools/reportStore.ts` | NEW | `<session-id>/REPORT/` filesystem store (read/write/append/list/approve) |
| `server/tools/questionStore.ts` | NEW | Pending/answered clarification requests (file-backed optional) |
| `server/tools/modifyPlanner.ts` | NEW | Gemini high-thinking structured planner + sanitizer |
| `server/tools/registry.ts` | NEW | Tool registry: schemas + handlers + `GET /api/tools/schemas` |
| `server/tools/router.ts` | NEW | Express router mounted at `/api/tools` |
| `server.ts` | EDIT | Mount tools router; upgrade `/api/studio/refine-feedback` to return `{ suggestion, plan }`; add `/api/studio/modify` |
| `src/services/api.ts` | EDIT | `planModifyApi`, `applyModifyApi` (or local engine), report/question client calls if UI needs |
| `src/App.tsx` | EDIT | `pendingPlan`, apply/discard/rollback handlers; pass props |
| `src/components/ReviewAndExportPanels.tsx` | EDIT | Plan card + revision history/undo UI |
| `src/engine/studio/types.ts` | EDIT | Add `revisions?: RevisionRecord[]` (import type from `modifyTypes.ts`); optionally add `research` stage later |
| `.gitignore` | EDIT | Add `.moven-sessions/` |

### 2.2 Data model (authoritative sketch)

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

Add `revisions?: RevisionRecord[]` to `StudioProject` (optional so preset builders don't break).

### 2.3 Strategy decision tree (planner + docs)

1. **`patch`** — localized, reversible tweaks that preserve claims, structure, and the approved intent: DSP/EQ, BPM nudge, act title/subtitle/transition, closing hold, pause ms, typography copy on one card, resolve a note. → direct ops; no stage re-run beyond re-sync/re-render.
2. **`rewrite`** — the note requires changing **spoken prose, movement structure, act sequence, metaphor execution, or variant direction** but the core promise/facts stay true. → `movements_replace` / act-level changes, then **re-sync** (`syncScriptToMvnProgram`), rebuild score/beats/audit, re-TTS affected/full plan, re-render. Preserve locked `decision` unless the user explicitly overrides a setting.
3. **`restage`** — the note invalidates an upstream stage: new verified facts (Stage 3), changed audience/purpose/method (Stage 1/2), new reference material, or a contradiction in approved intent. → set `restageFromStage` (3 research / 4 plan / 5 script / 6 clips …); downstream artifacts are regenerated through the approval loop; never silently patch a wrong fact.
4. **Blocker** — if the feedback is genuinely ambiguous between two different films, return `questions[]` using the exact `question` tool schema (one or many at once, optional single `(Recommended)`); do not invent an interpretation.
5. **Multi-turn:** every applied plan appends a `RevisionRecord` with a creative snapshot. Each new turn receives compact revision history. Rollback restores a snapshot and itself records a rollback revision.

### 2.4 Deterministic engine rules (`modify.ts`)

- `structuredClone(project)`; never mutate input.
- Resolve targets by id **then** index; missing target → push to `skippedOps` with reason, never throw away the whole plan.
- Clamps (align to `DECISION.md`):
  - warmth/presence/air `−4..+6`; deEsser/compression/bedDucking `0..1`; roomMix `0..0.45`; bedLevel `0..0.4`; outputTrim `−6..+4`.
  - BPM **82–130** (note: legacy `applyReviewUpgradeToProject` used 76–140 — reconcile to 82–130; keep existing test green since it only checks 104→108).
  - pause ms 250–1500; emotionalIntensity 0–1; crossfade 25–90.
  - transition/space/bed/voice/pace/role enums validated against the same unions as server.ts.
- After script/movement ops or `requiresResync`: call `syncScriptToMvnProgram(program, script, { bpm, aspect, paletteKey: decision.motionStyle, brandName, collaboratorName, tagline })` — it preserves act `role`/`transitionIn` by index and rebuilds timing, cues, score.
- After patch-only BPM/closing/act changes: rebuild score via `buildOptimisticScore(acts, duration, bpm, seed)` (same as current applier), update `program.duration`, `planBeats = buildPlanBeatsFromProject(...)`, `continuityAudit = analyzeContinuity(script)`.
- Checksums via `computeChecksum(JSON.stringify(stableProgramSubset))` from `src/engine/mvn/compiler.ts`.
- Keep `applyReviewUpgradeToProject` working: either leave it and have the UI call the new engine for plans, or reimplement it as a thin adapter mapping `finding.patch` → `ModifyOp[]` + `applyModifyPlan`. Existing test must pass unchanged.
- Never add runtime/duration targets; `extendClosingSec` is a local hold adjustment, not a length target.

### 2.5 HTTP surface (real, exposed)

Mount `createToolsRouter()` at `/api/tools` (express json already 45 mb).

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
| `POST /api/tools/modify/apply` | `{ project, plan }` | `{ project, revision, skippedOps }` (server-side mirror; client may apply locally) |
| `POST /api/tools/modify/rollback` | `{ project, revisionId }` | `{ project, revision }` |
| `GET /api/tools/modify/revisions` | project in body or id | `{ revisions: RevisionRecord[] }` |

Also upgrade existing `POST /api/studio/refine-feedback` to call `planModification()` and return `{ suggestion, plan }` while keeping `suggestion` as a 1–2 sentence summary (back-compat with current UI).

**Report store safety:**
- Root: `process.env.MOVEN_REPORT_DIR || path.resolve(__dirname, '.moven-sessions')` (server.ts `__dirname` is project root in tsx).
- `sessionId` must match `/^[A-Za-z0-9_-]{1,80}$/`.
- Report `name` is a REPORT-relative path: either a flat file `/^STAGE-\d{1,2}-[A-Za-z0-9-]+\.md(\.json)?$/` or a bundle file `/^STAGE-\d{1,2}-[A-Za-z0-9-]+\/[A-Za-z0-9._-]+\.(md|json)$/` (e.g. `STAGE-4-End-to-End-Plan/Plan.json`); allow `MODIFY-` reports later. Reject `..`, absolute paths, and backslashes; resolve and verify the real path stays inside `<root>/<sessionId>/REPORT/`.
- Add `.moven-sessions/` to `.gitignore`.

### 2.6 Gemini planner contract (`modifyPlanner.ts`)

- Model `gemini-3.5-flash-lite`, `thinking_level: 'high'`, `store: false`, retry via existing `withRetry`.
- Build **compact context** (never send base64 audio): decision fields, script movements (`id,label,spokenText,displayText,pause`), acts (`index,id,title,subtitle,role,transitionIn,start,end`), review findings, last N revision summaries, feedback + timestamp + selected variant.
- System directive: classify strategy per §2.3; emit only whitelisted ops; preserve `corePromise`/facts; product-ad zero jargon; no runtime/length targets; if genuinely blocked emit `questions` instead of guessing.
- Response JSON Schema mirrors `ModifyPlan`; then **sanitize** server-side: drop unknown ops/enums, clamp numerics, cap ops count (e.g. 60), validate movement/act references, and recompute derived flags (`requiresResync` if any movement/act-structure op; `requiresTts` if spoken text/pause/voice changed).
- Never trust model-supplied checksums or snapshots.

### 2.7 Client wiring (minimal, functional)

- `api.ts`: `planModifyApi(input)` → `/api/studio/modify` (or `/api/tools/modify/plan`); keep `refineFeedbackApi` working.
- `App.tsx`:
  - `const [pendingPlan, setPendingPlan] = useState<ModifyPlan | null>(null)`.
  - `handleRefineFeedback(comment, noteId?)`: set refining; call planner with compact project + `project.revisions`; set `pendingPlan` and `refineSuggestion(plan.summary)`.
  - `handleApplyPlan()`: `setProject(prev => applyModifyPlan(prev, pendingPlan, feedbackText).project)`; resolve source feedback note; clear plan; (re-synth/re-render remain existing manual stages unless already wired).
  - `handleDiscardPlan()`.
  - `handleRollback(revisionId)`: `setProject(prev => rollbackToRevision(prev, revisionId).project)`.
  - Pass `pendingPlan`, `onApplyPlan`, `onDiscardPlan`, `onRollback`, `revisions={project.revisions ?? []}` to `PresentFeedbackPanel` (both render sites in App.tsx ~lines 739 and 935).
- `ReviewAndExportPanels.tsx` `PresentFeedbackPanel`:
  - Plan card: strategy badge (`PATCH` / `REWRITE` / `RESTAGE`), summary, rationale, affected stages, flags (Re-synth / Re-sync / Re-render), human-readable op list, **Apply** / **Discard**.
  - Revision history list (turn, summary, strategy, time) with **Undo** per revision.
  - Change `onRefineFeedback` signature to `(comment: string, noteId?: string) => void`; note button passes `note.id`.
  - Keep existing visual language (white cards, `#E5E2DA` borders, `#18A94E` accent, `#171816` ink).

### 2.8 Tests & verification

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

Manual: `npm run dev` → feedback note → Turn Into Edit → plan card → Apply → revision appears → Undo restores.

---

## 3. Intelligence / Markdown Remaining Work (Current Focus)

- [x] **Stage 4 artifact bundle (done 2026-12-30):** `STAGE-4-End-to-End-Plan/` now emits `Design.md` (end-to-end film + every scene architecture), `Plan.md` (beat blueprint + Status/approval), `Todo.md` (Stages 5–8 execution checklist), and `Plan.json` (machine sidecar). `TOOLS.md` supports bundle directories; Stages 5/7/8/9 read the bundle.
- [x] **Stage 5 artifact bundle (done 2026-12-30):** `STAGE-5-Continuous-Script/` emits `voice.md` (full voice performance + Status), `Clips.md` (voice-synchronized creative clip script with pro transition doctrine + anti-slop), and `Script.json` (`voicePlan` + `clipScript`). Stage 7 now realizes the locked clip blueprint into frame-level motion; Stages 6/8/9 read the bundle.
- [x] **Voice→clip dependency depth (decided 2026-12-30):** Stage 6 Voice & Mastering runs first and emits real `movementTimings` (field added to its JSON contract). Stage 7 is **voice-considering, not voice-locked**: it reads timings to pace visualization and place transition intent, records a per-act `timingReference` window, and keeps acts retimeable; Stage 8 remains the master-clock lock authority. No absolute keyframe/cut timestamps are authored in Stage 7.
- [x] **Stages 6–11 artifact contract (done 2026-12-31):** converted Stage 6 (Voice & Mastering), Stage 7 (Clips & Motion), Stage 8 (Integrate & Sync), Stage 9 (Review & Ingestion), Stage 10 (Production Prep), and Stage 11 (Present & Feedback) to the visible approved-report pattern — each writes `<session-id>/REPORT/STAGE-N-<Name>.md` (`Status: Pending review|Approved`, visible restatement, approval loop) plus a matching `.md.json` sidecar. `TOOLS.md` artifact table updated with all sidecars. Stages 1–3 also tightened (explicit approval-loop step / approval gate / pending-upstream bans) to match the same pattern.
- [x] **Centralized `Instruction/System-Prompt.md` + README redesign (done 2026-12-31):** single prompt-engineered, plain-language system prompt consolidating role, 13-law constitution, decision ownership, the 11-stage map, the 4 methods + 4 purposes rubric, variant and delivery rules, tool/approval contract, craft bar, research discipline, feedback discipline, self-audit, and load order. `Instruction/Skills/` stays as the 8 deep craft references. Redesigned `Instruction/README.md` (short start-here index) and root `README.md` (accurate 11-stage written pipeline + layout).
- [x] **8 complete film motion design skills (done 2026-12-31):** `Instruction/Skills/` now holds 8 plain-language, end-to-end skills — 4 Method skills (`01`–`04`: Narrative, Descriptive, Expository, Persuasive) and 4 Purpose skills (`05`–`08`: Product Ad, Lesson, Documentary, Formal Briefing) — plus `Skills/README.md` pairing guide. Each skill covers all 11 stages, exact report paths, voice/words, picture/motion, sound, ending, two on-brief versions, common mistakes, and final check. Wording is common, direct, and free of unexplained technical terms.
- [ ] **Author the agent-facing Modify doctrine** — either new `Instruction/MODIFY.md` loaded by all stages, or a new `TOOLS.md` section: how an agent handles a multi-turn change request against an approved artifact (classify patch/rewrite/restage; produce a changelog; rewrite artifact + bump revision; propagate to downstream artifacts; never silently alter approved facts; re-enter approval loop). Stage 11 must map user feedback to the same `ModifyPlan` vocabulary as §2.2 so prompt and runtime agree.
- [ ] **Sync `TOOLS.md` schemas with `server/tools/registry.ts`** when the runtime is built; until then schemas are explicitly "contract target" (add status banner — done 2026-12-30).
- [ ] **Stage 3 research grounding at runtime:** the prompt is complete; the future orchestrator must provide real web search/fetch + codebase/document read tools and persist the cumulative report via `append_report`. (The authoring harness's own `webfetch` is not the app runtime.)
- [ ] **DECISION.md §6 backlog (intelligence quality):**
  - Carry `analysis.recommendedVideoType` into `decision.videoArchetype` and actually drive Stages 4/7/8 visual direction (currently computed but unused).
  - Deprecate fixed `TRANSITION_BY_ROLE` lookup; semantic transition grammar is specified but not enforced in code.
  - Reconcile `ROLE_SEQUENCE` vs `VIDEO_TAXONOMY` arcs (Stage 4 may already reorder in prompt; code `chooseRolesForCount` still cycles fixed sequence).
  - Dead/unwired clip prompt `src/engine/agent/systemPrompt.ts` — either wire the Anti-Slop Constitution or delete to avoid two sources of truth.
  - Residual client limits intentionally left in the server-only pass: `src/engine/mvn/auditor.ts` `duration-envelope` ≤60 s warn gate; `src/engine/studio/assetSync.ts` 300 s asset clamp. Remove/relax when client scope opens.
- [ ] **Pipeline stage model drift:** `PipelineStageId` / `PIPELINE_STAGES` in `src/engine/studio/types.ts` still encode 10 stages without Research; update to 11 (ids e.g. add `research` index 3) together with the tool-runtime/UI work. Markdown is already 11.
- [ ] **Question tool UX contract:** one question visible at a time, answered question slides out, multiple packed per call, optional single `(Recommended)` first option omitted when unpredictable, no self-added free-form option (UI adds it).
- [ ] **Regression sweep:** no runtime/minute/word-count targets or user-facing settings forms anywhere in `Instruction/` or `DECISION.md`; composer-only UI doctrine intact.

---

## 4. Locked Decisions (Do Not Re-Litigate)

1. UI = optional attachments + freeform composer + Send only; Stage 1 restructures; questions only for genuine blockers (plus conditional grounding-source question for niche subjects).
2. Default delivery `480p / 30 fps / normal / 16:9`, **2 variants** (dropdown 1–4); higher quality = later re-render of the same deterministic `.mvn`.
3. No runtime limits, clock targets, word quotas, or length recommendations anywhere — including tool schemas, planner prompts, and revision notes.
4. All 4 Gemini calls: `gemini-3.5-flash-lite` + `thinking_level: 'high'`; TTS models untouched.
5. Product ads: zero technical jargon regardless of underlying stack; research facts must amplify story.
6. Approved artifacts are binding; multi-turn changes go through Modify plans + revisions + approval, never silent restarts.
7. Server time-limit removal already applied (see `DECISION.md` §8); do not re-add `durationSec` caps.

---

## 5. Next-Session Handoff Order

1. Read `DECISION.md` → `Instruction/README.md` → `Instruction/TOOLS.md` → this file.
2. Finish markdown intelligence items in §3 first (user priority).
3. When starting code: `npm install`, then build in this order:
   `modifyTypes.ts` → `modify.ts` → `modify.test.ts` → `reportStore`/`questionStore` → `registry` + schemas → `modifyPlanner` → `router` + server mount → `api.ts` → `App.tsx` + panel UI → sync `TOOLS.md` schemas → lint + tests + manual flow.
4. Keep prompt doctrine and runtime schemas identical; if implementation proves a contract impossible, update `DECISION.md` + instructions deliberately rather than drifting.

*End of TODO.md.*
