/**
 * Stage 1 v2 Dual Flagship Proof Script
 *
 * Generates TWO completely distinct continuous cinema films purely through
 * the public MV2 DSL (`MotionFilm`), reusable world builders, and `.mvs` choreographer:
 *   1. `archive/stage1-v2-proof/product-ad/`   — 24s showcase of every pro motion discipline
 *   2. `archive/stage1-v2-proof/documentary/`  — 16s atmospheric editorial documentary from .mvs
 *
 * Both export real H.264 + 48 kHz AAC stereo MP4s, `score.wav`, `contact-sheet.png`,
 * and `proof-report.json` verified via `ffprobe`.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { renderMv2Audio } from '../src/engine/audio/offlineRender';
import { MovenScoreBuilder } from '../src/engine/audio/score';
import { buildMv2FromMvs } from '../src/engine/mv/choreograph';
import { MotionFilm, track } from '../src/engine/mv/dsl';
import { evaluateRenderPlanV2Frame, hashEvaluatedFrameV2, serializeMv2 } from '../src/engine/mv/v2';
import {
  buildBotanicalActor,
  buildParallaxSkylineActor,
  buildRoomFrameActor,
  buildSkyDomeActor,
} from '../src/engine/mv/worlds';
import { compileMv2ToMvn, serializeMvn } from '../src/engine/mvn/compiler';
import { parseMvs } from '../src/engine/mvs';
import { renderBundleToFile } from '../server/render/exportService';

const OUT_ROOT = path.resolve(process.cwd(), 'archive', 'stage1-v2-proof');

function buildProductLaunchProof() {
  const DUR = 24.0;
  const BPM = 108;
  const W = 1920;
  const H = 1080;

  const film = new MotionFilm('tempo-continuous-launch', {
    title: 'Tempo — Built for Shared Flow',
    subtitle: 'Continuous pro motion-design flagship proof',
    aspect: '16:9',
    fps: 24,
    resolution: '480p',
    stage: 'final',
    motionStyle: 'optimistic_daylight',
    seed: 2027,
    bpm: BPM,
  });

  film.palette({
    bg: '#101828',
    surface: '#1C2942',
    primary: '#FF6B4A',
    accent: '#5CE1E6',
    highlight: '#FFD166',
    ink: '#F8FAFC',
  });

  film.postFx({
    grainAmount: 0.022,
    vignette: 0.16,
    bloom: { enabled: true, threshold: 0.72, strength: 0.32, radius: 24 },
    motionBlur: { enabled: true, shutterAngle: 180, samples: 4, velocityThreshold: 450 },
  });

  // Dramatic 7-beat continuous arc
  film
    .beat('hook', 'Shared Prompt', 'hook', 0, 3.8, 'match_morph')
    .beat('morph', 'Pill to Companion', 'build', 3.8, 7.2, 'match_morph')
    .beat('dial', 'Focus Rhythm', 'proof', 7.2, 10.6, 'iris_portal')
    .beat('room', 'Quiet Room & Bloom', 'build', 10.6, 14.2, 'match_cut_velocity')
    .beat('swat', 'Deflect Noise', 'tension', 14.2, 17.2, 'camera_whip')
    .beat('bridge', 'Connected Flow', 'climax', 17.2, 20.4, 'luminance_bloom')
    .beat('resolve', 'Sunrise Lockup', 'resolve', 20.4, DUR, 'luminance_bloom');

  // Persistent OkLab dusk -> midnight -> dawn sky dome
  film.actor(
    buildSkyDomeActor({
      exitSec: DUR + 0.5,
      w: W,
      h: H,
      skyTopTracks: [
        { t: 0, color: '#141E33' },
        { t: 10.6, color: '#0C1222' },
        { t: 17.2, color: '#121D36' },
        { t: 21.0, color: '#274472' },
        { t: DUR, color: '#335B8A' },
      ],
      skyBottomTracks: [
        { t: 0, color: '#263B63' },
        { t: 10.6, color: '#1A2442' },
        { t: 17.2, color: '#28365D' },
        { t: 21.0, color: '#F0915B' },
        { t: DUR, color: '#FFD285' },
      ],
      accentColor: '#FFD166',
      sunArcTrack: [
        { t: 0, v: 0.14 },
        { t: 11.5, v: 0.5 },
        { t: 20.5, v: 0.88 },
        { t: DUR, v: 0.96 },
      ],
      seed: 19,
    })
  );

  // Far parallax skyline
  film.actor(
    buildParallaxSkylineActor({
      id: 'skyline-far',
      enterSec: 9.8,
      exitSec: DUR + 0.5,
      zDepth: -290,
      y: 800,
      w: W,
      h: 640,
      primaryColor: '#0E172A',
      accentColor: '#FFD992',
      buildingCount: 22,
      litRatio: 0.4,
      seed: 55,
    })
  );

  // Architectural room window framing the evening focus beat
  film.actor(
    buildRoomFrameActor({
      id: 'study-room',
      enterSec: 10.4,
      exitSec: 17.3,
      wallColor: '#121A2C',
      trimColor: '#24324E',
      lampAccent: '#FFCF7A',
      lampOnTrack: [
        { t: 10.4, v: 0 },
        { t: 11.2, v: 1 },
        { t: 17.0, v: 0.9 },
      ],
    })
  );

  // Warm pendant lamp cone
  film.actor({
    id: 'lamp-cone-light',
    kind: 'light',
    enterSec: 10.8,
    exitSec: 17.2,
    zDepth: -110,
    x: 560,
    y: 480,
    w: 520,
    h: 720,
    motion: [
      track('opacity', [
        { t: 10.8, v: 0 },
        { t: 11.5, v: 0.88 },
        { t: 16.9, v: 0.72 },
        { t: 17.2, v: 0 },
      ]),
    ],
    payload: {
      kind: 'light',
      lightType: 'lamp_cone',
      color: '#FFD27D',
      intensity: 0.95,
      coneAngleDeg: 52,
      coneLength: 760,
    },
  });

  // Growing botanical vine & glowing blossoms inside room beat
  film.actor(
    buildBotanicalActor({
      id: 'desk-vine',
      enterSec: 10.6,
      exitSec: 17.4,
      x: 1460,
      y: 710,
      w: 580,
      h: 560,
      zDepth: -90,
      stemColor: '#3B9E78',
      blossomPrimary: '#FF8FA3',
      blossomSecondary: '#FFD166',
      growthTrack: [
        { t: 10.6, v: 0.0 },
        { t: 14.0, v: 0.96 },
        { t: 17.4, v: 1.0 },
      ],
      seed: 303,
    })
  );

  // Beat 1: Hero typewriter headline with live backspace edit & collaborator cursor
  film.actor({
    id: 'prompt-card',
    kind: 'environment',
    enterSec: -0.4,
    exitSec: 4.1,
    zDepth: -40,
    x: 960,
    y: 520,
    w: 1160,
    h: 340,
    motion: [
      track('opacity', [
        { t: 3.5, v: 1 },
        { t: 4.1, v: 0 },
      ]),
      track('scale', [
        { t: 0, v: 0.98 },
        { t: 3.8, v: 1.03 },
        { t: 4.1, v: 0.85 },
      ]),
    ],
    payload: {
      kind: 'environment',
      module: 'ui_window',
      primaryColor: '#19243B',
      secondaryColor: '#5CE1E6',
    },
  });

  film.actor({
    id: 'hero-typewriter',
    kind: 'kinetic_text',
    enterSec: -0.4,
    exitSec: 4.0,
    zDepth: 15,
    x: 960,
    y: 530,
    w: 980,
    h: 120,
    motion: [
      track('opacity', [
        { t: 3.1, v: 1 },
        { t: 3.55, v: 0 },
      ]),
    ],
    payload: {
      kind: 'kinetic_text',
      text: 'Make calm slides',
      fontFamily: 'Inter',
      fontSize: 74,
      fontWeight: 700,
      color: '#F8FAFC',
      revealMode: 'typewriter',
      revealStartSec: -0.1,
      charsPerSec: 18,
      showCaret: true,
      caretColor: '#5CE1E6',
      edits: [{ atSec: 1.45, deleteCount: 6, insert: 'motion.', charsPerSec: 20 }],
    },
  });

  film.actor({
    id: 'collab-cursor',
    kind: 'cursor',
    enterSec: 0.6,
    exitSec: 4.2,
    zDepth: 35,
    x: 1320,
    y: 610,
    w: 44,
    h: 44,
    motion: [
      track('x', [
        { t: 0.6, v: 1460 },
        { t: 1.6, v: 1260 },
        { t: 2.8, v: 1080 },
        { t: 3.6, v: 960 },
      ]),
      track('y', [
        { t: 0.6, v: 690 },
        { t: 1.6, v: 580 },
        { t: 2.8, v: 590 },
        { t: 3.6, v: 540 },
      ]),
      track('opacity', [
        { t: 3.6, v: 1 },
        { t: 4.2, v: 0 },
      ]),
    ],
    payload: {
      kind: 'cursor',
      style: 'pointer',
      color: '#FF6B4A',
      tag: 'Maya',
      clicks: [{ atSec: 2.85, radiusPx: 72, color: '#5CE1E6' }],
    },
  });

  // Persistent articulated hero companion rig living across beats 2..7!
  film.actor({
    id: 'hero-mascot',
    kind: 'rig',
    enterSec: 3.4,
    exitSec: DUR + 0.4,
    zDepth: 0,
    x: 960,
    y: 540,
    w: 220,
    h: 220,
    secondary: { squashStretch: 0.24 },
    motion: [
      track('opacity', [
        { t: 3.4, v: 0 },
        { t: 3.85, v: 1 },
      ]),
      track('x', [
        { t: 3.4, v: 960 },
        { t: 6.5, v: 960 },
        { t: 8.6, v: 540 },
        { t: 11.4, v: 920 },
        { t: 14.8, v: 960 },
        { t: 18.2, v: 620 },
        { t: 21.0, v: 960 },
      ]),
      track('y', [
        { t: 3.4, v: 540 },
        { t: 5.5, v: 520 },
        { t: 8.6, v: 560 },
        { t: 11.4, v: 620 },
        { t: 14.6, v: 600 },
        { t: 18.2, v: 560 },
        { t: 20.6, v: 365 },
        { t: 21.4, v: 335 },
      ]),
      track('scale', [
        { t: 3.4, v: 0.55 },
        { t: 4.1, v: 1.06 },
        { t: 6.8, v: 1.0 },
        { t: 10.6, v: 0.92 },
        { t: 14.6, v: 1.05 },
        { t: 18.0, v: 0.88 },
        { t: 20.8, v: 0.78 },
      ]),
    ],
    payload: {
      kind: 'rig',
      archetype: 'squircle_duo',
      bodyColor: '#5CE1E6',
      bodyColorTracks: [
        { t: 3.8, color: '#5CE1E6' },
        { t: 11.0, color: '#60A5FA' },
        { t: 14.6, color: '#FF6B4A' },
        { t: 20.4, color: '#FFD166' },
      ],
      expressions: [
        { t: 3.4, state: 'happy' },
        { t: 7.4, state: 'focused' },
        { t: 11.2, state: 'neutral' },
        { t: 14.3, state: 'startled' },
        { t: 15.2, state: 'happy' },
        { t: 17.6, state: 'waving' },
        { t: 20.8, state: 'happy' },
      ],
      bodyMorph: [
        { t: 3.4, v: 0 },
        { t: 4.4, v: 1, easing: 'snappyPop' },
      ],
      rightHandTarget: [
        { t: 14.2, v: { x: 115, y: 40 } },
        { t: 14.65, v: { x: 195, y: -95 }, easing: 'easeOutQuart' },
        { t: 15.3, v: { x: 120, y: 35 } },
      ],
      blinkSeed: 17,
    },
  });

  // Companion second orb arriving in connected-flow skyline beat
  film.actor({
    id: 'ally-mascot',
    kind: 'rig',
    enterSec: 17.1,
    exitSec: DUR + 0.4,
    zDepth: -4,
    x: 1320,
    y: 560,
    w: 190,
    h: 190,
    motion: [
      track('opacity', [
        { t: 17.1, v: 0 },
        { t: 17.7, v: 1 },
        { t: 20.5, v: 1 },
        { t: 21.1, v: 0 },
      ]),
      track('x', [
        { t: 17.1, v: 1560 },
        { t: 18.2, v: 1300 },
        { t: 20.6, v: 1120 },
      ]),
    ],
    payload: {
      kind: 'rig',
      archetype: 'minimal_orb',
      bodyColor: '#FF6B4A',
      expressions: [
        { t: 17.1, state: 'waving' },
        { t: 19.0, state: 'happy' },
      ],
    },
  });

  // Glowing spring tether ribbon bridging twin orbs across the skyline
  film.actor({
    id: 'flow-tether',
    kind: 'ribbon',
    enterSec: 17.4,
    exitSec: 20.8,
    zDepth: 12,
    x: 0,
    y: 0,
    w: W,
    h: H,
    motion: [
      track('opacity', [
        { t: 17.4, v: 0 },
        { t: 17.9, v: 1 },
        { t: 20.3, v: 1 },
        { t: 20.8, v: 0 },
      ]),
    ],
    payload: {
      kind: 'ribbon',
      fromActorId: 'hero-mascot',
      toActorId: 'ally-mascot',
      fromX: 620,
      fromY: 560,
      toX: 1300,
      toY: 560,
      sag: 110,
      waveAmp: 16,
      waveFreq: 2.6,
      colorStart: '#5CE1E6',
      colorEnd: '#FFD166',
      strokeWidth: 7,
      glowBlur: 24,
      beadCount: 6,
    },
  });

  // Beat 3: Morphing tick ruler bending into a circular countdown dial + live clock counter
  film.actor({
    id: 'radial-dial',
    kind: 'waveform',
    enterSec: 7.0,
    exitSec: 10.9,
    zDepth: 10,
    x: 1140,
    y: 530,
    w: 660,
    h: 420,
    motion: [
      track('opacity', [
        { t: 7.0, v: 0 },
        { t: 7.45, v: 1 },
        { t: 10.4, v: 1 },
        { t: 10.9, v: 0 },
      ]),
    ],
    payload: {
      kind: 'waveform',
      barCount: 36,
      mode: 'radial_dial',
      dialRadius: 195,
      colors: ['#FFD166', '#5CE1E6'],
      dialMorphTrack: [
        { t: 7.3, v: 0 },
        { t: 9.0, v: 1, easing: 'sleekInOut' },
      ],
    },
  });

  film.actor({
    id: 'clock-counter',
    kind: 'counter',
    enterSec: 7.4,
    exitSec: 10.8,
    zDepth: 14,
    x: 1140,
    y: 530,
    w: 360,
    h: 120,
    motion: [
      track('opacity', [
        { t: 7.4, v: 0 },
        { t: 7.9, v: 1 },
        { t: 10.35, v: 1 },
        { t: 10.8, v: 0 },
      ]),
      track('glow', [
        { t: 7.4, v: 0.2 },
        { t: 9.6, v: 0.9 },
      ]),
    ],
    payload: {
      kind: 'counter',
      from: 23 * 60 + 55,
      to: 24 * 60,
      keyframes: [
        { t: 7.6, v: 23 * 60 + 55 },
        { t: 10.2, v: 23 * 60 + 59 },
      ],
      format: 'hh_mm_pm',
      fontFamily: 'Inter',
      fontSize: 56,
      fontWeight: 700,
      color: '#F8FAFC',
      accentColor: '#FFD166',
    },
  });

  // Beat 6: Audio-reactive rounded waveform scaling 2 -> 10 -> 24 bars
  film.actor({
    id: 'voice-waveform',
    kind: 'waveform',
    enterSec: 17.3,
    exitSec: 20.6,
    zDepth: 18,
    x: 960,
    y: 280,
    w: 680,
    h: 150,
    motion: [
      track('opacity', [
        { t: 17.3, v: 0 },
        { t: 17.8, v: 1 },
        { t: 20.2, v: 1 },
        { t: 20.6, v: 0 },
      ]),
    ],
    payload: {
      kind: 'waveform',
      barCount: 24,
      visibleCountTrack: [
        { t: 17.4, v: 2 },
        { t: 18.6, v: 12 },
        { t: 19.7, v: 24 },
      ],
      colors: ['#5CE1E6', '#FF6B4A', '#FFD166'],
      gap: 14,
      minHeight: 16,
      maxHeight: 128,
      audioReactivity: 0.85,
      mode: 'bars',
    },
  });

  // Beat 5: Deflected particle notification burst
  film.emitter(
    {
      id: 'noise-burst',
      preset: 'burst',
      originX: 1180,
      originY: 420,
      spreadX: 260,
      spreadY: 160,
      startSec: 14.2,
      endSec: 15.1,
      count: 28,
      seed: 909,
      colors: ['#FF6B4A', '#FFD166', '#5CE1E6', '#FF8FA3'],
      icons: ['heart', 'pause', 'spark', 'dot'],
      deflectors: [
        {
          id: 'arm-swat',
          atSec: 14.55,
          durationSec: 0.45,
          x: 1120,
          y: 480,
          radiusPx: 260,
          impulseSpeed: 1200,
          spinRadPerSec: 11,
        },
      ],
    },
    { id: 'burst-actor', zDepth: 45, enterSec: 14.1, exitSec: 17.5 }
  );

  // Ambient floating golden pollen across climax & sunrise
  film.emitter(
    {
      id: 'sunrise-pollen',
      preset: 'pollen',
      originX: 960,
      originY: 540,
      spreadX: 1920,
      spreadY: 1080,
      startSec: 16.5,
      endSec: DUR,
      count: 38,
      seed: 444,
      colors: ['#FFE49E', '#FFFFFF', '#5CE1E6'],
    },
    { id: 'pollen-actor', zDepth: 95, enterSec: 16.5, exitSec: DUR }
  );

  // Sunrise bloom flare for closing resolve
  film.actor({
    id: 'sunrise-flare',
    kind: 'light',
    enterSec: 20.0,
    exitSec: DUR + 0.5,
    zDepth: -80,
    x: 960,
    y: 660,
    w: 1900,
    h: 1200,
    motion: [
      track('opacity', [
        { t: 20.0, v: 0 },
        { t: 21.4, v: 0.92 },
        { t: DUR, v: 0.85 },
      ]),
    ],
    payload: {
      kind: 'light',
      lightType: 'sunrise_bloom',
      color: '#FFB86C',
      secondaryColor: '#5CE1E6',
      intensity: 1.0,
    },
  });

  // Closing kinetic wordmark lockup held >= 3.6s cleanly in calm upper sky above skyline
  film.actor({
    id: 'closing-wordmark',
    kind: 'kinetic_text',
    enterSec: 20.4,
    exitSec: DUR + 0.5,
    zDepth: 30,
    x: 960,
    y: 495,
    w: 1100,
    h: 140,
    motion: [
      track('opacity', [
        { t: 20.4, v: 0 },
        { t: 21.1, v: 1 },
      ]),
    ],
    payload: {
      kind: 'kinetic_text',
      text: 'TEMPO',
      fontFamily: 'Inter',
      fontSize: 108,
      fontWeight: 800,
      color: '#FFFFFF',
      revealMode: 'tracking_contract',
      revealStartSec: 20.45,
      revealDurationSec: 1.15,
    },
  });

  film.actor({
    id: 'closing-tagline',
    kind: 'kinetic_text',
    enterSec: 21.0,
    exitSec: DUR + 0.5,
    zDepth: 30,
    x: 960,
    y: 590,
    w: 960,
    h: 72,
    motion: [
      track('opacity', [
        { t: 21.0, v: 0 },
        { t: 21.7, v: 0.96 },
      ]),
    ],
    payload: {
      kind: 'kinetic_text',
      text: 'Shared flow, rendered deterministically.',
      fontFamily: 'Inter',
      fontSize: 34,
      fontWeight: 600,
      color: '#F1F5F9',
      revealMode: 'blur_sharpen',
      revealStartSec: 21.0,
      revealDurationSec: 0.85,
    },
  });

  // Shared-element match links connecting all 7 beats
  film
    .matchLink('hero-typewriter', 'hero-mascot', 3.4, 0.75, 'morph')
    .matchLink('hero-mascot', 'radial-dial', 7.0, 0.65, 'iris_portal')
    .matchLink('radial-dial', 'desk-vine', 10.4, 0.6, 'velocity_handoff')
    .matchLink('hero-mascot', 'burst-actor', 14.2, 0.5, 'velocity_handoff')
    .matchLink('hero-mascot', 'flow-tether', 17.2, 0.7, 'morph')
    .matchLink('flow-tether', 'closing-wordmark', 20.2, 0.8, 'iris_portal');

  // Living 2.5D camera with subtle whip & sunrise pullback
  film.camera({
    x: [
      { t: 0, v: 0 },
      { t: 7.2, v: 36 },
      { t: 10.6, v: -28 },
      { t: 14.8, v: 24 },
      { t: 18.0, v: 0 },
      { t: DUR, v: 0 },
    ],
    y: [
      { t: 0, v: 0 },
      { t: 10.6, v: -18 },
      { t: 17.5, v: 14 },
      { t: DUR, v: 0 },
    ],
    zoom: [
      { t: 0, v: 1.04 },
      { t: 4.0, v: 1.0 },
      { t: 11.2, v: 1.07 },
      { t: 14.7, v: 1.02 },
      { t: 18.5, v: 0.94 },
      { t: DUR, v: 1.0 },
    ],
    focusDepth: [{ t: 0, v: 0 }],
    aperture: [{ t: 0, v: 0.45 }],
    shake: [{ atSec: 14.62, durationSec: 0.35, ampPx: 12, freqHz: 20 }],
    driftAmp: 4.5,
    driftFreq: 0.32,
  });

  // Cohesive upbeat musical score + synchronized foley cues
  const sb = new MovenScoreBuilder().seed(2027).tempo(BPM);
  sb.program('pad', 'pad', { gainDb: -4 });
  sb.program('marimba', 'marimba', { pan: -0.2, gainDb: -1 });
  sb.program('vibes', 'vibes', { pan: 0.25, gainDb: -1 });
  sb.program('bass', 'bass', { gainDb: -2 });

  const chords: string[][] = [
    ['F3', 'A3', 'C4', 'E4'],
    ['G3', 'B3', 'D4', 'F4'],
    ['E3', 'G3', 'B3', 'D4'],
    ['A3', 'C4', 'E4', 'G4'],
  ];
  const barSec = (60 / BPM) * 4;
  for (let b = 0; b * barSec < DUR; b++) {
    const ch = chords[b % chords.length];
    sb.chord('pad', ch, { beat: b * 4, beats: 4, vel: 66 });
    sb.note('bass', ch[0], { beat: b * 4, beats: 1.8, vel: 78 });
    sb.pattern('marimba', 'x.o.x.x.', { from: b * 4, step: 0.5, pitch: [ch[2], ch[3], ch[1]], vel: 64 });
    if (b >= 2 && b < 10) {
      sb.drums({ kick: 'x...x...', hat: '.x.x.x.x', shaker: '..x...x.' }, { from: b * 4, step: 0.5, vel: 68 });
    }
  }
  sb.run('vibes', ['C5', 'E5', 'G5', 'B5', 'D6'], { t: 20.4, step: 0.14, vel: 78 });
  film.score(sb, DUR);

  // Typing & interaction foley locked to exact animation keyframes
  for (let i = 0; i < 12; i++) {
    film.foley('click', 0.08 + i * 0.08, { vel: 42, pitch: 0.95 + (i % 3) * 0.06 });
  }
  film
    .foley('doubleclick', 2.85, { vel: 74 })
    .foley('pop', 3.7, { vel: 86 })
    .foley('whoosh', 7.1, { vel: 76, dur: 0.4 })
    .foley('roll', 7.5, { vel: 58, dur: 1.2 })
    .foley('chime', 10.8, { vel: 72, dur: 0.9 })
    .foley('boing', 14.6, { vel: 90, dur: 0.4 })
    .foley('whoosh', 17.2, { vel: 82, dur: 0.45 })
    .foley('revswell', 19.6, { vel: 86, dur: 0.95 })
    .foley('sparkle', 20.55, { vel: 84, dur: 0.9 });

  return film.build();
}

function buildDocumentaryProof() {
  const raw = fs.readFileSync(path.resolve('Instruction/Fixtures/documentary.mvs'), 'utf8');
  const parsed = parseMvs(raw);
  if (!parsed.ok || !parsed.document) {
    throw new Error('Failed to parse documentary.mvs fixture');
  }
  return buildMv2FromMvs(parsed.document, {
    aspect: '16:9',
    fps: 24,
    resolution: '480p',
    bpm: 88,
    seed: 104,
    motionStyle: 'atmospheric_story',
    stage: 'final',
  });
}

function ffprobeSummary(mp4Path: string): Record<string, unknown> {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', mp4Path],
    { encoding: 'utf8' }
  );
  return JSON.parse(out) as Record<string, unknown>;
}

async function runSingleProof(name: string, mv2: ReturnType<typeof buildProductLaunchProof>, tileSpec: string, sampleStepSec: number) {
  const dir = path.join(OUT_ROOT, name);
  fs.mkdirSync(dir, { recursive: true });
  console.log(`\n=== Building Proof: ${name} ===`);

  const compiled1 = compileMv2ToMvn(mv2, { audioSampleRate: 48000 });
  const compiled2 = compileMv2ToMvn(mv2, { audioSampleRate: 48000 });
  if (!compiled1.ok || !compiled1.bundle || !compiled2.ok || !compiled2.bundle) {
    throw new Error(`Compile failed for ${name}: ${JSON.stringify(compiled1.diagnostics)}`);
  }

  const bundle = compiled1.bundle;
  const plan = bundle.renderPlanV2!;
  const doubleCompileMatch = bundle.checksum === compiled2.bundle.checksum;

  // Cold-vs-sequential seek hash parity check
  const sampleT = Math.min(plan.duration * 0.62, plan.duration - 0.5);
  const coldHash = hashEvaluatedFrameV2(evaluateRenderPlanV2Frame(plan, sampleT));
  for (let t = 0; t <= sampleT; t += 0.25) evaluateRenderPlanV2Frame(plan, t);
  const seqHash = hashEvaluatedFrameV2(evaluateRenderPlanV2Frame(plan, sampleT));
  const seekParityMatch = coldHash === seqHash;

  fs.writeFileSync(path.join(dir, 'film.mv'), serializeMv2(mv2));
  fs.writeFileSync(path.join(dir, 'film.mvn'), serializeMvn(bundle));

  const wavArtifact = renderMv2Audio(mv2.audio, plan.duration, { sampleRate: 48000 });
  fs.writeFileSync(path.join(dir, 'score.wav'), wavArtifact.wavBytes);

  const mp4Path = path.join(dir, 'film.mp4');
  const fps = 15;
  const totalFrames = Math.round(plan.duration * fps);
  console.log(`Rendering ${totalFrames} frames @ 854x480 (${fps}fps) + 48kHz AAC audio...`);
  let lastLoggedPct = -1;
  const renderRes = await renderBundleToFile(
    bundle,
    {
      format: 'mp4',
      quality: 'high',
      resolution: '480p',
      width: 854,
      height: 480,
      fps,
      durationSec: plan.duration,
      totalFrames,
      concurrency: 2,
    },
    mp4Path,
    (st, pct) => {
      if (pct !== lastLoggedPct && (pct % 20 === 0 || pct === 99)) {
        lastLoggedPct = pct;
        process.stdout.write(`  [${st} ${pct}%]\n`);
      }
    }
  );

  // Extract visual contact sheet via ffmpeg
  const sheetPath = path.join(dir, 'contact-sheet.png');
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      mp4Path,
      '-vf',
      `fps=1/${sampleStepSec},scale=426:240,tile=${tileSpec}`,
      '-frames:v',
      '1',
      sheetPath,
    ],
    { stdio: 'ignore' }
  );

  const probe = ffprobeSummary(mp4Path) as {
    format?: { duration?: string; size?: string };
    streams?: Array<{ codec_type?: string; codec_name?: string; width?: number; height?: number; sample_rate?: string; channels?: number }>;
  };

  const report = {
    name,
    durationSec: plan.duration,
    fps,
    totalFrames,
    mvnChecksum: bundle.checksum,
    doubleCompileMatch,
    seekParityMatch,
    auditScore: bundle.audit.score,
    auditPassed: bundle.audit.passed,
    auditChecks: bundle.audit.checks,
    motionMetrics: bundle.motionAuditMetrics,
    audioPeakLinear: wavArtifact.peakLinear,
    audioEvents: wavArtifact.eventCount,
    mp4Bytes: renderRes.fileBytes,
    mp4Sha256: renderRes.outputSha256,
    streams: (probe.streams ?? []).map((s) => ({
      type: s.codec_type,
      codec: s.codec_name,
      width: s.width,
      height: s.height,
      sampleRate: s.sample_rate,
      channels: s.channels,
    })),
  };

  fs.writeFileSync(path.join(dir, 'proof-report.json'), JSON.stringify(report, null, 2));
  console.log(`Done ${name}: audit=${report.auditScore}/100, passed=${report.auditPassed}, bytes=${report.mp4Bytes}, streams=${JSON.stringify(report.streams)}`);
  return report;
}

async function main() {
  fs.mkdirSync(OUT_ROOT, { recursive: true });
  const onlyArg = process.argv.find((a) => a.startsWith('--only='))?.split('=')[1];
  const summary: Record<string, unknown> = {};

  if (!onlyArg || onlyArg === 'product-ad') {
    const r1 = await runSingleProof('product-ad', buildProductLaunchProof(), '4x4', 1.5);
    summary.productAd = { audit: r1.auditScore, passed: r1.auditPassed, doubleCompileMatch: r1.doubleCompileMatch, seekParityMatch: r1.seekParityMatch };
  }
  if (!onlyArg || onlyArg === 'documentary') {
    const r2 = await runSingleProof('documentary', buildDocumentaryProof(), '4x3', 1.5);
    summary.documentary = { audit: r2.auditScore, passed: r2.auditPassed, doubleCompileMatch: r2.doubleCompileMatch, seekParityMatch: r2.seekParityMatch };
  }
  console.log('\n=== PROOFS COMPLETE ===');
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
