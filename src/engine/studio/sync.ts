import { MovenScoreBuilder } from '../audio/score';
import type { MvnSceneAct, MvnSourceProgram, TransitionType, VideoType, VoiceCue } from '../mvn/schema';
import { VIDEO_TAXONOMY } from '../mvn/taxonomy';
import {
  analyzeContinuity,
  estimateMovementSpeakingSec,
  estimatePlanDurationSec,
  stripVocalTags,
} from '../voice/prosody';
import type {
  DurationTarget,
  GeminiVoiceName,
  MovementTiming,
  ProsodicMovement,
  RhetoricalMethod,
  ScriptPurpose,
  VoiceScriptPlan,
} from '../voice/types';
import { buildDefaultMastering, getVoiceProfile, recommendVoice } from '../voice/voices';
import {
  REFERENCE_VIDEO_URL,
  type PlanBeat,
  type ProductionDecision,
  type RequestAnalysis,
  type RequestBrief,
  type StudioProject,
  type VideoReviewFinding,
} from './types';

export const OPTIMISTIC_PALETTES = {
  optimistic_daylight: {
    cream: '#FAF8F4',
    ink: '#171816',
    emerald: '#38D962',
    emeraldLight: '#8CF4A5',
    amber: '#F5A623',
    cyan: '#26D0FE',
    indigo: '#232A5F',
    violet: '#6F3BE8',
    obsidian: '#090D0B',
    sunriseTop: '#5C2AE8',
    sunriseMid: '#F25FB2',
    sunriseGold: '#FFD166',
  },
  kinetic_editorial: {
    cream: '#F9F8F6',
    ink: '#141518',
    emerald: '#14B86E',
    emeraldLight: '#6EE7B7',
    amber: '#E88A1A',
    cyan: '#0EA5E9',
    indigo: '#1E293B',
    violet: '#4F46E5',
    obsidian: '#0B0D10',
    sunriseTop: '#1E3A8A',
    sunriseMid: '#0EA5E9',
    sunriseGold: '#FCD34D',
  },
  atmospheric_story: {
    cream: '#F6F4EF',
    ink: '#1C1B18',
    emerald: '#2DC653',
    emeraldLight: '#80ED99',
    amber: '#E69A32',
    cyan: '#38BDF8',
    indigo: '#1E1B4B',
    violet: '#7C3AED',
    obsidian: '#0C0A14',
    sunriseTop: '#4C1D95',
    sunriseMid: '#EC4899',
    sunriseGold: '#FDE68A',
  },
  clean_geometric: {
    cream: '#FAFAFA',
    ink: '#18181B',
    emerald: '#22C55E',
    emeraldLight: '#86EFAC',
    amber: '#F59E0B',
    cyan: '#06B6D4',
    indigo: '#1E293B',
    violet: '#6366F1',
    obsidian: '#09090B',
    sunriseTop: '#312E81',
    sunriseMid: '#8B5CF6',
    sunriseGold: '#FBBF24',
  },
} as const;

const ROLE_SEQUENCE: MvnSceneAct['role'][] = [
  'hook',
  'build',
  'tension',
  'turn',
  'proof',
  'climax',
  'resolve',
];

const VALID_ROLE_SET = new Set<MvnSceneAct['role']>(ROLE_SEQUENCE);

/**
 * Semantic transition grammar: chooses transition language from dramatic contrast,
 * pause intent, emotional intensity jump, and video archetype rather than a rigid role table.
 */
export function selectSemanticTransition(
  role: MvnSceneAct['role'],
  prevRole: MvnSceneAct['role'] | null,
  movement?: ProsodicMovement,
  videoArchetype: VideoType = 'storytelling',
): TransitionType {
  if (!prevRole || role === 'hook') return 'cut';
  if (role === 'resolve') {
    return videoArchetype === 'kinetic_typography' || videoArchetype === 'logo_ident'
      ? 'cross_morph'
      : 'iris_cream_clear';
  }
  if (movement?.pauseIntent === 'dramatic_turn') {
    return role === 'climax' ? 'hard_obsidian' : 'iris_zoom_out';
  }
  if (movement?.pauseIntent === 'scene_drift') {
    return 'camera_pull';
  }
  if (role === 'climax') {
    return prevRole === 'tension' || prevRole === 'turn' ? 'hard_obsidian' : 'sunrise_bloom';
  }
  if (role === 'turn') {
    return videoArchetype === 'descriptive' || videoArchetype === 'data_narrative'
      ? 'cross_morph'
      : 'iris_zoom_out';
  }
  if (role === 'proof') {
    return videoArchetype === 'product_launch' ? 'emerald_wipe' : 'camera_pull';
  }
  if (role === 'tension') {
    return (movement?.emotionalIntensity ?? 0.5) >= 0.65 ? 'hard_obsidian' : 'cross_morph';
  }
  if (role === 'build') {
    return videoArchetype === 'descriptive' ? 'cross_morph' : 'emerald_wipe';
  }
  return 'cross_morph';
}

