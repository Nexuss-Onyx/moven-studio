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
  type PlanBeat,
  type ProductionDecision,
  type RequestAnalysis,
  type RequestBrief,
  type StudioProject,
  type VideoReviewFinding,
} from './types';

export const STUDIO_PALETTES = {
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
  let durationTarget: DurationTarget = 'standard_105s';
  let bpm = 100;

  if (/\b(lecture|lesson|learn|teach|course|how it works|explain|guide)\b/.test(combined)) {
    method = 'expository';
    purpose = 'lesson_lecture';
    durationTarget = 'deep_330s';
    bpm = 92;
  } else if (/\b(documentary|history|origin|humanity|essay|nature|cosmos|cinema)\b/.test(combined)) {
    method = 'descriptive';
    purpose = 'documentary';
    durationTarget = 'extended_240s';
    bpm = 90;
  } else if (/\b(promo|launch|product|app|saas|feature|brand|ad|commercial|startup)\b/.test(combined)) {
    method = 'narrative';
    purpose = 'product_ad';
    durationTarget = 'standard_105s';
    bpm = 100;
  } else if (/\b(motivation|manifesto|inspire|speech|vision|future|keynote)\b/.test(combined)) {
    method = 'persuasive';
    purpose = 'informative_formal';
    durationTarget = 'standard_105s';
    bpm = 96;
  }

  const purposeKey = purpose as keyof typeof VIDEO_TAXONOMY;
  const recommendedVideoType: VideoType =
    (VIDEO_TAXONOMY as Record<string, { defaultVideoType?: VideoType }>)[purposeKey]?.defaultVideoType ??
    'storytelling';
  const decisionSeed = `${combined}|${method}|${purpose}|${durationTarget}|${bpm}`;
  const voiceName = recommendVoice(method, purpose);
  const voice = getVoiceProfile(voiceName);
  const mastering = buildDefaultMastering(method, purpose, voiceName);
  const subject = brief.brandName?.trim() || 'the subject';

  const analysis: RequestAnalysis = {
    corePromise: `Make the viewer understand what matters about ${subject}.`,
    emotionalArc: 'Open with meaning -> build understanding -> land a clear, earned ending.',
    audienceInsight: brief.targetAudience?.trim() || 'People respond to clarity, honest detail, and a human tone.',
    visualMetaphor: 'A clear visual through-line that carries the idea from opening to resolve.',
    hiddenRequirements: [
      'Frame 0 must be legible and intentional (thumbnail-ready).',
      'Voice must sound human, warm, and unhurried where meaning needs space.',
      'Cuts and motion should follow meaning and beat, not decoration.',
      'The ending must hold long enough to land cleanly.',
    ],
    pacingRationale: `Around ${bpm} BPM as a starting musical grid; actual pacing follows the script and meaning.`,
    toneKeywords: ['clear', 'human', 'intentional', 'crafted'],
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
    resolution: '480p',
    fps: 30,
    warmthRationale: `Paired ${voiceName} with ${mastering.warmthDb > 0 ? '+' : ''}${mastering.warmthDb} dB warmth shelf, ${mastering.space.replace('_', ' ')} acoustics, and sidechain-ducked ${mastering.bed.replace('_', ' ')}.`,
    mastering,
    rationale: {
      methodReason: `${method.charAt(0).toUpperCase() + method.slice(1)} structure fits the material and gives the film a clear shape.`,
      purposeReason: `${purpose.replace(/_/g, ' ')} framing keeps every scene serving the real goal.`,
      voiceReason: `${voiceName} (${voice.timbre}) fits a ${voice.deliveryCharacter.toLowerCase()} delivery.`,
      visualReason: 'Film extent is content-driven; visual motion follows meaning, pacing, and safe-frame legibility.',
    },
  };

  return { analysis, decision };
}

