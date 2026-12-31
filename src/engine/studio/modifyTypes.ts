import type { MvnSceneAct, MvnSourceProgram, TransitionType } from '../mvn/schema';
import type {
  AcousticSpaceId,
  AmbientBedId,
  GeminiVoiceName,
  MasteringSettings,
  PauseIntent,
  ProsodicMovement,
  TtsEngineModel,
  VoiceScriptPlan,
} from '../voice/types';
import type {
  FeedbackNote,
  MotionStylePreset,
  PlanBeat,
  ProductionDecision,
  VideoReviewFinding,
} from './types';

export type ModifyStrategy = 'patch' | 'rewrite' | 'restage';

export interface ClarificationQuestionOption {
  label: string;
  description: string;
}

export interface ClarificationQuestion {
  question: string;
  header: string;
  options: ClarificationQuestionOption[];
  multiple: boolean;
}

export interface QuestionAnswerItem {
  questionIndex: number;
  selectedLabels: string[];
  freeText?: string;
}

export interface QuestionRequest {
  questionRequestId: string;
  sessionId: string;
  context?: string;
  questions: ClarificationQuestion[];
  status: 'pending' | 'answered';
  answers?: QuestionAnswerItem[];
  createdAt: string;
  answeredAt?: string;
}

export type MasteringNumericField =
  | 'warmthDb'
  | 'presenceDb'
  | 'airDb'
  | 'deEsserAmount'
  | 'compressionAmount'
  | 'roomMix'
  | 'bedLevel'
  | 'bedDucking'
  | 'outputTrimDb';

export type ModifyOp =
  | { op: 'mastering_set'; value: Partial<MasteringSettings> }
  | { op: 'mastering_adjust'; deltas: Partial<Record<MasteringNumericField, number>> }
  | { op: 'bpm_set'; value: number }
  | { op: 'bpm_adjust'; delta: number }
  | { op: 'aspect_set'; value: '16:9' | '9:16' | '1:1' }
  | { op: 'voice_set'; voiceName: GeminiVoiceName; ttsModel?: TtsEngineModel }
  | { op: 'style_set'; motionStyle?: MotionStylePreset }
  | { op: 'program_meta_set'; title?: string; subtitle?: string }
  | {
      op: 'act_set';
      actIndex?: number;
      actId?: string;
      patch: {
        title?: string;
        subtitle?: string;
        role?: MvnSceneAct['role'];
        transitionIn?: TransitionType;
        start?: number;
        end?: number;
      };
    }
  | { op: 'closing_extend'; seconds: number }
  | {
      op: 'movement_set';
      movementIndex?: number;
      movementId?: string;
      patch: {
        spokenText?: string;
        displayText?: string;
        voiceStyle?: string;
        emotionalIntensity?: number;
        pace?: ProsodicMovement['pace'];
        intentionalPauseMs?: number;
        pauseIntent?: PauseIntent;
        craftNote?: string;
        crossfadeMs?: number;
        label?: string;
      };
    }
  | { op: 'movements_replace'; movements: ProsodicMovement[] }
  | {
      op: 'script_meta_set';
      title?: string;
      subtitle?: string;
      creativeDirection?: Partial<VoiceScriptPlan['creativeDirection']>;
    }
  | {
      op: 'decision_set';
      value: Partial<
        Pick<
          ProductionDecision,
          'method' | 'purpose' | 'durationTarget' | 'motionStyle' | 'aspect' | 'voiceName' | 'bpm' | 'videoArchetype'
        >
      >;
    }
  | { op: 'feedback_resolve'; feedbackId: string; status: 'open' | 'resolved' };

export interface ModifyPlan {
  id: string;
  turnId: string;
  strategy: ModifyStrategy;
  summary: string;
  rationale: string;
  affectedStages: number[];
  requiresTts: boolean;
  requiresResync: boolean;
  requiresRender: boolean;
  restageFromStage?: number;
  ops: ModifyOp[];
  questions?: ClarificationQuestion[];
  createdAt: string;
}

export interface SkippedModifyOp {
  op: ModifyOp;
  reason: string;
}

export interface ProjectCreativeSnapshot {
  decision: ProductionDecision;
  script: VoiceScriptPlan;
  mvnProgram: MvnSourceProgram;
  planBeats: PlanBeat[];
  reviewFindings: VideoReviewFinding[];
  feedback: FeedbackNote[];
}

