/**
 * Stage 3 Pipeline Stage Machine
 *
 * Enforces legal transitions across the 11-stage autonomous director lifecycle,
 * approval gates, real blockers, variant count invariants, and selective revision re-runs.
 */

import {
  DEFAULT_EXPORT_BASELINE,
  PIPELINE_STAGES,
  type CreateRunInput,
  type PipelineAttachment,
  type PipelineBlocker,
  type PipelineRun,
  type PipelineRunStatus,
  type PipelineRunSummary,
  type PipelineStageState,
  type StageNumber,
  type StageStatus,
} from './types.ts';

export const MIN_VARIANTS = 1;
export const MAX_VARIANTS = 4;
export const DEFAULT_VARIANTS = 2;

const LEGAL_STAGE_TRANSITIONS: Record<StageStatus, ReadonlySet<StageStatus>> = {
  pending: new Set<StageStatus>(['running', 'blocked', 'pending']),
  running: new Set<StageStatus>(['waiting_approval', 'done', 'approved', 'blocked', 'failed']),
  waiting_approval: new Set<StageStatus>(['approved', 'blocked', 'failed', 'running']),
  approved: new Set<StageStatus>(['running', 'done', 'pending', 'blocked']),
  blocked: new Set<StageStatus>(['pending', 'running', 'waiting_approval', 'failed']),
  failed: new Set<StageStatus>(['pending', 'running', 'blocked']),
  done: new Set<StageStatus>(['running', 'pending', 'approved', 'blocked']),
};

/** Clamp any variant count safely into [1, 4], defaulting invalid values to 2. */
export function clampVariantCount(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return DEFAULT_VARIANTS;
  return Math.max(MIN_VARIANTS, Math.min(MAX_VARIANTS, Math.round(num)));
}

/**
 * Inspect freeform brief text to detect ONLY explicit user requests for film count.
 * Never invents a count; returns `source: 'default'` with `2` when unrequested.
 */
export function extractRequestedVariantCount(brief: string): {
  count: number;
  source: 'default' | 'explicit';
} {
  const text = String(brief ?? '').toLowerCase();
  const wordToNum: Record<string, number> = {
    one: 1,
    single: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
  };

  // Match explicit requests like "make 3 versions", "give me one film", "4 variants", "only 1 version"
  const digitMatch = text.match(
    /\b(?:make|create|give me|deliver|render|only|produce|want|need|just)\s+(?:just\s+|only\s+)?(\d+)\s*(?:version|versions|variant|variants|film|films|video|videos|cut|cuts|draft|drafts|option|options)\b/,
  );
  if (digitMatch) {
    return { count: clampVariantCount(Number(digitMatch[1])), source: 'explicit' };
  }

  const standaloneDigit = text.match(
    /\b(\d+)\s*(?:different\s+)?(?:versions|variants|films|videos|cuts)\b/,
  );
  if (standaloneDigit) {
    return { count: clampVariantCount(Number(standaloneDigit[1])), source: 'explicit' };
  }

  const wordMatch = text.match(
    /\b(?:make|create|give me|deliver|render|only|produce|want|need|just)\s+(?:a\s+)?(one|single|two|three|four|five|six)\s*(?:version|versions|variant|variants|film|films|video|videos|cut|cuts|draft|drafts|option|options)\b/,
  );
  if (wordMatch && wordToNum[wordMatch[1]] !== undefined) {
    return { count: clampVariantCount(wordToNum[wordMatch[1]]), source: 'explicit' };
  }

  return { count: DEFAULT_VARIANTS, source: 'default' };
}

export function classifyAttachmentKind(mimeType: string, name: string): PipelineAttachment['kind'] {
  const mime = mimeType.toLowerCase();
  const lower = name.toLowerCase();
  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg|avif)$/.test(lower)) return 'image';
  if (mime.startsWith('video/') || /\.(mp4|mov|webm|mkv|m4v)$/.test(lower)) return 'video';
  if (mime.startsWith('audio/') || /\.(wav|mp3|m4a|ogg|flac|aac)$/.test(lower)) return 'audio';
  if (mime.includes('json') || mime.includes('csv') || /\.(json|csv|tsv|yaml|yml|xml)$/.test(lower)) return 'data';
  if (mime.startsWith('text/') || mime.includes('pdf') || /\.(txt|md|pdf|doc|docx|rtf)$/.test(lower)) return 'document';
  return 'other';
}