export function buildProgramScore(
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
    paletteKey?: keyof typeof STUDIO_PALETTES;
    movementTimings?: MovementTiming[];
    brandName?: string;
    collaboratorName?: string;
    tagline?: string;
    videoArchetype?: VideoType;
  } = {}
): MvnSourceProgram {
  const bpm = options.bpm ?? baseProgram.bpm ?? 104;
  const aspect = options.aspect ?? baseProgram.aspect ?? '16:9';
  const palette = options.paletteKey ? STUDIO_PALETTES[options.paletteKey] : baseProgram.palette;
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
  const score = buildProgramScore(acts, totalDuration, bpm, baseProgram.seed);
  const title = options.brandName
    ? `${options.brandName} — ${script.title}`
    : baseProgram.title;

  return {
    ...baseProgram,
    rendererPreset: 'generic_scene_graph',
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
    return {
      id: `beat-${idx + 1}`,
      actIndex: idx,
      role: act.role,
      title: act.title,
      targetStartSec: act.start,
      targetEndSec: act.end,
      visualAction: act.subtitle || act.title || 'Scene driven by script movement.',
      voiceBeat: mov
        ? `${mov.pace} · ${mov.pauseIntent.replace('_', ' ')} (${mov.intentionalPauseMs} ms)`
        : 'Silent hold',
      transitionIn: act.transitionIn,
      soundMotif:
        act.role === 'climax'
          ? 'rising swell -> resolve hit'
          : act.role === 'resolve'
            ? 'sustained resolve chord'
            : 'beat-grid motif',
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

  next.mvnProgram.score = buildProgramScore(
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
 * Builds an empty, data-driven starter project. No demo story, no hardcoded brand.
 */
export function buildEmptyStudioProject(briefInput?: Partial<RequestBrief>): StudioProject {
  const brief: RequestBrief = {
    idea: briefInput?.idea?.trim() || '',
    brandName: briefInput?.brandName?.trim() || '',
    collaboratorName: briefInput?.collaboratorName?.trim() || '',
    tagline: briefInput?.tagline?.trim() || '',
    keyDetails: briefInput?.keyDetails?.trim() || '',
    targetAudience: briefInput?.targetAudience?.trim() || '',
    referenceVideoUrl: briefInput?.referenceVideoUrl?.trim() || '',
    referenceNotes: briefInput?.referenceNotes?.trim() || '',
  };

  const { analysis, decision } = recommendProductionDecision(brief);
  const script: VoiceScriptPlan = {
    id: 'script-draft',
    title: brief.brandName || 'Untitled film',
    subtitle: brief.tagline || '',
    topic: brief.idea || '',
    keyDetails: brief.keyDetails || '',
    method: decision.method,
    purpose: decision.purpose,
    durationTarget: decision.durationTarget,
    voiceName: decision.voiceName,
    ttsModel: decision.ttsModel,
    creativeDirection: {
      arcSummary: analysis.emotionalArc,
      vocalPersona: decision.voiceName,
      pacingStrategy: analysis.pacingRationale,
      detailsAddedBeyondPrompt: [],
      emotionalCurve: [],
    },
    movements: [],
    masteringPreset: { ...decision.mastering },
    estimatedDurationSec: 0,
    createdAt: new Date().toISOString(),
    isDemo: false,
  };

  const baseProgram: MvnSourceProgram = {
    id: 'film-draft',
    title: brief.brandName || 'Untitled film',
    subtitle: brief.tagline || '',
    type: decision.videoArchetype ?? 'storytelling',
    rendererPreset: 'generic_scene_graph',
    duration: 8,
    bpm: decision.bpm,
    aspect: decision.aspect,
    defaultResolution: decision.resolution,
    defaultFps: decision.fps,
    seed: 202601,
    author: brief.collaboratorName || '',
    voiceFlavor: 'storyteller_warm',
    languagePreset: 'moven-dsl-ts',
    stage: 'rough',
    acts: [
      {
        id: 'act-1',
        title: 'Opening',
        role: 'hook',
        start: 0,
        end: 4,
        preRollSec: 0.5,
        transitionIn: 'cut',
        subtitle: brief.idea || 'Opening scene.',
        palette: {
          bg: STUDIO_PALETTES.optimistic_daylight.cream,
          primary: STUDIO_PALETTES.optimistic_daylight.emerald,
          accent: STUDIO_PALETTES.optimistic_daylight.amber,
          ink: STUDIO_PALETTES.optimistic_daylight.ink,
        },
      },
      {
        id: 'act-2',
        title: 'Resolve',
        role: 'resolve',
        start: 4,
        end: 8,
        transitionIn: 'cross_morph',
        subtitle: brief.tagline || 'Closing scene.',
        palette: {
          bg: STUDIO_PALETTES.optimistic_daylight.cream,
          primary: STUDIO_PALETTES.optimistic_daylight.emerald,
          accent: STUDIO_PALETTES.optimistic_daylight.amber,
          ink: STUDIO_PALETTES.optimistic_daylight.ink,
        },
      },
    ],
    voiceCues: [],
    soundCues: [],
    assets: [],
    sourceCode: `// Moven film program\nexport const film = { renderer: 'generic_scene_graph' };\n`,
    palette: { ...STUDIO_PALETTES.optimistic_daylight },
    chapters: [
      { id: 'act-1', title: 'Opening', t: 0 },
      { id: 'act-2', title: 'Resolve', t: 4 },
    ],
  };

  const finalProgram = script.movements.length === 0 ? baseProgram : syncScriptToMvnProgram(baseProgram, script, { bpm: decision.bpm, aspect: decision.aspect, paletteKey: decision.motionStyle });
  return {
    id: `project-${Date.now()}`,
    updatedAt: new Date().toISOString(),
    activeStage: 'analyze',
    completedStages: [],
    brief,
    analysis,
    decision,
    planBeats: buildPlanBeatsFromProject(script, finalProgram),
    script,
    mvnProgram: finalProgram,
    audioAsset: null,
    reviewFindings: [],
    reviewSummary: '',
    feedback: [],
    continuityAudit: analyzeContinuity(script),
  };
}

/**
 * Deterministic generic seeded project for tests/tools. Not a demo renderer preset.
 */
export function buildOptimisticSeedProject(): StudioProject {
  const brief: RequestBrief = {
    idea: 'A clear product film that shows how a focus tool helps people finish meaningful work.',
    brandName: 'Focus',
    collaboratorName: '',
    tagline: 'Finish what matters.',
    keyDetails: 'Show the problem, the turning point, and a calm resolved ending.',
    targetAudience: 'People who want calm focus.',
    referenceVideoUrl: '',
    referenceNotes: '',
  };
  const { analysis, decision } = recommendProductionDecision(brief);
  const movements: ProsodicMovement[] = [
    { id: 'm1', label: 'Opening', spokenText: 'Starting is the hardest part. <breath> A small beginning can change the whole day.', displayText: 'Starting is the hardest part. A small beginning can change the whole day.', voiceStyle: 'warm', emotionalIntensity: 0.35, pace: 'conversational', intentionalPauseMs: 450, pauseIntent: 'breath_catch', craftNote: '', crossfadeMs: 40 },
    { id: 'm2', label: 'Build', spokenText: 'One clear step leads to the next. <breath> Noise fades, and progress becomes visible.', displayText: 'One clear step leads to the next. Noise fades, and progress becomes visible.', voiceStyle: 'clear', emotionalIntensity: 0.55, pace: 'flowing', intentionalPauseMs: 500, pauseIntent: 'thought_settle', craftNote: '', crossfadeMs: 40 },
    { id: 'm3', label: 'Turn', spokenText: 'Then momentum arrives. <breath> What felt heavy starts to move.', displayText: 'Then momentum arrives. What felt heavy starts to move.', voiceStyle: 'lift', emotionalIntensity: 0.68, pace: 'measured', intentionalPauseMs: 450, pauseIntent: 'scene_drift', craftNote: '', crossfadeMs: 40 },
    { id: 'm4', label: 'Proof', spokenText: 'Small wins add up. Day by day, the work becomes real.', displayText: 'Small wins add up. Day by day, the work becomes real.', voiceStyle: 'steady', emotionalIntensity: 0.72, pace: 'brisk', intentionalPauseMs: 350, pauseIntent: 'breath_catch', craftNote: '', crossfadeMs: 40 },
    { id: 'm5', label: 'Climax', spokenText: 'And finally, the finish feels calm. <breath> You did what mattered.', displayText: 'And finally, the finish feels calm. You did what mattered.', voiceStyle: 'resolved', emotionalIntensity: 0.86, pace: 'measured', intentionalPauseMs: 500, pauseIntent: 'cadence_close', craftNote: '', crossfadeMs: 40 },
    { id: 'm6', label: 'Resolve', spokenText: 'Focus. <breath> Finish what matters.', displayText: 'Focus. Finish what matters.', voiceStyle: 'quiet', emotionalIntensity: 0.4, pace: 'conversational', intentionalPauseMs: 300, pauseIntent: 'cadence_close', craftNote: '', crossfadeMs: 40 },
  ];
  const script: VoiceScriptPlan = {
    id: 'script-seeded',
    title: 'Finish What Matters',
    subtitle: brief.tagline,
    topic: brief.idea,
    keyDetails: brief.keyDetails,
    method: decision.method,
    purpose: decision.purpose,
    durationTarget: decision.durationTarget,
    voiceName: decision.voiceName,
    ttsModel: decision.ttsModel,
    creativeDirection: {
      arcSummary: analysis.emotionalArc,
      vocalPersona: decision.voiceName,
      pacingStrategy: analysis.pacingRationale,
      detailsAddedBeyondPrompt: [],
      emotionalCurve: movements.map((m) => m.emotionalIntensity),
    },
    movements,
    masteringPreset: { ...decision.mastering },
    estimatedDurationSec: estimatePlanDurationSec(movements),
    createdAt: '2026-01-01T00:00:00.000Z',
    isDemo: false,
  };

  const baseProgram: MvnSourceProgram = {
    id: 'film-seeded',
    title: 'Focus — Finish What Matters',
    subtitle: brief.tagline,
    type: decision.videoArchetype ?? 'storytelling',
    rendererPreset: 'generic_scene_graph',
    duration: 24,
    bpm: decision.bpm,
    aspect: '16:9',
    defaultResolution: decision.resolution,
    defaultFps: decision.fps,
    seed: 202601,
    author: '',
    voiceFlavor: 'storyteller_warm',
    languagePreset: 'moven-dsl-ts',
    stage: 'rough',
    acts: [],
    voiceCues: [],
    soundCues: [],
    assets: [],
    sourceCode: `// Moven film program\nexport const film = { renderer: 'generic_scene_graph' };\n`,
    palette: { ...STUDIO_PALETTES.optimistic_daylight },
  };

  const mvnProgram = syncScriptToMvnProgram(baseProgram, script, { bpm: decision.bpm, aspect: decision.aspect, paletteKey: decision.motionStyle, brandName: brief.brandName, tagline: brief.tagline });
  const planBeats = buildPlanBeatsFromProject(script, mvnProgram);
  const reviewFindings: VideoReviewFinding[] = [
    { id: 'rev-1', timestampSec: 0.5, category: 'pacing', severity: 'medium', observation: 'Opening can land faster.', upgradeAction: 'Tighten opening pace.', patch: { bpmDelta: 4 } },
    { id: 'rev-2', timestampSec: 6.0, category: 'warmth', severity: 'medium', observation: 'Voice can feel warmer.', upgradeAction: 'Add warmth.', patch: { warmthDbDelta: 0.6, presenceDbDelta: 0.2, space: 'intimate_studio' } },
    { id: 'rev-3', timestampSec: 20.0, category: 'pacing', severity: 'low', observation: 'Ending needs a little more hold.', upgradeAction: 'Extend ending.', patch: { extendClosingSec: 1.2 } },
  ];
  return {
    id: 'project-seeded',
    updatedAt: '2026-01-01T00:00:00.000Z',
    activeStage: 'analyze',
    completedStages: [],
    brief,
    analysis,
    decision,
    planBeats,
    script,
    mvnProgram,
    audioAsset: null,
    reviewFindings,
    reviewSummary: '',
    feedback: [],
    continuityAudit: analyzeContinuity(script),
  };
}

