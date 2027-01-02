/**
 * Stage 3 End-to-End Director Pipeline — Domain Types
 *
 * Defines the server-owned run ledger persisted under `data/runs/<runId>/`.
 * All runtime extent is content-driven (zero duration/word-count targets).
 */

import type { QualityTier, ResolutionId } from '../../src/engine/mvn/schema.ts';
import type { MvAspectRatio } from '../../src/engine/mv/schema.ts';
import type { ModifyPlan, RevisionRecord } from '../../src/engine/studio/modifyTypes.ts';
import type { StudioProject } from '../../src/engine/studio/types.ts';

export type PipelineRunStatus =
  | 'idle'
  | 'running'
  | 'waiting_approval'
  | 'blocked'
  | 'done'
  | 'failed';

export type StageStatus =
  | 'pending'
  | 'running'
  | 'waiting_approval'
  | 'approved'
  | 'blocked'
  | 'failed'
  | 'done';

export type StageNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export interface StageSpec {
  n: StageNumber;
  name: string;
  label: string;
  instructionFile: string;
  reportName: string;
  requiresApproval: boolean;
}

export const PIPELINE_STAGES: readonly StageSpec[] = [
  {
    n: 1,
    name: 'Analyze',
    label: 'Understand request',
    instructionFile: '01-Analyze-Request.md',
    reportName: 'STAGE-1-ANALYSIS.md',
    requiresApproval: true,
  },
  {
    n: 2,
    name: 'Decide',
    label: 'Choose direction',
    instructionFile: '02-Decide-Methods-and-Config.md',
    reportName: 'STAGE-2-DECISION.md',
    requiresApproval: true,
  },
  {
    n: 3,
    name: 'Research',
    label: 'Check facts',
    instructionFile: '03-Research-and-Information-Gathering.md',
    reportName: 'STAGE-3-RESEARCH.md',
    requiresApproval: true,
  },
  {
    n: 4,
    name: 'Plan',
    label: 'Plan film',
    instructionFile: '04-End-to-End-Plan.md',
    reportName: 'STAGE-4-PLAN.md',
    requiresApproval: true,
  },
  {
    n: 5,
    name: 'Script',
    label: 'Write voice & scenes',
    instructionFile: '05-Continuous-Script.md',
    reportName: 'STAGE-5-SCRIPT.md',
    requiresApproval: true,
  },
  {
    n: 6,
    name: 'Voice',
    label: 'Master narration',
    instructionFile: '06-Voice-and-Mastering.md',
    reportName: 'STAGE-6-VOICE.md',
    requiresApproval: true,
  },
  {
    n: 7,
    name: 'Motion',
    label: 'Build motion',
    instructionFile: '07-Clips-and-Motion.md',
    reportName: 'STAGE-7-MOTION.md',
    requiresApproval: true,
  },
  {
    n: 8,
    name: 'Integrate',
    label: 'Lock voice & picture',
    instructionFile: '08-Integrate-and-Sync.md',
    reportName: 'STAGE-8-INTEGRATION.md',
    requiresApproval: true,
  },
  {
    n: 9,
    name: 'Review',
    label: 'Review & audit',
    instructionFile: '09-Review-and-Ingestion.md',
    reportName: 'STAGE-9-REVIEW.md',
    requiresApproval: true,
  },
  {
    n: 10,
    name: 'Export',
    label: 'Prepare delivery',
    instructionFile: '10-Production-Prep.md',
    reportName: 'STAGE-10-PRODUCTION.md',
    requiresApproval: false,
  },
  {
    n: 11,
    name: 'Present',
    label: 'Present & feedback',
    instructionFile: '11-Present-and-Feedback.md',
    reportName: 'STAGE-11-PRESENTATION.md',
    requiresApproval: false,
  },
] as const;

export interface PipelineAttachment {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'image' | 'video' | 'audio' | 'document' | 'data' | 'other';
  /** Plain extracted text excerpt if readable (used by Stage 1 & 3) */
  textExcerpt?: string;
  /** Optional relative path inside data/runs/<runId>/attachments/ */
  storedPath?: string;
  unreadableReason?: string;
}

export interface PipelineBlocker {
  id: string;
  stage: StageNumber;
  code:
    | 'empty_brief'
    | 'unreadable_attachment'
    | 'missing_required_asset'
    | 'contradiction'
    | 'rewrite_confirmation'
    | 'stage_error'
    | 'export_error';
  reason: string;
  needed: string;
  createdAt: string;
  resolvedAt?: string;
  questionRequestId?: string;
}

export interface PipelineStageState {
  n: StageNumber;
  name: string;
  label: string;
  status: StageStatus;
  reportName: string;
  reportPath?: string;
  summary: string;
  approvedBy?: string;
  approvedAt?: string;
  error?: string;
  updatedAt: string;
}

export interface ExportBaselineProfile {
  resolution: ResolutionId;
  fps: number;
  quality: QualityTier;
  aspect: MvAspectRatio;
  format: 'mp4' | 'webm';
}