export function deriveRunTitle(brief: string): string {
  const cleaned = brief
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^(please\s+)?(make|create|direct|build|produce|write)\s+(me\s+)?(a|an|the|\d+|one|two|three|four)?\s*(calm|short|quiet|cinematic|brief|minimal|detailed)?\s*(film|video|documentary|essay|ad|commercial|spot|lesson|lecture|explainer|story)?\s*(about|on|for|exploring|showing|introducing)?\s*/i, '')
    .replace(/[.,;:!?]+$/, '')
    .trim();
  const words = (cleaned || brief.trim() || 'Untitled film').split(/\s+/).slice(0, 6);
  const joined = words.join(' ').replace(/[.,;:!?]+$/, '');
  return joined ? joined.charAt(0).toUpperCase() + joined.slice(1) : 'Untitled film';
}

export function createInitialStages(nowIso: string): PipelineStageState[] {
  return PIPELINE_STAGES.map((spec) => ({
    n: spec.n,
    name: spec.name,
    label: spec.label,
    status: 'pending',
    reportName: spec.reportName,
    summary: '',
    updatedAt: nowIso,
  }));
}

export function canTransitionStage(from: StageStatus, to: StageStatus): boolean {
  return LEGAL_STAGE_TRANSITIONS[from]?.has(to) ?? false;
}

export function recomputeRunStatus(run: PipelineRun): PipelineRunStatus {
  if (run.blocker && !run.blocker.resolvedAt) return 'blocked';
  if (run.stages.some((s) => s.status === 'failed')) return 'failed';
  if (run.stages.some((s) => s.status === 'waiting_approval')) return 'waiting_approval';
  if (run.stages.some((s) => s.status === 'running')) return 'running';
  if (run.stages.every((s) => s.status === 'done' || s.status === 'approved')) return 'done';
  if (run.stages.some((s) => s.status === 'done' || s.status === 'approved')) return 'running';
  return 'idle';
}

export function createRunState(input: CreateRunInput, runId: string, nowIso = new Date().toISOString()): PipelineRun {
  const brief = String(input.brief ?? '').trim();
  const inferred =
    input.explicitVariantCount !== undefined
      ? { count: clampVariantCount(input.explicitVariantCount), source: 'explicit' as const }
      : extractRequestedVariantCount(brief);

  const attachments: PipelineAttachment[] = (input.attachments ?? []).map((att, idx) => ({
    id: att.id || `att-${idx + 1}`,
    name: att.name,
    mimeType: att.mimeType || 'application/octet-stream',
    sizeBytes: Math.max(0, Math.round(att.sizeBytes || 0)),
    kind: att.kind ?? classifyAttachmentKind(att.mimeType || '', att.name || ''),
    ...(att.textExcerpt ? { textExcerpt: att.textExcerpt } : {}),
    ...(att.storedPath ? { storedPath: att.storedPath } : {}),
    ...(att.unreadableReason ? { unreadableReason: att.unreadableReason } : {}),
  }));

  const run: PipelineRun = {
    runId,
    sessionId: runId,
    title: deriveRunTitle(brief),
    createdAt: nowIso,
    updatedAt: nowIso,
    status: 'idle',
    brief,
    attachments,
    requestedVariantCount: inferred.count,
    variantCountSource: inferred.source,
    currentStage: 1,
    stages: createInitialStages(nowIso),
    variants: [],
    activeRevision: 1,
    revisions: [],
    feedbackHistory: [],
    blocker: null,
    exportBaseline: { ...DEFAULT_EXPORT_BASELINE },
    executionMode: input.executionMode ?? 'deterministic',
    autoApproveGates: input.autoApproveGates ?? true,
  };

  if (!brief) {
    return setRunBlocker(
      run,
      {
        stage: 1,
        code: 'empty_brief',
        reason: 'No message was provided for the director to work from.',
        needed: 'Write a short plain description of the film you want to make.',
      },
      nowIso,
    );
  }

  return run;
}

