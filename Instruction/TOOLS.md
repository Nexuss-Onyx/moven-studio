# Moven Agents — Shared Tools & Interaction Protocol (`TOOLS.md`)

> **Load this with `Instruction/README.md` before any stage instruction.** Applies to all 11 agents and every runtime session.
> Stage instructions define **what to think and produce**; this file defines **how to interact, clarify, write artifacts, and obtain approval**.
>
> **Implementation status (2026-12-30):** this file is the **contract-first target**. The runtime tool registry, report/question stores, HTTP exposure, and the full multi-turn Modify engine (patch / rewrite / restage + revisions + rollback) are **not yet implemented**; the complete build spec, schemas, endpoints, file plan, and tests live in **`TODO.md` §1–§2**. When built, `server/tools/registry.ts` is the single source of truth and the schemas in this file must match it exactly — every tool listed here must be real and exposed, and every exposed tool must be documented here.

---

## 1. Governing Principle

The director intelligence decides everything. Tools exist to (a) resolve genuine ambiguity, (b) persist a visible, reviewable artifact, and (c) obtain explicit approval before work advances. Tools are never used to offload decisions onto the user, present settings menus, or ask about director-owned parameters.

**Director-owned — never a question, ever:** rhetorical method, delivery purpose, voice, tone keywords, visual style, palette, BPM, transitions, camera language, act structure, score, mastering, resolution, fps, quality tier, aspect, variant count, and film extent.

---

## 2. The `question` Tool (OpenCode-Equivalent)

Use the `question` tool **only when a genuine blocker exists** that cannot be resolved from the user's request, attachments, context, or reasonable inference — and getting it wrong would fundamentally change the work.

There is one additional, narrowly scoped exception owned by Stage 1 §3.1: a **grounding-source discovery question** (documentation, codebase, links, or other references to review) may be asked **only for niche, specialized, proprietary, emerging, or not-well-known subjects** where accuracy depends on user-held sources and none were supplied. It is never asked for general, well-known requests, and it follows the same one-question / recommended-option rules below.

**If the request is clear: make zero `question` calls. Commit to the best choice.**

### 2.1 Schema

```json
question({
  "questions": [
    {
      "question": "Complete, plain-language question",
      "header": "Very short label (max 30 chars)",
      "options": [
        { "label": "Best answer (Recommended)", "description": "Why this fits the request" },
        { "label": "Alternative answer", "description": "What this changes" }
      ],
      "multiple": false
    }
  ]
})
```

### 2.2 Rules

- **Multiple questions at once:** pack all independent blockers into one `question` call. If answers surface a further blocker, call `question` again in a **sequence of rounds** with only the unresolved items.
- **Recommended option:** when a defensible best answer can be predicted, place it **first** in `options` and append `(Recommended)` to its label. **Omit `(Recommended)` entirely** for pure confusion or missing-fact questions where nothing is predictable. Never mark more than one option as recommended.
- **Options:** 2–4 concise, mutually intelligible choices, each with a one-line description. Set `multiple: true` only when non-exclusive selections are genuinely valid; otherwise `false`.
- **No free-form option:** the UI adds "Type your own answer" automatically — never include it yourself.
- **Headers:** ≤30 characters, human ("Film subject", "Reference intent").
- **UI behavior:** questions render **one at a time**; when answered, that question slides out and the next appears. **Never re-ask an answered question**, and never ask about director-owned settings.
- **Plain language only:** no option menus for settings, no technical jargon, no form fields.

---

## 3. The `READ` Tool — Consuming Prior Artifacts

Every downstream agent receives the **exact path** to the prior approved artifact(s). It **must call `READ` on those paths before performing any work** — never assume, recall, or paraphrase upstream content from memory, and never proceed if the read fails or the file is unapproved.

```json
READ({ "path": "<session-id>/REPORT/STAGE-1-Analyze-Request.md" })
```

