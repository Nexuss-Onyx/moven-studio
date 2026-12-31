# Moven Studio

A motion-design and voice-production studio that turns one freeform message into finished, fixed motion films.

The agent side is an **11-stage autonomous pipeline**: understand the request, decide every setting, check the facts, plan the film, write the voice and clips together, render and master the voice, build the motion, lock voice and picture to one clock, review, export, and present two on-brief versions for a simple pick or feedback.

**Start with [`Instruction/System-Prompt.md`](Instruction/System-Prompt.md)** — the central, plain-language prompt that governs the whole director. [`Instruction/README.md`](Instruction/README.md) is the short index; [`Instruction/TOOLS.md`](Instruction/TOOLS.md) is the tool and approval contract; [`TODO.md`](TODO.md) tracks what is built and what is pending.

## How the Written Brain Is Organized

```text
Instruction/
├── System-Prompt.md      # Central prompt: role, constitution, 11 stages, 4 methods, 4 purposes, craft bar
├── README.md             # Short start-here index and load order
├── TOOLS.md              # Tool rules, report paths, approval loop (contract-first target)
├── 01-... 11-...         # One complete instruction file per stage
└── Skills/               # 8 complete end-to-end craft skills (4 methods + 4 purposes)
DECISION.md               # Full settings catalog, decision modes, client defaults
TODO.md                   # Runtime build plan, backlog, locked decisions
docs/moven-skill/         # Technical .mvn program skill
```

The user-facing composer stays simple: optional attachments, a freeform message, and Send. No forms, no settings menus, no length limits. Every stage writes a visible report under `<session-id>/REPORT/`, shows a short plain summary, and waits for approval before handing off.

## Repository Layout

```text
.
├── src/                # React + Vite frontend and motion/audio engine
│   ├── engine/         # MVN schema/compiler/auditor, math, renderers, presets, voice, score
│   ├── audio/dsp/      # Sound mastering, background music, playback
│   ├── components/     # Studio UI panels and stage canvas
│   └── services/       # Frontend API client
├── server.ts           # Express + Vite server entry point
├── scripts/            # Offline voice synthesis and audio mastering pipelines
├── Instruction/        # Central system prompt, stage instructions, skills, tool contract
├── DECISION.md         # Agent decision catalog and client defaults
├── TODO.md             # Build plan and locked decisions
├── docs/               # Internal skill documentation
└── archive/            # Organized renders, mastered audio, and inspection artifacts
```

The written pipeline is 11 stages; the current UI and runtime code still reflect an earlier 10-stage model and are being brought in line as part of the runtime work in `TODO.md`.

## Development

```bash
npm install
npm run dev      # Starts Express + Vite on port 3000
npm run lint     # TypeScript type-check (tsc --noEmit)
npm run build    # Production Vite build
```

See `.env.example` for required runtime variables (`GEMINI_API_KEY`, `APP_URL`).

## Archive

Generated draft renders, audio masters, and inspection stills are organized under [`archive/`](./archive/README.md).
Note: `public/`, `.playwright-cli/`, `.aistudio/`, and `.cache/` remain gitignored for local media assets and tool scratch data.