export function getStageState(run: PipelineRun, stageNumber: StageNumber): PipelineStageState {
  const stage = run.stages.find((s) => s.n === stageNumber);
  if (!stage) {
    throw new Error(`Stage ${stageNumber} does not exist in run "${run.runId}".`);
  }
  return stage;
}

/**
 * Enforce prerequisite approval gates before running stage `n`:
 * every prior stage whose spec requires approval must be `approved` (or `done`).
 */
export function assertStageCanStart(run: PipelineRun, stageNumber: StageNumber): void {
  if (run.blocker && !run.blocker.resolvedAt && run.blocker.stage < stageNumber) {
    throw new Error(
      `Cannot start Stage ${stageNumber}: Stage ${run.blocker.stage} is blocked (${run.blocker.reason}).`,
    );
  }
  for (const spec of PIPELINE_STAGES) {
    if (spec.n >= stageNumber) break;
    const prev = getStageState(run, spec.n);
    if (spec.requiresApproval) {
      if (prev.status !== 'approved' && prev.status !== 'done') {
        throw new Error(
          `Cannot start Stage ${stageNumber}: Stage ${spec.n} (${spec.name}) must be approved first (currently "${prev.status}").`,
        );
      }
    } else if (prev.status !== 'done' && prev.status !== 'approved') {
      throw new Error(
        `Cannot start Stage ${stageNumber}: Stage ${spec.n} (${spec.name}) is not complete (currently "${prev.status}").`,
      );
    }
  }
}

export function transitionStage(
  run: PipelineRun,
  stageNumber: StageNumber,
  nextStatus: StageStatus,
  patch?: {
    summary?: string;
    reportPath?: string;
    approvedBy?: string;
    error?: string;
    enforceGate?: boolean;
  },
  nowIso = new Date().toISOString(),
): PipelineRun {
  const stage = getStageState(run, stageNumber);
  if (!canTransitionStage(stage.status, nextStatus)) {
    throw new Error(
      `Illegal stage transition on Stage ${stageNumber} (${stage.name}): "${stage.status}" -> "${nextStatus}".`,
    );
  }
  if (nextStatus === 'running' && patch?.enforceGate !== false) {
    assertStageCanStart(run, stageNumber);
  }

  const nextStages = run.stages.map((s) => {
    if (s.n !== stageNumber) return s;
    return {
      ...s,
      status: nextStatus,
      summary: patch?.summary !== undefined ? patch.summary : s.summary,
      reportPath: patch?.reportPath !== undefined ? patch.reportPath : s.reportPath,
      error: nextStatus === 'failed' ? (patch?.error ?? s.error) : undefined,
      approvedBy: nextStatus === 'approved' ? (patch?.approvedBy ?? s.approvedBy ?? 'user') : s.approvedBy,
      approvedAt: nextStatus === 'approved' ? nowIso : s.approvedAt,
      updatedAt: nowIso,
    };
  });

  const next: PipelineRun = {
    ...run,
    stages: nextStages,
    currentStage: nextStatus === 'running' || nextStatus === 'waiting_approval' || nextStatus === 'blocked'
      ? stageNumber
      : run.currentStage,
    updatedAt: nowIso,
  };
  next.status = recomputeRunStatus(next);
  return next;
}

export function approveStage(
  run: PipelineRun,
  stageNumber: StageNumber,
  approver = 'user',
  nowIso = new Date().toISOString(),
): PipelineRun {
  const stage = getStageState(run, stageNumber);
  if (stage.status === 'approved') return run;
  if (stage.status !== 'waiting_approval' && stage.status !== 'done') {
    throw new Error(
      `Stage ${stageNumber} (${stage.name}) cannot be approved while status is "${stage.status}".`,
    );
  }
  const updated = transitionStage(
    run,
    stageNumber,
    'approved',
    { approvedBy: approver, enforceGate: false },
    nowIso,
  );
  // Advance currentStage marker to next pending stage if available
  const nextPending = updated.stages.find((s) => s.n > stageNumber && s.status === 'pending');
  return {
    ...updated,
    currentStage: nextPending ? nextPending.n : stageNumber,
  };
}

