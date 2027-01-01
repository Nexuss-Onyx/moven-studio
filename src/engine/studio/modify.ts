import { computeChecksum } from '../mvn/compiler';
import type { MvnSceneAct, TransitionType, VideoType } from '../mvn/schema';
import { analyzeContinuity, stripVocalTags } from '../voice/prosody';
import type {
  AcousticSpaceId,
  AmbientBedId,
  DurationTarget,
  GeminiVoiceName,
  MasteringSettings,
  PauseIntent,
  ProsodicMovement,
  RhetoricalMethod,
  ScriptPurpose,
  TtsEngineModel,
} from '../voice/types';
import {
  VALID_ACOUSTIC_SPACES,
  VALID_ACT_ROLES,
  VALID_AMBIENT_BEDS,
  VALID_ASPECT_RATIOS,
  VALID_MODIFY_STRATEGIES,
  VALID_MOTION_STYLES,
  VALID_MOVEMENT_PACES,
  VALID_PAUSE_INTENTS,
  VALID_TRANSITION_TYPES,
  VALID_TTS_ENGINE_MODELS,
  VALID_VOICE_NAMES,
  type ClarificationQuestion,
  type MasteringNumericField,
  type ModifyContext,
  type ModifyOp,
  type ModifyPlan,
  type ModifyStrategy,
  type ProjectCreativeSnapshot,
  type RevisionRecord,
  type SkippedModifyOp,
} from './modifyTypes';
import {
  STUDIO_PALETTES,
  buildProgramScore,
  buildPlanBeatsFromProject,
  syncScriptToMvnProgram,
} from './sync';
import type { MotionStylePreset, StudioProject, VideoReviewFinding } from './types';

const VALID_METHODS: readonly RhetoricalMethod[] = ['narrative', 'descriptive', 'expository', 'persuasive'];
const VALID_PURPOSES: readonly ScriptPurpose[] = ['product_ad', 'lesson_lecture', 'documentary', 'informative_formal'];
const VALID_DURATIONS: readonly DurationTarget[] = ['short_45s', 'standard_105s', 'extended_240s', 'deep_330s'];
const VALID_VIDEO_ARCHETYPES: readonly VideoType[] = [
  'storytelling',
  'product_launch',
  'descriptive',
  'kinetic_typography',
  'data_narrative',
  'logo_ident',
];

export const MODIFY_CLAMPS = {
  warmthDb: { min: -4, max: 6 },
  presenceDb: { min: -4, max: 6 },
  airDb: { min: -4, max: 6 },
  deEsserAmount: { min: 0, max: 1 },
  compressionAmount: { min: 0, max: 1 },
  roomMix: { min: 0, max: 0.45 },
  bedLevel: { min: 0, max: 0.4 },
  bedDucking: { min: 0, max: 1 },
  outputTrimDb: { min: -6, max: 4 },
  bpm: { min: 82, max: 130 },
  intentionalPauseMs: { min: 250, max: 1500 },
  emotionalIntensity: { min: 0, max: 1 },
  crossfadeMs: { min: 25, max: 90 },
  closingExtendSec: { min: -10, max: 30 },
  maxOpsPerPlan: 60,
} as const;

const MASTERING_NUMERIC_FIELDS: readonly MasteringNumericField[] = [
  'warmthDb',
  'presenceDb',
  'airDb',
  'deEsserAmount',
  'compressionAmount',
  'roomMix',
  'bedLevel',
  'bedDucking',
  'outputTrimDb',
];

function clampNumber(value: number, min: number, max: number, precision = 2): number {
  const safe = Number.isFinite(value) ? value : min;
  const clamped = Math.max(min, Math.min(max, safe));
  const factor = 10 ** precision;
  return Math.round(clamped * factor) / factor;
}

function clampMasteringField(field: MasteringNumericField, value: number): number {
  const range = MODIFY_CLAMPS[field];
  const precision = field.endsWith('Db') ? 1 : 2;
  return clampNumber(value, range.min, range.max, precision);
}

function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value);
}

export function captureCreativeSnapshot(project: StudioProject): ProjectCreativeSnapshot {
  return structuredClone({
    decision: project.decision,
    script: project.script,
    mvnProgram: project.mvnProgram,
    planBeats: project.planBeats,
    reviewFindings: project.reviewFindings,
    feedback: project.feedback,
  });
}

export function computeProjectChecksum(project: StudioProject): string {
  const stableSubset = {
    decision: {
      method: project.decision.method,
      purpose: project.decision.purpose,
      durationTarget: project.decision.durationTarget,
      videoArchetype: project.decision.videoArchetype,
      voiceName: project.decision.voiceName,
      ttsModel: project.decision.ttsModel,
      motionStyle: project.decision.motionStyle,
      bpm: project.decision.bpm,
      aspect: project.decision.aspect,
      mastering: project.decision.mastering,
    },
    script: {
      id: project.script.id,
      title: project.script.title,
      subtitle: project.script.subtitle,
      voiceName: project.script.voiceName,
      ttsModel: project.script.ttsModel,
      movements: project.script.movements.map((m) => ({
        id: m.id,
        label: m.label,
        spokenText: m.spokenText,
        displayText: m.displayText,
        pace: m.pace,
        pauseIntent: m.pauseIntent,
        intentionalPauseMs: m.intentionalPauseMs,
        emotionalIntensity: m.emotionalIntensity,
        crossfadeMs: m.crossfadeMs,
      })),
    },
    program: {
      id: project.mvnProgram.id,
      title: project.mvnProgram.title,
      subtitle: project.mvnProgram.subtitle,
      bpm: project.mvnProgram.bpm,
      aspect: project.mvnProgram.aspect,
      duration: project.mvnProgram.duration,
      acts: project.mvnProgram.acts.map((a) => ({
        id: a.id,
        title: a.title,
        subtitle: a.subtitle,
        role: a.role,
        transitionIn: a.transitionIn,
        start: a.start,
        end: a.end,
      })),
    },
    feedback: project.feedback.map((f) => ({ id: f.id, status: f.status })),
  };
  return computeChecksum(JSON.stringify(stableSubset));
}