/**
 * Deterministic baseline analyzer & method selector (instant offline UX & unit-testable;
 * enriched server-side by Gemini when users click "Analyze with AI").
 */
export function recommendProductionDecision(brief: RequestBrief): {
  analysis: RequestAnalysis;
  decision: ProductionDecision;
} {
  const combined = `${brief.idea} ${brief.keyDetails} ${brief.tagline}`.toLowerCase();

  let method: RhetoricalMethod = 'narrative';
  let purpose: ScriptPurpose = 'product_ad';
  let durationTarget: DurationTarget = 'short_45s';
  let bpm = 104;

  if (/\b(lecture|lesson|learn|teach|course|how it works|explain|guide)\b/.test(combined)) {
    method = 'expository';
    purpose = 'lesson_lecture';
    durationTarget = 'standard_105s';
    bpm = 96;
  } else if (/\b(documentary|history|origin|humanity|essay|nature|cosmos|cinema)\b/.test(combined)) {
    method = 'descriptive';
    purpose = 'documentary';
    durationTarget = 'standard_105s';
    bpm = 90;
  } else if (/\b(briefing|report|policy|formal|compliance|quarterly|announcement|standard)\b/.test(combined)) {
    method = 'expository';
    purpose = 'informative_formal';
    durationTarget = 'short_45s';
    bpm = 98;
  } else if (/\b(convince|switch|why|stop|choose|must|manifesto|launch|campaign)\b/.test(combined)) {
    method = 'persuasive';
    purpose = 'product_ad';
    durationTarget = 'short_45s';
    bpm = 108;
  }

  const voiceName: GeminiVoiceName = recommendVoice(method, purpose);
  const mastering = buildDefaultMastering(method, purpose, voiceName);

  // Subtle warmth lift for optimistic product films so voice feels intimate & human
  if (purpose === 'product_ad') {
    mastering.warmthDb = Math.min(4, Number((mastering.warmthDb + 0.8).toFixed(1)));
    mastering.presenceDb = Math.min(4, Number((mastering.presenceDb + 0.4).toFixed(1)));
    mastering.bed = 'cinema_pad';
    mastering.bedLevel = 0.12;
  }

  const recommendedVideoType: VideoType =
    purpose === 'product_ad' ? 'product_launch' : purpose === 'documentary' ? 'storytelling' : 'descriptive';

  const analysis: RequestAnalysis = {
    corePromise: brief.tagline || 'Turn a quiet intention into shared daily momentum.',
    emotionalArc: 'Familiar friction -> playful spark -> calm focus -> shared glow -> radiant payoff.',
    audienceInsight: brief.targetAudience || 'Builders and creators tired of sterile, noisy productivity tools.',
    visualMetaphor: 'A warm daylight blank page blooming into a living studio and connected skyline.',
    hiddenRequirements: [
      'Frame 0 must already read cleanly as a clickable thumbnail with pre-rolled kinetic text.',
      'Vocal warmth shelf (+140 Hz) and soft breathing pauses prevent AI announcer stiffness.',
      'Visual cuts lock to exact beat-grid bars so chimes land on character reactions.',
      'Closing brand card holds at least 3.5 seconds for effortless recall.',
    ],
    pacingRationale: `${bpm} BPM matches playful human typing (~22 cps) and upbeat chime cadences without triggering visual fatigue.`,
    toneKeywords: ['optimistic', 'warm', 'tactile', 'human', 'uncluttered'],
    recommendedVideoType,
  };

  const decision: ProductionDecision = {
    method,
    purpose,
    durationTarget,
    videoArchetype: recommendedVideoType,
    voiceName,
    ttsModel: 'gemini-3.8-flash-tts',
    motionStyle: 'optimistic_daylight',
    bpm,
    aspect: '16:9',
    resolution: '1080p',
    fps: 60,
    warmthRationale: `Paired ${voiceName} with ${mastering.warmthDb > 0 ? '+' : ''}${mastering.warmthDb} dB warmth shelf (140 Hz), ${mastering.space.replace('_', ' ')} acoustics, and sidechain-ducked ${mastering.bed.replace('_', ' ')}.`,
    mastering,
    rationale: {
      methodReason: `${method.charAt(0).toUpperCase() + method.slice(1)} keeps the viewer pulled forward through a concrete human moment rather than listing features.`,
      purposeReason: `${purpose.replace('_', ' ')} sets vocal pacing, silence ratio, and closing signature tone.`,
      voiceReason: `${voiceName} matches the warmth, clarity, and register required for this method and delivery.`,
      visualReason: 'Warm cream canvas transitioning through cozy evening violet into a rainbow sunrise keeps the mood ultra-optimistic.',
    },
  };

  return { analysis, decision };
}

