import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  buildGeminiTtsInputBlocks,
  countWords,
  mapEstimatedMovementTimings,
} from './src/engine/voice/prosody.ts';
import {
  PURPOSE_SKILLS,
  RHETORICAL_SKILLS,
} from './src/engine/voice/skills.ts';
import type {
  GeminiVoiceName,
  MovementTiming,
  ProsodicMovement,
  SynthesizedAudioAsset,
  SynthesizeRequest,
  TtsEngineModel,
} from './src/engine/voice/types.ts';
import { VOICE_PROFILES } from './src/engine/voice/voices.ts';
import {
  base64ToBytes,
  bytesToBase64,
  decodeWavToFloat32,
  encodeFloat32ToWav,
  measureLoudness,
  stitchSegmentsSeamlessly,
} from './src/engine/voice/wav.ts';
import type { VideoReviewFinding, StudioProject } from './src/engine/studio/types.ts';
import {
  createMovenAssetsRouter,
  getMovenAssetsCatalogSummary,
} from './server/movenAssets/router.ts';
import { createToolsRouter } from './server/tools/router.ts';
import { createRenderRouter } from './server/render/router.ts';
import { createPipelineRouter } from './server/pipeline/router.ts';
import { planModification } from './server/tools/modifyPlanner.ts';
import { recordSessionRevision } from './server/tools/registry.ts';
import { runStage3Research } from './server/tools/research.ts';
import { applyModifyPlan, rollbackToRevision } from './src/engine/studio/modify.ts';
import type { ModifyPlan } from './src/engine/studio/modifyTypes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// Shared Gemini client for analysis, planning, scripting, and direct video ingestion review
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta Gemini client for TTS models (gemini-3.8-flash-tts / gemini-3.8-flash-lite-tts)
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const app = express();
app.use(express.json({ limit: '45mb' }));

// Static assets under public/assets/ so the reference video streams cleanly in dev & prod
const publicAssetsDir = path.resolve(__dirname, 'public/assets');
if (fs.existsSync(publicAssetsDir)) {
  app.use('/assets', express.static(publicAssetsDir));
}

// Live Moven Assets API (/api/v1/* + /llms.txt) backed by local engine + moven-assets.wasmer.app
app.use(createMovenAssetsRouter());

// Moven Studio runtime tools router (/api/tools/*) — single source of truth registry + stores + Modify engine
const toolDeps = { ai, ensureKeyConfigured, withRetry };
app.use('/api/tools', createToolsRouter(toolDeps));
// Stage 1 deterministic compile, validate & Remotion headless export router (/api/render/*)
app.use('/api/render', createRenderRouter());
// Stage 3 end-to-end 11-stage director pipeline router (/api/runs/*)
app.use('/api/runs', createPipelineRouter(toolDeps));

const VALID_VOICES: GeminiVoiceName[] = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];
const VALID_TTS_MODELS: TtsEngineModel[] = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const status = (err as { status?: number })?.status;
      const isRetryable = status === 503 || status === 500 || status === 429;
      if (!isRetryable || attempt === maxAttempts) break;
      await new Promise((r) => setTimeout(r, 700 * attempt));
    }
  }
  throw lastErr;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const anyErr = err as { status?: number; message?: string; error?: { message?: string } };
  const rawMessage =
    anyErr?.error?.message || anyErr?.message || 'Unexpected error communicating with Gemini API.';
  const status =
    typeof anyErr?.status === 'number' && anyErr.status >= 400 && anyErr.status < 600
      ? anyErr.status
      : 500;
  if (/API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMessage) || status === 403) {
    return {
      status: 403,
      message: 'Gemini API key is missing or invalid. Please check your key in Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED/i.test(rawMessage) || status === 429) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota reached. Wait a moment or check Settings > Secrets.',
    };
  }
  return { status, message: rawMessage };
}

function ensureKeyConfigured(): string | null {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY') {
    return 'GEMINI_API_KEY is not configured. Please configure it in Settings > Secrets.';
  }
  return null;
}

