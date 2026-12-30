import type {
  ContinuityAudit,
  GenerateScriptRequest,
  SynthesizedAudioAsset,
  SynthesizeRequest,
  VoiceScriptPlan,
} from '../engine/voice/types';
import type {
  ProductionDecision,
  RequestAnalysis,
  RequestBrief,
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
}): Promise<{ suggestion: string }> {
  return postJson('/api/studio/refine-feedback', payload);
}