function normalizeMovementInput(raw: Partial<ProsodicMovement>, fallbackIdx: number): ProsodicMovement {
  const spokenText = String(raw.spokenText ?? raw.displayText ?? '').trim();
  const displayText = stripVocalTags(String(raw.displayText ?? spokenText)).trim() || stripVocalTags(spokenText);
  return {
    id: String(raw.id || `m-${fallbackIdx + 1}`),
    label: String(raw.label || `Movement ${fallbackIdx + 1}`),
    spokenText,
    displayText,
    voiceStyle: String(raw.voiceStyle || 'Warm, natural, close-mic conversational delivery.'),
    emotionalIntensity: clampNumber(
      Number(raw.emotionalIntensity ?? 0.5),
      MODIFY_CLAMPS.emotionalIntensity.min,
      MODIFY_CLAMPS.emotionalIntensity.max,
      2
    ),
    pace: isOneOf(VALID_MOVEMENT_PACES, raw.pace) ? raw.pace : 'conversational',
    intentionalPauseMs: Math.round(
      clampNumber(
        Number(raw.intentionalPauseMs ?? 520),
        MODIFY_CLAMPS.intentionalPauseMs.min,
        MODIFY_CLAMPS.intentionalPauseMs.max,
        0
      )
    ),
    pauseIntent: isOneOf(VALID_PAUSE_INTENTS, raw.pauseIntent) ? raw.pauseIntent : 'thought_settle',
    craftNote: String(raw.craftNote || ''),
    crossfadeMs: Math.round(
      clampNumber(
        Number(raw.crossfadeMs ?? 48),
        MODIFY_CLAMPS.crossfadeMs.min,
        MODIFY_CLAMPS.crossfadeMs.max,
        0
      )
    ),
  };
}

function resolveActIndex(
  acts: MvnSceneAct[],
  actId?: string,
  actIndex?: number
): { index: number; reason?: string } {
  if (typeof actId === 'string' && actId.trim()) {
    const found = acts.findIndex((a) => a.id === actId);
    if (found >= 0) return { index: found };
  }
  if (typeof actIndex === 'number' && Number.isInteger(actIndex)) {
    if (actIndex >= 0 && actIndex < acts.length) return { index: actIndex };
    return { index: -1, reason: `Act index ${actIndex} is out of range (0..${Math.max(0, acts.length - 1)}).` };
  }
  return {
    index: -1,
    reason: actId ? `Act "${actId}" was not found.` : 'Missing actId or actIndex.',
  };
}

function resolveMovementIndex(
  movements: ProsodicMovement[],
  movementId?: string,
  movementIndex?: number
): { index: number; reason?: string } {
  if (typeof movementId === 'string' && movementId.trim()) {
    const found = movements.findIndex((m) => m.id === movementId);
    if (found >= 0) return { index: found };
  }
  if (typeof movementIndex === 'number' && Number.isInteger(movementIndex)) {
    if (movementIndex >= 0 && movementIndex < movements.length) return { index: movementIndex };
    return {
      index: -1,
      reason: `Movement index ${movementIndex} is out of range (0..${Math.max(0, movements.length - 1)}).`,
    };
  }
  return {
    index: -1,
    reason: movementId ? `Movement "${movementId}" was not found.` : 'Missing movementId or movementIndex.',
  };
}

/**
 * Pure compact context serializer for LLM modification planning (zero base64 audio payloads).
 */
export function buildModifyContext(
  project: StudioProject,
  feedback: string,
  options: {
    feedbackId?: string;
    timestampSec?: number;
    selectedVariantId?: string;
    maxRevisions?: number;
  } = {}
): ModifyContext {
  const maxRevisions = options.maxRevisions ?? 6;
  const revisions = project.revisions ?? [];
  return {
    projectId: project.id,
    title: project.mvnProgram.title,
    brandName: project.brief.brandName,
    corePromise: project.analysis.corePromise,
    feedback,
    feedbackId: options.feedbackId,
    timestampSec: options.timestampSec,
    selectedVariantId: options.selectedVariantId,
    decision: {
      method: project.decision.method,
      purpose: project.decision.purpose,
      durationTarget: project.decision.durationTarget,
      videoArchetype: project.decision.videoArchetype,
      voiceName: project.decision.voiceName,
      ttsModel: project.decision.ttsModel,
      motionStyle: project.decision.motionStyle,
      bpm: project.decision.bpm,
      aspect: project.decision.aspect,
      mastering: { ...project.decision.mastering },
    },
    script: {
      id: project.script.id,
      title: project.script.title,
      subtitle: project.script.subtitle,
      movements: project.script.movements.map((m, index) => ({
        id: m.id,
        index,
        label: m.label,
        spokenText: m.spokenText,
        displayText: m.displayText,
        pace: m.pace,
        pauseIntent: m.pauseIntent,
        intentionalPauseMs: m.intentionalPauseMs,
        emotionalIntensity: m.emotionalIntensity,
        crossfadeMs: m.crossfadeMs,
      })),
    },
    acts: project.mvnProgram.acts.map((a, index) => ({
      index,
      id: a.id,
      title: a.title,
      subtitle: a.subtitle,
      role: a.role,
      transitionIn: a.transitionIn,
      start: a.start,
      end: a.end,
    })),
    reviewFindings: project.reviewFindings.map((f) => ({
      id: f.id,
      timestampSec: f.timestampSec,
      category: f.category,
      severity: f.severity,
      observation: f.observation,
      upgradeAction: f.upgradeAction,
      applied: f.applied,
    })),
    recentRevisions: revisions.slice(-maxRevisions).map((r) => ({
      id: r.id,
      turn: r.turn,
      strategy: r.strategy,
      summary: r.summary,
      feedback: r.feedback,
      appliedOpCount: r.appliedOps.length,
      skippedOpCount: r.skippedOps.length,
      createdAt: r.createdAt,
    })),
  };
}

/**
 * Pure deterministic converter from legacy VideoReviewFinding.patch to ModifyOp[].
 */
