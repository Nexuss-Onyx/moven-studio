# Moven Agents — Shared Tools & Interaction Protocol (`TOOLS.md`)

> **Load this with `Instruction/README.md` before any stage instruction.** Applies to all 11 agents and every runtime session.
> Stage instructions define **what to think and produce**; this file defines **how to interact, clarify, write artifacts, and obtain approval**.
>
> **Implementation status (live):** `server/tools/registry.ts` is the single source of truth for all 14 runtime tools exposed under `/api/tools/*` (discovery at `GET /api/tools/schemas`, generic invoke at `POST /api/tools/invoke/:name`). Every tool schema in §8 below matches `registry.ts` verbatim and is enforced by automated parity tests in `src/engine/studio/modify.test.ts`.
>
> **Film-Language & Asset Specs:** Authoring and compile contracts live in [`SKILLS_MVS.md`](SKILLS_MVS.md), [`SKILLS_MV.md`](SKILLS_MV.md), [`SKILLS_MVN.md`](SKILLS_MVN.md), and [`SKILLS_ASSETS.md`](SKILLS_ASSETS.md). Compile/export routes are exposed at `/api/render/*`; asset & locker routes at `/api/v1/*`.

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

---

## 8. Runtime Tool Registry & Exact JSON Schemas (`GET /api/tools/schemas`)

Single source of truth: `server/tools/registry.ts` mounted at `/api/tools` via `server/tools/router.ts`.

| Tool | Alias | HTTP Route | Purpose |
|---|---|---|---|
| `question` | — | `POST /api/tools/question` (plus `GET /question/pending`, `POST /question/answer`) | Ask genuine blocker clarification question(s) |
| `read_report` | `READ` | `GET /api/tools/reports/read` | Read session-scoped report + optional JSON sidecar + approval check |
| `write_report` | — | `POST /api/tools/reports/write` | Atomic write of stage markdown + optional JSON sidecar |
| `append_report` | — | `POST /api/tools/reports/append` | Cumulative append (Stage 3 research ledger + turn log) |
| `approve_report` | — | `POST /api/tools/reports/approve` | Flip `Status: Pending review` to `Status: Approved` with timestamp |
| `list_reports` | — | `GET /api/tools/reports/list` | Discover session artifacts, stages, status, and sidecars |
| `plan_modification` | — | `POST /api/tools/modify/plan` | Gemini structured `ModifyPlan` (patch / rewrite / restage) |
| `apply_modification` | — | `POST /api/tools/modify/apply` | Deterministic op execution, clamps, resync, checksums, revision |
| `rollback_modification` | — | `POST /api/tools/modify/rollback` | Restore creative snapshot and append reversible rollback revision |
| `list_revisions` | — | `GET /api/tools/modify/revisions` (or `POST`) | Inspect multi-turn revision history |
| `search_assets` | — | `POST /api/tools/invoke/search_assets` | Search shared asset index with category, kind, and commercial-safety filters |
| `resolve_asset_slots` | — | `POST /api/tools/invoke/resolve_asset_slots` | Resolve MV2 asset slots into a pinned offline manifest and credits.md |
| `pin_asset` | — | `POST /api/tools/invoke/pin_asset` | Pin an allowlisted URL or built-in procedural generator into AssetLocker |
| `inspect_locker` | — | `POST /api/tools/invoke/inspect_locker` | Inspect offline content-addressed AssetLocker inventory and quota |

Schema discovery: `GET /api/tools/schemas` returns `{ "tools": [...] }` matching the exact definitions below.