export const DEFAULT_EXPORT_BASELINE: ExportBaselineProfile = {
  resolution: '480p',
  fps: 30,
  quality: 'normal',
  aspect: '16:9',
  format: 'mp4',
};

export type VariantStatus = 'draft' | 'compiled' | 'audited' | 'exported' | 'blocked' | 'failed';

export interface VariantExecutionProfile {
  visualStyle: 'optimistic_daylight' | 'kinetic_editorial' | 'atmospheric_story' | 'clean_geometric';
  method: 'narrative' | 'descriptive' | 'expository' | 'persuasive';
  purpose: 'product_ad' | 'lesson_lecture' | 'documentary' | 'informative_formality';
  voiceName: 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr' | 'Puck';
  pacingNote: string;
  cameraLanguage: string;
  makingSummary: string;
  seed: number;
  bpm: number;
}

export interface PipelineVariant {
  id: string;
  index: number;
  label: string;
  status: VariantStatus;
  execution: VariantExecutionProfile;
  mvsPath?: string;
  mv2Path?: string;
  mvnPath?: string;
  mvnChecksum?: string;
  audioWavPath?: string;
  creditsPath?: string;
  creditsJsonPath?: string;
  durationSec?: number;
  auditPassed?: boolean;
  auditScore?: number;
  auditGateCount?: number;
  resolvedAssetCount?: number;
  missingRequiredAssets?: string[];
  exportJobId?: string;
  exportStatus?: 'queued' | 'bundling' | 'rendering' | 'completed' | 'failed' | 'baseline_ready';
  exportProfile: ExportBaselineProfile;
  exportFilePath?: string;
  exportFileName?: string;
  /** Archived snapshots from earlier revisions so previous artifacts are never lost */
  previousRevisions?: Array<{
    revision: number;
    mvnPath?: string;
    mvnChecksum?: string;
    audioWavPath?: string;
    exportProfile: ExportBaselineProfile;
    archivedAt: string;
  }>;
  error?: string;
}

export interface PipelineRevisionEntry {
  revision: number;
  id: string;
  kind: 'initial' | 'feedback_patch' | 'feedback_restage' | 'feedback_rewrite' | 'rerender';
  feedback?: string;
  variantId?: string;
  summary: string;
  affectedStages: StageNumber[];
  plan?: ModifyPlan;
  revisionRecord?: RevisionRecord;
  snapshotPaths: Record<string, string>;
  createdAt: string;
}

export interface FeedbackSubmissionRecord {
  id: string;
  text: string;
  variantId?: string;
  timestampSec?: number;
  status: 'planned' | 'applied' | 'awaiting_confirmation' | 'rerendered' | 'rejected';
  kind?: 'patch' | 'restage' | 'rewrite' | 'rerender';
  plan?: ModifyPlan;
  summary: string;
  createdAt: string;
  updatedAt: string;
}

export interface PipelineRun {
  runId: string;
  sessionId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  status: PipelineRunStatus;
  brief: string;
  attachments: PipelineAttachment[];
  /** Default 2; clamped 1..4 only when explicitly requested in the brief */
  requestedVariantCount: number;
  variantCountSource: 'default' | 'explicit';
  currentStage: StageNumber;
  stages: PipelineStageState[];
  variants: PipelineVariant[];
  activeRevision: number;
  revisions: PipelineRevisionEntry[];
  feedbackHistory: FeedbackSubmissionRecord[];
  blocker: PipelineBlocker | null;
  exportBaseline: ExportBaselineProfile;
  /** Authoritative internal project state used by plan_modification / apply_modification */
  studioProject?: StudioProject;
  /** Whether the run executed with Gemini model calls or deterministic offline synthesis */
  executionMode: 'gemini' | 'deterministic';
  /** Auto-approve stage gates so a single composer send runs 1->11 seamlessly */
  autoApproveGates: boolean;
  /** Shared invariants across all variants (same message, verified facts, ending meaning) */
  sharedInvariants?: {
    coreMessage: string;
    endingMeaning: string;
    verifiedFacts: string[];
  };
  pendingModification?: {
    feedbackId: string;
    variantId?: string;
    plan: ModifyPlan;
    blockerId: string;
  };
}

export interface PipelineRunSummary {
  runId: string;
  title: string;
  brief: string;
  status: PipelineRunStatus;
  currentStage: StageNumber;
  completedStages: number;
  requestedVariantCount: number;
  variantCount: number;
  activeRevision: number;
  hasBlocker: boolean;
  blockerReason?: string;
  executionMode: 'gemini' | 'deterministic';
  createdAt: string;
  updatedAt: string;
}

export interface CreateRunInput {
  runId?: string;
  brief: string;
  attachments?: Array<Omit<PipelineAttachment, 'id' | 'kind'> & { id?: string; kind?: PipelineAttachment['kind'] }>;
  explicitVariantCount?: number;
  autoApproveGates?: boolean;
  executionMode?: 'gemini' | 'deterministic';
}
