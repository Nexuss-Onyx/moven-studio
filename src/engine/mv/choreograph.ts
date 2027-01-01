/**
 * MV2 Continuous Beat-Graph Choreographer — `.mvs` -> Continuous `MV2` World
 *
 * Replaces slideshow templates with genuine multi-plane continuous motion:
 *   - One persistent OkLab sky dome & atmospheric parallax backdrop across all beats
 *   - Persistent geometric/rig hero anchor that travels smoothly along C² splines
 *   - Shared-element `matchLinks[]` connecting every dramatic beat transition
 *   - Kinetic typography choreography (typewriter, word mask slide, tracking contract)
 *   - Seeded ambient pollen/spark emitters and procedural musical score + foley
 */

import { MovenScoreBuilder } from '../audio/score';
import { mvsToScenePlan, normalizeMvs, type MvsDocument } from '../mvs';
import { MotionFilm, track } from './dsl';
import { stageSizeForAspect } from './v2/compileMv2';
import type { MvAspectRatio, MvResolutionId } from './schema';
import type { MvProgramV2, MvV2MotionStyle } from './v2/schema';
import { buildParallaxSkylineActor, buildSkyDomeActor } from './worlds';

export interface ChoreographOptions {
  aspect?: MvAspectRatio;
  fps?: number;
  resolution?: MvResolutionId;
  seed?: number;
  bpm?: number;
  motionStyle?: MvV2MotionStyle;
  stage?: 'rough' | 'final';
}

const STYLE_PALETTES: Record<MvV2MotionStyle, { bgTop: string; bgBot: string; climaxTop: string; climaxBot: string; primary: string; accent: string; ink: string; city: string }> = {
  optimistic_daylight: {
    bgTop: '#16213E',
    bgBot: '#293D6B',
    climaxTop: '#243C6E',
    climaxBot: '#F28B50',
    primary: '#FF6B4A',
    accent: '#63D2FF',
    ink: '#F8FAFC',
    city: '#111A30',
  },
  kinetic_editorial: {
    bgTop: '#11141C',
    bgBot: '#1E2533',
    climaxTop: '#1B2838',
    climaxBot: '#3A506B',
    primary: '#F59E0B',
    accent: '#38BDF8',
    ink: '#F8FAFC',
    city: '#0D1017',
  },
  atmospheric_story: {
    bgTop: '#0F1B2B',
    bgBot: '#1F3A4D',
    climaxTop: '#1E3252',
    climaxBot: '#E89958',
    primary: '#4ADE80',
    accent: '#FBBF24',
    ink: '#F6F4EF',
    city: '#0C1521',
  },
  clean_geometric: {
    bgTop: '#0F172A',
    bgBot: '#1E293B',
    climaxTop: '#164E63',
    climaxBot: '#0F766E',
    primary: '#22D3EE',
    accent: '#F472B6',
    ink: '#F8FAFC',
    city: '#0A101E',
  },
};

