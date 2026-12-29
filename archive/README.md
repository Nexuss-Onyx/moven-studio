# Moven Studio Archive

Organized archive of generated videos, mastered audio, and visual inspection artifacts kept inside the repository. Raw local capture directories (`public/`, `.playwright-cli/`, `.aistudio/`, `.cache/`) remain gitignored on disk so the running app's local media paths continue to work untouched.

## Layout

```text
archive/
├── README.md
├── videos/
│   └── agi-quiet-dawn-v1/
│       ├── agi-quiet-dawn-60s.mp4     # 1280×720 30fps H.264/AAC (60.000s, 10.6 MB)
│       └── manifest.json              # Media specs, SHA-256 hashes, source refs
├── audio/
│   └── agi-quiet-dawn-v1/
│       └── agi-quiet-dawn-master.wav  # 48 kHz stereo PCM master (-16 LUFS, 11.5 MB)
└── artifacts/
    ├── agi-quiet-dawn-v1/             # Frame inspection stills, contact sheet, export view
    │   ├── contact-sheet.png
    │   ├── frame-ribbons.png          # t = 21.5s
    │   ├── frame-manifold.png         # t = 35.0s
    │   ├── frame-horizon.png          # t = 44.0s
    │   ├── frame-eclipse.png          # t = 50.5s
    │   └── studio-export-view.png
    └── studio-ui/                     # Studio UI verification captures
        ├── pipeline-desktop.png
        ├── decide-desk.png
        ├── audio-rack.png
        ├── stage-skyline-r1.png
        ├── stage-skyline-r2.png
        ├── brand-lockup.png
        ├── review-sunrise-r1.png
        ├── review-sunrise-r2.png
        └── mobile-view.png
```

## Status & Next Polish Pass (`agi-quiet-dawn-v1`)

`agi-quiet-dawn-v1` is a **first-pass draft** produced end-to-end by the unified Moven Studio pipeline (Gemini 3.8 TTS narration `Charon` + 100 BPM sidechain-ducked score + 7-movement deterministic canvas renderer). It is archived as a baseline reference and still needs substantial pro motion-design work before it meets commercial showcase quality:

- **Motion & pacing**: Upgrade easing curves, anticipation/follow-through, camera parallax, and continuous match-cuts across all 7 movements.
- **Typography & staging**: Refine kinetic type entrances, safe margins, and fade timing (e.g. `frame-manifold.png` at `t=35.0s` catches the `BIOLOGY` title mid-fade right before `CLIMATE & PHYSICS`).
- **Lighting & compositing**: Add deeper atmospheric depth, layered textures/grain, richer bloom/shadow separation, and higher-resolution (1080p/60fps) rendering.
- **Sound design**: Layer custom risers, impacts, foley, and transition whooshes aligned to exact cut frames.