export function reviewFindingPatchToOps(finding: VideoReviewFinding): ModifyOp[] {
  const p = finding.patch;
  if (!p) return [];
  const ops: ModifyOp[] = [];

  const deltas: Partial<Record<MasteringNumericField, number>> = {};
  if (typeof p.warmthDbDelta === 'number') deltas.warmthDb = p.warmthDbDelta;
  if (typeof p.presenceDbDelta === 'number') deltas.presenceDb = p.presenceDbDelta;
  if (typeof p.airDbDelta === 'number') deltas.airDb = p.airDbDelta;
  if (Object.keys(deltas).length > 0) {
    ops.push({ op: 'mastering_adjust', deltas });
  }

  const masteringSet: Partial<MasteringSettings> = {};
  if (p.space) masteringSet.space = p.space;
  if (p.bed) masteringSet.bed = p.bed;
  if (Object.keys(masteringSet).length > 0) {
    ops.push({ op: 'mastering_set', value: masteringSet });
  }

  if (typeof p.bpmDelta === 'number') {
    ops.push({ op: 'bpm_adjust', delta: p.bpmDelta });
  }

  if (typeof p.actIndex === 'number' && (p.actTitle || p.actSubtitle || p.transitionIn)) {
    ops.push({
      op: 'act_set',
      actIndex: p.actIndex,
      patch: {
        ...(p.actTitle ? { title: p.actTitle } : {}),
        ...(p.actSubtitle ? { subtitle: p.actSubtitle } : {}),
        ...(p.transitionIn ? { transitionIn: p.transitionIn } : {}),
      },
    });
  }

  if (typeof p.extendClosingSec === 'number') {
    ops.push({ op: 'closing_extend', seconds: p.extendClosingSec });
  }

  return ops;
}

/**
 * Pure deterministic plan applier.
 * Never mutates the input project; skips unknown ops or invalid targets gracefully.
 */