export function buildMv2FromMvs(
  rawDoc: MvsDocument,
  opts?: ChoreographOptions
): MvProgramV2 {
  const doc = normalizeMvs(rawDoc);
  const plan = mvsToScenePlan(doc);
  const style: MvV2MotionStyle = opts?.motionStyle ?? 'optimistic_daylight';
  const pal = STYLE_PALETTES[style];
  const aspect = opts?.aspect ?? '16:9';
  const { w: W, h: H } = stageSizeForAspect(aspect);
  const fps = opts?.fps ?? 30;
  const seed = opts?.seed ?? 2027;
  const bpm = opts?.bpm ?? 108;

  const film = new MotionFilm(doc.id, {
    title: doc.title,
    subtitle: doc.subtitle ?? '',
    aspect,
    fps,
    resolution: opts?.resolution ?? '1080p',
    stage: opts?.stage ?? 'final',
    motionStyle: style,
    seed,
    bpm,
    mvsRef: { id: doc.id, version: doc.version, title: doc.title },
  });

  film.palette({
    bg: pal.bgTop,
    surface: pal.bgBot,
    primary: pal.primary,
    accent: pal.accent,
    ink: pal.ink,
    highlight: '#FFE08A',
  });

  let t = 0;
  const sceneSpans = plan.beats.map((sc, idx) => {
    const isLast = idx === plan.beats.length - 1;
    const minDur = isLast ? 3.6 : 2.8;
    const estDur = sc.estimatedSpeakingSec + sc.suggestedPauseSec;
    const dur = Math.max(minDur, Number((estDur || 3.4).toFixed(2)));
    const start = Number(t.toFixed(3));
    const end = Number((t + dur).toFixed(3));
    t = end;
    return { sc, start, end, dur };
  });
  const totalDur = Math.max(4, t);

  // Continuous OkLab sky dome evolving dusk -> midnight -> dawn across entire film
  film.actor(
    buildSkyDomeActor({
      exitSec: totalDur + 0.5,
      w: W,
      h: H,
      skyTopTracks: [
        { t: 0, color: pal.bgTop },
        { t: totalDur * 0.55, color: '#0B1020' },
        { t: totalDur, color: pal.climaxTop },
      ],
      skyBottomTracks: [
        { t: 0, color: pal.bgBot },
        { t: totalDur * 0.55, color: '#1B2848' },
        { t: totalDur, color: pal.climaxBot },
      ],
      accentColor: pal.accent,
      sunArcTrack: [
        { t: 0, v: 0.14 },
        { t: totalDur * 0.55, v: 0.5 },
        { t: totalDur, v: 0.92 },
      ],
      seed,
    })
  );

  // Continuous parallax skyline silhouettes
  film.actor(
    buildParallaxSkylineActor({
      id: 'bg-skyline-far',
      enterSec: -0.5,
      exitSec: totalDur + 0.5,
      zDepth: -290,
      y: H * 0.78,
      w: W,
      h: H * 0.58,
      primaryColor: pal.city,
      accentColor: '#FFD992',
      buildingCount: 16,
      litRatio: 0.32,
      seed: seed + 13,
    })
  );

  // Ambient hero light aura drifting across the whole runtime
  film.actor({
    id: 'world-key-glow',
    kind: 'light',
    enterSec: -0.5,
    exitSec: totalDur + 0.5,
    zDepth: -120,
    x: W * 0.5,
    y: H * 0.45,
    w: Math.max(W, H) * 0.85,
    h: Math.max(W, H) * 0.85,
    motion: [
      track('x', [
        { t: 0, v: W * 0.35 },
        { t: totalDur * 0.5, v: W * 0.65 },
        { t: totalDur, v: W * 0.5 },
      ]),
    ],
    payload: {
      kind: 'light',
      lightType: 'radial_glow',
      color: pal.primary,
      colorTracks: [
        { t: 0, color: pal.primary },
        { t: totalDur * 0.6, color: pal.accent },
        { t: totalDur, color: '#FFD166' },
      ],
      intensity: 0.42,
    },
  });

  // Style-aware persistent focal anchor traveling smoothly across beats
  const isPlayfulLaunch = style === 'optimistic_daylight';
  const anchorXKeys = sceneSpans.map((s, i) => ({
    t: s.start + s.dur * 0.45,
    v: W * (i % 2 === 0 ? 0.5 : i % 3 === 1 ? 0.34 : 0.66),
  }));

  if (isPlayfulLaunch) {
    film.actor({
      id: 'persistent-guide-rig',
      kind: 'rig',
      enterSec: -0.5,
      exitSec: totalDur + 0.5,
      zDepth: -10,
      x: W * 0.5,
      y: H * 0.73,
      w: 132,
      h: 132,
      secondary: { squashStretch: 0.2 },
      motion: [
        track('x', [{ t: 0, v: W * 0.5 }, ...anchorXKeys, { t: totalDur, v: W * 0.5 }]),
        track('y', [
          { t: 0, v: H * 0.76 },
          { t: totalDur * 0.5, v: H * 0.72 },
          { t: totalDur, v: H * 0.77 },
        ]),
      ],
      payload: {
        kind: 'rig',
        archetype: 'squircle_duo',
        bodyColor: pal.accent,
        expressions: sceneSpans.map((s, i) => ({
          t: s.start,
          state: i === sceneSpans.length - 1 ? 'waving' : i % 2 === 1 ? 'focused' : 'happy',
        })),
      },
    });
  } else {
    // Editorial documentary / geometric focal instrument: subtle luminous radial compass
    film.actor({
      id: 'persistent-guide-rig',
      kind: 'waveform',
      enterSec: -0.5,
      exitSec: totalDur + 0.5,
      zDepth: -12,
      x: W * 0.5,
      y: H * 0.72,
      w: 360,
      h: 140,
      motion: [
        track('x', [{ t: 0, v: W * 0.5 }, ...anchorXKeys, { t: totalDur, v: W * 0.5 }]),
        track('opacity', [
          { t: 0, v: 0.65 },
          { t: totalDur * 0.5, v: 0.9 },
          { t: totalDur, v: 0.75 },
        ]),
      ],
      payload: {
        kind: 'waveform',
        barCount: 28,
        mode: 'radial_dial',
        dialRadius: 88,
        colors: [pal.accent, pal.ink],
        dialMorphTrack: [
          { t: 0, v: 0.2 },
          { t: totalDur * 0.35, v: 1.0, easing: 'sleekInOut' },
          { t: totalDur, v: 1.0 },
        ],
      },
    });
  }

  // Ambient floating pollen particles across entire film
  film.emitter(
    {
      id: 'ambient-pollen',
      preset: 'pollen',
      originX: W * 0.5,
      originY: H * 0.5,
      spreadX: W * 1.1,
      spreadY: H * 0.9,
      startSec: 0,
      endSec: totalDur,
      count: 34,
      seed: seed + 77,
      colors: [pal.accent, '#FFE599', '#FFFFFF'],
    },
    { zDepth: 95, enterSec: 0, exitSec: totalDur }
  );

  // Camera glides smoothly through every beat
  film.camera({
    x: sceneSpans.map((s, i) => ({ t: s.start, v: (i % 2 === 0 ? -1 : 1) * 42 })).concat([{ t: totalDur, v: 0 }]),
    y: [{ t: 0, v: 16 }, { t: totalDur * 0.5, v: -18 }, { t: totalDur, v: 0 }],
    zoom: [{ t: 0, v: 1.03 }, { t: totalDur * 0.5, v: 1.07 }, { t: totalDur, v: 1.0 }],
    focusDepth: [{ t: 0, v: 0 }],
    aperture: [{ t: 0, v: 0.45 }],
    driftAmp: 5.5,
    driftFreq: 0.34,
  });

  // Musical bed + foley synchronized to every beat transition
  const sb = new MovenScoreBuilder().seed(seed).tempo(bpm);
  sb.program('pad', 'pad', { gainDb: -4 });
  sb.program('vibes', 'vibes', { pan: 0.18, gainDb: -2 });
  sb.program('bass', 'bass', { gainDb: -3 });

  const chordProg: string[][] = [
    ['F3', 'A3', 'C4', 'E4'],
    ['D3', 'F3', 'A3', 'C4'],
    ['G3', 'B3', 'D4', 'F4'],
    ['C3', 'E3', 'G3', 'B3'],
  ];
  const barSec = (60 / bpm) * 4;
  for (let b = 0; b * barSec < totalDur; b++) {
    const ch = chordProg[b % chordProg.length];
    sb.chord('pad', ch, { beat: b * 4, beats: 4, vel: 62 });
    sb.note('bass', ch[0], { beat: b * 4, beats: 2, vel: 72 });
    sb.note('vibes', ch[3], { beat: b * 4 + 1.5, beats: 1.2, vel: 66 });
  }

  let prevTextId = 'persistent-guide-rig';
  sceneSpans.forEach(({ sc, start, end, dur }, idx) => {
    film.beat(
      sc.sceneId,
      sc.label,
      sc.role,
      start,
      end,
      idx === 0 ? 'cut' : sc.role === 'turn' ? 'iris_portal' : sc.role === 'climax' ? 'luminance_bloom' : 'match_morph'
    );

    const headId = `head-${sc.sceneId}`;
    film.actor({
      id: headId,
      kind: 'kinetic_text',
      enterSec: idx === 0 ? -0.4 : start - 0.15,
      exitSec: end + 0.18,
      zDepth: 25,
      x: W * 0.5,
      y: H * 0.37,
      w: W * 0.78,
      h: 180,
      motion: [
        track('opacity', [
          { t: start - 0.15, v: idx === 0 ? 1 : 0 },
          { t: start + 0.32, v: 1 },
          { t: end - 0.25, v: 1 },
          { t: end + 0.18, v: idx === sceneSpans.length - 1 ? 1 : 0 },
        ]),
        track('y', [
          { t: start, v: H * 0.41 },
          { t: start + 0.55, v: H * 0.37 },
          { t: end, v: H * 0.34 },
        ]),
      ],
      payload: {
        kind: 'kinetic_text',
        text: sc.headline || sc.label,
        fontFamily: 'Inter',
        fontSize: Math.round(W * 0.044),
        fontWeight: 700,
        color: pal.ink,
        revealMode: idx === 0 ? 'tracking_contract' : idx % 2 === 1 ? 'word_mask_slide' : 'baseline_rise',
        revealStartSec: idx === 0 ? -0.25 : start,
        revealDurationSec: Math.min(0.85, dur * 0.32),
      },
    });

    if (sc.subtitle) {
      film.actor({
        id: `sub-${sc.sceneId}`,
        kind: 'kinetic_text',
        enterSec: start + 0.15,
        exitSec: end + 0.05,
        zDepth: 22,
        x: W * 0.5,
        y: H * 0.5,
        w: W * 0.68,
        h: 90,
        motion: [
          track('opacity', [
            { t: start + 0.15, v: 0 },
            { t: start + 0.55, v: 0.85 },
            { t: end - 0.2, v: 0.85 },
            { t: end + 0.05, v: 0 },
          ]),
        ],
        payload: {
          kind: 'kinetic_text',
          text: sc.subtitle,
          fontFamily: 'Inter',
          fontSize: Math.round(W * 0.02),
          fontWeight: 400,
          color: '#CBD5E1',
          revealMode: 'blur_sharpen',
          revealStartSec: start + 0.15,
          revealDurationSec: 0.6,
        },
      });
    }

    film.matchLink(prevTextId, headId, Math.max(0, start - 0.15), 0.55, idx === 0 ? 'velocity_handoff' : 'morph');
    film.foley(idx === sceneSpans.length - 1 ? 'chime' : 'whoosh', start, { vel: 68, dur: 0.35 });
    prevTextId = headId;
  });

  film.score(sb, totalDur);
  return film.build();
}
