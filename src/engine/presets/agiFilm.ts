/**
 * Flagship `.mvn` v2.0 Source Program — "AGI: First Light"
 *
 * Completely original, voiceless, continuous-shot optical motion design film.
 * - 36.0s @ 100.0 BPM (60 beats exact; 0.60s per beat)
 * - Zero narration / zero voice cues (`voiceCues: []`) — pure visual rhythm & score
 * - Single luminous Seed protagonist morphing across 6 uninterrupted movements
 * - Frame 0 pre-rolled (`preRollSec: 0.45`) for crisp immediate legibility
 * - 6.0s breathing resolve hold (`>= 3.0s` audit standard)
 */

import { MovenScoreBuilder } from '../audio/score';
import { MvnSourceProgram } from '../mvn/schema';

export const AGI_TT = {
  singularity: 0.0,
  preRoll: 0.45,
  seedSnap: 4.45,
  apertureOpen: 4.85,
  inference: 6.0,
  reason: 8.15,
  synthesizeWord: 9.95,
  synthesis: 12.0,
  pinch: 16.2,
  shutterClose: 17.25,
  ignition: 18.0,
  lattice: 19.5,
  torus: 21.0,
  sphere: 22.5,
  stillness: 24.0,
  eclipseStart: 27.0,
  resolve: 30.0,
  end: 36.0,
} as const;