/**
 * Generates an upbeat, beat-grid-locked musical score & foley cue sheet dynamically
 * matched to the compiled act durations and emotional intensities.
 */
export function buildOptimisticScore(
  acts: MvnSceneAct[],
  totalDuration: number,
  bpm: number,
  seed = 42081
) {
  const S = new MovenScoreBuilder();
  S.seed(seed);
  S.tempo(bpm, { t0: 0 });
  const beatSec = 60 / Math.max(60, Math.min(160, bpm));

  // Scale notes in bright uplifting F major pentatonic / D major feel
  const chords: string[][] = [
    ['F3', 'A3', 'C4', 'E4'],
    ['D3', 'F3', 'A3', 'C4'],
    ['Bb2', 'D3', 'F3', 'A3'],
    ['C3', 'E3', 'G3', 'Bb3'],
  ];
  const melody = ['F5', 'A5', 'G5', 'C6', 'A5', 'G5', 'E5', 'F5'];

  // Layer warm pad across entire runtime so there are zero dead silent mid-film gaps
  let chordCursor = 0;
  let chordIdx = 0;
  while (chordCursor < totalDuration - 0.5) {
    const dur = Math.min(beatSec * 8, totalDuration - chordCursor);
    S.chord('pad', chords[chordIdx % chords.length], { t: chordCursor, dur, vel: 44 });
    chordCursor += beatSec * 8;
    chordIdx++;
  }

  // Per-act foley & rhythmic marimba groove
  acts.forEach((act, idx) => {
    const dur = act.end - act.start;
    if (act.role === 'hook') {
      S.fx('tick', act.start + 0.12, { vel: 36 });
      S.fx('click', act.start + dur * 0.45, { vel: 48 });
      S.fx('pop', act.start + dur * 0.72, { vel: 64 });
      S.note('marimba', 'F4', { t: act.start + 0.2, dur: beatSec, vel: 38 });
      S.note('marimba', 'C5', { t: act.start + dur * 0.76, dur: beatSec * 1.5, vel: 50 });
    } else if (act.role === 'build' || act.role === 'tension') {
      S.fx('whoosh', act.start, { vel: 50 });
      let t = act.start + beatSec;
      let step = 0;
      while (t < act.end - 0.3) {
        S.note('marimba', melody[step % melody.length], { t, dur: beatSec * 0.45, vel: 32 + (step % 2) * 10 });
        if (step % 2 === 0) S.drum('shaker', { t, vel: 26 });
        if (step % 4 === 0) S.drum('kick', { t, vel: 40 });
        t += beatSec;
        step++;
      }
      S.fx('pop', act.start + dur * 0.42, { vel: 52 });
      S.fx('chime', act.start + dur * 0.78, { vel: 56 });
    } else if (act.role === 'turn') {
      S.fx('sparkle', act.start + 0.2, { vel: 48 });
      let t = act.start;
      let step = 0;
      while (t < act.end - 0.25) {
        S.note('vibes', chords[step % chords.length][2], { t, dur: beatSec * 1.6, vel: 40 });
        t += beatSec * 2;
        step++;
      }
      S.fx('ding', act.start + dur * 0.6, { vel: 58 });
    } else if (act.role === 'proof') {
      let t = act.start;
      let step = 0;
      while (t < act.end - 0.2) {
        S.note('pluck', melody[step % melody.length], { t, dur: beatSec * 0.55, vel: 42 });
        S.drum(step % 2 === 0 ? 'kick' : 'sidestick', { t, vel: 38 });
        t += beatSec;
        step++;
      }
    } else if (act.role === 'climax') {
      S.fx('revswell', act.start + dur * 0.22, { vel: 58 });
      S.fx('chime', act.start + dur * 0.36, { vel: 86 });
      S.note('ep', 'F4', { t: act.start + dur * 0.36, dur: dur * 0.6, vel: 62 });
      let t = act.start + dur * 0.38;
      let step = 0;
      while (t < act.end - 0.2) {
        S.note('glock', melody[step % melody.length], { t, dur: beatSec * 0.5, vel: 44 });
        S.drum('kick', { t, vel: 48 });
        t += beatSec;
        step++;
      }
    } else if (act.role === 'resolve') {
      S.fx('chime', act.start + 0.08, { vel: 68 });
      S.note('vibes', 'F4', { t: act.start + 0.1, dur: Math.max(1.5, dur - 0.8), vel: 48 });
      S.note('vibes', 'A4', { t: act.start + 0.24, dur: Math.max(1.4, dur - 0.9), vel: 42 });
      S.note('vibes', 'C5', { t: act.start + 0.38, dur: Math.max(1.3, dur - 1.0), vel: 44 });
    }

    if (idx === acts.length - 1) {
      S.fx('sparkle', act.start + 0.35, { vel: 44 });
    }
  });

  return S.build(totalDuration);
}