<!-- MOVEN_TOOL_SCHEMAS_START -->
```json
{
  "tools": [
    {
      "name": "question",
      "description": "Ask the user one or more genuine blocker clarification questions (or the Stage 1 niche grounding-source question). Never ask about director-owned settings.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "sessionId": {
            "type": "string",
            "description": "Runtime-generated session identifier."
          },
          "context": {
            "type": "string",
            "description": "Optional brief context explaining why the blocker exists."
          },
          "questions": {
            "type": "array",
            "minItems": 1,
            "items": {
              "type": "object",
              "properties": {
                "question": {
                  "type": "string",
                  "description": "Complete, plain-language question."
                },
                "header": {
                  "type": "string",
                  "maxLength": 30,
                  "description": "Very short label (max 30 chars)."
                },
                "options": {
                  "type": "array",
                  "minItems": 2,
                  "maxItems": 4,
                  "items": {
                    "type": "object",
                    "properties": {
                      "label": {
                        "type": "string",
                        "description": "Concise option label. Optional single (Recommended) suffix on the first option only."
                      },
                      "description": {
                        "type": "string",
                        "description": "One-line explanation of this option."
                      }
                    },
                    "required": [
                      "label",
                      "description"
                    ]
                  }
                },
                "multiple": {
                  "type": "boolean",
                  "description": "True only when non-exclusive multi-select is valid."
                }
              },
              "required": [
                "question",
                "header",
                "options",
                "multiple"
              ]
            }
          }
        },
        "required": [
          "sessionId",
          "questions"
        ]
      }
    },
    {
      "name": "read_report",
      "alias": "READ",
      "description": "Read a session-scoped markdown report (and companion JSON sidecar if present) from <sessionId>/REPORT/. Supports enforcing Status: Approved before downstream consumption.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "sessionId": {
            "type": "string",
            "description": "Runtime-generated session identifier."
          },
          "name": {
            "type": "string",
            "description": "REPORT-relative path (e.g. STAGE-1-Analyze-Request.md or STAGE-4-End-to-End-Plan/Plan.json)."
          },
          "requireApproved": {
            "type": "boolean",
            "description": "When true, throws if the markdown artifact does not carry Status: Approved."
          }
        },
        "required": [
          "sessionId",
          "name"
        ]
      }
    },
    {
      "name": "write_report",
      "description": "Atomically write a visible stage markdown artifact (and optional .md.json or bundle .json sidecar) under <sessionId>/REPORT/.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "sessionId": {
            "type": "string",
            "description": "Runtime-generated session identifier."
          },
          "name": {
            "type": "string",
            "description": "REPORT-relative path matching STAGE-N-<slug>.md(.json), STAGE-N-<slug>/<file>.(md|json), or MODIFY-<slug>.md(.json)."
          },
          "markdown": {
            "type": "string",
            "description": "Complete markdown artifact content carrying Status: Pending review or Approved."
          },
          "json": {
            "type": "object",
            "description": "Optional structured sidecar matching the markdown artifact."
          }
        },
        "required": [
          "sessionId",
          "name",
          "markdown"
        ]
      }
    },
    {
      "name": "append_report",
      "description": "Append verified findings and optional turn log rows to a cumulative markdown report (such as Stage 3 research) without losing earlier content.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "sessionId": {
            "type": "string",
            "description": "Runtime-generated session identifier."
          },
          "name": {
            "type": "string",
            "description": "REPORT-relative markdown path to append to."
          },
          "markdown": {
            "type": "string",
            "description": "New markdown section or findings to append."
          },
          "turnLogRow": {
            "type": "string",
            "description": "Optional markdown row appended under ## Research Turn Log."
          }
        },
        "required": [
          "sessionId",
          "name",
          "markdown"
        ]
      }
    },
    {
      "name": "approve_report",
      "description": "Flip an artifact status line from Status: Pending review to Status: Approved and record approver and ISO timestamp.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "sessionId": {
            "type": "string",
            "description": "Runtime-generated session identifier."
          },
          "name": {
            "type": "string",
            "description": "REPORT-relative primary markdown path to approve."
          },
          "approver": {
            "type": "string",
            "description": "Approver identifier (defaults to \"user\")."
          }
        },
        "required": [
          "sessionId",
          "name"
        ]
      }
    },
    {
      "name": "list_reports",
      "description": "List all markdown stage artifacts inside <sessionId>/REPORT/ with stage index, approval status, JSON sidecar availability, and updatedAt timestamp.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "sessionId": {
            "type": "string",
            "description": "Runtime-generated session identifier."
          }
        },
        "required": [
          "sessionId"
        ]
      }
    },
    {
      "name": "plan_modification",
      "description": "Classify multi-turn user/viewer feedback into a structured ModifyPlan (patch, rewrite, or restage) with whitelisted ops or blocker clarification questions using Gemini high thinking.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "feedback": {
            "type": "string",
            "description": "User or viewer feedback note to translate into a ModifyPlan."
          },
          "feedbackId": {
            "type": "string",
            "description": "Optional feedback note identifier."
          },
          "timestampSec": {
            "type": "number",
            "description": "Optional pinned film timestamp in seconds."
          },
          "selectedVariantId": {
            "type": "string",
            "description": "Optional selected delivery variant identifier."
          },
          "project": {
            "type": "object",
            "description": "Current StudioProject payload (base64 audio omitted by planner)."
          }
        },
        "required": [
          "feedback",
          "project"
        ]
      }
    },
    {
      "name": "apply_modification",
      "description": "Deterministically apply a ModifyPlan to a StudioProject with strict numeric/enum clamps, skippedOps reporting, score/timeline resync, checksums, and an immutable RevisionRecord snapshot.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "project": {
            "type": "object",
            "description": "Current StudioProject to modify without mutating in place."
          },
          "plan": {
            "type": "object",
            "properties": {
              "strategy": {
                "type": "string",
                "enum": [
                  "patch",
                  "rewrite",
                  "restage"
                ]
              },
              "summary": {
                "type": "string"
              },
              "rationale": {
                "type": "string"
              },
              "affectedStages": {
                "type": "array",
                "items": {
                  "type": "integer"
                }
              },
              "requiresTts": {
                "type": "boolean"
              },
              "requiresResync": {
                "type": "boolean"
              },
              "requiresRender": {
                "type": "boolean"
              },
              "restageFromStage": {
                "type": "integer"
              },
              "ops": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "op": {
                      "type": "string",
                      "enum": [
                        "mastering_set",
                        "mastering_adjust",
                        "bpm_set",
                        "bpm_adjust",
                        "aspect_set",
                        "voice_set",
                        "style_set",
                        "program_meta_set",
                        "act_set",
                        "closing_extend",
                        "movement_set",
                        "movements_replace",
                        "script_meta_set",
                        "decision_set",
                        "feedback_resolve"
                      ]
                    },
                    "value": {
                      "type": "object"
                    },
                    "deltas": {
                      "type": "object",
                      "properties": {
                        "warmthDb": {
                          "type": "number"
                        },
                        "presenceDb": {
                          "type": "number"
                        },
                        "airDb": {
                          "type": "number"
                        },
                        "deEsserAmount": {
                          "type": "number"
                        },
                        "compressionAmount": {
                          "type": "number"
                        },
                        "roomMix": {
                          "type": "number"
                        },
                        "bedLevel": {
                          "type": "number"
                        },
                        "bedDucking": {
                          "type": "number"
                        },
                        "outputTrimDb": {
                          "type": "number"
                        }
                      }
                    },
                    "delta": {
                      "type": "number"
                    },
                    "seconds": {
                      "type": "number"
                    },
                    "voiceName": {
                      "type": "string"
                    },
                    "ttsModel": {
                      "type": "string"
                    },
                    "motionStyle": {
                      "type": "string"
                    },
                    "title": {
                      "type": "string"
                    },
                    "subtitle": {
                      "type": "string"
                    },
                    "actIndex": {
                      "type": "integer"
                    },
                    "actId": {
                      "type": "string"
                    },
                    "movementIndex": {
                      "type": "integer"
                    },
                    "movementId": {
                      "type": "string"
                    },
                    "patch": {
                      "type": "object"
                    },
                    "movements": {
                      "type": "array",
                      "items": {
                        "type": "object"
                      }
                    },
                    "creativeDirection": {
                      "type": "object"
                    },
                    "feedbackId": {
                      "type": "string"
                    },
                    "status": {
                      "type": "string",
                      "enum": [
                        "open",
                        "resolved"
                      ]
                    }
                  },
                  "required": [
                    "op"
                  ]
                }
              },
              "questions": {
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "question": {
                      "type": "string"
                    },
                    "header": {
                      "type": "string"
                    },
                    "options": {
                      "type": "array",
                      "items": {
                        "type": "object",
                        "properties": {
                          "label": {
                            "type": "string"
                          },
                          "description": {
                            "type": "string"
                          }
                        },
                        "required": [
                          "label",
                          "description"
                        ]
                      }
                    },
                    "multiple": {
                      "type": "boolean"
                    }
                  },
                  "required": [
                    "question",
                    "header",
                    "options",
                    "multiple"
                  ]
                }
              }
            },
            "required": [
              "strategy",
              "summary",
              "rationale",
              "affectedStages",
              "ops"
            ]
          },
          "feedback": {
            "type": "string",
            "description": "Optional human feedback string recorded on the revision."
          },
          "feedbackId": {
            "type": "string",
            "description": "Optional feedback note ID linked to the revision."
          }
        },
        "required": [
          "project",
          "plan"
        ]
      }
    },
    {
      "name": "rollback_modification",
      "description": "Restore decision, script, mvnProgram, planBeats, reviewFindings, and feedback from a stored RevisionRecord snapshot and append a reversible rollback revision.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "project": {
            "type": "object",
            "description": "Current StudioProject containing revision history."
          },
          "revisionId": {
            "type": "string",
            "description": "ID of the RevisionRecord whose pre-change snapshot will be restored."
          }
        },
        "required": [
          "project",
          "revisionId"
        ]
      }
    },
    {
      "name": "list_revisions",
      "description": "Return the multi-turn revision history log for a StudioProject (from the supplied project object or the active sessionId cache).",
      "inputSchema": {
        "type": "object",
        "properties": {
          "project": {
            "type": "object",
            "description": "Optional StudioProject carrying revisions[]."
          },
          "sessionId": {
            "type": "string",
            "description": "Optional session or project ID to inspect cached server revisions."
          }
        }
      }
    },
    {
      "name": "search_assets",
      "description": "Search the shared Moven Studio asset index across seed catalog, hydrated presets, and procedural generators with optional category, kind, and commercial-safety filtering.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "query": {
            "type": "string",
            "description": "Search keywords (empty lists top matches)."
          },
          "category": {
            "type": "string",
            "description": "Optional category ID filter (e.g. sound, visuals, typography-color, textures-overlays)."
          },
          "kind": {
            "type": "string",
            "description": "Optional resource kind filter (e.g. image, video, sfx, lut, font, icon)."
          },
          "limit": {
            "type": "integer",
            "minimum": 1,
            "maximum": 50,
            "description": "Maximum results to return (default 12)."
          },
          "commercialSafeOnly": {
            "type": "boolean",
            "description": "Exclude non-commercial (NC) licenses when true."
          }
        }
      }
    },
    {
      "name": "resolve_asset_slots",
      "description": "Resolve all abstract MvProgramV2.assets[] slots into a pinned, offline-ready ResolvedAssetManifest with deterministic ranking, procedural fallback, and credits.md generation.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "mv2": {
            "type": "object",
            "description": "MV2 program JSON document containing assets[] slots."
          },
          "offlineOnly": {
            "type": "boolean",
            "description": "Disallow remote network fetches and use locker/procedural fallback only."
          },
          "includeLive": {
            "type": "boolean",
            "description": "Allow bounded zero-key live provider lookup when offlineOnly is false."
          },
          "commercialSafeOnly": {
            "type": "boolean",
            "description": "Hard-filter out non-commercial assets (default true)."
          },
          "useFileUris": {
            "type": "boolean",
            "description": "Emit local file:// URIs suitable for headless rendering."
          }
        },
        "required": [
          "mv2"
        ]
      }
    },
    {
      "name": "pin_asset",
      "description": "Pin an asset into the content-addressed offline AssetLocker from either an allowlisted URL or a deterministic built-in procedural generator (lut, sfx, background, overlay, noise, displacement).",
      "inputSchema": {
        "type": "object",
        "properties": {
          "kind": {
            "type": "string",
            "enum": [
              "image",
              "video",
              "svg",
              "audio_music",
              "audio_sfx",
              "audio_ambience",
              "audio_voice",
              "font",
              "lut",
              "overlay",
              "displacement"
            ],
            "description": "Asset slot kind stored in the locker."
          },
          "url": {
            "type": "string",
            "description": "Allowlisted remote HTTPS URL to fetch, verify, and pin."
          },
          "generator": {
            "type": "object",
            "properties": {
              "type": {
                "type": "string",
                "enum": [
                  "lut",
                  "sfx",
                  "background",
                  "overlay",
                  "noise",
                  "displacement"
                ]
              },
              "id": {
                "type": "string"
              },
              "durationSec": {
                "type": "number"
              },
              "seed": {
                "type": "integer"
              },
              "color": {
                "type": "string"
              }
            },
            "required": [
              "type",
              "id"
            ],
            "description": "Built-in procedural generator spec when pinning offline."
          },
          "slotId": {
            "type": "string",
            "description": "Optional logical slot ID to label the resolved entry."
          },
          "provider": {
            "type": "string",
            "description": "Optional provider name override."
          },
          "pinned": {
            "type": "boolean",
            "description": "Protect blob from LRU cache eviction (default true)."
          },
          "license": {
            "type": "object",
            "properties": {
              "id": {
                "type": "string"
              },
              "author": {
                "type": "string"
              },
              "sourceUrl": {
                "type": "string"
              },
              "attributionRequired": {
                "type": "boolean"
              },
              "attributionText": {
                "type": "string"
              }
            },
            "required": [
              "id"
            ]
          }
        },
        "required": [
          "kind"
        ]
      }
    },
    {
      "name": "inspect_locker",
      "description": "Inspect the offline content-addressed AssetLocker inventory, optionally filtered by asset kind, including totalBytes, quotaBytes, and pinnedCount.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "kind": {
            "type": "string",
            "enum": [
              "image",
              "video",
              "svg",
              "audio_music",
              "audio_sfx",
              "audio_ambience",
              "audio_voice",
              "font",
              "lut",
              "overlay",
              "displacement"
            ],
            "description": "Optional asset kind filter."
          }
        }
      }
    }
  ]
}
```
<!-- MOVEN_TOOL_SCHEMAS_END -->