function buildAgiFirstLightScore() {
  const S = new MovenScoreBuilder();
  const BPM = 100.0; // Exact 0.60s / beat (60 beats total across 36.0s)
  S.seed(88421);
  S.tempo(BPM, { t0: 0 });

  S.program('pad', 'pad', { gainDb: -4, reverb: 0.72 });
  S.program('vibes', 'vibes', { pan: -0.22, gainDb: -2 });
  S.program('ep', 'ep', { pan: 0.14, gainDb: -2 });
  S.program('pluck', 'pluck', { pan: 0.24, gainDb: -2 });
  S.program('mallet', 'marimba', { pan: -0.14, gainDb: -1 });
  S.program('glock', 'glock', { pan: 0.3, gainDb: -5 });
  S.program('bass', 'bass', { gainDb: -1 });

  // I. Singularity (0.0 – 6.0s, beats 0..10): warm bone alabaster clarity + crystalline pulse
  S.chord('pad', ['D3', 'A3', 'E4', 'F#4'], { beat: 0, beats: 10, vel: 48 });
  S.note('vibes', 'A4', { beat: 0, beats: 3, vel: 56 });
  S.note('vibes', 'E5', { beat: 2, beats: 3, vel: 52 });
  S.note('vibes', 'F#5', { beat: 4, beats: 3, vel: 54 });
  S.note('glock', 'A5', { beat: 6, beats: 2, vel: 48 });
  S.fx('click', AGI_TT.seedSnap, { vel: 72, pitch: 1.35 });
  S.fx('revswell', AGI_TT.inference, { dur: 1.2, vel: 82 });
  S.fx('whoosh', AGI_TT.apertureOpen, { dur: 0.68, vel: 78, pitch: 0.85 });

  // II. Inference (6.0 – 12.0s, beats 10..20): obsidian Fermat spiral mitosis groove
  S.chord('pad', ['B2', 'F#3', 'A3', 'D4'], { beat: 10, beats: 10, vel: 54 });
  S.note('bass', 'B1', { beat: 10, beats: 4, vel: 74 });
  S.note('bass', 'G1', { beat: 14, beats: 4, vel: 76 });
  S.note('bass', 'A1', { beat: 18, beats: 2, vel: 78 });
  S.pattern('pluck', 'x..x.x.x', { from: 10, repeat: 2, pitch: ['D5', 'F#5', 'A4', 'E5'], vel: 60 });
  S.pattern('vibes', 'x...x...', { from: 10, repeat: 2, pitch: ['B4', 'D5', 'F#5', 'A5'], vel: 52 });
  S.drums({ kick: 'x...o...', sidestick: '....x...', shaker: 'oxoxoxox' }, { from: 10, repeat: 2, vel: 58 });
  S.fx('sparkle', AGI_TT.reason, { vel: 62, pitch: 1.1 });
  S.fx('chime', AGI_TT.synthesizeWord, { vel: 66, pitch: 1.05 });

  // III. Synthesis (12.0 – 18.0s, beats 20..30): 5 braided OkLCH optical ribbons
  S.chord('ep', ['G3', 'B3', 'D4', 'F#4'], { beat: 20, beats: 4, vel: 64 });
  S.chord('ep', ['A3', 'C#4', 'E4', 'G4'], { beat: 24, beats: 4, vel: 68 });
  S.chord('pad', ['D3', 'A3', 'D4', 'F#4'], { beat: 20, beats: 10, vel: 60 });
  S.note('bass', 'G2', { beat: 20, beats: 4, vel: 82 });
  S.note('bass', 'A2', { beat: 24, beats: 4, vel: 84 });
  S.pattern('mallet', 'x.x.X.xx', { from: 20, repeat: 2, pitch: ['D5', 'F#5', 'A5', 'B5'], vel: 68 });
  S.drums({ kick: 'x...x...', sidestick: '..x...x.', hat: 'oxoxoxox' }, { from: 20, repeat: 2, vel: 66 });
  S.fx('whoosh', AGI_TT.pinch, { dur: 0.72, vel: 80, pitch: 1.15 });
  // Shutter blade close -> apex hit on Beat 30 (18.0s)!
  S.fx('revswell', AGI_TT.ignition, { dur: 1.05, vel: 88 });
  S.run('glock', ['D5', 'E5', 'F#5', 'A5', 'B5'], { t: AGI_TT.ignition - 0.45, step: 0.085, vel: 48, cresc: 7 });

  // IV. Ignition (18.0 – 24.0s, beats 30..40): alabaster 3D morphing manifold
  S.chord('ep', ['D3', 'F#3', 'A3', 'C#4'], { beat: 30, beats: 5, vel: 72 });
  S.chord('ep', ['B2', 'D3', 'F#3', 'A3'], { beat: 35, beats: 5, vel: 68 });
  S.note('bass', 'D2', { beat: 30, beats: 2.5, vel: 86 });
  S.note('bass', 'B1', { beat: 35, beats: 2.5, vel: 82 });
  S.pattern('mallet', 'X.x.x.xx', { from: 30, repeat: 2, pitch: ['F#5', 'E5', 'D5', 'A4'], vel: 74 });
  S.drums({ kick: 'x...x...', clap: '..X...X.', shaker: 'xxxxxxxx' }, { from: 30, repeat: 2, vel: 72 });
  S.fx('click', AGI_TT.lattice, { vel: 74, pitch: 1.15 });
  S.fx('click', AGI_TT.torus, { vel: 76, pitch: 1.25 });
  S.fx('click', AGI_TT.sphere, { vel: 80, pitch: 1.4 });

  // V. Stillness (24.0 – 30.0s, beats 40..50): atmospheric horizon calm -> eclipse swell
  S.chord('pad', ['B2', 'F#3', 'A3', 'E4'], { beat: 40, beats: 10, vel: 52 });
  S.note('bass', 'B1', { beat: 40, beats: 5, vel: 62 });
  S.note('vibes', 'F#5', { beat: 41, beats: 4, vel: 52 });
  S.note('vibes', 'E5', { beat: 44, beats: 3, vel: 50 });
  S.fx('chime', AGI_TT.stillness + 0.3, { vel: 60, pitch: 0.92 });
  // Rising eclipse reversed swell + shimmering run landing squarely on Beat 50 (30.0s)!
  S.fx('revswell', AGI_TT.resolve, { dur: 1.65, vel: 94 });
  S.run('vibes', ['D5', 'E5', 'F#5', 'A5', 'B5', 'D6'], { t: AGI_TT.resolve - 0.72, step: 0.11, vel: 52, cresc: 8 });
  S.note('bass', 'D2', { t: AGI_TT.resolve - 0.4, dur: 0.4, vel: 72 });

  // VI. First Light Resolve (30.0 – 36.0s, beats 50..60): radiant sustained Dmaj9 chord
  S.chord('pad', ['D3', 'A3', 'D4', 'F#4', 'A4', 'E5'], { beat: 50, beats: 9.5, vel: 78 });
  S.chord('ep', ['D4', 'F#4', 'A4', 'C#5'], { beat: 50, beats: 5, vel: 72 });
  S.chord('vibes', ['D5', 'F#5', 'A5', 'E6'], { t: AGI_TT.resolve + 0.05, dur: 4.5, vel: 62, spread: 0.06 });
  S.note('bass', 'D2', { beat: 50, beats: 5, vel: 88 });
  S.fx('sparkle', AGI_TT.resolve + 0.08, { vel: 86, pitch: 1.0 });
  S.fx('chime', AGI_TT.resolve + 1.2, { vel: 58, pitch: 1.0 });

  S.master({ gainDb: -4.5, fadeOutSec: 1.6 });
  return S.build(AGI_TT.end);
}