function chooseRolesForCount(
  count: number,
  videoArchetype: VideoType = 'storytelling',
): MvnSceneAct['role'][] {
  if (count <= 1) return ['hook'];
  if (count === 2) return ['hook', 'resolve'];
  const taxonomyArc = (VIDEO_TAXONOMY[videoArchetype]?.arcPattern ?? ROLE_SEQUENCE).filter(
    (r): r is MvnSceneAct['role'] => VALID_ROLE_SET.has(r as MvnSceneAct['role']),
  );
  const arc = taxonomyArc.length >= 2 ? taxonomyArc : ROLE_SEQUENCE;
  if (count === arc.length) return [...arc];
  const interiorPool = arc.slice(1, -1).length > 0 ? arc.slice(1, -1) : ROLE_SEQUENCE.slice(1, -1);
  const roles: MvnSceneAct['role'][] = [];
  for (let i = 0; i < count; i++) {
    if (i === 0) roles.push('hook');
    else if (i === count - 1) roles.push('resolve');
    else roles.push(interiorPool[(i - 1) % interiorPool.length]);
  }
  return roles;
}

/**
 * Pure deterministic integrator:
 * Synchronizes every ProsodicMovement in the continuous voice script with a matching
 * visual MvnSceneAct, compiles VoiceCues, attaches a BPM-locked score, and enforces
 * Frame 0 pre-roll + >= 3.0s closing brand hold.
 */
export function syncScriptToMvnProgram(
  baseProgram: MvnSourceProgram,
  script: VoiceScriptPlan,
  options: {
    bpm?: number;
    aspect?: '16:9' | '9:16' | '1:1';
    paletteKey?: keyof typeof OPTIMISTIC_PALETTES;
    movementTimings?: MovementTiming[];
    brandName?: string;
    collaboratorName?: string;
    tagline?: string;
    videoArchetype?: VideoType;
  } = {}
): MvnSourceProgram {
  const bpm = options.bpm ?? baseProgram.bpm ?? 104;
  const aspect = options.aspect ?? baseProgram.aspect ?? '16:9';
  const palette = options.paletteKey ? OPTIMISTIC_PALETTES[options.paletteKey] : baseProgram.palette;
  const archetype = options.videoArchetype ?? baseProgram.type ?? 'storytelling';
  const movements = script.movements;
  const roles = chooseRolesForCount(movements.length, archetype);

  let cursor = 0;
  const acts: MvnSceneAct[] = [];
  const voiceCues: VoiceCue[] = [];

  movements.forEach((m: ProsodicMovement, idx: number) => {
    const timed = options.movementTimings?.find((t) => t.id === m.id);
    const estSpeak = estimateMovementSpeakingSec(m);
    const estPause = Math.max(0.35, m.intentionalPauseMs / 1000);
    const minHold = idx === movements.length - 1 ? 3.8 : 2.8;
    const rawStart = timed ? timed.startSec : cursor;
    const rawEnd = timed ? Math.max(timed.endSec, rawStart + minHold) : cursor + Math.max(minHold, estSpeak + estPause);
    const start = Number(cursor.toFixed(2));
    const end = Number(Math.max(start + minHold, rawEnd).toFixed(2));
    cursor = end;

    const role = baseProgram.acts[idx]?.role ?? roles[idx];
    const prevRole = idx > 0 ? acts[idx - 1].role : null;
    const cleanCopy = stripVocalTags(m.displayText || m.spokenText);
    const shortSubtitle =
      cleanCopy.length <= 68
        ? cleanCopy
        : `${cleanCopy.split(/(?<=[.!?])\s+/)[0]?.slice(0, 66) ?? cleanCopy.slice(0, 66)}`;

    acts.push({
      id: `act-${idx + 1}-${m.id}`,
      title: m.label,
      role,
      start,
      end,
      preRollSec: idx === 0 ? 0.5 : undefined,
      transitionIn:
        baseProgram.acts[idx]?.transitionIn ??
        selectSemanticTransition(role, prevRole, m, archetype),
      subtitle: shortSubtitle,
      palette: {
        bg: role === 'turn' ? palette.indigo : role === 'climax' ? palette.obsidian : palette.cream,
        primary: palette.emerald,
        accent: palette.amber,
        ink: role === 'turn' || role === 'climax' ? '#FFFFFF' : palette.ink,
      },
    });

    voiceCues.push({
      id: `vc-${idx + 1}`,
      start,
      end: Number(Math.min(end, start + Math.max(1.2, estSpeak)).toFixed(2)),
      text: cleanCopy,
      emphasis:
        m.emotionalIntensity > 0.78
          ? 'triumphant'
          : m.emotionalIntensity > 0.55
            ? 'bright'
            : 'warm',
    });
  });

  const totalDuration = Number(Math.max(6, cursor).toFixed(2));
  const score = buildOptimisticScore(acts, totalDuration, bpm, baseProgram.seed);
  const title = options.brandName
    ? `${options.brandName} — ${script.title}`
    : baseProgram.title;

  return {
    ...baseProgram,
    title,
    subtitle: options.tagline ?? script.subtitle ?? baseProgram.subtitle,
    author: options.collaboratorName ?? baseProgram.author,
    bpm,
    aspect,
    duration: totalDuration,
    palette: { ...palette },
    acts,
    voiceCues,
    chapters: acts.map((a) => ({ id: a.id, title: a.title, t: a.start })),
    score,
    soundCues: acts.map((a, i) => ({
      id: `sc-${i + 1}`,
      time: Number((a.start + 0.08).toFixed(2)),
      type: i === 0 ? 'type_click' : i === acts.length - 1 ? 'brand_resolve' : i === acts.length - 2 ? 'sunrise_swell' : 'chime_bloom',
      gain: i === acts.length - 2 ? 0.65 : 0.42,
    })),
  };
}