export function setRunBlocker(
  run: PipelineRun,
  blockerInput: Omit<PipelineBlocker, 'id' | 'createdAt'>,
  nowIso = new Date().toISOString(),
): PipelineRun {
  const blocker: PipelineBlocker = {
    ...blockerInput,
    id: `blk-${blockerInput.stage}-${Date.now().toString(36)}`,
    createdAt: nowIso,
  };
  const nextStages = run.stages.map((s) =>
    s.n === blockerInput.stage ? { ...s, status: 'blocked' as StageStatus, updatedAt: nowIso } : s,
  );
  const next: PipelineRun = {
    ...run,
    stages: nextStages,
    blocker,
    currentStage: blockerInput.stage,
    updatedAt: nowIso,
  };
  next.status = recomputeRunStatus(next);
  return next;
}

export function clearRunBlocker(
  run: PipelineRun,
  resumeStatus: StageStatus = 'pending',
  nowIso = new Date().toISOString(),
): PipelineRun {
  if (!run.blocker) return run;
  const blockedStage = run.blocker.stage;
  const nextStages = run.stages.map((s) =>
    s.n === blockedStage && s.status === 'blocked'
      ? { ...s, status: resumeStatus, updatedAt: nowIso }
      : s,
  );
  const next: PipelineRun = {
    ...run,
    stages: nextStages,
    blocker: null,
    updatedAt: nowIso,
  };
  next.status = recomputeRunStatus(next);
  return next;
}

/**
 * Determine which pipeline stages must be re-run for a given feedback modification class.
 * Never regenerates untouched upstream stages.
 */
export function affectedStagesForChange(
  kind: 'patch' | 'restage' | 'rewrite' | 'rerender',
): StageNumber[] {
  switch (kind) {
    case 'rerender':
      return [10, 11];
    case 'patch':
      return [8, 9, 10, 11];
    case 'restage':
      return [7, 8, 9, 10, 11];
    case 'rewrite':
      return [5, 6, 7, 8, 9, 10, 11];
  }
}

export function resetStagesForRevision(
  run: PipelineRun,
  affectedStages: StageNumber[],
  nowIso = new Date().toISOString(),
): PipelineRun {
  const affectedSet = new Set<StageNumber>(affectedStages);
  const nextStages = run.stages.map((s) =>
    affectedSet.has(s.n)
      ? { ...s, status: 'pending' as StageStatus, updatedAt: nowIso, error: undefined }
      : s,
  );
  const minAffected = affectedStages.length > 0 ? Math.min(...affectedStages) : run.currentStage;
  const next: PipelineRun = {
    ...run,
    stages: nextStages,
    currentStage: minAffected as StageNumber,
    activeRevision: run.activeRevision + 1,
    updatedAt: nowIso,
  };
  next.status = recomputeRunStatus(next);
  return next;
}

export function summarizeRun(run: PipelineRun): PipelineRunSummary {
  const completedStages = run.stages.filter((s) => s.status === 'done' || s.status === 'approved').length;
  return {
    runId: run.runId,
    title: run.title,
    brief: run.brief,
    status: run.status,
    currentStage: run.currentStage,
    completedStages,
    requestedVariantCount: run.requestedVariantCount,
    variantCount: run.variants.length,
    activeRevision: run.activeRevision,
    hasBlocker: Boolean(run.blocker && !run.blocker.resolvedAt),
    ...(run.blocker && !run.blocker.resolvedAt ? { blockerReason: run.blocker.reason } : {}),
    executionMode: run.executionMode,
    createdAt: run.createdAt,
    updatedAt: run.updatedAt,
  };
}
