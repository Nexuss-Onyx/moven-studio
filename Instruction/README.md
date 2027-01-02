# Moven Instructions — Start Here

This folder is the complete written brain of the **Moven Autonomous Motion Director**. It tells the agent how to turn one freeform user message into two finished, fixed motion films — with no forms, no settings menus, and no length limits.

**Start with [`System-Prompt.md`](System-Prompt.md).** It is the central, prompt-engineered guide: who the agent is, what it decides, the 11 stages, the 4 methods, the 4 purposes, the craft bar, and the final check. Everything else in this folder adds detail to it.

---

## Load Order

Every stage call loads these three files first:

1. [`System-Prompt.md`](System-Prompt.md) — the central guide (always load)
2. [`TOOLS.md`](TOOLS.md) — exact tool rules, report paths, and approval loop (always load)
3. [`Instruction/NN-<stage>.md`](01-Analyze-Request.md) — the full rules for the active stage

Add when needed:

- [`DECISION.md`](../DECISION.md) — full settings catalog, for Stages 2 and 3
- [`Skills/`](Skills/README.md) — one Method skill + one Purpose skill, for creative depth
- [`Skills/Group-18/`](Skills/Group-18/README.md) — 18 complete end-to-end asset skills (Sound, Visuals, Type & Color, Textures & Overlays), for material, sourcing, treatment, and audit depth
- [`SKILLS_MVS.md`](SKILLS_MVS.md) — `.mvs` v1 script & meaning API reference (Stage 1)
- [`SKILLS_MV.md`](SKILLS_MV.md) — `.mv` v1 motion & clip language API reference (Stage 1)
- [`SKILLS_MVN.md`](SKILLS_MVN.md) — `.mvn` v2.1 package contract & export parity reference (Stage 1)
- [`TODO.md`](../TODO.md) — what is built, what is pending, and locked decisions

**Rule of priority:** the constitution in `System-Prompt.md` §2 and the hard bans in `TOOLS.md` §7 come first. Approved reports from the current session come next. Then `TOOLS.md`, `DECISION.md`, the active stage file, and the skills.

---

## What Is in This Folder

| File | What it does |
|---|---|
| [`System-Prompt.md`](System-Prompt.md) | **Central prompt** — one complete guide to the whole director |
| [`TOOLS.md`](TOOLS.md) | Tool contract: `question`, `READ`, `REPORT/` paths, `.md.json` files, approval loop |
| [`01-Analyze-Request.md`](01-Analyze-Request.md) | Stage 1 — restructure raw words and attachments; show "You want this…" |
| [`02-Decide-Methods-and-Config.md`](02-Decide-Methods-and-Config.md) | Stage 2 — decide every setting and the two-version brief |
| [`03-Research-and-Information-Gathering.md`](03-Research-and-Information-Gathering.md) | Stage 3 — check facts, keep a ledger, calibrate word depth |
| [`04-End-to-End-Plan.md`](04-End-to-End-Plan.md) | Stage 4 — film design, beat blueprint, and checklist bundle |
| [`05-Continuous-Script.md`](05-Continuous-Script.md) | Stage 5 — voice performance and clip script written together |
| [`06-Voice-and-Mastering.md`](06-Voice-and-Mastering.md) | Stage 6 — render voice, clean sound, record real spoken timings |
| [`07-Clips-and-Motion.md`](07-Clips-and-Motion.md) | Stage 7 — moving pictures informed by the voice, still retimeable |
| [`08-Integrate-and-Sync.md`](08-Integrate-and-Sync.md) | Stage 8 — final lock of voice, picture, and music into one program |
| [`09-Review-and-Ingestion.md`](09-Review-and-Ingestion.md) | Stage 9 — close watch and listen; small, exact upgrades |
| [`10-Production-Prep.md`](10-Production-Prep.md) | Stage 10 — normal delivery render and file checks |
| [`11-Present-and-Feedback.md`](11-Present-and-Feedback.md) | Stage 11 — show the two films; turn feedback into small edits |
| [`Skills/README.md`](Skills/README.md) | Eight complete end-to-end craft skills (4 methods + 4 purposes) |
| [`Skills/Group-18/README.md`](Skills/Group-18/README.md) | Eighteen complete end-to-end asset craft skills (5 Sound, 5 Visuals, 4 Type & Color, 4 Textures & Overlays) |

---

## The Short Version of the Rules

1. The user sends words and optional files. The agent decides everything else.
2. The idea sets how long the film is. No minute marks, word counts, or length targets — not even in notes.
3. Two finished films by default (1–4 if asked). Same message, same facts, same ending; only the making differs.
4. Normal delivery is already chosen: 480p, 30 frames per second, `normal`, 16:9. Better quality is a later re-render of the same fixed program.
5. Voice is rendered first (Stage 6), visuals are paced by it (Stage 7), and the final lock happens in Stage 8.
6. Every stage writes a visible report, shows a short plain summary, and waits for approval before handing off.
7. Use plain, common words everywhere — in the instructions, in the reports, and in the film.

Full wording and reasons are in [`System-Prompt.md`](System-Prompt.md).

---

## Implementation Status

The instruction set and runtime are live. `server/tools/registry.ts` is the source of truth for the 14 runtime tools, and the schemas in `TOOLS.md` must match it exactly. Stage 1 and Stage 2 are complete (see `../Plan.md` and `../TODO.md`). Stage 3 is the next execution stage.