export function buildPlanBeatsFromProject(
  script: VoiceScriptPlan,
  program: MvnSourceProgram
): PlanBeat[] {
  return program.acts.map((act, idx) => {
    const mov = script.movements[idx];
    const visualMap: Record<MvnSceneAct['role'], string> = {
      hook: 'Kinetic typing on warm cream canvas with collaborator cursor tag morphing into emerald Start pill button.',
      build: 'Tactile green countdown dial opening into dusk-to-night illustrated desk with sprouting botanical vines.',
      tension: 'Notification bubbles drift upward off the phone and gently deflect as focus locks in.',
      turn: 'Camera zooms out over calm indigo city skyline; two companion windows connect with a glowing light bridge.',
      proof: 'Playful emerald and amber rhythm bars expand into a live consecutive day streak counter.',
      climax: 'Brief anticipation hold at 11:59 PM erupts into a violet-to-gold sunrise waveform celebration.',
      resolve: 'Clean daylight canvas with animated squircle duo brand lockup, tagline, and quiet domain footer.',
    };
    return {
      id: `beat-${idx + 1}`,
      actIndex: idx,
      role: act.role,
      title: act.title,
      targetStartSec: act.start,
      targetEndSec: act.end,
      visualAction: visualMap[act.role] ?? 'Smooth deterministic motion frame.',
      voiceBeat: mov ? `${mov.pace} · ${mov.pauseIntent.replace('_', ' ')} (${mov.intentionalPauseMs} ms)` : 'Silent hold',
      transitionIn: act.transitionIn,
      soundMotif: act.role === 'climax' ? 'revswell -> chime bloom' : act.role === 'resolve' ? 'vibes major chord sustain' : 'marimba / foley beat-grid',
    };
  });
}

