# Moven Studio

Unified motion-design and voice-production studio combining `moven-frame` and `moven-audio` into a single 10-stage pipeline—from request analysis and 4×4 rhetorical scripting/delivery configuration to voice mastering, beat-synced visuals, review, and export.

## Repository Layout

```text
.
├── src/                # React + Vite frontend and unified motion/audio engine
│   ├── engine/         # MVN schema/compiler/auditor, math, renderers, presets, voice, score
│   ├── audio/dsp/      # Web Audio DSP mastering chain, ambient bed, playback engine
│   ├── components/     # 10-stage studio UI panels, stage canvas, presets gallery
│   └── services/       # Frontend API client
├── server.ts           # Express + Vite server entry point
├── scripts/            # Offline VO synthesis & audio mastering pipelines
│   ├── synth_agi_vo.ts
│   └── build_agi_audio.ts
├── docs/               # Internal skill documentation
└── archive/            # Organized renders, mastered audio, and visual inspection artifacts
```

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