export const AGI_STORY_PROGRAM: MvnSourceProgram = {
  id: 'agi-first-light',
  title: 'AGI — First Light',
  subtitle: 'Voiceless continuous optical film.',
  type: 'storytelling',
  rendererPreset: 'agi_story_film',
  duration: AGI_TT.end,
  bpm: 100.0,
  aspect: '16:9',
  defaultResolution: '1080p',
  defaultFps: 60,
  seed: 88421,
  author: 'Moven Autonomous Director v2',
  voiceFlavor: 'minimalist_narrator',
  languagePreset: 'moven-dsl-ts',
  stage: 'final',
  chapters: [
    { id: 'c1', title: 'Singularity', t: AGI_TT.singularity },
    { id: 'c2', title: 'Inference', t: AGI_TT.inference },
    { id: 'c3', title: 'Synthesis', t: AGI_TT.synthesis },
    { id: 'c4', title: 'Ignition', t: AGI_TT.ignition },
    { id: 'c5', title: 'Stillness', t: AGI_TT.stillness },
    { id: 'c6', title: 'First Light', t: AGI_TT.resolve },
  ],
  score: buildAgiFirstLightScore(),
  palette: {
    cream: '#F4F2EC',
    ink: '#121418',
    emerald: '#2D6BFF',
    emeraldLight: '#7CE7FF',
    amber: '#FFB547',
    cyan: '#7CE7FF',
    indigo: '#0B1021',
    violet: '#7B5CFF',
    obsidian: '#07090C',
    sunriseTop: '#1B2552',
    sunriseMid: '#5D3D6B',
    sunriseGold: '#FFB547',
  },
  acts: [
    {
      id: 'act-1-singularity',
      title: 'I. Singularity',
      role: 'hook',
      start: AGI_TT.singularity,
      end: AGI_TT.inference,
      preRollSec: AGI_TT.preRoll,
      transitionIn: 'cut',
      palette: { bg: '#F4F2EC', primary: '#2D6BFF', accent: '#FFB547', ink: '#121418' },
      tracks: {
        zoom: [
          { t: 0, v: 1.0 },
          { t: 2.8, v: 1.08 },
          { t: 5.4, v: 1.18 },
          { t: 6.0, v: 1.24 },
        ],
      },
    },
    {
      id: 'act-2-inference',
      title: 'II. Inference',
      role: 'build',
      start: AGI_TT.inference,
      end: AGI_TT.synthesis,
      transitionIn: 'iris_zoom_out',
      palette: { bg: '#07090C', primary: '#7CE7FF', accent: '#2D6BFF', ink: '#F4F2EC' },
      tracks: {
        mitosis: [
          { t: 6.0, v: 0.05 },
          { t: 8.0, v: 0.55 },
          { t: 10.2, v: 0.96 },
          { t: 12.0, v: 1.0 },
        ],
      },
    },
    {
      id: 'act-3-synthesis',
      title: 'III. Synthesis',
      role: 'build',
      start: AGI_TT.synthesis,
      end: AGI_TT.ignition,
      transitionIn: 'cross_morph',
      palette: { bg: '#070D1F', primary: '#7B5CFF', accent: '#FFB547', ink: '#F4F2EC' },
      tracks: {
        braid: [
          { t: 12.0, v: 0.0 },
          { t: 14.2, v: 0.65 },
          { t: 16.5, v: 0.92 },
          { t: 18.0, v: 1.0 },
        ],
      },
    },
    {
      id: 'act-4-ignition',
      title: 'IV. Ignition',
      role: 'proof',
      start: AGI_TT.ignition,
      end: AGI_TT.stillness,
      transitionIn: 'iris_cream_clear',
      palette: { bg: '#F4F2EC', primary: '#2D6BFF', accent: '#121418', ink: '#121418' },
      tracks: {
        manifold: [
          { t: 18.0, v: 0.0 },
          { t: 19.5, v: 0.33 },
          { t: 21.0, v: 0.66 },
          { t: 24.0, v: 1.0 },
        ],
      },
    },
    {
      id: 'act-5-stillness',
      title: 'V. Stillness',
      role: 'turn',
      start: AGI_TT.stillness,
      end: AGI_TT.resolve,
      transitionIn: 'cross_morph',
      palette: { bg: '#0B1021', primary: '#FFB547', accent: '#2D6BFF', ink: '#F4F2EC' },
    },
    {
      id: 'act-6-resolve',
      title: 'VI. First Light',
      role: 'resolve',
      start: AGI_TT.resolve,
      end: AGI_TT.end,
      transitionIn: 'sunrise_bloom',
      palette: { bg: '#F4F2EC', primary: '#2D6BFF', accent: '#FFB547', ink: '#121418' },
    },
  ],
  voiceCues: [], // Pure voiceless cinematic pacing
  soundCues: [],
  assets: [
    { id: 'font-display', kind: 'font', query: 'Space Grotesk geometric', source: 'procedural', fallbackPreset: 'Space Grotesk' },
    { id: 'font-mono', kind: 'font', query: 'JetBrains Mono tabular', source: 'procedural', fallbackPreset: 'JetBrains Mono' },
    { id: 'palette-oklch', kind: 'lut', query: 'bone obsidian cobalt champagne', source: 'procedural', fallbackPreset: 'OkLCH-FirstLight-v1' },
    { id: 'mark-seed', kind: 'vector', query: 'optical seed aperture rings', source: 'moven-assets', uri: 'https://moven-assets.wasmer.app/' },
  ],
  sourceCode: `// Moven DSL v2.0 (moven-dsl-ts) -> compiles to agi-first-light.mvn (MVN2)
import { film, seed, aperture, spiralGraph, ribbonBraid, manifold3D, eclipse, score } from "@moven/core";

export default film("AGI — First Light", { type: "storytelling", bpm: 100.0, duration: 36.0, voice: false })
  .score(score.tempo(100.0).revswell(6.0, 1.2).revswell(18.0, 1.05).revswell(30.0, 1.65))
  .move("singularity", 0.0..6.0,   { ground: "bone", preRoll: 0.45, out: aperture.dive })
  .move("inference",   6.0..12.0,  { ground: "obsidian", form: spiralGraph(80, { k: 2 }) })
  .move("synthesis",   12.0..18.0, { morph: ribbonBraid(5, "oklch"), out: aperture.blades(6) })
  .move("ignition",    18.0..24.0, { ground: "bone", form: manifold3D(["plane","lattice","torus","sphere"]) })
  .move("stillness",   24.0..30.0, { flatten: "horizon", out: eclipse.rise })
  .move("resolve",     30.0..36.0, { holdMin: 3.0, mark: "AGI", tag: "FIRST LIGHT" });`,
};