export function applyReviewUpgradeToProject(
  project: StudioProject,
  finding: VideoReviewFinding
): StudioProject {
  const next = structuredClone(project);
  const target = next.reviewFindings.find((f) => f.id === finding.id);
  if (target) target.applied = true;

  const p = finding.patch;
  if (!p) return next;

  if (typeof p.warmthDbDelta === 'number') {
    next.decision.mastering.warmthDb = Math.max(-4, Math.min(6, Number((next.decision.mastering.warmthDb + p.warmthDbDelta).toFixed(1))));
  }
  if (typeof p.presenceDbDelta === 'number') {
    next.decision.mastering.presenceDb = Math.max(-4, Math.min(6, Number((next.decision.mastering.presenceDb + p.presenceDbDelta).toFixed(1))));
  }
  if (typeof p.airDbDelta === 'number') {
    next.decision.mastering.airDb = Math.max(-4, Math.min(6, Number((next.decision.mastering.airDb + p.airDbDelta).toFixed(1))));
  }
  if (p.space) next.decision.mastering.space = p.space;
  if (p.bed) next.decision.mastering.bed = p.bed;
  next.script.masteringPreset = { ...next.decision.mastering };

  if (typeof p.bpmDelta === 'number') {
    next.decision.bpm = Math.max(82, Math.min(130, Math.round(next.decision.bpm + p.bpmDelta)));
    next.mvnProgram.bpm = next.decision.bpm;
  }

  if (typeof p.actIndex === 'number' && next.mvnProgram.acts[p.actIndex]) {
    const act = next.mvnProgram.acts[p.actIndex];
    if (p.actTitle) act.title = p.actTitle;
    if (p.actSubtitle) act.subtitle = p.actSubtitle;
    if (p.transitionIn) act.transitionIn = p.transitionIn;
  }

  if (typeof p.extendClosingSec === 'number' && next.mvnProgram.acts.length > 0) {
    const last = next.mvnProgram.acts[next.mvnProgram.acts.length - 1];
    last.end = Number((last.end + p.extendClosingSec).toFixed(2));
    next.mvnProgram.duration = last.end;
  }

  next.mvnProgram.score = buildOptimisticScore(
    next.mvnProgram.acts,
    next.mvnProgram.duration,
    next.mvnProgram.bpm,
    next.mvnProgram.seed
  );
  next.planBeats = buildPlanBeatsFromProject(next.script, next.mvnProgram);
  next.continuityAudit = analyzeContinuity(next.script);
  next.updatedAt = new Date().toISOString();
  return next;
}

/**
 * Flagship ultra-optimistic seed project modeled on the attached reference film's
 * joyful pacing, tactile warmth, kinetic typography, and duo mascot storytelling.
 */
