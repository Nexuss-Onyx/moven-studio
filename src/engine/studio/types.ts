import type {
  AcousticSpaceId,
  AmbientBedId,
  ContinuityAudit,
  DurationTarget,
  GeminiVoiceName,
  MasteringSettings,
  RhetoricalMethod,
  ScriptPurpose,
  SynthesizedAudioAsset,
  TtsEngineModel,
  VoiceScriptPlan,
} from '../voice/types';
import type {
  FpsPreset,
  MvnSourceProgram,
  ResolutionId,
  VideoType,
} from '../mvn/schema';
import type { MovenAssetBundle } from '../../services/assetsApi';

export type PipelineStageId =
  | 'analyze'
  | 'decide'
  | 'plan'
  | 'script'
  | 'clips'
  | 'voice'
  | 'integrate'
  | 'review'
  | 'prepare'
  | 'present';

export interface PipelineStageMeta {
  id: PipelineStageId;
  index: number;
  label: string;
  shortLabel: string;
  summary: string;
}

export const PIPELINE_STAGES: PipelineStageMeta[] = [
  { id: 'analyze', index: 1, label: 'Analyze Request', shortLabel: 'Analyze', summary: 'Dissect product hook, audience, tone, and hidden needs.' },
  { id: 'decide', index: 2, label: 'Decide Methods & Config', shortLabel: 'Decide', summary: 'Pick scripting type, delivery purpose, voice, warmth, and visual palette.' },
  { id: 'plan', index: 3, label: 'End-to-End Plan', shortLabel: 'Plan', summary: 'Beat-by-beat production blueprint linking acts, BPM, and pauses.' },
  { id: 'script', index: 4, label: 'Continuous Script', shortLabel: 'Script', summary: 'Edit movements, breath cues, vocal direction, and pause intent.' },
  { id: 'clips', index: 5, label: 'Clips & Motion', shortLabel: 'Clips', summary: 'Inspect, customize, and edit every deterministic motion act.' },
  { id: 'voice', index: 6, label: 'Voice & Mastering', shortLabel: 'Voice', summary: 'Synthesize Gemini voiceover and dial in broadcast DSP warmth.' },
  { id: 'integrate', index: 7, label: 'Integrate & Sync', shortLabel: 'Sync', summary: 'Align visual cuts, transitions, score, and voice movements.' },
  { id: 'review', index: 8, label: 'Review & Ingestion', shortLabel: 'Review', summary: 'Audit film quality and analyze video directly for upgrades.' },
  { id: 'prepare', index: 9, label: 'Production Prep', shortLabel: 'Prepare', summary: 'Lock final stage and export Video, .mvn, WAV, and MIDI.' },
  { id: 'present', index: 10, label: 'Present & Feedback', shortLabel: 'Present', summary: 'Theater playback with timestamped feedback notes.' },
];

export type MotionStylePreset =
  | 'optimistic_daylight'
  | 'kinetic_editorial'
  | 'atmospheric_story'
  | 'clean_geometric';

export interface RequestBrief {
  idea: string;
  brandName: string;
  collaboratorName: string;
  tagline: string;
  keyDetails: string;
  targetAudience: string;
  referenceVideoUrl: string;
  referenceNotes: string;
}

export interface RequestAnalysis {
  corePromise: string;
  emotionalArc: string;
  audienceInsight: string;
  visualMetaphor: string;
  hiddenRequirements: string[];
  pacingRationale: string;
  toneKeywords: string[];
  recommendedVideoType: VideoType;
}

export interface ProductionDecision {
  method: RhetoricalMethod;
  purpose: ScriptPurpose;
  durationTarget: DurationTarget;
  voiceName: GeminiVoiceName;
  ttsModel: TtsEngineModel;
  motionStyle: MotionStylePreset;
  bpm: number;
  aspect: '16:9' | '9:16' | '1:1';
  resolution: ResolutionId;
  fps: FpsPreset;
  warmthRationale: string;
  mastering: MasteringSettings;
  rationale: {
    methodReason: string;
    purposeReason: string;
    voiceReason: string;
    visualReason: string;
  };
}

export interface PlanBeat {
  id: string;
  actIndex: number;
  role: 'hook' | 'tension' | 'build' | 'proof' | 'turn' | 'climax' | 'resolve';
  title: string;
  targetStartSec: number;
  targetEndSec: number;
  visualAction: string;
  voiceBeat: string;
  transitionIn: string;
  soundMotif: string;
}

export interface VideoReviewFinding {
  id: string;
  timestampSec: number;
  category: 'pacing' | 'typography' | 'warmth' | 'transition' | 'story' | 'sound';
  severity: 'high' | 'medium' | 'low';
  observation: string;
  upgradeAction: string;
  applied?: boolean;
  /** Optional deterministic patch applied when user clicks "Apply Upgrade" */
  patch?: {
    warmthDbDelta?: number;
    presenceDbDelta?: number;
    airDbDelta?: number;
    bpmDelta?: number;
    space?: AcousticSpaceId;
    bed?: AmbientBedId;
    actTitle?: string;
    actSubtitle?: string;
    actIndex?: number;
    transitionIn?: MvnSourceProgram['acts'][number]['transitionIn'];
    extendClosingSec?: number;
  };
}

export interface FeedbackNote {
  id: string;
  author: string;
  timestampSec: number;
  comment: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface StudioProject {
  id: string;
  updatedAt: string;
  activeStage: PipelineStageId;
  completedStages: PipelineStageId[];
  brief: RequestBrief;
  analysis: RequestAnalysis;
  decision: ProductionDecision;
  planBeats: PlanBeat[];
  script: VoiceScriptPlan;
  mvnProgram: MvnSourceProgram;
  audioAsset: SynthesizedAudioAsset | null;
  reviewFindings: VideoReviewFinding[];
  reviewSummary: string;
  feedback: FeedbackNote[];
  continuityAudit?: ContinuityAudit;
  /** Live Moven Assets shot-kit bundle wired from /api/v1/bundle + moven-assets.wasmer.app */
  assetBundle?: MovenAssetBundle | null;
}

export const REFERENCE_VIDEO_URL =
  '/assets/aistudio/FINAL_-_Nuzz__It_takes_two__Chris__Sprout__360p_5f668bdd.mp4';
