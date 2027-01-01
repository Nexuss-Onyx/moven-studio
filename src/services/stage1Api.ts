/**
 * Client-side Stage 1 Film Pipeline Service (`.mvs -> .mv -> .mvn` + Remotion export jobs)
 *
 * Uses pure deterministic local modules for instant offline authoring/preview AND
 * supports server-side `/api/render/*` compilation, validation, and headless export.
 */

import {
  GOLDEN_MVS_FIXTURES,
  MVS_MAGIC,
  MVS_VERSION,
  parseMvs,
  serializeMvs,
  type GoldenMvsFixtureKey,
  type MvsDocument,
  type MvsMethod,
  type MvsPurpose,
} from '../engine/mvs';
import {
  buildMvFromMvs,
  parseMv,
  serializeMv,
  type MvAspectRatio,
  type MvBuildDecisions,
  type MvProgram,
} from '../engine/mv';
import {
  compileMvToMvn,
  deserializeMvn,
  serializeMvn,
  type CompiledMvnFile,
  type QualityTier,
  type ResolutionId,
} from '../engine/mvn';

const STORAGE_MVN_KEY = 'moven_stage1_compiled_mvn_v1';

export interface Stage1ArtifactBundle {
  mvs: MvsDocument;
  serializedMvs: string;
  mv: MvProgram;
  serializedMv: string;
  mvn: CompiledMvnFile;
  serializedMvn: string;
  diagnostics: Array<{ level: 'error' | 'warning' | 'info'; code: string; message: string }>;
}

export interface ExportJobState {
  id: string;
  status: 'queued' | 'bundling' | 'rendering' | 'completed' | 'failed';
  progress: number;
  format: 'mp4' | 'webm';
  quality: QualityTier;
  resolution: ResolutionId;
  width: number;
  height: number;
  fps: number;
  totalFrames: number;
  durationSec: number;
  mvnChecksum: string;
  fileName?: string;
  fileBytes?: number;
  outputSha256?: string;
  error?: string;
}

export function getGoldenMvsFixture(key: GoldenMvsFixtureKey): MvsDocument {
  return structuredClone(GOLDEN_MVS_FIXTURES[key]);
}

/**
 * Create a clean, content-driven `.mvs` document from a freeform user brief.
 * Zero hardcoded demo stories or brand names.
 */
export function buildMvsFromBrief(input: {
  brief: string;
  scriptType?: string;
  target?: string;
  title?: string;
}): MvsDocument {
  const idea = input.brief.trim() || 'A clear visual essay introducing one focused idea.';
  const cleanedTopic = idea
    .replace(/^(a |an |the )?(short |brief |calm |cinematic )?(documentary|film|video|essay|ad|commercial|lesson|study|story|explainer)\s+(about|on|for|introducing|exploring)\s+(how\s+)?/i, '')
    .replace(/[.,;:!?]+$/, '')
    .trim();
  const titleWords = (cleanedTopic || idea).split(/\s+/).filter(Boolean).slice(0, 6);
  const rawTitle = titleWords.join(' ').replace(/[.,;:!?]+$/, '');
  const derivedTitle =
    input.title?.trim() ||
    (rawTitle ? rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1) : 'Untitled Film');

  const methodMap: Record<string, MvsMethod> = {
    Narrative: 'narrative',
    Descriptive: 'descriptive',
    Expository: 'expository',
    Persuasive: 'persuasive',
  };
  const purposeMap: Record<string, MvsPurpose> = {
    'Product & Ads': 'product_ad',
    'Lecture & Lesson': 'lesson_lecture',
    Documentary: 'documentary',
    Informative: 'informative_formality',
  };

  const method: MvsMethod = methodMap[input.scriptType ?? ''] ?? 'narrative';
  const purpose: MvsPurpose = purposeMap[input.target ?? ''] ?? 'documentary';
  const now = new Date().toISOString();
  const slug = derivedTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'untitled-film';

  // Split idea cleanly into meaningful opening / development / resolve sentences
  const sentences = idea
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const hookText = sentences[0] || idea;
  const buildText =
    sentences[1] || 'Every detail is shaped around the core idea with clarity and measured pacing.';
  const resolveText =
    sentences[2] || `${derivedTitle}.`;

  return {
    mvs: MVS_MAGIC,
    version: MVS_VERSION,
    id: slug,
    title: derivedTitle,
    subtitle: hookText.length <= 72 ? hookText : `${hookText.slice(0, 69)}...`,
    brief: {
      idea,
      audience: 'General attentive viewers',
      keyDetails: idea,
    },
    intent: {
      method,
      purpose,
      toneKeywords: ['clear', 'intentional', 'calm', 'crafted'],
      corePromise: hookText,
      emotionalArc: 'Opening hook -> grounded development -> clear resolved landing.',
    },
    voice: {
      language: 'en-US',
      paceNotes: 'Natural, unhurried cadence with intentional pauses.',
    },
    scenes: [
      {
        id: 'opening',
        label: derivedTitle,
        role: 'hook',
        narration: { spokenText: hookText, displayText: hookText },
        onScreenText: {
          headline: derivedTitle,
          subtitle: hookText.length <= 68 ? hookText : '',
        },
        visualIntent: 'Clean intentional opening frame with readable focal typography.',
        pauseIntent: 'thought_settle',
        emphasis: 'steady',
        assetHints: [
          { kind: 'image', description: `Opening visual for ${derivedTitle}`, required: false },
        ],
      },
      {
        id: 'development',
        label: 'Core Focus',
        role: 'build',
        narration: { spokenText: buildText, displayText: buildText },
        onScreenText: {
          headline: 'Core Focus',
          subtitle: buildText.length <= 72 ? buildText : '',
        },
        visualIntent: 'Structured architectural composition developing the central subject.',
        pauseIntent: 'breath_catch',
        emphasis: 'warm',
        assetHints: [
          { kind: 'video', description: `Supporting visual motif for ${derivedTitle}`, required: false },
        ],
      },
      {
        id: 'resolve',
        label: derivedTitle,
        role: 'resolve',
        narration: { spokenText: resolveText, displayText: resolveText },
        onScreenText: {
          headline: derivedTitle,
          subtitle: 'Compiled deterministically with Moven Stage 1',
        },
        visualIntent: 'Balanced closing frame with generous breathing room and extended hold.',
        pauseIntent: 'landing_hold',
        emphasis: 'warm',
        assetHints: [],
      },
    ],
    captions: {
      enabled: true,
      styleHint: 'editorial_clean',
    },
    metadata: {
      createdAt: now,
      updatedAt: now,
      authoringSource: 'studio',
      revision: 1,
      tags: [method, purpose],
    },
  };
}