export function buildOptimisticSeedProject(): StudioProject {
  const brief: RequestBrief = {
    idea: 'An ultra-optimistic product launch film for Sprout, a cozy co-focusing app where two friends sit down together, block phone noise, grow a living desk garden, and celebrate streaks at sunrise.',
    brandName: 'Sprout',
    collaboratorName: 'Maya',
    tagline: 'Focus better, together.',
    keyDetails: 'Opens with relatable "I\'ll start tomorrow" typing cursor. Friend joins with a warm chime. 50-minute focus session deflects notification bubbles, vines grow across the desk lamp, city skyline lights up across the street, consecutive day waveform builds to 31 days together at sunrise.',
    targetAudience: 'Creators, students, and remote builders who respond to warmth and human encouragement over stern productivity apps.',
    referenceVideoUrl: REFERENCE_VIDEO_URL,
    referenceNotes: 'Warm cream canvas, bold geometric sans typography, amber collaborator cursor, emerald & amber squircle duo with pill eyes, cozy dusk-to-night desk illustration, skyline connection bridge, radiant rainbow sunrise waveform, clean closing lockup.',
  };

  const { analysis, decision } = recommendProductionDecision(brief);
  decision.method = 'narrative';
  decision.purpose = 'product_ad';
  decision.voiceName = 'Charon';
  decision.mastering = {
    ...buildDefaultMastering('narrative', 'product_ad', 'Charon'),
    warmthDb: 2.2,
    presenceDb: 2.0,
    airDb: 1.8,
    space: 'intimate_studio',
    bed: 'cinema_pad',
    bedLevel: 0.12,
    bedDucking: 0.82,
    roomMix: 0.11,
  };

  const movements: ProsodicMovement[] = [
    {
      id: 'm1',
      label: 'The Promise',
      spokenText: "Everybody has one of those things. <breath> The thing you'll start... tomorrow. Until somebody taps your screen and says, come on — I'll sit with you.",
      displayText: "Everybody has one of those things. The thing you'll start tomorrow. Until somebody taps your screen and says, come on — I'll sit with you.",
      voiceStyle: 'Warm, smiling, close-mic conversational opening with a playful pause before tomorrow.',
      emotionalIntensity: 0.36,
      pace: 'conversational',
      intentionalPauseMs: 520,
      pauseIntent: 'breath_catch',
      craftNote: 'Relatable hook anchors the film in human procrastination before the joyful friend pivot.',
      crossfadeMs: 45,
    },
    {
      id: 'm2',
      label: 'Fifty Quiet Minutes',
      spokenText: "So you press start. Just fifty minutes. <breath> Right on cue, your phone tries every shiny distraction — not tonight. Because when you actually sit still, something starts to grow.",
      displayText: "So you press start. Just fifty minutes. Right on cue, your phone tries every shiny distraction — not tonight. Because when you actually sit still, something starts to grow.",
      voiceStyle: 'Gentle kinetic momentum, crisp smile on "not tonight", softening with quiet wonder at the end.',
      emotionalIntensity: 0.56,
      pace: 'flowing',
      intentionalPauseMs: 680,
      pauseIntent: 'thought_settle',
      craftNote: 'Reflective breath matches the exact frame the botanical vines unfurl around the lamp.',
      crossfadeMs: 55,
    },
    {
      id: 'm3',
      label: 'Across the Street',
      spokenText: "And look up — you're not the only one awake. <breath> Across the street, another window glows warm amber, waving back.",
      displayText: "And look up — you're not the only one awake. Across the street, another window glows warm amber, waving back.",
      voiceStyle: 'Spacious, airy warmth as the camera pulls back over the city skyline.',
      emotionalIntensity: 0.64,
      pace: 'measured',
      intentionalPauseMs: 600,
      pauseIntent: 'scene_drift',
      craftNote: 'Brief drift lets the glowing synaptic bridge connect both windows cleanly.',
      crossfadeMs: 60,
    },
    {
      id: 'm4',
      label: 'Days Together',
      spokenText: "You show up. They show up. One day becomes eight, eight becomes thirty — rhythm building beat by beat.",
      displayText: "You show up. They show up. One day becomes eight, eight becomes thirty — rhythm building beat by beat.",
      voiceStyle: 'Buoyant, bright rhythmic lift synced to expanding harmony bars.',
      emotionalIntensity: 0.74,
      pace: 'brisk',
      intentionalPauseMs: 480,
      pauseIntent: 'dramatic_turn',
      craftNote: 'Short crisp cadence mirrors the visual bar-chart expansion.',
      crossfadeMs: 40,
    },
    {
      id: 'm5',
      label: 'Sunrise Payoff',
      spokenText: "And on the one night at 11:59 when you wonder if they forgot... <breath> there she is. Thirty-one days together.",
      displayText: "And on the one night at 11:59 when you wonder if they forgot... there she is. Thirty-one days together.",
      voiceStyle: 'Hushed playful suspense dropping into a radiant, beaming sunrise release.',
      emotionalIntensity: 0.92,
      pace: 'flowing',
      intentionalPauseMs: 740,
      pauseIntent: 'cadence_close',
      craftNote: 'Anticipation drop into luminous chord bloom carries the emotional climax.',
      crossfadeMs: 65,
    },
    {
      id: 'm6',
      label: 'Sprout Lockup',
      spokenText: "See you tomorrow. <breath> Sprout. Focus better, together.",
      displayText: "See you tomorrow. Sprout. Focus better, together.",
      voiceStyle: 'Unhurried, affectionate signature sign-off lingering over warm sustained vibes.',
      emotionalIntensity: 0.45,
      pace: 'measured',
      intentionalPauseMs: 900,
      pauseIntent: 'cadence_close',
      craftNote: 'Leaves clean room for the final brand mark hold.',
      crossfadeMs: 50,
    },
  ];

  const script: VoiceScriptPlan = {
    id: 'sprout-launch-01',
    title: 'It Takes Two',
    subtitle: 'Focus better, together.',
    topic: brief.idea,
    keyDetails: brief.keyDetails,
    method: 'narrative',
    purpose: 'product_ad',
    durationTarget: 'short_45s',
    voiceName: 'Charon',
    ttsModel: 'gemini-3.8-flash-tts',
    creativeDirection: {
      arcSummary: 'Moves smoothly from warm relatable friction into dusk focus, nocturnal human connection, playful streak proof, and a beaming sunrise resolve.',
      vocalPersona: 'Friendly late-evening confidant — smiling, close to the mic, zero hard-sell hype.',
      pacingStrategy: 'Conversational momentum laced with deliberate breath rests where visual metaphors bloom.',
      detailsAddedBeyondPrompt: [
        'Tactile green dial ticks echoing real desk timer mechanics',
        'Cozy amber lamp light warming the studio before violet twilight settles',
        'Glowing window bridge tying solitary focus to shared human presence',
        '11:59 PM suspense beat releasing into a sunlit harmonic chord',
      ],
      emotionalCurve: movements.map((m) => m.emotionalIntensity),
    },
    movements,
    masteringPreset: { ...decision.mastering },
    estimatedDurationSec: Number(estimatePlanDurationSec(movements).toFixed(1)),
    createdAt: '2026-12-29T12:00:00.000Z',
    isDemo: true,
  };

  const baseProgram: MvnSourceProgram = {
    id: 'sprout-it-takes-two',
    title: 'Sprout — It Takes Two',
    subtitle: 'Focus better, together.',
    type: 'product_launch',
    rendererPreset: 'optimistic_story',
    duration: 42,
    bpm: 104,
    aspect: '16:9',
    defaultResolution: '1080p',
    defaultFps: 60,
    seed: 202612,
    author: 'Maya',
    voiceFlavor: 'storyteller_warm',
    languagePreset: 'moven-dsl-ts',
    stage: 'rough',
    acts: [],
    voiceCues: [],
    soundCues: [],
    assets: [
      {
        id: 'ref-video',
        kind: 'video',
        query: 'Nuzz reference pacing study',
        source: 'inline',
        uri: REFERENCE_VIDEO_URL,
      },
    ],
    sourceCode: `// Moven v2.0 Unified Story Program\nexport const film = {\n  brand: 'Sprout',\n  collaborator: 'Maya',\n  method: 'narrative',\n  purpose: 'product_ad',\n  bpm: 104,\n  renderer: 'optimistic_story',\n};`,
    palette: { ...OPTIMISTIC_PALETTES.optimistic_daylight },
  };

  const mvnProgram = syncScriptToMvnProgram(baseProgram, script, {
    bpm: decision.bpm,
    aspect: decision.aspect,
    paletteKey: decision.motionStyle,
    brandName: brief.brandName,
    collaboratorName: brief.collaboratorName,
    tagline: brief.tagline,
  });

  // Override act subtitles with crisp reference-matching punch lines for the hook
  if (mvnProgram.acts[0]) mvnProgram.acts[0].subtitle = "i'll start tomorrow";
  if (mvnProgram.acts[5]) mvnProgram.acts[5].subtitle = 'Focus better, together.';

  const planBeats = buildPlanBeatsFromProject(script, mvnProgram);
  const reviewFindings: VideoReviewFinding[] = [
    {
      id: 'rev-1',
      timestampSec: 0.4,
      category: 'typography',
      severity: 'medium',
      observation: 'Opening cream stage establishes instant thumbnail clarity, mirroring the reference video’s clean kinetic typing cadence.',
      upgradeAction: 'Keep the opening line punchy and nudge the emerald Start button transition 40ms tighter by lifting tempo to 108 BPM.',
      patch: { bpmDelta: 4 },
    },
    {
      id: 'rev-2',
      timestampSec: 12.2,
      category: 'warmth',
      severity: 'medium',
      observation: 'Cozy lamp-lit dusk scene shines brightest when paired with close-mic vocal warmth above the gentle marimba pulse.',
      upgradeAction: 'Add +0.6 dB warmth (140 Hz) and switch acoustic space to intimate studio.',
      patch: { warmthDbDelta: 0.6, presenceDbDelta: 0.2, space: 'intimate_studio' },
    },
    {
      id: 'rev-3',
      timestampSec: 33.8,
      category: 'pacing',
      severity: 'low',
      observation: 'Final brand lockup benefits from an extra breathing beat so the mascot wave settles gracefully after the tagline.',
      upgradeAction: 'Extend closing brand hold by +1.2s for calmer resolution.',
      patch: { extendClosingSec: 1.2 },
    },
  ];

  const feedback = [
    {
      id: 'fb-1',
      author: 'Maya',
      timestampSec: 6.5,
      comment: 'Love the moment the notification bubbles deflect upward — super satisfying rhythm!',
      status: 'open' as const,
      createdAt: '2026-12-29T12:04:00.000Z',
    },
    {
      id: 'fb-2',
      author: 'Chris',
      timestampSec: 27.2,
      comment: 'Check if the sunrise waveform peak lands right on the big chime hit.',
      status: 'resolved' as const,
      createdAt: '2026-12-29T12:06:00.000Z',
    },
  ];

  return {
    id: 'project-sprout-01',
    updatedAt: '2026-12-29T12:08:00.000Z',
    activeStage: 'analyze',
    completedStages: ['analyze', 'decide', 'plan', 'script', 'clips', 'integrate'],
    brief,
    analysis,
    decision,
    planBeats,
    script,
    mvnProgram,
    audioAsset: null,
    reviewFindings,
    reviewSummary: 'Baseline optimistic launch film aligns cleanly with the attached reference’s warm cream-to-dusk-to-sunrise arc. Run Direct Video Review to inspect fresh frames via Gemini.',
    feedback,
    continuityAudit: analyzeContinuity(script),
  };
}