async function synthesizeBlock(
  movements: ProsodicMovement[],
  voiceName: GeminiVoiceName,
  ttsModel: TtsEngineModel
): Promise<{ samples: Float32Array; sampleRate: number }> {
  const useExpressive = ttsModel === 'gemini-3.8-flash-tts';
  const inputBlocks = buildGeminiTtsInputBlocks(movements, useExpressive);

  const interaction = await withRetry(() =>
    audioAi.interactions.create({
      model: ttsModel,
      input: inputBlocks,
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [{ language: 'en-US', voice: voiceName }],
      },
      store: false,
    })
  );

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('Speech engine returned no audio payload.');
  }
  const bytes = base64ToBytes(audio.data);
  const decoded = decodeWavToFloat32(bytes, 24000);
  return {
    samples: decoded.samples,
    sampleRate: decoded.sampleRate,
  };
}

// 1. Unified catalog endpoint (doctrine-clean: no runtime targets, no AGI demos)
app.get('/api/catalog', (_req, res) => {
  res.json({
    methods: Object.values(RHETORICAL_SKILLS),
    purposes: Object.values(PURPOSE_SKILLS),
    voices: VOICE_PROFILES,
    assets: getMovenAssetsCatalogSummary(),
  });
});

// 2. Stage 6: Gemini 3.8 TTS Synthesis (unified pass or seamless equal-power crossfade stitching)
app.post('/api/voice/synthesize', async (req, res) => {
  const keyErr = ensureKeyConfigured();
  if (keyErr) {
    res.status(400).json({ error: keyErr });
    return;
  }

  const body = req.body as Partial<SynthesizeRequest>;
  const plan = body.plan;
  if (!plan || !Array.isArray(plan.movements) || plan.movements.length === 0) {
    res.status(400).json({ error: 'A valid script plan with at least one movement is required.' });
    return;
  }

  const voiceName: GeminiVoiceName = VALID_VOICES.includes((body.voiceName ?? plan.voiceName) as GeminiVoiceName)
    ? ((body.voiceName ?? plan.voiceName) as GeminiVoiceName)
    : 'Charon';
  const ttsModel: TtsEngineModel = VALID_TTS_MODELS.includes((body.ttsModel ?? plan.ttsModel) as TtsEngineModel)
    ? ((body.ttsModel ?? plan.ttsModel) as TtsEngineModel)
    : 'gemini-3.8-flash-tts';

  try {
    const totalWords = plan.movements.reduce((acc, m) => acc + countWords(m.spokenText), 0);
    let finalSamples: Float32Array;
    let sampleRate = 24000;
    let synthesisMode: SynthesizedAudioAsset['synthesisMode'] = 'unified_pass';
    let movementTimings: MovementTiming[];

    if (totalWords <= 360) {
      const single = await synthesizeBlock(plan.movements, voiceName, ttsModel);
      finalSamples = single.samples;
      sampleRate = single.sampleRate;
      const actualSec = finalSamples.length / sampleRate;
      movementTimings = mapEstimatedMovementTimings(plan.movements, actualSec);
    } else {
      synthesisMode = 'stitched_movements';
      const segs = [];
      for (let i = 0; i < plan.movements.length; i++) {
        const m = plan.movements[i];
        const rendered = await synthesizeBlock([m], voiceName, ttsModel);
        sampleRate = rendered.sampleRate;
        const isLast = i === plan.movements.length - 1;
        segs.push({
          samples: rendered.samples,
          trailingSilenceMs: isLast ? Math.min(450, m.intentionalPauseMs) : m.intentionalPauseMs,
          crossfadeMs: m.crossfadeMs,
        });
      }
      const stitched = stitchSegmentsSeamlessly(segs, sampleRate);
      finalSamples = stitched.samples;
      movementTimings = stitched.boundaries.map((b, idx) => ({
        id: plan.movements[idx].id,
        label: plan.movements[idx].label,
        startSec: b.startSec,
        endSec: b.endSec,
        pauseStartSec: b.pauseStartSec,
        pauseEndSec: b.pauseEndSec,
        pauseIntent: plan.movements[idx].pauseIntent,
      }));
    }

    const metrics = measureLoudness(finalSamples, sampleRate, 1);
    const wavBytes = encodeFloat32ToWav([finalSamples], sampleRate);
    const asset: SynthesizedAudioAsset = {
      planId: plan.id,
      mimeType: 'audio/wav',
      wavBase64: bytesToBase64(wavBytes),
      sampleRate,
      durationSec: metrics.durationSec,
      ttsModel,
      voiceName,
      synthesisMode,
      movementTimings,
      metrics,
      generatedAt: new Date().toISOString(),
    };

    res.json({ asset });
  } catch (err) {
    const formatted = formatApiError(err);
    console.error('[voice/synthesize]', formatted.message);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 5. Stage 8: Direct Video Ingestion Review (attached reference MP4 or uploaded video/frame)
app.post('/api/review/video', async (req, res) => {
  const keyErr = ensureKeyConfigured();
  if (keyErr) {
    res.status(400).json({ error: keyErr });
    return;
  }

  const { videoBase64, mimeType, useReferenceVideo, summaryContext } = req.body as {
    videoBase64?: string;
    mimeType?: string;
    useReferenceVideo?: boolean;
    summaryContext?: string;
  };

  let targetBase64 = videoBase64 || '';
  let targetMime = mimeType || 'video/mp4';

  if (useReferenceVideo) {
    const refPath = path.resolve(
      __dirname,
      'public/assets/aistudio/FINAL_-_Nuzz__It_takes_two__Chris__Sprout__360p_5f668bdd.mp4'
    );
    if (!fs.existsSync(refPath)) {
      res.status(404).json({ error: 'Attached reference video file not found on server.' });
      return;
    }
    targetBase64 = fs.readFileSync(refPath).toString('base64');
    targetMime = 'video/mp4';
  }

  if (!targetBase64) {
    res.status(400).json({ error: 'Provide an uploaded video or select the attached reference video.' });
    return;
  }

  const schema = {
    type: 'object',
    properties: {
      summary: { type: 'string' },
      findings: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            timestampSec: { type: 'number' },
            category: { type: 'string', enum: ['pacing', 'typography', 'warmth', 'transition', 'story', 'sound'] },
            severity: { type: 'string', enum: ['high', 'medium', 'low'] },
            observation: { type: 'string' },
            upgradeAction: { type: 'string' },
            warmthDbDelta: { type: 'number' },
            presenceDbDelta: { type: 'number' },
            bpmDelta: { type: 'integer' },
            extendClosingSec: { type: 'number' },
          },
          required: ['id', 'timestampSec', 'category', 'severity', 'observation', 'upgradeAction'],
        },
      },
    },
    required: ['summary', 'findings'],
  };

  try {
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction:
          'You are a senior motion design critic evaluating a product launch video directly via video ingestion. Produce 4–6 specific, actionable timestamped observations covering pacing, kinetic typography, transitions, vocal warmth, sound sync, and emotional arc.',
        input: [
          {
            type: 'video',
            mime_type: targetMime,
            data: targetBase64,
          },
          {
            type: 'text',
            text: `Inspect this video directly frame-by-frame and listen to its pacing/audio. Return crisp upgrade recommendations we can apply to our live Moven Studio project.\nProject context: ${summaryContext || 'Ultra-optimistic product launch motion film.'}`,
          },
        ],
        generation_config: { thinking_level: 'high' },
        response_format: { type: 'text', mime_type: 'application/json', schema },
        store: false,
      })
    );

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
      summary: string;
      findings: Array<
        Omit<VideoReviewFinding, 'patch'> & {
          warmthDbDelta?: number;
          presenceDbDelta?: number;
          bpmDelta?: number;
          extendClosingSec?: number;
        }
      >;
    };

    const findings: VideoReviewFinding[] = (parsed.findings ?? []).map((f, idx) => ({
      id: f.id || `vid-rev-${Date.now()}-${idx}`,
      timestampSec: Number(f.timestampSec ?? 0),
      category: f.category || 'pacing',
      severity: f.severity || 'medium',
      observation: f.observation,
      upgradeAction: f.upgradeAction,
      patch: {
        warmthDbDelta: typeof f.warmthDbDelta === 'number' ? f.warmthDbDelta : undefined,
        presenceDbDelta: typeof f.presenceDbDelta === 'number' ? f.presenceDbDelta : undefined,
        bpmDelta: typeof f.bpmDelta === 'number' ? f.bpmDelta : undefined,
        extendClosingSec: typeof f.extendClosingSec === 'number' ? f.extendClosingSec : undefined,
      },
    }));

    res.json({ summary: parsed.summary || 'Direct video review complete.', findings });
  } catch (err) {
    const formatted = formatApiError(err);
    console.error('[review/video]', formatted.message);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 6. Stage 11: Turn presentation feedback into structured ModifyPlan (+ back-compat suggestion summary)
app.post('/api/studio/refine-feedback', async (req, res) => {
  const keyErr = ensureKeyConfigured();
  if (keyErr) {
    res.status(400).json({ error: keyErr });
    return;
  }

  const { feedback, feedbackId, timestampSec, selectedVariantId, projectTitle, project } = req.body as {
    feedback: string;
    feedbackId?: string;
    timestampSec?: number;
    selectedVariantId?: string;
    projectTitle?: string;
    project?: StudioProject;
  };
  if (!feedback?.trim()) {
    res.status(400).json({ error: 'Enter a feedback note to translate into a modification plan.' });
    return;
  }

  try {
    if (project && typeof project === 'object' && Array.isArray(project.mvnProgram?.acts)) {
      const result = await planModification(toolDeps, {
        feedback,
        feedbackId,
        timestampSec,
        selectedVariantId,
        project,
      });
      res.json(result);
      return;
    }

    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: 'Translate client/viewer video feedback into one crisp actionable motion/audio upgrade summary.',
        input: `Film: ${projectTitle || 'Moven Studio Project'}\nFeedback: ${feedback}\nGive a concise 2-sentence recommended edit (covering exact pacing, visual, or vocal warmth adjustments).`,
        generation_config: { thinking_level: 'high' },
        store: false,
      })
    );
    res.json({ suggestion: interaction.output_text?.trim() || '', plan: null });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 7. Unified Studio Modify endpoint (plan / apply / rollback / revisions)
app.post('/api/studio/modify', async (req, res) => {
  try {
    const { action, project, plan, feedback, feedbackId, timestampSec, selectedVariantId, revisionId, sessionId } =
      req.body as {
        action: 'plan' | 'apply' | 'rollback' | 'revisions';
        project?: StudioProject;
        plan?: ModifyPlan;
        feedback?: string;
        feedbackId?: string;
        timestampSec?: number;
        selectedVariantId?: string;
        revisionId?: string;
        sessionId?: string;
      };

    if (!project || typeof project !== 'object') {
      res.status(400).json({ error: 'A valid StudioProject object is required.' });
      return;
    }

    if (action === 'plan') {
      const result = await planModification(toolDeps, {
        feedback: String(feedback ?? ''),
        feedbackId,
        timestampSec,
        selectedVariantId,
        project,
      });
      res.json(result);
      return;
    }
    if (action === 'apply') {
      if (!plan) {
        res.status(400).json({ error: 'A ModifyPlan object is required for action "apply".' });
        return;
      }
      const result = applyModifyPlan(project, plan, feedback, feedbackId);
      recordSessionRevision(sessionId || result.project.id, result.project.revisions);
      res.json(result);
      return;
    }
    if (action === 'rollback') {
      if (!revisionId) {
        res.status(400).json({ error: 'revisionId is required for action "rollback".' });
        return;
      }
      const result = rollbackToRevision(project, revisionId);
      recordSessionRevision(sessionId || result.project.id, result.project.revisions);
      res.json(result);
      return;
    }
    if (action === 'revisions') {
      res.json({ revisions: project.revisions ?? [] });
      return;
    }
    res.status(400).json({ error: 'action must be one of: plan, apply, rollback, revisions.' });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 8. Stage 3: Grounded Research runner (web search + SSRF-safe URL fetch + cumulative append_report)
app.post('/api/studio/research', async (req, res) => {
  try {
    const { sessionId, topic, sources, notes, purpose } = req.body as {
      sessionId?: string;
      topic?: string;
      sources?: string[];
      notes?: string;
      purpose?: string;
    };
    const result = await runStage3Research(toolDeps, {
      sessionId: String(sessionId || 'default-session'),
      topic: String(topic ?? ''),
      sources,
      notes,
      purpose,
    });
    res.json(result);
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Mount Vite in dev or serve static build in production
async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Moven Studio server listening on http://localhost:${PORT}`);
  });
}

void startServer();