export interface RevisionRecord {
  id: string;
  turn: number;
  feedback: string;
  feedbackId?: string;
  strategy: ModifyStrategy;
  summary: string;
  planId: string;
  appliedOps: ModifyOp[];
  skippedOps: SkippedModifyOp[];
  checksumBefore: string;
  checksumAfter: string;
  requiresTts: boolean;
  requiresResync: boolean;
  createdAt: string;
  snapshot: ProjectCreativeSnapshot;
}

export interface ModifyContext {
  projectId: string;
  title: string;
  brandName: string;
  corePromise: string;
  feedback: string;
  feedbackId?: string;
  timestampSec?: number;
  selectedVariantId?: string;
  decision: {
    method: ProductionDecision['method'];
    purpose: ProductionDecision['purpose'];
    durationTarget: ProductionDecision['durationTarget'];
    videoArchetype?: ProductionDecision['videoArchetype'];
    voiceName: GeminiVoiceName;
    ttsModel: TtsEngineModel;
    motionStyle: MotionStylePreset;
    bpm: number;
    aspect: ProductionDecision['aspect'];
    mastering: MasteringSettings;
  };
  script: {
    id: string;
    title: string;
    subtitle: string;
    movements: Array<{
      id: string;
      index: number;
      label: string;
      spokenText: string;
      displayText: string;
      pace: ProsodicMovement['pace'];
      pauseIntent: PauseIntent;
      intentionalPauseMs: number;
      emotionalIntensity: number;
      crossfadeMs: number;
    }>;
  };
  acts: Array<{
    index: number;
    id: string;
    title: string;
    subtitle?: string;
    role: MvnSceneAct['role'];
    transitionIn: TransitionType;
    start: number;
    end: number;
  }>;
  reviewFindings: Array<{
    id: string;
    timestampSec: number;
    category: VideoReviewFinding['category'];
    severity: VideoReviewFinding['severity'];
    observation: string;
    upgradeAction: string;
    applied?: boolean;
  }>;
  recentRevisions: Array<{
    id: string;
    turn: number;
    strategy: ModifyStrategy;
    summary: string;
    feedback: string;
    appliedOpCount: number;
    skippedOpCount: number;
    createdAt: string;
  }>;
}

export const VALID_MODIFY_STRATEGIES: readonly ModifyStrategy[] = ['patch', 'rewrite', 'restage'];
export const VALID_ACOUSTIC_SPACES: readonly AcousticSpaceId[] = [
  'dry_booth',
  'intimate_studio',
  'warm_hall',
  'documentary_stage',
];
export const VALID_AMBIENT_BEDS: readonly AmbientBedId[] = [
  'pure_voice',
  'studio_room_tone',
  'cinema_pad',
  'warm_vinyl',
];
export const VALID_TRANSITION_TYPES: readonly TransitionType[] = [
  'cut',
  'emerald_wipe',
  'iris_zoom_out',
  'camera_pull',
  'hard_obsidian',
  'sunrise_bloom',
  'iris_cream_clear',
  'cross_morph',
];
export const VALID_ACT_ROLES: readonly MvnSceneAct['role'][] = [
  'hook',
  'tension',
  'build',
  'proof',
  'turn',
  'climax',
  'resolve',
];
export const VALID_VOICE_NAMES: readonly GeminiVoiceName[] = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];
export const VALID_TTS_ENGINE_MODELS: readonly TtsEngineModel[] = [
  'gemini-3.8-flash-tts',
  'gemini-3.8-flash-lite-tts',
];
export const VALID_MOTION_STYLES: readonly MotionStylePreset[] = [
  'optimistic_daylight',
  'kinetic_editorial',
  'atmospheric_story',
  'clean_geometric',
];
export const VALID_ASPECT_RATIOS: readonly ('16:9' | '9:16' | '1:1')[] = ['16:9', '9:16', '1:1'];
export const VALID_MOVEMENT_PACES: readonly ProsodicMovement['pace'][] = [
  'measured',
  'conversational',
  'flowing',
  'brisk',
];
export const VALID_PAUSE_INTENTS: readonly PauseIntent[] = [
  'breath_catch',
  'thought_settle',
  'dramatic_turn',
  'scene_drift',
  'cadence_close',
];