export function applyModifyPlan(
  project: StudioProject,
  plan: ModifyPlan,
  feedback = plan.summary,
  feedbackId?: string
): {
  project: StudioProject;
  revision: RevisionRecord;
  skippedOps: SkippedModifyOp[];
} {
  const snapshot = captureCreativeSnapshot(project);
  const checksumBefore = computeProjectChecksum(project);
  const next = structuredClone(project);
  const appliedOps: ModifyOp[] = [];
  const skippedOps: SkippedModifyOp[] = [];

  let needsResync = Boolean(plan.requiresResync);
  let needsTts = Boolean(plan.requiresTts);
  let needsScoreRebuild = false;

  const ops = Array.isArray(plan.ops) ? plan.ops.slice(0, MODIFY_CLAMPS.maxOpsPerPlan) : [];

  for (const rawOp of ops) {
    if (!rawOp || typeof rawOp !== 'object' || typeof (rawOp as { op?: unknown }).op !== 'string') {
      skippedOps.push({ op: rawOp as ModifyOp, reason: 'Malformed op object.' });
      continue;
    }

    switch (rawOp.op) {
      case 'mastering_set': {
        const value = rawOp.value ?? {};
        let changed = false;
        for (const field of MASTERING_NUMERIC_FIELDS) {
          const val = value[field];
          if (typeof val === 'number' && Number.isFinite(val)) {
            next.decision.mastering[field] = clampMasteringField(field, val);
            changed = true;
          }
        }
        if (value.space !== undefined) {
          if (isOneOf(VALID_ACOUSTIC_SPACES, value.space)) {
            next.decision.mastering.space = value.space;
            changed = true;
          } else {
            skippedOps.push({ op: rawOp, reason: `Invalid acoustic space "${String(value.space)}".` });
            continue;
          }
        }
        if (value.bed !== undefined) {
          if (isOneOf(VALID_AMBIENT_BEDS, value.bed)) {
            next.decision.mastering.bed = value.bed;
            changed = true;
          } else {
            skippedOps.push({ op: rawOp, reason: `Invalid ambient bed "${String(value.bed)}".` });
            continue;
          }
        }
        if (changed) {
          next.script.masteringPreset = { ...next.decision.mastering };
          appliedOps.push(rawOp);
        } else {
          skippedOps.push({ op: rawOp, reason: 'No valid mastering fields supplied.' });
        }
        break;
      }

      case 'mastering_adjust': {
        const deltas = rawOp.deltas ?? {};
        let changed = false;
        for (const field of MASTERING_NUMERIC_FIELDS) {
          const delta = deltas[field];
          if (typeof delta === 'number' && Number.isFinite(delta)) {
            const current = next.decision.mastering[field];
            next.decision.mastering[field] = clampMasteringField(field, current + delta);
            changed = true;
          }
        }
        if (changed) {
          next.script.masteringPreset = { ...next.decision.mastering };
          appliedOps.push(rawOp);
        } else {
          skippedOps.push({ op: rawOp, reason: 'No numeric mastering deltas supplied.' });
        }
        break;
      }

      case 'bpm_set': {
        if (typeof rawOp.value !== 'number' || !Number.isFinite(rawOp.value)) {
          skippedOps.push({ op: rawOp, reason: 'BPM value must be a finite number.' });
          break;
        }
        const bpm = Math.round(clampNumber(rawOp.value, MODIFY_CLAMPS.bpm.min, MODIFY_CLAMPS.bpm.max, 0));
        next.decision.bpm = bpm;
        next.mvnProgram.bpm = bpm;
        needsScoreRebuild = true;
        appliedOps.push({ op: 'bpm_set', value: bpm });
        break;
      }

      case 'bpm_adjust': {
        if (typeof rawOp.delta !== 'number' || !Number.isFinite(rawOp.delta)) {
          skippedOps.push({ op: rawOp, reason: 'BPM delta must be a finite number.' });
          break;
        }
        const bpm = Math.round(
          clampNumber(next.decision.bpm + rawOp.delta, MODIFY_CLAMPS.bpm.min, MODIFY_CLAMPS.bpm.max, 0)
        );
        next.decision.bpm = bpm;
        next.mvnProgram.bpm = bpm;
        needsScoreRebuild = true;
        appliedOps.push(rawOp);
        break;
      }

      case 'aspect_set': {
        if (!isOneOf(VALID_ASPECT_RATIOS, rawOp.value)) {
          skippedOps.push({ op: rawOp, reason: `Invalid aspect ratio "${String(rawOp.value)}".` });
          break;
        }
        next.decision.aspect = rawOp.value;
        next.mvnProgram.aspect = rawOp.value;
        appliedOps.push(rawOp);
        break;
      }

      case 'voice_set': {
        if (!isOneOf(VALID_VOICE_NAMES, rawOp.voiceName)) {
          skippedOps.push({ op: rawOp, reason: `Invalid voice name "${String(rawOp.voiceName)}".` });
          break;
        }
        if (rawOp.ttsModel !== undefined && !isOneOf(VALID_TTS_ENGINE_MODELS, rawOp.ttsModel)) {
          skippedOps.push({ op: rawOp, reason: `Invalid TTS model "${String(rawOp.ttsModel)}".` });
          break;
        }
        next.decision.voiceName = rawOp.voiceName;
        next.script.voiceName = rawOp.voiceName;
        if (rawOp.ttsModel) {
          next.decision.ttsModel = rawOp.ttsModel;
          next.script.ttsModel = rawOp.ttsModel;
        }
        needsTts = true;
        appliedOps.push(rawOp);
        break;
      }

      case 'style_set': {
        if (!rawOp.motionStyle || !isOneOf(VALID_MOTION_STYLES, rawOp.motionStyle)) {
          skippedOps.push({ op: rawOp, reason: `Invalid motion style "${String(rawOp.motionStyle)}".` });
          break;
        }
        next.decision.motionStyle = rawOp.motionStyle;
        next.mvnProgram.palette = { ...STUDIO_PALETTES[rawOp.motionStyle] };
        needsResync = true;
        appliedOps.push(rawOp);
        break;
      }

      case 'program_meta_set': {
        let changed = false;
        if (typeof rawOp.title === 'string' && rawOp.title.trim()) {
          next.mvnProgram.title = rawOp.title.trim();
          changed = true;
        }
        if (typeof rawOp.subtitle === 'string' && rawOp.subtitle.trim()) {
          next.mvnProgram.subtitle = rawOp.subtitle.trim();
          changed = true;
        }
        if (changed) {
          appliedOps.push(rawOp);
        } else {
          skippedOps.push({ op: rawOp, reason: 'No title or subtitle supplied.' });
        }
        break;
      }

      case 'act_set': {
        const target = resolveActIndex(next.mvnProgram.acts, rawOp.actId, rawOp.actIndex);
        if (target.index < 0) {
          skippedOps.push({ op: rawOp, reason: target.reason || 'Act target not found.' });
          break;
        }
        const patch = rawOp.patch ?? {};
        if (patch.transitionIn !== undefined && !isOneOf(VALID_TRANSITION_TYPES, patch.transitionIn)) {
          skippedOps.push({ op: rawOp, reason: `Invalid transitionIn "${String(patch.transitionIn)}".` });
          break;
        }
        if (patch.role !== undefined && !isOneOf(VALID_ACT_ROLES, patch.role)) {
          skippedOps.push({ op: rawOp, reason: `Invalid act role "${String(patch.role)}".` });
          break;
        }
        const act = next.mvnProgram.acts[target.index];
        let changed = false;
        if (typeof patch.title === 'string' && patch.title.trim()) {
          act.title = patch.title.trim();
          changed = true;
        }
        if (typeof patch.subtitle === 'string') {
          act.subtitle = patch.subtitle;
          changed = true;
        }
        if (patch.role !== undefined) {
          act.role = patch.role;
          changed = true;
          needsScoreRebuild = true;
        }
        if (patch.transitionIn !== undefined) {
          act.transitionIn = patch.transitionIn;
          changed = true;
        }
        if (typeof patch.start === 'number' && Number.isFinite(patch.start) && patch.start >= 0) {
          act.start = Number(patch.start.toFixed(2));
          changed = true;
          needsScoreRebuild = true;
        }
        if (typeof patch.end === 'number' && Number.isFinite(patch.end) && patch.end > act.start) {
          act.end = Number(patch.end.toFixed(2));
          changed = true;
          needsScoreRebuild = true;
        }
        if (changed) {
          next.mvnProgram.chapters = next.mvnProgram.acts.map((a) => ({
            id: a.id,
            title: a.title,
            t: a.start,
          }));
          const maxEnd = Math.max(...next.mvnProgram.acts.map((a) => a.end));
          if (maxEnd > next.mvnProgram.duration) {
            next.mvnProgram.duration = Number(maxEnd.toFixed(2));
          }
          appliedOps.push(rawOp);
        } else {
          skippedOps.push({ op: rawOp, reason: 'No valid act patch fields supplied.' });
        }
        break;
      }

      case 'closing_extend': {
        if (typeof rawOp.seconds !== 'number' || !Number.isFinite(rawOp.seconds)) {
          skippedOps.push({ op: rawOp, reason: 'closing_extend seconds must be a finite number.' });
          break;
        }
        if (next.mvnProgram.acts.length === 0) {
          skippedOps.push({ op: rawOp, reason: 'Project has no acts to extend.' });
          break;
        }
        const deltaSec = clampNumber(
          rawOp.seconds,
          MODIFY_CLAMPS.closingExtendSec.min,
          MODIFY_CLAMPS.closingExtendSec.max,
          2
        );
        const last = next.mvnProgram.acts[next.mvnProgram.acts.length - 1];
        const nextEnd = Math.max(last.start + 1.0, Number((last.end + deltaSec).toFixed(2)));
        last.end = nextEnd;
        next.mvnProgram.duration = nextEnd;
        needsScoreRebuild = true;
        appliedOps.push({ op: 'closing_extend', seconds: deltaSec });
        break;
      }

      case 'movement_set': {
        const target = resolveMovementIndex(next.script.movements, rawOp.movementId, rawOp.movementIndex);
        if (target.index < 0) {
          skippedOps.push({ op: rawOp, reason: target.reason || 'Movement target not found.' });
          break;
        }
        const patch = rawOp.patch ?? {};
        if (patch.pace !== undefined && !isOneOf(VALID_MOVEMENT_PACES, patch.pace)) {
          skippedOps.push({ op: rawOp, reason: `Invalid pace "${String(patch.pace)}".` });
          break;
        }
        if (patch.pauseIntent !== undefined && !isOneOf(VALID_PAUSE_INTENTS, patch.pauseIntent)) {
          skippedOps.push({ op: rawOp, reason: `Invalid pauseIntent "${String(patch.pauseIntent)}".` });
          break;
        }
        const mov = next.script.movements[target.index];
        let changed = false;
        if (typeof patch.label === 'string' && patch.label.trim()) {
          mov.label = patch.label.trim();
          changed = true;
        }
        if (typeof patch.spokenText === 'string' && patch.spokenText.trim()) {
          mov.spokenText = patch.spokenText.trim();
          if (patch.displayText === undefined) {
            mov.displayText = stripVocalTags(mov.spokenText);
          }
          needsTts = true;
          changed = true;
        }
        if (typeof patch.displayText === 'string') {
          mov.displayText = stripVocalTags(patch.displayText);
          changed = true;
        }
        if (typeof patch.voiceStyle === 'string') {
          mov.voiceStyle = patch.voiceStyle;
          needsTts = true;
          changed = true;
        }
        if (typeof patch.emotionalIntensity === 'number' && Number.isFinite(patch.emotionalIntensity)) {
          mov.emotionalIntensity = clampNumber(
            patch.emotionalIntensity,
            MODIFY_CLAMPS.emotionalIntensity.min,
            MODIFY_CLAMPS.emotionalIntensity.max,
            2
          );
          changed = true;
        }
        if (patch.pace !== undefined) {
          mov.pace = patch.pace;
          needsTts = true;
          changed = true;
        }
        if (typeof patch.intentionalPauseMs === 'number' && Number.isFinite(patch.intentionalPauseMs)) {
          mov.intentionalPauseMs = Math.round(
            clampNumber(
              patch.intentionalPauseMs,
              MODIFY_CLAMPS.intentionalPauseMs.min,
              MODIFY_CLAMPS.intentionalPauseMs.max,
              0
            )
          );
          needsTts = true;
          changed = true;
        }
        if (patch.pauseIntent !== undefined) {
          mov.pauseIntent = patch.pauseIntent;
          changed = true;
        }
        if (typeof patch.craftNote === 'string') {
          mov.craftNote = patch.craftNote;
          changed = true;
        }
        if (typeof patch.crossfadeMs === 'number' && Number.isFinite(patch.crossfadeMs)) {
          mov.crossfadeMs = Math.round(
            clampNumber(
              patch.crossfadeMs,
              MODIFY_CLAMPS.crossfadeMs.min,
              MODIFY_CLAMPS.crossfadeMs.max,
              0
            )
          );
          needsTts = true;
          changed = true;
        }
        if (changed) {
          if (next.script.creativeDirection) {
            next.script.creativeDirection.emotionalCurve = next.script.movements.map(
              (m) => m.emotionalIntensity
            );
          }
          needsResync = true;
          appliedOps.push(rawOp);
        } else {
          skippedOps.push({ op: rawOp, reason: 'No valid movement patch fields supplied.' });
        }
        break;
      }

      case 'movements_replace': {
        if (!Array.isArray(rawOp.movements) || rawOp.movements.length === 0) {
          skippedOps.push({ op: rawOp, reason: 'movements_replace requires at least one movement.' });
          break;
        }
        const normalized = rawOp.movements
          .map((m, idx) => normalizeMovementInput(m, idx))
          .filter((m) => m.spokenText.length > 0);
        if (normalized.length === 0) {
          skippedOps.push({ op: rawOp, reason: 'All supplied movements had empty spokenText.' });
          break;
        }
        next.script.movements = normalized;
        if (next.script.creativeDirection) {
          next.script.creativeDirection.emotionalCurve = normalized.map((m) => m.emotionalIntensity);
        }
        needsResync = true;
        needsTts = true;
        appliedOps.push({ op: 'movements_replace', movements: normalized });
        break;
      }

      case 'script_meta_set': {
        let changed = false;
        if (typeof rawOp.title === 'string' && rawOp.title.trim()) {
          next.script.title = rawOp.title.trim();
          changed = true;
        }
        if (typeof rawOp.subtitle === 'string' && rawOp.subtitle.trim()) {
          next.script.subtitle = rawOp.subtitle.trim();
          changed = true;
        }
        if (rawOp.creativeDirection && typeof rawOp.creativeDirection === 'object') {
          next.script.creativeDirection = {
            ...next.script.creativeDirection,
            ...rawOp.creativeDirection,
          };
          changed = true;
        }
        if (changed) {
          appliedOps.push(rawOp);
        } else {
          skippedOps.push({ op: rawOp, reason: 'No valid script metadata fields supplied.' });
        }
        break;
      }

      case 'decision_set': {
        const val = rawOp.value ?? {};
        let changed = false;
        if (val.method !== undefined) {
          if (isOneOf(VALID_METHODS, val.method)) {
            next.decision.method = val.method;
            next.script.method = val.method;
            changed = true;
          } else {
            skippedOps.push({ op: rawOp, reason: `Invalid method "${String(val.method)}".` });
            continue;
          }
        }
        if (val.purpose !== undefined) {
          if (isOneOf(VALID_PURPOSES, val.purpose)) {
            next.decision.purpose = val.purpose;
            next.script.purpose = val.purpose;
            changed = true;
          } else {
            skippedOps.push({ op: rawOp, reason: `Invalid purpose "${String(val.purpose)}".` });
            continue;
          }
        }
        if (val.durationTarget !== undefined) {
          if (isOneOf(VALID_DURATIONS, val.durationTarget)) {
            next.decision.durationTarget = val.durationTarget;
            next.script.durationTarget = val.durationTarget;
            changed = true;
          } else {
            skippedOps.push({ op: rawOp, reason: `Invalid durationTarget "${String(val.durationTarget)}".` });
            continue;
          }
        }
        if (val.videoArchetype !== undefined) {
          if (isOneOf(VALID_VIDEO_ARCHETYPES, val.videoArchetype)) {
            next.decision.videoArchetype = val.videoArchetype;
            needsResync = true;
            changed = true;
          } else {
            skippedOps.push({ op: rawOp, reason: `Invalid videoArchetype "${String(val.videoArchetype)}".` });
            continue;
          }
        }
        if (val.motionStyle !== undefined) {
          if (isOneOf(VALID_MOTION_STYLES, val.motionStyle)) {
            next.decision.motionStyle = val.motionStyle;
            next.mvnProgram.palette = { ...STUDIO_PALETTES[val.motionStyle] };
            needsResync = true;
            changed = true;
          } else {
            skippedOps.push({ op: rawOp, reason: `Invalid motionStyle "${String(val.motionStyle)}".` });
            continue;
          }
        }
        if (val.aspect !== undefined) {
          if (isOneOf(VALID_ASPECT_RATIOS, val.aspect)) {
            next.decision.aspect = val.aspect;
            next.mvnProgram.aspect = val.aspect;
            changed = true;
          } else {
            skippedOps.push({ op: rawOp, reason: `Invalid aspect "${String(val.aspect)}".` });
            continue;
          }
        }
        if (val.voiceName !== undefined) {
          if (isOneOf(VALID_VOICE_NAMES, val.voiceName)) {
            next.decision.voiceName = val.voiceName;
            next.script.voiceName = val.voiceName;
            needsTts = true;
            changed = true;
          } else {
            skippedOps.push({ op: rawOp, reason: `Invalid voiceName "${String(val.voiceName)}".` });
            continue;
          }
        }
        if (typeof val.bpm === 'number' && Number.isFinite(val.bpm)) {
          const bpm = Math.round(clampNumber(val.bpm, MODIFY_CLAMPS.bpm.min, MODIFY_CLAMPS.bpm.max, 0));
          next.decision.bpm = bpm;
          next.mvnProgram.bpm = bpm;
          needsScoreRebuild = true;
          changed = true;
        }
        if (changed) {
          appliedOps.push(rawOp);
        } else {
          skippedOps.push({ op: rawOp, reason: 'No valid decision fields supplied.' });
        }
        break;
      }

      case 'feedback_resolve': {
        const note = next.feedback.find((f) => f.id === rawOp.feedbackId);
        if (!note) {
          skippedOps.push({ op: rawOp, reason: `Feedback note "${rawOp.feedbackId}" not found.` });
          break;
        }
        note.status = rawOp.status === 'open' ? 'open' : 'resolved';
        appliedOps.push(rawOp);
        break;
      }

      default: {
        skippedOps.push({
          op: rawOp as ModifyOp,
          reason: `Unknown modify op "${String((rawOp as { op?: unknown }).op)}".`,
        });
      }
    }
  }

  // Deterministic derived rebuilds
  if (needsResync) {
    next.mvnProgram = syncScriptToMvnProgram(next.mvnProgram, next.script, {
      bpm: next.decision.bpm,
      aspect: next.decision.aspect,
      paletteKey: next.decision.motionStyle,
      brandName: next.brief.brandName,
      collaboratorName: next.brief.collaboratorName,
      tagline: next.brief.tagline,
      videoArchetype: next.decision.videoArchetype ?? next.analysis.recommendedVideoType,
    });
  } else if (needsScoreRebuild) {
    next.mvnProgram.score = buildProgramScore(
      next.mvnProgram.acts,
      next.mvnProgram.duration,
      next.mvnProgram.bpm,
      next.mvnProgram.seed
    );
  }

  next.planBeats = buildPlanBeatsFromProject(next.script, next.mvnProgram);
  next.continuityAudit = analyzeContinuity(next.script);
  next.updatedAt = new Date().toISOString();

  const checksumAfter = computeProjectChecksum(next);
  const existingRevisions = next.revisions ?? [];
  const turn = existingRevisions.length + 1;
  const revision: RevisionRecord = {
    id: `rev-${turn}-${Date.now()}`,
    turn,
    feedback,
    feedbackId,
    strategy: plan.strategy,
    summary: plan.summary,
    planId: plan.id,
    appliedOps,
    skippedOps,
    checksumBefore,
    checksumAfter,
    requiresTts: needsTts,
    requiresResync: needsResync,
    createdAt: new Date().toISOString(),
    snapshot,
  };
  next.revisions = [...existingRevisions, revision];

  return { project: next, revision, skippedOps };
}