/**
 * Pure local synchronous compilation pipeline: `.mvs` -> `.mv` -> `.mvn`.
 */
export function compileStage1Local(
  mvsInput: string | MvsDocument,
  decisions?: MvBuildDecisions
): { ok: true; artifacts: Stage1ArtifactBundle } | { ok: false; stage: 'mvs' | 'mv' | 'mvn'; diagnostics: Array<{ level: string; code: string; message: string }> } {
  const parsedMvs = parseMvs(mvsInput);
  if (!parsedMvs.ok || !parsedMvs.document) {
    return {
      ok: false,
      stage: 'mvs',
      diagnostics: parsedMvs.diagnostics.map((d) => ({
        level: d.level,
        code: d.code,
        message: `[${d.path}] ${d.reason}`,
      })),
    };
  }

  const mvs = parsedMvs.document;
  const mv = buildMvFromMvs(mvs, decisions);
  const checkedMv = parseMv(mv);
  if (!checkedMv.ok || !checkedMv.program) {
    return {
      ok: false,
      stage: 'mv',
      diagnostics: checkedMv.diagnostics.map((d) => ({
        level: d.level,
        code: d.code,
        message: `[${d.path}] ${d.message}`,
      })),
    };
  }

  const compiled = compileMvToMvn(checkedMv.program, {
    scriptRef: { id: mvs.id, version: mvs.version, title: mvs.title },
  });
  if (!compiled.ok || !compiled.bundle) {
    return {
      ok: false,
      stage: 'mvn',
      diagnostics: compiled.diagnostics,
    };
  }

  return {
    ok: true,
    artifacts: {
      mvs,
      serializedMvs: serializeMvs(mvs),
      mv: checkedMv.program,
      serializedMv: serializeMv(checkedMv.program),
      mvn: compiled.bundle,
      serializedMvn: serializeMvn(compiled.bundle),
      diagnostics: compiled.diagnostics,
    },
  };
}

export function saveCompiledMvnToStorage(bundle: CompiledMvnFile): void {
  try {
    localStorage.setItem(STORAGE_MVN_KEY, serializeMvn(bundle));
  } catch {
    // Storage quota or restricted context
  }
}

export function loadCompiledMvnFromStorage(): CompiledMvnFile | null {
  try {
    const raw = localStorage.getItem(STORAGE_MVN_KEY);
    if (!raw) return null;
    const res = deserializeMvn(raw);
    return res.ok && res.bundle ? res.bundle : null;
  } catch {
    return null;
  }
}

export async function startServerExportJob(params: {
  bundle: CompiledMvnFile;
  format: 'mp4' | 'webm';
  quality: QualityTier;
  resolution: ResolutionId;
  fps: number;
  showSafeZones?: boolean;
  maxFrames?: number;
}): Promise<{ ok: true; job: ExportJobState } | { ok: false; error: string }> {
  const res = await fetch('/api/render/jobs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      serializedMvn: serializeMvn(params.bundle),
      format: params.format,
      quality: params.quality,
      resolution: params.resolution,
      fps: params.fps,
      showSafeZones: params.showSafeZones,
      maxFrames: params.maxFrames,
    }),
  });
  const data = (await res.json()) as { ok: boolean; job?: ExportJobState; error?: string };
  if (!res.ok || !data.ok || !data.job) {
    return { ok: false, error: data.error || `Export failed (HTTP ${res.status})` };
  }
  return { ok: true, job: data.job };
}

export async function pollServerExportJob(jobId: string): Promise<{ ok: true; job: ExportJobState } | { ok: false; error: string }> {
  const res = await fetch(`/api/render/jobs/${encodeURIComponent(jobId)}`);
  const data = (await res.json()) as { ok: boolean; job?: ExportJobState; error?: string };
  if (!res.ok || !data.ok || !data.job) {
    return { ok: false, error: data.error || `Status check failed (HTTP ${res.status})` };
  }
  return { ok: true, job: data.job };
}

export type { MvAspectRatio, QualityTier, ResolutionId };