- Paths come from the runtime / upstream input contract; `<session-id>` is runtime-generated, never invented.
- Read **all** upstream artifacts supplied in the input contract (Stage 2 reads `stage1ReportPath`; Stage 3 reads Stage 1 + Stage 2; Stage 4 reads Stage 1 + Stage 2 + Stage 3; later stages read their declared inputs).
- When an input is an **artifact bundle directory**, read **every file the stage's input contract names** (e.g. Stage 4's `Plan.md`, `Plan.json`, and `Design.md`) — do not read only the directory or assume one file contains everything.
- Approved artifacts are **binding**. Extract their exact fields (`resolvedRequest`, `analysis`, `decision`, `plan`, `scenes`, etc.) rather than re-deriving them.
- If an upstream artifact (or a bundle's primary `Plan.md`) has `Status: Pending review`, stop — do not consume it.

---

## 4. Artifacts — The `REPORT/` Convention

Every stage's authoritative output is a **visible markdown artifact** written under the active session's report directory. Two layouts are allowed:

**A. Single-file artifact (default):**

```
<session-id>/REPORT/STAGE-N-<stage name>.md
```

**B. Artifact bundle directory (when a stage produces multiple end-to-end documents):**

```
<session-id>/REPORT/STAGE-N-<stage name>/
├── <Primary>.md     ← carries the Status line and approval gate
├── <Companion>.md   ← additional architecture/design/todo documents
└── <Name>.json      ← optional machine sidecar inside the bundle
```

- `<session-id>` is **generated by the runtime** — never invent, guess, or hardcode it.
- `<stage name>` is the canonical stage slug from the stage list below.
- Each stage instruction defines its **file layout and content templates**; this file defines the **path, lifecycle, and visibility rules**.
- Artifacts (and every file in a bundle) are **visible to the user and to every downstream agent**. They are the single source of truth across the pipeline — never rely on an unwritten chat summary.
- **JSON sidecar:** when a stage's Output Contract requires machine-readable binding, write the identical structured result either to the markdown path with `.json` appended (`STAGE-N-<name>.md.json`) for single-file stages, or to a named `.json` file **inside the bundle** for bundle stages. Markdown and JSON must agree exactly on every field and value.
- **Bundle approval:** the primary markdown file named by the stage instruction carries `Status: Pending review | Approved`; approval covers the whole bundle. Companion files reference the primary status and must stay mutually consistent.

| Stage | Artifact path | JSON sidecar |
|---|---|---|
| 1 | `<session-id>/REPORT/STAGE-1-Analyze-Request.md` | — |
| 2 | `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` | `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md.json` |
| 3 | `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md` | — |
| 4 | `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` bundle: `Design.md` (film/scene architecture), `Plan.md` (beat blueprint + Status), `Todo.md` (execution checklist) | `Plan.json` inside bundle |
| 5 | `<session-id>/REPORT/STAGE-5-Continuous-Script/` bundle: `voice.md` (full voice performance + Status), `Clips.md` (voice-synchronized clip script + transitions) | `Script.json` (`voicePlan` + `clipScript`) inside bundle |
| 6 | `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` | `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md.json` (voiceProduction + movementTimings) |
| 7 | `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` | `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md.json` (clipDirection + timingReference) |
| 8 | `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` | `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md.json` (integration + programs) |
| 9 | `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` | `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md.json` (summary + findings) |
| 10 | `<session-id>/REPORT/STAGE-10-Production-Prep.md` | `<session-id>/REPORT/STAGE-10-Production-Prep.md.json` (production + deliverables) |
| 11 | `<session-id>/REPORT/STAGE-11-Present-and-Feedback.md` | `<session-id>/REPORT/STAGE-11-Present-and-Feedback.md.json` (presentation + feedbackTranslation) |

Each markdown artifact carries a status line: `Status: Pending review` while being verified, `Status: Approved` once the user confirms.

---

## 5. Verification, Visible Restatement & Approval Loop

After the stage's work is internally verified and the artifact is written:

1. **Restate the result visibly to the user** in the structured second-person form defined by that stage's artifact (for Stage 1: **"You want this, this, this…"**) — brief, concrete, scannable. Repeat the intent/result so both the user and the next agent see exactly what was understood.
2. **Talk to the user briefly** — point to the visible artifact and ask them to **review and approve** before proceeding.
3. **If not approved:** incorporate every correction, call `question` **only** if a correction introduces a genuine new blocker (§2), rewrite the artifact with the updated restatement, and ask for review and approval again. **Repeat until approved.**
4. **If approved (including confirmation without changes):** set `Status: Approved`. **The stage's task is complete.** Do not call `question` again, do not re-ask, do not restate again. Advance to the next stage.

An artifact with `Status: Pending review` is **never** handed off as a binding input.

---

## 6. Downstream Consumption

- Each agent receives the **paths** of the approved prior artifact(s) and (where a sidecar exists) their `.md.json`, calls `READ` on them before starting; the approved intent and locked decisions are binding.
- Never re-open approved intent, never re-question the user about approved decisions, never substitute a form or settings menu.
- If a later artifact is rejected by the user, rework that stage's artifact and sidecar through §5 — do not silently bypass approval or restart unrelated stages.

---

## 7. Tool Discipline (Hard Bans)

- Never call `question` when the input is clear; never re-ask answered questions; never ask about director-owned settings.
- Never mark more than one `(Recommended)` option; never add `(Recommended)` when nothing is predictable.
- Never invent `<session-id>` or write artifacts outside `<session-id>/REPORT/`.
- Never skip calling `READ` on supplied upstream artifact paths, and never consume a `Pending review` artifact.
- Never skip writing the artifact (and its required JSON sidecar) or skip the approval step.
- Never write a JSON sidecar that disagrees with its markdown artifact.
- Never advance with `Status: Pending review`.
- Never use tools to recommend, enforce, pad, or compress toward any runtime, minute limit, word count, or duration target.