/**
 * Restores decision, script, mvnProgram, planBeats, reviewFindings, and feedback
 * from a stored RevisionRecord snapshot, and records a rollback revision so undo is itself reversible.
 */
export function rollbackToRevision(
  project: StudioProject,
  revisionId: string
): {
  project: StudioProject;
  revision: RevisionRecord;
} {
  const revisions = project.revisions ?? [];
  const target = revisions.find((r) => r.id === revisionId);
  if (!target) {
    throw new Error(`Revision "${revisionId}" not found.`);
  }

  const currentSnapshot = captureCreativeSnapshot(project);
  const checksumBefore = computeProjectChecksum(project);
  const next = structuredClone(project);
  const restored = structuredClone(target.snapshot);

  next.decision = restored.decision;
  next.script = restored.script;
  next.mvnProgram = restored.mvnProgram;
  next.planBeats = restored.planBeats;
  next.reviewFindings = restored.reviewFindings;
  next.feedback = restored.feedback;
  next.continuityAudit = analyzeContinuity(next.script);
  next.updatedAt = new Date().toISOString();

  const checksumAfter = computeProjectChecksum(next);
  const turn = revisions.length + 1;
  const rollbackRevision: RevisionRecord = {
    id: `rev-${turn}-rollback-${Date.now()}`,
    turn,
    feedback: `Rollback to turn ${target.turn} (${target.id})`,
    strategy: 'patch',
    summary: `Rolled back to before "${target.summary}"`,
    planId: `rollback-${target.id}`,
    appliedOps: [],
    skippedOps: [],
    checksumBefore,
    checksumAfter,
    requiresTts: true,
    requiresResync: false,
    createdAt: new Date().toISOString(),
    snapshot: currentSnapshot,
  };
  next.revisions = [...revisions, rollbackRevision];

  return { project: next, revision: rollbackRevision };
}

