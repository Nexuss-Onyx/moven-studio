/**
 * Frontend API client for the Stage 3 end-to-end 11-stage director pipeline (`/api/runs/*`).
 */

import type { QualityTier, ResolutionId } from '../engine/mvn/schema';
import type { ExportJobState } from './stage1Api';

export type ClientRunStatus =
  | 'idle'
  | 'running'
  | 'waiting_approval'
  | 'blocked'
  | 'done'
  | 'failed';

export type ClientStageStatus =
  | 'pending'
  | 'running'
  | 'waiting_approval'
  | 'approved'
  | 'blocked'
  | 'failed'
  | 'done';

export interface ClientStageState {
  n: number;
  name: string;
  label: string;
  status: ClientStageStatus;
  reportName: string;
  reportPath?: string;
  summary: string;
  approvedBy?: string;
  approvedAt?: string;
  error?: string;
  updatedAt: string;
}

export interface ClientBlocker {
  id: string;
  stage: number;
  code: string;
  reason: string;
  needed: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface ClientExportProfile {
  resolution: ResolutionId;
  fps: number;
  quality: QualityTier;
  aspect: '16:9' | '9:16' | '1:1' | '4:5';
  format: 'mp4' | 'webm';
}

export interface ClientVariant {
  id: string;
  index: number;
  label: string;
  status: 'draft' | 'compiled' | 'audited' | 'exported' | 'blocked' | 'failed';
  execution: {
    visualStyle: string;
    method: string;
    purpose: string;
    voiceName: string;
    pacingNote: string;
    cameraLanguage: string;
    makingSummary: string;
    seed: number;
    bpm: number;
  };
  mvnPath?: string;
  mvnChecksum?: string;
  audioWavPath?: string;
  creditsPath?: string;
  durationSec?: number;
  auditPassed?: boolean;
  auditScore?: number;
  auditGateCount?: number;
  resolvedAssetCount?: number;
  missingRequiredAssets?: string[];
  exportJobId?: string;
  exportStatus?: string;
  exportProfile: ClientExportProfile;
  previousRevisions?: Array<{
    revision: number;
    mvnPath?: string;
    mvnChecksum?: string;
    exportProfile: ClientExportProfile;
    archivedAt: string;
  }>;
}

export interface ClientRevisionEntry {
  revision: number;
  id: string;
  kind: 'initial' | 'feedback_patch' | 'feedback_restage' | 'feedback_rewrite' | 'rerender';
  feedback?: string;
  variantId?: string;
  summary: string;
  affectedStages: number[];
  createdAt: string;
}

export interface ClientPipelineRun {
  runId: string;
  sessionId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  status: ClientRunStatus;
  brief: string;
  attachments: Array<{
    id: string;
    name: string;
    mimeType: string;
    sizeBytes: number;
    kind: string;
    unreadableReason?: string;
  }>;
  requestedVariantCount: number;
  variantCountSource: 'default' | 'explicit';
  currentStage: number;
  stages: ClientStageState[];
  variants: ClientVariant[];
  activeRevision: number;
  revisions: ClientRevisionEntry[];
  feedbackHistory: Array<{
    id: string;
    text: string;
    variantId?: string;
    status: string;
    kind?: string;
    summary: string;
    createdAt: string;
  }>;
  blocker: ClientBlocker | null;
  exportBaseline: ClientExportProfile;
  executionMode: 'gemini' | 'deterministic';
}

export interface ClientRunSummary {
  runId: string;
  title: string;
  brief: string;
  status: ClientRunStatus;
  currentStage: number;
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

export interface AttachmentUploadPayload {
  name: string;
  mimeType: string;
  sizeBytes: number;
  textExcerpt?: string;
  base64Content?: string;
  unreadableReason?: string;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function listRunsApi(): Promise<{ runs: ClientRunSummary[] }> {
  return fetchJson('/api/runs');
}

export async function getRunApi(runId: string): Promise<{ ok: true; run: ClientPipelineRun }> {
  return fetchJson(`/api/runs/${encodeURIComponent(runId)}`);
}

export async function createRunApi(payload: {
  brief: string;
  attachments?: AttachmentUploadPayload[];
  autoRun?: boolean;
  asyncRun?: boolean;
  autoApproveGates?: boolean;
  triggerRemotionExport?: boolean;
}): Promise<{ ok: true; run: ClientPipelineRun; summary: ClientRunSummary }> {
  return fetchJson('/api/runs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function approveStageApi(
  runId: string,
  stageN: number,
  continueRun = true,
): Promise<{ ok: true; run: ClientPipelineRun }> {
  return fetchJson(`/api/runs/${encodeURIComponent(runId)}/stages/${stageN}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approver: 'user', continueRun }),
  });
}

export async function resolveBlockerApi(
  runId: string,
  action: 'confirm' | 'cancel' | 'resume',
): Promise<{ ok: true; action?: string; summary?: string; run: ClientPipelineRun }> {
  return fetchJson(`/api/runs/${encodeURIComponent(runId)}/blocker/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action }),
  });
}

export async function submitFeedbackApi(
  runId: string,
  payload: { feedback: string; variantId?: string; timestampSec?: number; confirmRewrite?: boolean },
): Promise<{
  ok: true;
  action: 'rerendered' | 'applied' | 'awaiting_confirmation';
  summary: string;
  run: ClientPipelineRun;
}> {
  return fetchJson(`/api/runs/${encodeURIComponent(runId)}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function rerenderVariantApi(
  runId: string,
  variantId: string,
  profile: Partial<ClientExportProfile> & { triggerRemotionExport?: boolean },
): Promise<{ ok: true; run: ClientPipelineRun }> {
  return fetchJson(
    `/api/runs/${encodeURIComponent(runId)}/variants/${encodeURIComponent(variantId)}/rerender`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    },
  );
}

export async function exportVariantApi(
  runId: string,
  variantId: string,
  profile?: Partial<ClientExportProfile>,
): Promise<{ ok: true; job: ExportJobState; run: ClientPipelineRun }> {
  return fetchJson(
    `/api/runs/${encodeURIComponent(runId)}/variants/${encodeURIComponent(variantId)}/export`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile ?? {}),
    },
  );
}

export async function fetchRunReportApi(
  runId: string,
  reportName: string,
): Promise<{ ok: true; report: { name: string; markdown: string; status: string; json?: unknown } }> {
  return fetchJson(
    `/api/runs/${encodeURIComponent(runId)}/reports/${encodeURIComponent(reportName)}`,
  );
}

export async function fetchVariantMvnTextApi(runId: string, variantId: string): Promise<string> {
  const res = await fetch(
    `/api/runs/${encodeURIComponent(runId)}/variants/${encodeURIComponent(variantId)}/mvn`,
  );
  if (!res.ok) throw new Error(`Failed to load .mvn package (${res.status})`);
  return res.text();
}

export async function fetchVariantAudioBytesApi(
  runId: string,
  variantId: string,
): Promise<Uint8Array> {
  const res = await fetch(
    `/api/runs/${encodeURIComponent(runId)}/variants/${encodeURIComponent(variantId)}/audio`,
  );
  if (!res.ok) throw new Error(`Failed to load mastered audio (${res.status})`);
  const buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}

export function variantMvnDownloadUrl(runId: string, variantId: string): string {
  return `/api/runs/${encodeURIComponent(runId)}/variants/${encodeURIComponent(variantId)}/mvn?download=1`;
}

export function variantCreditsUrl(runId: string, variantId: string, format: 'md' | 'json' = 'md'): string {
  return `/api/runs/${encodeURIComponent(runId)}/variants/${encodeURIComponent(variantId)}/credits?format=${format}`;
}
