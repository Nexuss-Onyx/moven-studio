import type {
  ContinuityAudit,
  GenerateScriptRequest,
  SynthesizedAudioAsset,
  SynthesizeRequest,
  VoiceScriptPlan,
} from '../engine/voice/types';
import type {
  ClarificationQuestion,
  ModifyPlan,
  QuestionAnswerItem,
  QuestionRequest,
  RevisionRecord,
  SkippedModifyOp,
} from '../engine/studio/modifyTypes';
import type {
  ProductionDecision,
  RequestAnalysis,
  RequestBrief,
  StudioProject,
  VideoReviewFinding,
} from '../engine/studio/types';
import type { MovenAssetBundle } from './assetsApi';

export * from './assetsApi';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status}).`);
  }
  return data;
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const data = (await res.json()) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status}).`);
  }
  return data;
}

export async function analyzeBriefApi(brief: RequestBrief): Promise<{
  analysis: RequestAnalysis;
  decision: ProductionDecision;
  assetBundle?: MovenAssetBundle | null;
}> {
  return postJson('/api/studio/analyze', { brief });
}

export async function generateScriptApi(req: GenerateScriptRequest): Promise<{
  plan: VoiceScriptPlan;
  audit: ContinuityAudit;
}> {
  return postJson('/api/voice/plan-and-script', req);
}

export async function synthesizeVoiceApi(req: SynthesizeRequest): Promise<{
  asset: SynthesizedAudioAsset;
}> {
  return postJson('/api/voice/synthesize', req);
}

export async function reviewVideoApi(payload: {
  useReferenceVideo?: boolean;
  videoBase64?: string;
  mimeType?: string;
  summaryContext?: string;
}): Promise<{
  summary: string;
  findings: VideoReviewFinding[];
}> {
  return postJson('/api/review/video', payload);
}

export async function refineFeedbackApi(payload: {
  feedback: string;
  projectTitle: string;
  project?: StudioProject;
  feedbackId?: string;
  timestampSec?: number;
  selectedVariantId?: string;
}): Promise<{ suggestion: string; plan?: ModifyPlan | null }> {
  return postJson('/api/studio/refine-feedback', payload);
}

/* ------------------ Runtime Tools & Modify Engine API ------------------ */

export async function getToolSchemasApi(): Promise<{
  tools: Array<{ name: string; alias?: string; description: string; inputSchema: Record<string, unknown> }>;
}> {
  return getJson('/api/tools/schemas');
}

export async function planModificationApi(payload: {
  feedback: string;
  feedbackId?: string;
  timestampSec?: number;
  selectedVariantId?: string;
  project: StudioProject;
}): Promise<{ plan: ModifyPlan; suggestion: string }> {
  return postJson('/api/tools/modify/plan', payload);
}

export async function applyModificationApi(payload: {
  project: StudioProject;
  plan: ModifyPlan;
  feedback?: string;
  feedbackId?: string;
  sessionId?: string;
}): Promise<{
  project: StudioProject;
  revision: RevisionRecord;
  skippedOps: SkippedModifyOp[];
}> {
  return postJson('/api/tools/modify/apply', payload);
}

export async function rollbackModificationApi(payload: {
  project: StudioProject;
  revisionId: string;
  sessionId?: string;
}): Promise<{
  project: StudioProject;
  revision: RevisionRecord;
}> {
  return postJson('/api/tools/modify/rollback', payload);
}

export async function listRevisionsApi(sessionId: string): Promise<{ revisions: RevisionRecord[] }> {
  return getJson(`/api/tools/modify/revisions?sessionId=${encodeURIComponent(sessionId)}`);
}

/* ------------------ Report Store API ------------------ */

export interface ReportSummaryItem {
  name: string;
  stage: number | null;
  status: 'Approved' | 'Pending review' | 'Unknown';
  hasJson: boolean;
  updatedAt: string;
}

export async function listReportsApi(sessionId: string): Promise<{ reports: ReportSummaryItem[] }> {
  return getJson(`/api/tools/reports/list?sessionId=${encodeURIComponent(sessionId)}`);
}

export async function readReportApi(
  sessionId: string,
  name: string,
  requireApproved = false
): Promise<{ name: string; path: string; markdown: string; status: string; json?: unknown }> {
  const qs = new URLSearchParams({
    sessionId,
    name,
    ...(requireApproved ? { requireApproved: 'true' } : {}),
  });
  return getJson(`/api/tools/reports/read?${qs.toString()}`);
}

export async function writeReportApi(payload: {
  sessionId: string;
  name: string;
  markdown: string;
  json?: unknown;
}): Promise<{ ok: true; path: string; jsonPath?: string; status: string }> {
  return postJson('/api/tools/reports/write', payload);
}

export async function appendReportApi(payload: {
  sessionId: string;
  name: string;
  markdown: string;
  turnLogRow?: string;
}): Promise<{ ok: true; path: string; bytesWritten: number }> {
  return postJson('/api/tools/reports/append', payload);
}

export async function approveReportApi(payload: {
  sessionId: string;
  name: string;
  approver?: string;
}): Promise<{ ok: true; path: string; status: 'Approved'; approvedBy: string; approvedAt: string }> {
  return postJson('/api/tools/reports/approve', payload);
}

/* ------------------ Clarification Question Tool API ------------------ */

export async function askQuestionApi(payload: {
  sessionId: string;
  questions: ClarificationQuestion[];
  context?: string;
}): Promise<{ questionRequestId: string; status: 'pending'; request: QuestionRequest }> {
  return postJson('/api/tools/question', payload);
}

export async function getPendingQuestionApi(
  sessionId: string
): Promise<{ pending: QuestionRequest | null }> {
  return getJson(`/api/tools/question/pending?sessionId=${encodeURIComponent(sessionId)}`);
}

export async function answerQuestionApi(payload: {
  sessionId: string;
  questionRequestId: string;
  answers: QuestionAnswerItem[];
}): Promise<{ ok: true; request: QuestionRequest }> {
  return postJson('/api/tools/question/answer', payload);
}

/* ------------------ Stage 3 Grounded Research API ------------------ */

export async function runResearchApi(payload: {
  sessionId: string;
  topic: string;
  sources?: string[];
  notes?: string;
  purpose?: string;
}): Promise<{
  markdown: string;
  reportPath: string;
  fetchedSources: Array<{ url: string; excerpt: string; error?: string }>;
}> {
  return postJson('/api/studio/research', payload);
}