function sanitizeQuestions(raw: unknown): ClarificationQuestion[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const out: ClarificationQuestion[] = [];
  for (const item of raw) {
    const q = item as Partial<ClarificationQuestion>;
    if (!q?.question || !q?.header || !Array.isArray(q.options) || q.options.length < 2) continue;
    let sawRecommended = false;
    const options = q.options.slice(0, 4).map((opt) => {
      let label = String(opt?.label ?? '').trim();
      const desc = String(opt?.description ?? '').trim();
      if (/\(Recommended\)/i.test(label)) {
        if (sawRecommended) {
          label = label.replace(/\s*\(Recommended\)/gi, '').trim();
        } else {
          sawRecommended = true;
        }
      }
      return { label, description: desc };
    });
    out.push({
      question: String(q.question).trim(),
      header: String(q.header).trim().slice(0, 30),
      options,
      multiple: Boolean(q.multiple),
    });
  }
  return out.length > 0 ? out : undefined;
}

/**
 * Server-side sanitizer for LLM-returned ModifyPlans.
 * Drops unknown ops/enums, clamps numerics, caps ops count, validates references,
 * and recomputes derived flags (`requiresTts`, `requiresResync`, `requiresRender`).
 */
export function sanitizeModifyPlan(
  raw: unknown,
  project: StudioProject,
  turnId = `turn-${(project.revisions?.length ?? 0) + 1}`
): ModifyPlan {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Partial<ModifyPlan>;
  const strategy: ModifyStrategy = isOneOf(VALID_MODIFY_STRATEGIES, input.strategy)
    ? input.strategy
    : 'patch';

  const sanitizedOps: ModifyOp[] = [];
  const rawOps = Array.isArray(input.ops) ? input.ops.slice(0, MODIFY_CLAMPS.maxOpsPerPlan) : [];

  let requiresTts = false;
  let requiresResync = false;
  let requiresRender = false;

  for (const item of rawOps) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const opName = o.op;

    if (opName === 'mastering_set' && o.value && typeof o.value === 'object') {
      const src = o.value as Record<string, unknown>;
      const value: Partial<MasteringSettings> = {};
      for (const field of MASTERING_NUMERIC_FIELDS) {
        if (typeof src[field] === 'number' && Number.isFinite(src[field] as number)) {
          value[field] = clampMasteringField(field, src[field] as number);
        }
      }
      if (isOneOf(VALID_ACOUSTIC_SPACES, src.space)) value.space = src.space as AcousticSpaceId;
      if (isOneOf(VALID_AMBIENT_BEDS, src.bed)) value.bed = src.bed as AmbientBedId;
      if (Object.keys(value).length > 0) {
        sanitizedOps.push({ op: 'mastering_set', value });
        requiresRender = true;
      }
    } else if (opName === 'mastering_adjust' && o.deltas && typeof o.deltas === 'object') {
      const src = o.deltas as Record<string, unknown>;
      const deltas: Partial<Record<MasteringNumericField, number>> = {};
      for (const field of MASTERING_NUMERIC_FIELDS) {
        if (typeof src[field] === 'number' && Number.isFinite(src[field] as number)) {
          deltas[field] = clampNumber(src[field] as number, -10, 10, 2);
        }
      }
      if (Object.keys(deltas).length > 0) {
        sanitizedOps.push({ op: 'mastering_adjust', deltas });
        requiresRender = true;
      }
    } else if (opName === 'bpm_set' && typeof o.value === 'number' && Number.isFinite(o.value)) {
      sanitizedOps.push({
        op: 'bpm_set',
        value: Math.round(clampNumber(o.value, MODIFY_CLAMPS.bpm.min, MODIFY_CLAMPS.bpm.max, 0)),
      });
      requiresRender = true;
    } else if (opName === 'bpm_adjust' && typeof o.delta === 'number' && Number.isFinite(o.delta)) {
      sanitizedOps.push({ op: 'bpm_adjust', delta: Math.round(clampNumber(o.delta, -48, 48, 0)) });
      requiresRender = true;
    } else if (opName === 'aspect_set' && isOneOf(VALID_ASPECT_RATIOS, o.value)) {
      sanitizedOps.push({ op: 'aspect_set', value: o.value });
      requiresRender = true;
    } else if (opName === 'voice_set' && isOneOf(VALID_VOICE_NAMES, o.voiceName)) {
      sanitizedOps.push({
        op: 'voice_set',
        voiceName: o.voiceName as GeminiVoiceName,
        ...(isOneOf(VALID_TTS_ENGINE_MODELS, o.ttsModel) ? { ttsModel: o.ttsModel as TtsEngineModel } : {}),
      });
      requiresTts = true;
      requiresRender = true;
    } else if (opName === 'style_set' && isOneOf(VALID_MOTION_STYLES, o.motionStyle)) {
      sanitizedOps.push({ op: 'style_set', motionStyle: o.motionStyle as MotionStylePreset });
      requiresResync = true;
      requiresRender = true;
    } else if (opName === 'program_meta_set') {
      const op: ModifyOp = {
        op: 'program_meta_set',
        ...(typeof o.title === 'string' && o.title.trim() ? { title: o.title.trim() } : {}),
        ...(typeof o.subtitle === 'string' && o.subtitle.trim() ? { subtitle: o.subtitle.trim() } : {}),
      };
      if (op.title || op.subtitle) {
        sanitizedOps.push(op);
        requiresRender = true;
      }
    } else if (opName === 'act_set' && o.patch && typeof o.patch === 'object') {
      const target = resolveActIndex(
        project.mvnProgram.acts,
        typeof o.actId === 'string' ? o.actId : undefined,
        typeof o.actIndex === 'number' ? o.actIndex : undefined
      );
      if (target.index < 0) continue;
      const src = o.patch as Record<string, unknown>;
      const patch: Extract<ModifyOp, { op: 'act_set' }>['patch'] = {};
      if (typeof src.title === 'string' && src.title.trim()) patch.title = src.title.trim();
      if (typeof src.subtitle === 'string') patch.subtitle = src.subtitle;
      if (isOneOf(VALID_ACT_ROLES, src.role)) patch.role = src.role as MvnSceneAct['role'];
      if (isOneOf(VALID_TRANSITION_TYPES, src.transitionIn)) patch.transitionIn = src.transitionIn as TransitionType;
      if (typeof src.start === 'number' && Number.isFinite(src.start) && src.start >= 0) patch.start = src.start;
      if (typeof src.end === 'number' && Number.isFinite(src.end) && src.end > 0) patch.end = src.end;
      if (Object.keys(patch).length > 0) {
        sanitizedOps.push({
          op: 'act_set',
          actId: typeof o.actId === 'string' ? o.actId : project.mvnProgram.acts[target.index].id,
          actIndex: target.index,
          patch,
        });
        requiresRender = true;
      }
    } else if (opName === 'closing_extend' && typeof o.seconds === 'number' && Number.isFinite(o.seconds)) {
      sanitizedOps.push({
        op: 'closing_extend',
        seconds: clampNumber(o.seconds, MODIFY_CLAMPS.closingExtendSec.min, MODIFY_CLAMPS.closingExtendSec.max, 2),
      });
      requiresRender = true;
    } else if (opName === 'movement_set' && o.patch && typeof o.patch === 'object') {
      const target = resolveMovementIndex(
        project.script.movements,
        typeof o.movementId === 'string' ? o.movementId : undefined,
        typeof o.movementIndex === 'number' ? o.movementIndex : undefined
      );
      if (target.index < 0) continue;
      const src = o.patch as Record<string, unknown>;
      const patch: Extract<ModifyOp, { op: 'movement_set' }>['patch'] = {};
      if (typeof src.label === 'string' && src.label.trim()) patch.label = src.label.trim();
      if (typeof src.spokenText === 'string' && src.spokenText.trim()) {
        patch.spokenText = src.spokenText.trim();
        requiresTts = true;
      }
      if (typeof src.displayText === 'string') patch.displayText = stripVocalTags(src.displayText);
      if (typeof src.voiceStyle === 'string') {
        patch.voiceStyle = src.voiceStyle;
        requiresTts = true;
      }
      if (typeof src.emotionalIntensity === 'number' && Number.isFinite(src.emotionalIntensity)) {
        patch.emotionalIntensity = clampNumber(
          src.emotionalIntensity,
          MODIFY_CLAMPS.emotionalIntensity.min,
          MODIFY_CLAMPS.emotionalIntensity.max,
          2
        );
      }
      if (isOneOf(VALID_MOVEMENT_PACES, src.pace)) {
        patch.pace = src.pace as ProsodicMovement['pace'];
        requiresTts = true;
      }
      if (typeof src.intentionalPauseMs === 'number' && Number.isFinite(src.intentionalPauseMs)) {
        patch.intentionalPauseMs = Math.round(
          clampNumber(
            src.intentionalPauseMs,
            MODIFY_CLAMPS.intentionalPauseMs.min,
            MODIFY_CLAMPS.intentionalPauseMs.max,
            0
          )
        );
        requiresTts = true;
      }
      if (isOneOf(VALID_PAUSE_INTENTS, src.pauseIntent)) {
        patch.pauseIntent = src.pauseIntent as PauseIntent;
      }
      if (typeof src.craftNote === 'string') patch.craftNote = src.craftNote;
      if (typeof src.crossfadeMs === 'number' && Number.isFinite(src.crossfadeMs)) {
        patch.crossfadeMs = Math.round(
          clampNumber(src.crossfadeMs, MODIFY_CLAMPS.crossfadeMs.min, MODIFY_CLAMPS.crossfadeMs.max, 0)
        );
        requiresTts = true;
      }
      if (Object.keys(patch).length > 0) {
        sanitizedOps.push({
          op: 'movement_set',
          movementId: typeof o.movementId === 'string' ? o.movementId : project.script.movements[target.index].id,
          movementIndex: target.index,
          patch,
        });
        requiresResync = true;
        requiresRender = true;
      }
    } else if (opName === 'movements_replace' && Array.isArray(o.movements) && o.movements.length > 0) {
      const normalized = o.movements
        .map((m, idx) => normalizeMovementInput(m as Partial<ProsodicMovement>, idx))
        .filter((m) => m.spokenText.length > 0);
      if (normalized.length > 0) {
        sanitizedOps.push({ op: 'movements_replace', movements: normalized });
        requiresResync = true;
        requiresTts = true;
        requiresRender = true;
      }
    } else if (opName === 'script_meta_set') {
      const op: ModifyOp = {
        op: 'script_meta_set',
        ...(typeof o.title === 'string' && o.title.trim() ? { title: o.title.trim() } : {}),
        ...(typeof o.subtitle === 'string' && o.subtitle.trim() ? { subtitle: o.subtitle.trim() } : {}),
      };
      if (op.title || op.subtitle) {
        sanitizedOps.push(op);
      }
    } else if (opName === 'decision_set' && o.value && typeof o.value === 'object') {
      const src = o.value as Record<string, unknown>;
      const value: Extract<ModifyOp, { op: 'decision_set' }>['value'] = {};
      if (isOneOf(VALID_METHODS, src.method)) value.method = src.method;
      if (isOneOf(VALID_PURPOSES, src.purpose)) value.purpose = src.purpose;
      if (isOneOf(VALID_DURATIONS, src.durationTarget)) value.durationTarget = src.durationTarget;
      if (isOneOf(VALID_VIDEO_ARCHETYPES, src.videoArchetype)) {
        value.videoArchetype = src.videoArchetype;
        requiresResync = true;
      }
      if (isOneOf(VALID_MOTION_STYLES, src.motionStyle)) {
        value.motionStyle = src.motionStyle;
        requiresResync = true;
      }
      if (isOneOf(VALID_ASPECT_RATIOS, src.aspect)) value.aspect = src.aspect;
      if (isOneOf(VALID_VOICE_NAMES, src.voiceName)) {
        value.voiceName = src.voiceName;
        requiresTts = true;
      }
      if (typeof src.bpm === 'number' && Number.isFinite(src.bpm)) {
        value.bpm = Math.round(clampNumber(src.bpm, MODIFY_CLAMPS.bpm.min, MODIFY_CLAMPS.bpm.max, 0));
      }
      if (Object.keys(value).length > 0) {
        sanitizedOps.push({ op: 'decision_set', value });
        requiresRender = true;
      }
    } else if (opName === 'feedback_resolve' && typeof o.feedbackId === 'string' && o.feedbackId.trim()) {
      sanitizedOps.push({
        op: 'feedback_resolve',
        feedbackId: o.feedbackId.trim(),
        status: o.status === 'open' ? 'open' : 'resolved',
      });
    }
  }

  const affectedStages = Array.isArray(input.affectedStages)
    ? Array.from(
        new Set(
          input.affectedStages
            .map((s) => Math.round(Number(s)))
            .filter((s) => Number.isInteger(s) && s >= 1 && s <= 11)
        )
      ).sort((a, b) => a - b)
    : [];

  const restageFromStage =
    strategy === 'restage' &&
    typeof input.restageFromStage === 'number' &&
    input.restageFromStage >= 1 &&
    input.restageFromStage <= 11
      ? Math.round(input.restageFromStage)
      : undefined;

  return {
    id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    turnId,
    strategy,
    summary: String(input.summary || 'Proposed modification plan').trim(),
    rationale: String(input.rationale || '').trim(),
    affectedStages: affectedStages.length > 0 ? affectedStages : [11],
    requiresTts,
    requiresResync,
    requiresRender,
    ...(restageFromStage !== undefined ? { restageFromStage } : {}),
    ops: sanitizedOps,
    questions: sanitizeQuestions(input.questions),
    createdAt: new Date().toISOString(),
  };
}
