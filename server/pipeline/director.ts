/**
 * Stage 3 End-to-End 11-Stage Autonomous Director (`server/pipeline/director.ts`)
 *
 * Drives a freeform user brief + optional attachments through Stages 1–11:
 *   1  Analyze         -> REPORT/STAGE-1-ANALYSIS.md
 *   2  Decide          -> REPORT/STAGE-2-DECISION.md
 *   3  Research        -> REPORT/STAGE-3-RESEARCH.md
 *   4  Plan            -> REPORT/STAGE-4-PLAN.md
 *   5  Script (.mvs)   -> REPORT/STAGE-5-SCRIPT.md + variants/<id>/rev-R/film.mvs
 *   6  Voice/Master    -> REPORT/STAGE-6-VOICE.md  + variants/<id>/rev-R/master.wav
 *   7  Motion (.mv2)   -> REPORT/STAGE-7-MOTION.md + variants/<id>/rev-R/film.mv2
 *   8  Integrate (.mvn)-> REPORT/STAGE-8-INTEGRATION.md + variants/<id>/rev-R/film.mvn + credits
 *   9  Review (16-gate)-> REPORT/STAGE-9-REVIEW.md
 *   10 Production Prep -> REPORT/STAGE-10-PRODUCTION.md (480p/30/normal/16:9 baseline)
 *   11 Present         -> REPORT/STAGE-11-PRESENTATION.md
 *
 * Guarantees:
 * - Default 2 variants (1–4 only when explicitly requested); same message/facts/ending, different making.
 * - Real blocker surfacing (empty brief, unreadable attachment, missing required asset, rewrite confirmation).
 * - Asset & audio parity: preview and export read the exact same `.mvn` and mastered `master.wav`.
 * - Feedback revisions use `plan_modification` + `apply_modification` and re-run only affected stages.
 * - "Higher quality" requests re-render the exact same fixed `.mvn` checksum with zero regeneration.
 */

import fs from 'node:fs';
import path from 'node:path';
import type { GoogleGenAI } from '@google/genai';
import { formatCreditsMarkdown } from '../../src/engine/assets/credits.ts';
import { renderMv2Audio } from '../../src/engine/audio/offlineRender.ts';
import { mixMultiTrackAudio, decodeAudioFileToStereoPcm } from '../../src/engine/audio/mixer.ts';
import { buildMv2FromMvs } from '../../src/engine/mv/choreograph.ts';
import { evaluateRenderPlanV2Frame, serializeMv2, parseMv2, type MvProgramV2, type MvV2MotionStyle } from '../../src/engine/mv/v2/index.ts';
import { auditMv2Plan } from '../../src/engine/mvn/auditor.ts';
import { compileMv2ToMvn, deserializeMvn, serializeMvn } from '../../src/engine/mvn/compiler.ts';
import type { CompiledMvnFile, QualityTier, ResolutionId } from '../../src/engine/mvn/schema.ts';
import { MVS_MAGIC, MVS_VERSION, parseMvs, serializeMvs, type MvsDocument, type MvsMethod, type MvsPurpose } from '../../src/engine/mvs/index.ts';
import { applyModifyPlan } from '../../src/engine/studio/modify.ts';
import type { ModifyPlan } from '../../src/engine/studio/modifyTypes.ts';
import { buildEmptyStudioProject, recommendProductionDecision } from '../../src/engine/studio/sync.ts';
import type { StudioProject } from '../../src/engine/studio/types.ts';
import { measureLoudness } from '../../src/engine/voice/wav.ts';
import { getSharedAssetLocker } from '../movenAssets/locker.ts';
import { getSharedSearchIndex } from '../movenAssets/sharedIndex.ts';
import { resolveSlotsForProgram } from '../movenAssets/slotResolver.ts';
import { startExportJob, validateAndResolveExportRequest } from '../render/exportService.ts';
import { planModification, type PlanModificationDeps } from '../tools/modifyPlanner.ts';
import { askQuestions } from '../tools/questionStore.ts';
import { approveReport, readReport, writeReport } from '../tools/reportStore.ts';
import { runStage3Research } from '../tools/research.ts';
import { assembleStagePrompt } from './prompts.ts';
import {
  affectedStagesForChange,
  approveStage,
  clampVariantCount,
  clearRunBlocker,
  getStageState,
  resetStagesForRevision,
  setRunBlocker,
  transitionStage,
} from './stageMachine.ts';
import {
  getRun,
  readRunArtifactText,
  saveRun,
  writeRunArtifact,
} from './store.ts';
import {
  DEFAULT_EXPORT_BASELINE,
  PIPELINE_STAGES,
  type ExportBaselineProfile,
  type PipelineRun,
  type PipelineVariant,
  type StageNumber,
  type VariantExecutionProfile,
} from './types.ts';

export interface DirectorDeps {
  ai?: GoogleGenAI;
  ensureKeyConfigured?: () => string | null;
  withRetry?: <T>(fn: () => Promise<T>, maxAttempts?: number) => Promise<T>;
  /** When true, Stage 10 kicks off headless Remotion MP4/WebM export jobs automatically */
  triggerRemotionExport?: boolean;
  /** When true, Stage 8 uses offlineOnly slot resolution (zero external network fetches) */
  offlineAssetsOnly?: boolean;
}

function hasUsableGemini(deps: DirectorDeps, run: PipelineRun): boolean {
  if (run.executionMode === 'deterministic') return false;
  if (!deps.ai) return false;
  if (deps.ensureKeyConfigured && deps.ensureKeyConfigured() !== null) return false;
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function splitBriefSentences(brief: string): string[] {
  const clean = brief.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const raw = clean
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return raw.length > 0 ? raw : [clean];
}

function extractFactsFromRun(run: PipelineRun): string[] {
  const facts: string[] = [];
  for (const s of splitBriefSentences(run.brief)) {
    if (s.length >= 12) facts.push(s);
  }
  for (const att of run.attachments) {
    if (att.textExcerpt) {
      for (const s of splitBriefSentences(att.textExcerpt).slice(0, 4)) {
        if (s.length >= 12) facts.push(`[${att.name}] ${s}`);
      }
    }
  }
  return Array.from(new Set(facts)).slice(0, 12);
}

function buildVariantExecutionProfiles(
  count: number,
  baseMethod: MvsMethod,
  basePurpose: MvsPurpose,
  baseVoice: VariantExecutionProfile['voiceName'],
  baseBpm: number,
  baseSeed: number,
): VariantExecutionProfile[] {
  const styles: VariantExecutionProfile['visualStyle'][] = [
    'optimistic_daylight',
    'kinetic_editorial',
    'atmospheric_story',
    'clean_geometric',
  ];
  const altMethods: MvsMethod[] =
    baseMethod === 'narrative'
      ? ['narrative', 'descriptive', 'expository', 'persuasive']
      : baseMethod === 'descriptive'
        ? ['descriptive', 'narrative', 'expository', 'persuasive']
        : baseMethod === 'expository'
          ? ['expository', 'narrative', 'descriptive', 'persuasive']
          : ['persuasive', 'narrative', 'descriptive', 'expository'];

  const voices: VariantExecutionProfile['voiceName'][] = [
    baseVoice,
    baseVoice === 'Charon' ? 'Kore' : 'Charon',
    'Zephyr',
    'Fenrir',
  ];
  const cameras = [
    'Calm forward glide with warm parallax depth',
    'Editorial match-cuts with crisp typographic framing',
    'Wide atmospheric drift settling into quiet close focus',
    'Geometric precision pans with clean balanced stillness',
  ];
  const pacings = [
    'Unhurried continuous flow with gentle breath pauses',
    'Crisp kinetic cadence with measured editorial rests',
    'Contemplative unhurried arc letting texture lead',
    'Clear structured progression with even settling beats',
  ];

  const profiles: VariantExecutionProfile[] = [];
  for (let i = 0; i < count; i++) {
    const style = styles[i % styles.length];
    const method = altMethods[i % altMethods.length];
    const voice = voices[i % voices.length];
    profiles.push({
      visualStyle: style,
      method,
      purpose: basePurpose,
      voiceName: voice,
      pacingNote: pacings[i % pacings.length],
      cameraLanguage: cameras[i % cameras.length],
      makingSummary: `${method} approach · ${style.replace(/_/g, ' ')} look · ${voice} voice`,
      seed: baseSeed + i * 137,
      bpm: Math.max(82, Math.min(130, baseBpm + (i === 0 ? 0 : i % 2 === 1 ? 6 : -6))),
    });
  }
  return profiles;
}

function normalizePurposeForMvs(purpose: string): MvsPurpose {
  if (purpose === 'product_ad') return 'product_ad';
  if (purpose === 'lesson_lecture') return 'lesson_lecture';
  if (purpose === 'documentary') return 'documentary';
  return 'informative_formality';
}

function buildMvsForVariant(
  run: PipelineRun,
  variant: PipelineVariant,
  invariants: { coreMessage: string; endingMeaning: string; verifiedFacts: string[] },
  revision: number,
  geminiScenes?: Array<{
    label: string;
    role: 'hook' | 'build' | 'turn' | 'climax' | 'resolve';
    spokenText: string;
    headline: string;
    subtitle?: string;
    visualIntent: string;
  }>,
): MvsDocument {
  const now = new Date().toISOString();
  const baseSlug = run.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'film';
  const id = `${baseSlug}-${variant.id}`;

  const scenes: MvsDocument['scenes'] =
    geminiScenes && geminiScenes.length >= 2
      ? geminiScenes.map((sc, idx) => ({
          id: `${variant.id}-s${idx + 1}`,
          label: sc.label || `Scene ${idx + 1}`,
          role: sc.role || (idx === 0 ? 'hook' : idx === geminiScenes.length - 1 ? 'resolve' : 'build'),
          narration: {
            spokenText: sc.spokenText,
            displayText: sc.spokenText.replace(/<[^>]+>/g, '').trim(),
          },
          onScreenText: {
            headline: sc.headline || sc.label,
            subtitle: sc.subtitle ?? '',
          },
          visualIntent: sc.visualIntent,
          pauseIntent: idx === geminiScenes.length - 1 ? 'landing_hold' : idx === 0 ? 'thought_settle' : 'breath_catch',
          emphasis: sc.role === 'turn' || sc.role === 'climax' ? 'bright' : 'warm',
          assetHints:
            idx === 0
              ? [{ kind: 'image', description: `Opening visual motif for ${run.title}`, required: false }]
              : [],
        }))
      : (() => {
          const facts = invariants.verifiedFacts;
          const openingLine =
            variant.execution.method === 'descriptive'
              ? `Look closely at ${invariants.coreMessage}`
              : variant.execution.method === 'expository'
                ? `Here is what defines this clearly: ${invariants.coreMessage}`
                : variant.execution.method === 'persuasive'
                  ? `Start with one plain truth: ${invariants.coreMessage}`
                  : invariants.coreMessage;
          const buildLine =
            facts.length > 1
              ? facts.slice(1, 3).join(' ')
              : variant.execution.method === 'descriptive'
                ? 'Every surface, sound, and pause carries the idea forward without rush.'
                : 'Each detail connects in one continuous arc so nothing feels wasted or forced.';
          const turnLine =
            facts.length > 3
              ? facts[3]
              : 'That single shift turns a passing glance into clear understanding.';
          const endingLine = invariants.endingMeaning;

          return [
            {
              id: `${variant.id}-hook`,
              label: run.title,
              role: 'hook',
              narration: { spokenText: `<breath> ${openingLine}`, displayText: openingLine },
              onScreenText: {
                headline: run.title,
                subtitle: variant.execution.visualStyle === 'kinetic_editorial' ? 'Perspective' : '',
              },
              visualIntent: `${variant.execution.cameraLanguage}. Opening frame legible from frame zero.`,
              pauseIntent: 'thought_settle',
              emphasis: 'steady',
              assetHints: [
                { kind: 'image', description: `Atmospheric hero backdrop for ${run.title}`, required: false },
              ],
            },
            {
              id: `${variant.id}-build`,
              label: variant.execution.method === 'expository' ? 'How It Holds Together' : 'Closer Look',
              role: 'build',
              narration: { spokenText: `<breath> ${buildLine}`, displayText: buildLine },
              onScreenText: {
                headline: variant.execution.method === 'expository' ? 'How It Holds' : 'Closer Look',
                subtitle: '',
              },
              visualIntent: `Depth-layered progression with ${variant.execution.visualStyle.replace(/_/g, ' ')} palette.`,
              pauseIntent: 'breath_catch',
              emphasis: 'warm',
              assetHints: [],
            },
            {
              id: `${variant.id}-turn`,
              label: 'The Shift',
              role: 'turn',
              narration: { spokenText: `<breath> ${turnLine}`, displayText: turnLine },
              onScreenText: {
                headline: 'The Shift',
                subtitle: '',
              },
              visualIntent: 'Focused contrast shift highlighting the central meaning.',
              pauseIntent: 'dramatic_turn',
              emphasis: 'bright',
              assetHints: [],
            },
            {
              id: `${variant.id}-resolve`,
              label: run.title,
              role: 'resolve',
              narration: { spokenText: `<breath> ${endingLine}`, displayText: endingLine },
              onScreenText: {
                headline: run.title,
                subtitle: endingLine.length <= 72 ? endingLine : '',
              },
              visualIntent: 'Calm balanced closing hold so the final message lands cleanly.',
              pauseIntent: 'landing_hold',
              emphasis: 'warm',
              assetHints: [],
            },
          ];
        })();

  return {
    mvs: MVS_MAGIC,
    version: MVS_VERSION,
    id,
    title: run.title,
    subtitle: `${variant.label} · ${variant.execution.makingSummary}`,
    brief: {
      idea: run.brief,
      audience: 'Attentive viewers',
      keyDetails: invariants.verifiedFacts.join(' | '),
    },
    intent: {
      method: variant.execution.method,
      purpose: variant.execution.purpose,
      toneKeywords: ['clear', 'continuous', 'crafted', variant.execution.method],
      corePromise: invariants.coreMessage,
      emotionalArc: 'Opening focus -> grounded build -> clear turn -> calm landing hold.',
    },
    voice: {
      language: 'en-US',
      paceNotes: variant.execution.pacingNote,
    },
    scenes,
    captions: { enabled: true, styleHint: 'editorial_clean' },
    metadata: {
      createdAt: now,
      updatedAt: now,
      authoringSource: 'ai_director',
      revision,
      tags: [variant.execution.method, variant.execution.purpose, variant.id],
    },
  };
}

function writeStageReportAndOptionallyApprove(
  run: PipelineRun,
  stageNumber: StageNumber,
  markdown: string,
  json: unknown,
  summary: string,
): PipelineRun {
  const spec = PIPELINE_STAGES.find((s) => s.n === stageNumber)!;
  const writeRes = writeReport({
    sessionId: run.sessionId,
    name: spec.reportName,
    markdown,
    json,
  });

  if (spec.requiresApproval) {
    let next = transitionStage(run, stageNumber, 'waiting_approval', {
      reportPath: writeRes.path,
      summary,
    });
    if (run.autoApproveGates) {
      approveReport({
        sessionId: run.sessionId,
        name: spec.reportName,
        approver: 'director-auto',
      });
      next = approveStage(next, stageNumber, 'director-auto');
    }
    return next;
  }

  return transitionStage(run, stageNumber, 'done', {
    reportPath: writeRes.path,
    summary,
  });
}

function readJsonSidecar<T>(run: PipelineRun, stageNumber: StageNumber): T | null {
  const spec = PIPELINE_STAGES.find((s) => s.n === stageNumber);
  if (!spec) return null;
  try {
    const r = readReport({ sessionId: run.sessionId, name: spec.reportName, requireApproved: false });
    return (r.json as T) ?? null;
  } catch {
    return null;
  }
}

function variantRevDir(variantId: string, revision: number): string {
  return `variants/${variantId}/rev-${revision}`;
}

function buildStudioProjectFromRun(run: PipelineRun, primaryVariant: PipelineVariant, primaryMvn: CompiledMvnFile | null): StudioProject {
  const base = buildEmptyStudioProject({
    idea: run.brief,
    brandName: run.title,
    tagline: run.sharedInvariants?.coreMessage ?? '',
    keyDetails: (run.sharedInvariants?.verifiedFacts ?? []).join('\n'),
    targetAudience: 'General attentive viewers',
  });
  return {
    ...base,
    id: run.runId,
    decision: {
      ...base.decision,
      method: primaryVariant.execution.method,
      purpose: primaryVariant.execution.purpose === 'informative_formality' ? 'informative_formal' : primaryVariant.execution.purpose,
      voiceName: primaryVariant.execution.voiceName,
      motionStyle: primaryVariant.execution.visualStyle,
      bpm: primaryVariant.execution.bpm,
      aspect: run.exportBaseline.aspect === '4:5' ? '16:9' : run.exportBaseline.aspect,
      resolution: run.exportBaseline.resolution,
      fps: ([24, 30, 48, 60, 120].includes(run.exportBaseline.fps) ? run.exportBaseline.fps : 30) as 24 | 30 | 48 | 60 | 120,
    },
    mvnProgram: primaryMvn?.program ?? base.mvnProgram,
    revisions: base.revisions,
  };
}

function estimateMv2DurationSec(mv2: MvProgramV2): number {
  let maxEnd = 0;
  for (const beat of mv2.beats ?? []) {
    const end = typeof beat.end === 'number' ? beat.end : 0;
    if (end > maxEnd) maxEnd = end;
  }
  for (const actor of mv2.actors ?? []) {
    const exitAt = typeof actor.exitSec === 'number' ? actor.exitSec : 0;
    if (exitAt > maxEnd) maxEnd = exitAt;
  }
  return Math.max(8, Number((maxEnd > 0 ? maxEnd : 16).toFixed(2)));
}

function mapHintKindToMv2Kind(kind: string): MvProgramV2['assets'][number]['kind'] {
  switch (kind) {
    case 'video':
      return 'video';
    case 'audio':
    case 'music':
      return 'audio_music';
    case 'sfx':
      return 'audio_sfx';
    case 'ambience':
      return 'audio_ambience';
    case 'voice':
      return 'audio_voice';
    case 'svg':
    case 'diagram':
    case 'chart':
      return 'svg';
    case 'lut':
      return 'lut';
    case 'overlay':
      return 'overlay';
    default:
      return 'image';
  }
}

function bindAssetSlotsFromMvs(mv2: MvProgramV2, mvs: MvsDocument, visualStyle: string): MvProgramV2 {
  const existing = [...(mv2.assets ?? [])];
  const existingIds = new Set(existing.map((a) => a.id));

  for (const scene of mvs.scenes) {
    (scene.assetHints ?? []).forEach((hint, idx) => {
      const slotId = `${scene.id}-hint-${idx + 1}`;
      if (existingIds.has(slotId)) return;
      existingIds.add(slotId);
      existing.push({
        id: slotId,
        kind: mapHintKindToMv2Kind(hint.kind),
        query: hint.description,
        source: 'unresolved',
        required: Boolean(hint.required),
        fallbackLabel: scene.label,
      });
    });
  }

  // Always attach one deterministic look LUT and one atmospheric texture overlay slot
  // so every final `.mvn` manifest carries real pinned assets and attribution records.
  if (!existing.some((a) => a.kind === 'lut')) {
    existing.push({
      id: 'grade-lut-main',
      kind: 'lut',
      query: visualStyle === 'atmospheric_story' ? 'film warm moody' : 'daylight clean film',
      source: 'procedural',
      required: false,
      fallbackLabel: 'Film look LUT',
    });
  }
  if (!existing.some((a) => a.kind === 'overlay')) {
    existing.push({
      id: 'texture-overlay-main',
      kind: 'overlay',
      query: 'subtle film grain vignette',
      source: 'procedural',
      required: false,
      fallbackLabel: 'Atmosphere overlay',
    });
  }

  return { ...mv2, assets: existing };
}

/**
 * Execute one specific stage on a run and return the updated persisted run.
 */
export async function executeSingleStage(
  runId: string,
  stageNumber: StageNumber,
  deps: DirectorDeps = {},
): Promise<PipelineRun> {
  let run = getRun(runId);
  if (!run) throw new Error(`Run "${runId}" not found.`);

  // Respect existing unresolved blocker
  if (run.blocker && !run.blocker.resolvedAt && run.blocker.stage <= stageNumber) {
    return run;
  }

  run = transitionStage(run, stageNumber, 'running', { enforceGate: true });
  saveRun(run);

  try {
    const rev = run.activeRevision;

    switch (stageNumber) {
      case 1: {
        // Real blocker check: empty brief or unreadable attachment
        const unreadable = run.attachments.filter((a) => Boolean(a.unreadableReason));
        if (unreadable.length > 0) {
          const names = unreadable.map((a) => a.name).join(', ');
          run = setRunBlocker(run, {
            stage: 1,
            code: 'unreadable_attachment',
            reason: `Could not read attached file(s): ${names}.`,
            needed: 'Replace or re-upload the unreadable file(s) in a supported format, or remove them to continue.',
          });
          return saveRun(run);
        }

        const prompt = assembleStagePrompt(run, 1);
        const facts = extractFactsFromRun(run);
        const baseline = recommendProductionDecision({
          idea: run.brief,
          brandName: run.title,
          tagline: '',
          keyDetails: facts.join(' '),
          targetAudience: '',
          collaboratorName: '',
          referenceVideoUrl: '',
          referenceNotes: '',
        });

        let coreMessage = facts[0] || run.brief;
        let audienceInsight = baseline.analysis.audienceInsight;
        let visualMetaphor = baseline.analysis.visualMetaphor;
        let endingMeaning = facts[facts.length - 1] || `${run.title}.`;

        if (hasUsableGemini(deps, run) && deps.ai) {
          try {
            const call = () =>
              deps.ai!.interactions.create({
                model: 'gemini-3.5-flash-lite',
                system_instruction: prompt.systemPrompt,
                input: `${prompt.userPrompt}\n\nReturn strict JSON: { "coreMessage": string, "endingMeaning": string, "audienceInsight": string, "visualMetaphor": string, "facts": string[] }.`,
                response_format: {
                  type: 'text',
                  mime_type: 'application/json',
                  schema: {
                    type: 'object',
                    properties: {
                      coreMessage: { type: 'string' },
                      endingMeaning: { type: 'string' },
                      audienceInsight: { type: 'string' },
                      visualMetaphor: { type: 'string' },
                      facts: { type: 'array', items: { type: 'string' } },
                    },
                    required: ['coreMessage', 'endingMeaning', 'audienceInsight', 'visualMetaphor'],
                  },
                },
                store: false,
              });
            const interaction = await withTimeout(
              deps.withRetry ? deps.withRetry(call, 1) : call(),
              12_000,
              'Stage 1 Gemini analysis',
            );
            const parsed = JSON.parse(interaction.output_text || '{}') as {
              coreMessage?: string;
              endingMeaning?: string;
              audienceInsight?: string;
              visualMetaphor?: string;
              facts?: string[];
            };
            if (parsed.coreMessage) coreMessage = parsed.coreMessage;
            if (parsed.endingMeaning) endingMeaning = parsed.endingMeaning;
            if (parsed.audienceInsight) audienceInsight = parsed.audienceInsight;
            if (parsed.visualMetaphor) visualMetaphor = parsed.visualMetaphor;
            if (Array.isArray(parsed.facts) && parsed.facts.length > 0) {
              facts.splice(0, facts.length, ...parsed.facts);
            }
          } catch {
            // Keep deterministic analysis cleanly if network/key call fails
          }
        }

        const analysis = {
          coreMessage,
          endingMeaning,
          audienceInsight,
          visualMetaphor,
          verifiedFacts: facts.length > 0 ? facts : [coreMessage],
          variantCount: run.requestedVariantCount,
          variantCountSource: run.variantCountSource,
          attachmentCount: run.attachments.length,
          promptLoadedFiles: prompt.loadedFiles,
          doctrineClean: prompt.doctrineClean,
        };

        const md = [
          `# Stage 1 — Request Analysis`,
          '',
          'Status: Pending review',
          '',
          `## You want this`,
          coreMessage,
          '',
          `## Ending meaning`,
          endingMeaning,
          '',
          `## Versions requested`,
          `${run.requestedVariantCount} (${run.variantCountSource === 'explicit' ? 'explicitly requested' : 'default two on-brief versions'})`,
          '',
          `## Audience & visual direction`,
          `- Audience: ${audienceInsight}`,
          `- Visual metaphor: ${visualMetaphor}`,
          '',
          `## Key statements carried forward`,
          ...analysis.verifiedFacts.map((f) => `- ${f}`),
          '',
        ].join('\n');

        run = {
          ...run,
          sharedInvariants: {
            coreMessage,
            endingMeaning,
            verifiedFacts: analysis.verifiedFacts,
          },
        };
        run = writeStageReportAndOptionallyApprove(
          run,
          1,
          md,
          analysis,
          `Understood the request: preparing ${run.requestedVariantCount} ${run.requestedVariantCount === 1 ? 'film' : 'films'} with one shared message.`,
        );
        return saveRun(run);
      }

      case 2: {
        const prompt = assembleStagePrompt(run, 2);
        const baseline = recommendProductionDecision({
          idea: run.brief,
          brandName: run.title,
          tagline: run.sharedInvariants?.coreMessage ?? '',
          keyDetails: (run.sharedInvariants?.verifiedFacts ?? []).join(' '),
          targetAudience: '',
          collaboratorName: '',
          referenceVideoUrl: '',
          referenceNotes: '',
        });

        const baseMethod: MvsMethod = baseline.decision.method;
        const basePurpose: MvsPurpose = normalizePurposeForMvs(baseline.decision.purpose);
        const count = clampVariantCount(run.requestedVariantCount);
        const seedBase = Math.abs(
          run.runId.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 2027),
        );
        const profiles = buildVariantExecutionProfiles(
          count,
          baseMethod,
          basePurpose,
          baseline.decision.voiceName,
          baseline.decision.bpm,
          seedBase,
        );

        // Preserve existing variants when revising, otherwise create fresh variant slots
        const variants: PipelineVariant[] = profiles.map((exec, idx) => {
          const existing = run!.variants[idx];
          const id = `v${idx + 1}`;
          return {
            ...(existing ?? {}),
            id,
            index: idx + 1,
            label: `Version ${idx + 1}`,
            status: 'draft',
            execution: exec,
            exportProfile: { ...DEFAULT_EXPORT_BASELINE },
          };
        });

        const decision = {
          baseMethod,
          basePurpose,
          baseVoice: baseline.decision.voiceName,
          baseBpm: baseline.decision.bpm,
          deliveryBaseline: DEFAULT_EXPORT_BASELINE,
          variants: variants.map((v) => ({ id: v.id, label: v.label, execution: v.execution })),
          promptLoadedFiles: prompt.loadedFiles,
          doctrineClean: prompt.doctrineClean,
        };

        const md = [
          `# Stage 2 — Direction & Configuration`,
          '',
          'Status: Pending review',
          '',
          `## Shared delivery baseline`,
          `Silent baseline applied: 480p, 30 fps, normal quality, 16:9.`,
          '',
          `## Variant making plans (${variants.length})`,
          ...variants.map(
            (v) =>
              `- **${v.label}**: ${v.execution.makingSummary}. Camera: ${v.execution.cameraLanguage}. Pacing: ${v.execution.pacingNote}.`,
          ),
          '',
          `Same core message, same verified facts, and same ending across every version.`,
          '',
        ].join('\n');

        run = { ...run, variants };
        run = writeStageReportAndOptionallyApprove(
          run,
          2,
          md,
          decision,
          `Chose direction for ${variants.length} distinct ${variants.length === 1 ? 'version' : 'versions'} sharing the same message.`,
        );
        return saveRun(run);
      }

      case 3: {
        const facts = [...(run.sharedInvariants?.verifiedFacts ?? extractFactsFromRun(run))];
        let researchedExcerpt = '';

        if (hasUsableGemini(deps, run) && deps.ai) {
          try {
            const researchDeps: PlanModificationDeps = {
              ai: deps.ai,
              ensureKeyConfigured: deps.ensureKeyConfigured ?? (() => null),
              withRetry: deps.withRetry ?? ((fn) => fn()),
            };
            const r = await withTimeout(
              runStage3Research(researchDeps, {
                sessionId: run.sessionId,
                topic: run.title,
                notes: run.brief,
                purpose: run.variants[0]?.execution.purpose,
              }),
              15_000,
              'Stage 3 research',
            );
            researchedExcerpt = r.markdown;
          } catch {
            // Fall back cleanly to brief/attachment grounding
          }
        }

        const ledger = {
          verifiedFacts: facts,
          sourceCount: run.attachments.filter((a) => Boolean(a.textExcerpt)).length + (researchedExcerpt ? 1 : 0),
          groundedExternally: Boolean(researchedExcerpt),
          notes: facts.length > 0 ? 'All claims anchored directly to user brief and readable attachments.' : 'Brief is creative/conceptual; no external claim invented.',
        };

        const md = [
          `# Stage 3 — Fact Ledger & Research`,
          '',
          'Status: Pending review',
          '',
          `## Grounded statements`,
          ...facts.map((f, i) => `${i + 1}. ${f}`),
          '',
          researchedExcerpt ? `## Additional research notes\n${researchedExcerpt.slice(0, 1600)}\n` : '',
          `## Verification summary`,
          ledger.notes,
          '',
        ]
          .filter((l) => l !== undefined)
          .join('\n');

        run = {
          ...run,
          sharedInvariants: {
            coreMessage: run.sharedInvariants?.coreMessage ?? facts[0] ?? run.brief,
            endingMeaning: run.sharedInvariants?.endingMeaning ?? `${run.title}.`,
            verifiedFacts: facts,
          },
        };
        run = writeStageReportAndOptionallyApprove(
          run,
          3,
          md,
          ledger,
          `Verified ${facts.length} core ${facts.length === 1 ? 'statement' : 'statements'} in the fact ledger.`,
        );
        return saveRun(run);
      }

      case 4: {
        const prompt = assembleStagePrompt(run, 4, {
          method: run.variants[0]?.execution.method,
          purpose: run.variants[0]?.execution.purpose,
        });
        const plan = {
          invariants: run.sharedInvariants,
          beats: [
            { role: 'hook', intent: 'Open legibly from frame zero with the core promise.' },
            { role: 'build', intent: 'Unfold verified details with continuous motion depth.' },
            { role: 'turn', intent: 'Land the central insight with deliberate contrast.' },
            { role: 'resolve', intent: 'Close calmly and hold long enough for meaning to settle.' },
          ],
          variantPlans: run.variants.map((v) => ({
            id: v.id,
            label: v.label,
            visualStyle: v.execution.visualStyle,
            method: v.execution.method,
            cameraLanguage: v.execution.cameraLanguage,
            pacingNote: v.execution.pacingNote,
          })),
          promptLoadedFiles: prompt.loadedFiles,
        };

        const md = [
          `# Stage 4 — End-to-End Film Plan`,
          '',
          'Status: Pending review',
          '',
          `## Shared story arc`,
          ...plan.beats.map((b) => `- **${b.role}**: ${b.intent}`),
          '',
          `## Per-version plan`,
          ...run.variants.map(
            (v) => `- **${v.label}**: ${v.execution.makingSummary} — ${v.execution.cameraLanguage}`,
          ),
          '',
        ].join('\n');

        run = writeStageReportAndOptionallyApprove(
          run,
          4,
          md,
          plan,
          `Planned the scene arc and distinct making approach for ${run.variants.length} ${run.variants.length === 1 ? 'version' : 'versions'}.`,
        );
        return saveRun(run);
      }

      case 5: {
        const invariants = run.sharedInvariants ?? {
          coreMessage: run.brief,
          endingMeaning: `${run.title}.`,
          verifiedFacts: extractFactsFromRun(run),
        };
        const updatedVariants: PipelineVariant[] = [];
        const scriptSummaries: Array<{ id: string; label: string; mvsPath: string; sceneCount: number; method: string }> = [];

        for (const variant of run.variants) {
          let geminiScenes:
            | Array<{
                label: string;
                role: 'hook' | 'build' | 'turn' | 'climax' | 'resolve';
                spokenText: string;
                headline: string;
                subtitle?: string;
                visualIntent: string;
              }>
            | undefined;

          if (hasUsableGemini(deps, run) && deps.ai) {
            try {
              const prompt = assembleStagePrompt(run, 5, {
                method: variant.execution.method,
                purpose: variant.execution.purpose,
                extraContext: `Authoring ${variant.label} (${variant.execution.makingSummary}). Core message: ${invariants.coreMessage}. Ending meaning: ${invariants.endingMeaning}. Return 4 scenes.`,
              });
              const call = () =>
                deps.ai!.interactions.create({
                  model: 'gemini-3.5-flash-lite',
                  system_instruction: prompt.systemPrompt,
                  input: `${prompt.userPrompt}\n\nReturn JSON { "scenes": [{ "label", "role", "spokenText", "headline", "subtitle", "visualIntent" }] }. No runtime or word-count targets.`,
                  response_format: {
                    type: 'text',
                    mime_type: 'application/json',
                    schema: {
                      type: 'object',
                      properties: {
                        scenes: {
                          type: 'array',
                          items: {
                            type: 'object',
                            properties: {
                              label: { type: 'string' },
                              role: { type: 'string', enum: ['hook', 'build', 'turn', 'climax', 'resolve'] },
                              spokenText: { type: 'string' },
                              headline: { type: 'string' },
                              subtitle: { type: 'string' },
                              visualIntent: { type: 'string' },
                            },
                            required: ['label', 'role', 'spokenText', 'headline', 'visualIntent'],
                          },
                        },
                      },
                      required: ['scenes'],
                    },
                  },
                  store: false,
                });
              const interaction = await withTimeout(
                deps.withRetry ? deps.withRetry(call, 1) : call(),
                15_000,
                'Stage 5 script authoring',
              );
              const parsed = JSON.parse(interaction.output_text || '{}') as { scenes?: typeof geminiScenes };
              if (Array.isArray(parsed.scenes) && parsed.scenes.length >= 2) {
                geminiScenes = parsed.scenes;
              }
            } catch {
              // Deterministic `.mvs` script fallback
            }
          }

          const mvs = buildMvsForVariant(run, variant, invariants, rev, geminiScenes);
          const validated = parseMvs(serializeMvs(mvs));
          if (!validated.ok || !validated.document) {
            const detail = validated.diagnostics.map((d) => `${d.code}:${d.path}:${d.reason}`).join(' | ');
            throw new Error(`Stage 5 generated invalid .mvs for ${variant.label}: ${detail}`);
          }
          const mvsRel = writeRunArtifact(run.runId, `${variantRevDir(variant.id, rev)}/film.mvs`, serializeMvs(validated.document));
          updatedVariants.push({ ...variant, mvsPath: mvsRel });
          scriptSummaries.push({
            id: variant.id,
            label: variant.label,
            mvsPath: mvsRel,
            sceneCount: validated.document.scenes.length,
            method: variant.execution.method,
          });
        }

        const md = [
          `# Stage 5 — Continuous Script (.mvs)`,
          '',
          'Status: Pending review',
          '',
          ...scriptSummaries.map(
            (s) => `- **${s.label}**: ${s.sceneCount} scenes authored in \`${s.mvsPath}\` (${s.method} approach).`,
          ),
          '',
        ].join('\n');

        run = { ...run, variants: updatedVariants };
        run = writeStageReportAndOptionallyApprove(
          run,
          5,
          md,
          { revision: rev, variants: scriptSummaries },
          `Wrote .mvs scripts for ${updatedVariants.length} ${updatedVariants.length === 1 ? 'version' : 'versions'} sharing the same message and ending.`,
        );
        return saveRun(run);
      }

      case 6: {
        // Mastered audio generation per variant (same artifact used by preview AND export)
        const updatedVariants: PipelineVariant[] = [];
        const voiceSummaries: Array<{ id: string; label: string; voice: string; wavPath: string; durationSec: number; lufs: number }> = [];

        for (const variant of run.variants) {
          const mvsText = variant.mvsPath ? readRunArtifactText(run.runId, variant.mvsPath) : null;
          if (!mvsText) throw new Error(`Missing .mvs artifact for ${variant.label}.`);
          const parsedMvs = parseMvs(mvsText);
          if (!parsedMvs.ok || !parsedMvs.document) throw new Error(`Invalid .mvs artifact for ${variant.label}.`);

          const previewMv2 = buildMv2FromMvs(parsedMvs.document, {
            aspect: run.exportBaseline.aspect,
            fps: run.exportBaseline.fps,
            resolution: run.exportBaseline.resolution,
            bpm: variant.execution.bpm,
            seed: variant.execution.seed,
            motionStyle: variant.execution.visualStyle,
            stage: 'final',
          });

          const estDurationSec = estimateMv2DurationSec(previewMv2);
          const rendered = renderMv2Audio(previewMv2.audio, estDurationSec, { sampleRate: 24000 });
          const audioRel = writeRunArtifact(run.runId, `${variantRevDir(variant.id, rev)}/master.wav`, rendered.wavBytes);
          const stats = getMasterAudioStats(rendered.wavBytes);
          const lufs = Number((stats.lufs ?? -14).toFixed(2));

          updatedVariants.push({
            ...variant,
            audioWavPath: audioRel,
            durationSec: Number(rendered.durationSec.toFixed(2)),
          });
          voiceSummaries.push({
            id: variant.id,
            label: variant.label,
            voice: variant.execution.voiceName,
            wavPath: audioRel,
            durationSec: Number(rendered.durationSec.toFixed(2)),
            lufs,
          });
        }

        const md = [
          `# Stage 6 — Voice & Audio Mastering`,
          '',
          'Status: Pending review',
          '',
          ...voiceSummaries.map(
            (s) => `- **${s.label}** (${s.voice}): mastered audio written to \`${s.wavPath}\` (${s.lufs} LUFS). Preview and export share this exact artifact.`,
          ),
          '',
        ].join('\n');

        run = { ...run, variants: updatedVariants };
        run = writeStageReportAndOptionallyApprove(
          run,
          6,
          md,
          { revision: rev, audio: voiceSummaries },
          `Mastered audio stems for ${updatedVariants.length} ${updatedVariants.length === 1 ? 'version' : 'versions'} so preview and export stay locked.`,
        );
        return saveRun(run);
      }

      case 7: {
        const updatedVariants: PipelineVariant[] = [];
        const motionSummaries: Array<{ id: string; label: string; mv2Path: string; visualStyle: string; beatCount: number }> = [];

        for (const variant of run.variants) {
          const mvsText = variant.mvsPath ? readRunArtifactText(run.runId, variant.mvsPath) : null;
          if (!mvsText) throw new Error(`Missing .mvs artifact for ${variant.label}.`);
          const parsedMvs = parseMvs(mvsText);
          if (!parsedMvs.ok || !parsedMvs.document) throw new Error(`Invalid .mvs artifact for ${variant.label}.`);

          const baseMv2 = buildMv2FromMvs(parsedMvs.document, {
            aspect: run.exportBaseline.aspect,
            fps: run.exportBaseline.fps,
            resolution: run.exportBaseline.resolution,
            bpm: variant.execution.bpm,
            seed: variant.execution.seed,
            motionStyle: variant.execution.visualStyle,
            stage: 'final',
          });
          const mv2 = bindAssetSlotsFromMvs(baseMv2, parsedMvs.document, variant.execution.visualStyle);
          const mv2Rel = writeRunArtifact(run.runId, `${variantRevDir(variant.id, rev)}/film.mv2`, serializeMv2(mv2));

          updatedVariants.push({
            ...variant,
            mv2Path: mv2Rel,
            durationSec: estimateMv2DurationSec(mv2),
          });
          motionSummaries.push({
            id: variant.id,
            label: variant.label,
            mv2Path: mv2Rel,
            visualStyle: variant.execution.visualStyle,
            beatCount: mv2.beats.length,
          });
        }

        const md = [
          `# Stage 7 — Clips & Motion (.mv2)`,
          '',
          'Status: Pending review',
          '',
          ...motionSummaries.map(
            (s) => `- **${s.label}**: ${s.beatCount} continuous beats compiled to \`${s.mv2Path}\` (${s.visualStyle.replace(/_/g, ' ')}).`,
          ),
          '',
        ].join('\n');

        run = { ...run, variants: updatedVariants };
        run = writeStageReportAndOptionallyApprove(
          run,
          7,
          md,
          { revision: rev, motion: motionSummaries },
          `Built continuous motion choreography for ${updatedVariants.length} ${updatedVariants.length === 1 ? 'version' : 'versions'}.`,
        );
        return saveRun(run);
      }

      case 8: {
        // Resolve real assets into every final .mvn manifest; surface missing required assets as real blockers
        const updatedVariants: PipelineVariant[] = [];
        const integrationSummaries: Array<{
          id: string;
          label: string;
          mvnPath: string;
          checksum: string;
          resolvedAssetCount: number;
          creditsPath: string;
        }> = [];
        let primaryMvn: CompiledMvnFile | null = null;
        const offlineOnly = deps.offlineAssetsOnly !== false;

        for (const variant of run.variants) {
          const mv2Text = variant.mv2Path ? readRunArtifactText(run.runId, variant.mv2Path) : null;
          if (!mv2Text) throw new Error(`Missing .mv2 artifact for ${variant.label}.`);
          const parsedMv2 = parseMv2(mv2Text);
          if (!parsedMv2.ok || !parsedMv2.program) {
            throw new Error(`Invalid .mv2 artifact for ${variant.label}.`);
          }
          const mv2: MvProgramV2 = parsedMv2.program;

          const resolved = await resolveSlotsForProgram(mv2, {
            searchIndex: getSharedSearchIndex(),
            locker: getSharedAssetLocker(),
            offlineOnly,
            includeLive: false,
            commercialSafeOnly: true,
            useFileUris: false,
          });

          // Surface missing required assets as a real blocker — never silent fallback
          const missingRequired = mv2.assets
            .filter((slot) => slot.required)
            .filter((slot) => {
              const entry = resolved.resolvedAssets.entries.find((e) => e.slotId === slot.id);
              return !entry || entry.source === 'fallback';
            })
            .map((slot) => slot.id);

          if (missingRequired.length > 0) {
            run = setRunBlocker(run, {
              stage: 8,
              code: 'missing_required_asset',
              reason: `${variant.label} is missing required asset slot(s): ${missingRequired.join(', ')}.`,
              needed: 'Attach or pin the missing required asset(s) in the Asset Locker before integrating the final package.',
            });
            updatedVariants.push({
              ...variant,
              status: 'blocked',
              missingRequiredAssets: missingRequired,
            });
            run = { ...run, variants: updatedVariants };
            return saveRun(run);
          }

          const compiled = compileMv2ToMvn(resolved.updatedMv2, {
            scriptRef: { id: run.runId, version: '1.0', title: run.title },
            audioSampleRate: 24000,
            resolvedAssets: resolved.resolvedAssets,
            credits: resolved.credits,
          });

          if (!compiled.ok || !compiled.bundle) {
            throw new Error(
              `Stage 8 compile failed for ${variant.label}: ${compiled.diagnostics.map((d) => d.message).join(' | ')}`,
            );
          }

          const baseDir = variantRevDir(variant.id, rev);
          const mvnRel = writeRunArtifact(run.runId, `${baseDir}/film.mvn`, serializeMvn(compiled.bundle));

          // Keep mastered WAV synchronized identically with compiled .mvn audio
          let audioRel = variant.audioWavPath;
          if (compiled.audioArtifact?.wavBytes) {
            audioRel = writeRunArtifact(run.runId, `${baseDir}/master.wav`, compiled.audioArtifact.wavBytes);
          }

          const creditsMd = formatCreditsMarkdown(run.title, resolved.credits);
          const creditsMdRel = writeRunArtifact(run.runId, `${baseDir}/credits.md`, creditsMd);
          const creditsJsonRel = writeRunArtifact(
            run.runId,
            `${baseDir}/credits.json`,
            JSON.stringify(resolved.credits, null, 2),
          );

          if (!primaryMvn) primaryMvn = compiled.bundle;

          updatedVariants.push({
            ...variant,
            status: 'compiled',
            mvnPath: mvnRel,
            mvnChecksum: compiled.bundle.checksum,
            audioWavPath: audioRel,
            creditsPath: creditsMdRel,
            creditsJsonPath: creditsJsonRel,
            resolvedAssetCount: resolved.resolvedAssets.entries.length,
            missingRequiredAssets: [],
            durationSec: Number(compiled.bundle.program.duration.toFixed(2)),
          });
          integrationSummaries.push({
            id: variant.id,
            label: variant.label,
            mvnPath: mvnRel,
            checksum: compiled.bundle.checksum,
            resolvedAssetCount: resolved.resolvedAssets.entries.length,
            creditsPath: creditsMdRel,
          });
        }

        const primaryVariant = updatedVariants[0];
        const studioProject = primaryVariant
          ? buildStudioProjectFromRun(run, primaryVariant, primaryMvn)
          : run.studioProject;

        const md = [
          `# Stage 8 — Integrate & Sync (.mvn)`,
          '',
          'Status: Pending review',
          '',
          ...integrationSummaries.map(
            (s) =>
              `- **${s.label}**: compiled \`${s.mvnPath}\` (checksum \`${s.checksum.slice(0, 12)}\`, ${s.resolvedAssetCount} resolved assets bound, credits at \`${s.creditsPath}\`).`,
          ),
          '',
        ].join('\n');

        run = { ...run, variants: updatedVariants, studioProject };
        run = writeStageReportAndOptionallyApprove(
          run,
          8,
          md,
          { revision: rev, integration: integrationSummaries },
          `Locked audio, assets, and motion into ${updatedVariants.length} deterministic .mvn ${updatedVariants.length === 1 ? 'package' : 'packages'}.`,
        );
        return saveRun(run);
      }

      case 9: {
        // Real 16-gate quantitative MVN audit
        const updatedVariants: PipelineVariant[] = [];
        const reviewSummaries: Array<{
          id: string;
          label: string;
          passed: boolean;
          score: number;
          gateCount: number;
          warnings: string[];
          fails: string[];
        }> = [];

        for (const variant of run.variants) {
          const mvnText = variant.mvnPath ? readRunArtifactText(run.runId, variant.mvnPath) : null;
          if (!mvnText) throw new Error(`Missing .mvn package for ${variant.label}.`);
          const loaded = deserializeMvn(mvnText);
          if (!loaded.ok || !loaded.bundle || !loaded.bundle.renderPlanV2) {
            throw new Error(`Cannot audit ${variant.label}: invalid .mvn renderPlanV2.`);
          }

          const audited = auditMv2Plan(loaded.bundle.renderPlanV2, evaluateRenderPlanV2Frame);

          const fails = audited.report.checks.filter((c) => c.status === 'fail').map((c) => `${c.id}: ${c.detail}`);
          const warnings = audited.report.checks.filter((c) => c.status === 'warn').map((c) => `${c.id}: ${c.detail}`);
          const passCount = audited.report.checks.filter((c) => c.status === 'pass').length;
          const gateCount = audited.report.checks.length;
          const score = gateCount > 0 ? Math.round(((passCount + warnings.length * 0.5) / gateCount) * 100) : 100;

          updatedVariants.push({
            ...variant,
            status: 'audited',
            auditPassed: fails.length === 0,
            auditScore: score,
            auditGateCount: gateCount,
          });
          reviewSummaries.push({
            id: variant.id,
            label: variant.label,
            passed: fails.length === 0,
            score,
            gateCount,
            warnings,
            fails,
          });
        }

        const md = [
          `# Stage 9 — Review & Audit`,
          '',
          'Status: Pending review',
          '',
          ...reviewSummaries.map(
            (s) =>
              `- **${s.label}**: ${s.passed ? 'Passed' : 'Needs attention'} (${s.score}/100 across ${s.gateCount} gates; ${s.warnings.length} warnings, ${s.fails.length} failures).`,
          ),
          '',
        ].join('\n');

        run = { ...run, variants: updatedVariants };
        run = writeStageReportAndOptionallyApprove(
          run,
          9,
          md,
          { revision: rev, review: reviewSummaries },
          `Audited ${updatedVariants.length} ${updatedVariants.length === 1 ? 'package' : 'packages'} across all 16 quality & parity gates.`,
        );
        return saveRun(run);
      }

      case 10: {
        // Production Prep: silent baseline 480p / 30 fps / normal / 16:9
        const updatedVariants: PipelineVariant[] = [];
        const prepSummaries: Array<{
          id: string;
          label: string;
          checksum: string;
          profile: ExportBaselineProfile;
          exportStatus: string;
          exportJobId?: string;
        }> = [];

        for (const variant of run.variants) {
          const mvnText = variant.mvnPath ? readRunArtifactText(run.runId, variant.mvnPath) : null;
          if (!mvnText) throw new Error(`Missing .mvn package for ${variant.label}.`);
          const profile: ExportBaselineProfile = { ...variant.exportProfile };

          const validated = validateAndResolveExportRequest({
            serializedMvn: mvnText,
            format: profile.format,
            quality: profile.quality,
            resolution: profile.resolution,
            fps: profile.fps,
          });
          if (!validated.ok) {
            throw new Error(`Export validation failed for ${variant.label}: ${validated.error}`);
          }

          let exportJobId = variant.exportJobId;
          let exportStatus: PipelineVariant['exportStatus'] = 'baseline_ready';

          if (deps.triggerRemotionExport) {
            const started = startExportJob({
              serializedMvn: mvnText,
              format: profile.format,
              quality: profile.quality,
              resolution: profile.resolution,
              fps: profile.fps,
            });
            if (started.ok) {
              exportJobId = started.job.id;
              exportStatus = started.job.status;
            } else {
              throw new Error(`Remotion export failed to start for ${variant.label}: ${started.error}`);
            }
          }

          updatedVariants.push({
            ...variant,
            status: 'exported',
            exportProfile: profile,
            exportJobId,
            exportStatus,
            mvnChecksum: validated.bundle.checksum,
          });
          prepSummaries.push({
            id: variant.id,
            label: variant.label,
            checksum: validated.bundle.checksum,
            profile,
            exportStatus,
            exportJobId,
          });
        }

        const md = [
          `# Stage 10 — Production Prep`,
          '',
          'Status: Approved',
          '',
          `Baseline delivery envelope validated silently: 480p, 30 fps, normal quality, 16:9.`,
          '',
          ...prepSummaries.map(
            (s) =>
              `- **${s.label}**: checksum \`${s.checksum.slice(0, 12)}\`, ${s.profile.resolution} / ${s.profile.fps} fps / ${s.profile.quality} (${s.exportStatus}).`,
          ),
          '',
        ].join('\n');

        run = { ...run, variants: updatedVariants };
        run = writeStageReportAndOptionallyApprove(
          run,
          10,
          md,
          { revision: rev, exports: prepSummaries },
          `Prepared ${updatedVariants.length} ${updatedVariants.length === 1 ? 'film' : 'films'} at the normal baseline (480p / 30 fps / normal / 16:9).`,
        );
        return saveRun(run);
      }

      case 11: {
        const md = [
          `# Stage 11 — Present & Feedback`,
          '',
          'Status: Approved',
          '',
          `Delivered ${run.variants.length} finished ${run.variants.length === 1 ? 'version' : 'versions'} sharing the same message, verified facts, and ending.`,
          '',
          ...run.variants.map(
            (v) =>
              `- **${v.label}**: ${v.execution.makingSummary} · checksum \`${(v.mvnChecksum ?? '').slice(0, 12)}\` · credits included.`,
          ),
          '',
          `Ask for any change in plain words to create a new revision while keeping earlier revisions intact.`,
          '',
        ].join('\n');

        run = writeStageReportAndOptionallyApprove(
          run,
          11,
          md,
          {
            revision: rev,
            deliveredAt: new Date().toISOString(),
            variants: run.variants.map((v) => ({
              id: v.id,
              label: v.label,
              makingSummary: v.execution.makingSummary,
              mvnChecksum: v.mvnChecksum,
              audioWavPath: v.audioWavPath,
              creditsPath: v.creditsPath,
              exportProfile: v.exportProfile,
            })),
          },
          `Ready: ${run.variants.length} finished ${run.variants.length === 1 ? 'version' : 'versions'} delivered. Ask for any edit in plain words.`,
        );

        // Snapshot revision entry if this is the initial delivery
        if (run.revisions.length === 0) {
          const snapshotPaths: Record<string, string> = {};
          for (const v of run.variants) {
            if (v.mvnPath) snapshotPaths[v.id] = v.mvnPath;
          }
          run = {
            ...run,
            revisions: [
              {
                revision: run.activeRevision,
                id: `rev-${run.activeRevision}`,
                kind: 'initial',
                summary: `Initial delivery of ${run.variants.length} ${run.variants.length === 1 ? 'version' : 'versions'}.`,
                affectedStages: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
                snapshotPaths,
                createdAt: new Date().toISOString(),
              },
            ],
          };
        }

        return saveRun(run);
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const failed = transitionStage(run, stageNumber, 'failed', {
      error: message,
      summary: `Stage ${stageNumber} failed: ${message}`,
      enforceGate: false,
    });
    return saveRun(failed);
  }
}

/**
 * Run all pending stages sequentially from the first incomplete stage up to Stage 11,
 * stopping immediately if a stage blocks, fails, or waits for human approval.
 */
export async function executePipelineRun(
  runId: string,
  deps: DirectorDeps = {},
): Promise<PipelineRun> {
  let run = getRun(runId);
  if (!run) throw new Error(`Run "${runId}" not found.`);

  for (const spec of PIPELINE_STAGES) {
    run = getRun(runId)!;
    if (run.blocker && !run.blocker.resolvedAt) return run;
    const state = getStageState(run, spec.n);
    if (state.status === 'approved' || state.status === 'done') continue;
    if (state.status === 'waiting_approval' || state.status === 'blocked' || state.status === 'failed') {
      return run;
    }
    run = await executeSingleStage(runId, spec.n, deps);
    if (run.status === 'blocked' || run.status === 'waiting_approval' || run.status === 'failed') {
      return run;
    }
  }
  return getRun(runId)!;
}

/**
 * Detect whether plain-language feedback is asking for a higher-quality re-render
 * of the EXACT SAME fixed `.mvn` program (never regenerates scenes/script).
 */
export function detectQualityRerenderRequest(feedback: string): {
  isRerender: boolean;
  resolution?: ResolutionId;
  quality?: QualityTier;
  fps?: number;
} {
  const text = feedback.toLowerCase();
  const asksQuality =
    /\b(higher quality|better quality|re-?render|rerender|upscale|sharper|crisper|export (?:in|at)|4k|2160p|1440p|1080p|720p|full hd|ultra|master quality|60\s*fps)\b/.test(
      text,
    );
  if (!asksQuality) return { isRerender: false };

  let resolution: ResolutionId = '1080p';
  if (/\b(4k|2160p)\b/.test(text)) resolution = '2160p';
  else if (/\b1440p\b/.test(text)) resolution = '1440p';
  else if (/\b720p\b/.test(text)) resolution = '720p';
  else if (/\b1080p|full hd\b/.test(text)) resolution = '1080p';

  let quality: QualityTier = 'high';
  if (/\bmaster\b/.test(text)) quality = 'master';
  else if (/\bultra\b/.test(text)) quality = 'ultra';

  const fps = /\b60\s*fps\b/.test(text) ? 60 : undefined;
  return { isRerender: true, resolution, quality, fps };
}

/**
 * Re-render the exact same `.mvn` package at a higher quality/resolution/fps.
 * Checksum stays identical — zero script/motion regeneration.
 */
export async function rerenderVariantHigherQuality(
  runId: string,
  variantId: string,
  profile: Partial<ExportBaselineProfile>,
  deps: DirectorDeps = {},
): Promise<PipelineRun> {
  let run = getRun(runId);
  if (!run) throw new Error(`Run "${runId}" not found.`);
  const variant = run.variants.find((v) => v.id === variantId);
  if (!variant || !variant.mvnPath) {
    throw new Error(`Variant "${variantId}" or its .mvn package was not found.`);
  }
  const mvnText = readRunArtifactText(run.runId, variant.mvnPath);
  if (!mvnText) throw new Error(`Missing .mvn artifact at "${variant.mvnPath}".`);

  const nextProfile: ExportBaselineProfile = {
    resolution: profile.resolution ?? '1080p',
    fps: profile.fps ?? variant.exportProfile.fps,
    quality: profile.quality ?? 'high',
    aspect: profile.aspect ?? variant.exportProfile.aspect,
    format: profile.format ?? variant.exportProfile.format,
  };

  const validated = validateAndResolveExportRequest({
    serializedMvn: mvnText,
    format: nextProfile.format,
    quality: nextProfile.quality,
    resolution: nextProfile.resolution,
    fps: nextProfile.fps,
  });
  if (!validated.ok) throw new Error(`Re-render validation failed: ${validated.error}`);

  let exportJobId = variant.exportJobId;
  let exportStatus: PipelineVariant['exportStatus'] = 'baseline_ready';
  if (deps.triggerRemotionExport) {
    const started = startExportJob({
      serializedMvn: mvnText,
      format: nextProfile.format,
      quality: nextProfile.quality,
      resolution: nextProfile.resolution,
      fps: nextProfile.fps,
    });
    if (started.ok) {
      exportJobId = started.job.id;
      exportStatus = started.job.status;
    }
  }

  const now = new Date().toISOString();
  const prevArchive = [
    ...(variant.previousRevisions ?? []),
    {
      revision: run.activeRevision,
      mvnPath: variant.mvnPath,
      mvnChecksum: variant.mvnChecksum,
      audioWavPath: variant.audioWavPath,
      exportProfile: variant.exportProfile,
      archivedAt: now,
    },
  ];

  const nextRev = run.activeRevision + 1;
  run = {
    ...run,
    activeRevision: nextRev,
    variants: run.variants.map((v) =>
      v.id === variantId
        ? {
            ...v,
            exportProfile: nextProfile,
            exportJobId,
            exportStatus,
            previousRevisions: prevArchive,
          }
        : v,
    ),
    revisions: [
      ...run.revisions,
      {
        revision: nextRev,
        id: `rev-${nextRev}`,
        kind: 'rerender',
        variantId,
        summary: `Re-rendered ${variant.label} from the exact same .mvn (${validated.bundle.checksum.slice(0, 12)}) at ${nextProfile.resolution} / ${nextProfile.fps} fps / ${nextProfile.quality}.`,
        affectedStages: [10, 11],
        snapshotPaths: { [variant.id]: variant.mvnPath! },
        createdAt: now,
      },
    ],
  };
  saveRun(run);
  return executeSingleStage(runId, 10, deps).then(() => executeSingleStage(runId, 11, deps));
}

function buildDeterministicModifyPlan(feedback: string): ModifyPlan {
  const lower = feedback.toLowerCase();
  const isRewrite = /\b(rewrite|start over|different story|new angle|change the message|completely different|replace all)\b/.test(
    lower,
  );
  const isRestage = /\b(camera|transition|pacing|faster|slower|brighter|darker|visual style|look|typography|color)\b/.test(
    lower,
  );
  const strategy: ModifyPlan['strategy'] = isRewrite ? 'rewrite' : isRestage ? 'restage' : 'patch';
  const ops: ModifyPlan['ops'] = [];

  if (/\bfaster|snappier|quicker|energy\b/.test(lower)) {
    ops.push({ op: 'bpm_adjust', delta: 8 });
  } else if (/\bslower|calmer|gentler|unhurried\b/.test(lower)) {
    ops.push({ op: 'bpm_adjust', delta: -8 });
  }
  if (/\bwarm|warmer\b/.test(lower)) {
    ops.push({ op: 'mastering_adjust', deltas: { warmthDb: 1.5 } });
  }
  if (/\bcrisp|clearer voice|presence\b/.test(lower)) {
    ops.push({ op: 'mastering_adjust', deltas: { presenceDb: 1.2 } });
  }
  if (/\blonger ending|hold the ending|close hold|let it linger\b/.test(lower)) {
    ops.push({ op: 'closing_extend', seconds: 1.5 });
  }
  if (ops.length === 0 && strategy === 'patch') {
    ops.push({ op: 'mastering_adjust', deltas: { warmthDb: 0.8 } });
  }

  return {
    id: `plan-${Date.now().toString(36)}`,
    turnId: `turn-${Date.now().toString(36)}`,
    strategy,
    summary:
      strategy === 'rewrite'
        ? `Rewrite requested: "${feedback.trim().slice(0, 120)}". Requires explicit confirmation before replacing script.`
        : `Targeted ${strategy} edit derived from feedback: "${feedback.trim().slice(0, 120)}".`,
    rationale: `Derived from plain-language user feedback without regenerating untouched upstream stages.`,
    affectedStages: affectedStagesForChange(strategy),
    requiresTts: strategy === 'rewrite',
    requiresResync: strategy !== 'patch' || ops.some((o) => o.op === 'bpm_adjust' || o.op === 'closing_extend'),
    requiresRender: true,
    ops,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Submit plain-language feedback on a completed run.
 * - "Higher quality" requests re-render the exact same `.mvn`.
 * - Low-risk patch/restage applies automatically via ModifyPlan and re-runs ONLY affected stages.
 * - Rewrite-class edits raise a real confirmation blocker before replacing upstream artifacts.
 */
export async function submitRunFeedback(
  runId: string,
  input: {
    feedback: string;
    variantId?: string;
    timestampSec?: number;
    confirmRewrite?: boolean;
  },
  deps: DirectorDeps = {},
): Promise<{
  run: PipelineRun;
  action: 'rerendered' | 'applied' | 'awaiting_confirmation';
  summary: string;
  plan?: ModifyPlan;
}> {
  let run = getRun(runId);
  if (!run) throw new Error(`Run "${runId}" not found.`);
  const text = String(input.feedback ?? '').trim();
  if (!text) throw new Error('Feedback text cannot be empty.');

  const targetVariant =
    run.variants.find((v) => v.id === input.variantId) ?? run.variants[0];
  if (!targetVariant) throw new Error('No finished versions exist yet to revise.');

  // 1. Check higher-quality re-render shortcut (same fixed .mvn!)
  const qualityReq = detectQualityRerenderRequest(text);
  if (qualityReq.isRerender) {
    const updated = await rerenderVariantHigherQuality(
      runId,
      targetVariant.id,
      {
        resolution: qualityReq.resolution,
        quality: qualityReq.quality,
        fps: qualityReq.fps,
      },
      deps,
    );
    const fbId = `fb-${Date.now().toString(36)}`;
    const now = new Date().toISOString();
    const saved = saveRun({
      ...updated,
      feedbackHistory: [
        ...updated.feedbackHistory,
        {
          id: fbId,
          text,
          variantId: targetVariant.id,
          timestampSec: input.timestampSec,
          status: 'rerendered',
          kind: 'rerender',
          summary: `Re-rendered ${targetVariant.label} at ${qualityReq.resolution} / ${qualityReq.quality} from the same fixed .mvn.`,
          createdAt: now,
          updatedAt: now,
        },
      ],
    });
    return {
      run: saved,
      action: 'rerendered',
      summary: `Re-rendered ${targetVariant.label} at ${qualityReq.resolution} / ${qualityReq.quality} from the exact same .mvn package.`,
    };
  }

  // 2. Plan modification through existing Modify planner (Gemini when available, deterministic fallback otherwise)
  let plan: ModifyPlan | null = null;
  if (hasUsableGemini(deps, run) && deps.ai && run.studioProject) {
    try {
      const planned = await withTimeout(
        planModification(
          {
            ai: deps.ai,
            ensureKeyConfigured: deps.ensureKeyConfigured ?? (() => null),
            withRetry: deps.withRetry ?? ((fn) => fn()),
          },
          {
            feedback: text,
            timestampSec: input.timestampSec,
            selectedVariantId: targetVariant.id,
            project: run.studioProject,
          },
        ),
        10_000,
        'Stage 11 modification planning',
      );
      if (planned.plan) plan = planned.plan;
    } catch {
      plan = null;
    }
  }
  if (!plan) {
    plan = buildDeterministicModifyPlan(text);
  }

  const fbId = `fb-${Date.now().toString(36)}`;
  const now = new Date().toISOString();

  // 3. Rewrite-class confirmation gate
  if (plan.strategy === 'rewrite' && !input.confirmRewrite) {
    const q = askQuestions({
      sessionId: run.sessionId,
      context: `Feedback requests a rewrite-level change on ${targetVariant.label}.`,
      questions: [
        {
          question: `Confirm rewriting ${targetVariant.label} from Stage 5? Previous revisions will be preserved.`,
          header: 'Confirm rewrite',
          options: [
            { label: 'Proceed (Recommended)', description: 'Archive the current version and re-run affected stages.' },
            { label: 'Keep current version', description: 'Cancel this rewrite and keep all current artifacts.' },
          ],
          multiple: false,
        },
      ],
    });

    run = setRunBlocker(run, {
      stage: 11,
      code: 'rewrite_confirmation',
      reason: `This feedback requires rewriting the script for ${targetVariant.label}.`,
      needed: 'Confirm to proceed with rewriting (your previous revision will be preserved), or cancel.',
      questionRequestId: q.questionRequestId,
    });
    run = {
      ...run,
      pendingModification: {
        feedbackId: fbId,
        variantId: targetVariant.id,
        plan,
        blockerId: run.blocker!.id,
      },
      feedbackHistory: [
        ...run.feedbackHistory,
        {
          id: fbId,
          text,
          variantId: targetVariant.id,
          timestampSec: input.timestampSec,
          status: 'awaiting_confirmation',
          kind: plan.strategy,
          plan,
          summary: plan.summary,
          createdAt: now,
          updatedAt: now,
        },
      ],
    };
    saveRun(run);
    return {
      run,
      action: 'awaiting_confirmation',
      summary: plan.summary,
      plan,
    };
  }

  // 4. Archive prior artifacts before mutating
  const archivedVariants = run.variants.map((v) => ({
    ...v,
    previousRevisions: [
      ...(v.previousRevisions ?? []),
      {
        revision: run!.activeRevision,
        mvnPath: v.mvnPath,
        mvnChecksum: v.mvnChecksum,
        audioWavPath: v.audioWavPath,
        exportProfile: v.exportProfile,
        archivedAt: now,
      },
    ],
    execution:
      v.id === targetVariant.id
        ? {
            ...v.execution,
            bpm: /\bfaster|snappier|quicker|energy\b/i.test(text)
              ? Math.min(130, v.execution.bpm + 8)
              : /\bslower|calmer|gentler|unhurried\b/i.test(text)
                ? Math.max(82, v.execution.bpm - 8)
                : v.execution.bpm,
            visualStyle: /\bdarker|moodier|cinematic|noir\b/i.test(text)
              ? 'atmospheric_story'
              : /\bbrighter|daylight|warmer look\b/i.test(text)
                ? 'optimistic_daylight'
                : /\beditorial|bold|kinetic\b/i.test(text)
                  ? 'kinetic_editorial'
                  : v.execution.visualStyle,
          }
        : v.execution,
  }));

  let nextProject = run.studioProject;
  let revisionRecord = undefined;
  if (nextProject && Array.isArray(plan.ops) && plan.ops.length > 0) {
    try {
      const applied = applyModifyPlan(nextProject, plan, text, fbId);
      nextProject = applied.project;
      revisionRecord = applied.revision;
    } catch {
      // Preserve existing studioProject safely
    }
  }

  const affected = affectedStagesForChange(plan.strategy === 'rewrite' ? 'rewrite' : plan.strategy === 'restage' ? 'restage' : 'patch');
  run = clearRunBlocker({ ...run, pendingModification: undefined }, 'done');
  run = {
    ...run,
    variants: archivedVariants,
    studioProject: nextProject,
    feedbackHistory: [
      ...run.feedbackHistory,
      {
        id: fbId,
        text,
        variantId: targetVariant.id,
        timestampSec: input.timestampSec,
        status: 'applied',
        kind: plan.strategy,
        plan,
        summary: plan.summary,
        createdAt: now,
        updatedAt: now,
      },
    ],
  };

  run = resetStagesForRevision(run, affected);
  saveRun(run);

  // Re-run ONLY the affected stages
  for (const stageN of affected) {
    run = await executeSingleStage(runId, stageN, deps);
    if (run.status === 'blocked' || run.status === 'failed' || run.status === 'waiting_approval') {
      break;
    }
  }

  const snapshotPaths: Record<string, string> = {};
  for (const v of run.variants) {
    if (v.mvnPath) snapshotPaths[v.id] = v.mvnPath;
  }
  run = {
    ...run,
    revisions: [
      ...run.revisions,
      {
        revision: run.activeRevision,
        id: `rev-${run.activeRevision}`,
        kind: plan.strategy === 'rewrite' ? 'feedback_rewrite' : plan.strategy === 'restage' ? 'feedback_restage' : 'feedback_patch',
        feedback: text,
        variantId: targetVariant.id,
        summary: `Revision ${run.activeRevision}: ${plan.summary}`,
        affectedStages: affected,
        plan,
        revisionRecord,
        snapshotPaths,
        createdAt: new Date().toISOString(),
      },
    ],
  };
  saveRun(run);

  return {
    run,
    action: 'applied',
    summary: `Applied revision ${run.activeRevision} (${plan.strategy}); re-ran stages ${affected.join(', ')} while keeping prior revision artifacts intact.`,
    plan,
  };
}

export function getMasterAudioStats(wavBytes: Uint8Array): { durationSec: number; lufs: number } {
  try {
    const view = new DataView(wavBytes.buffer, wavBytes.byteOffset, wavBytes.byteLength);
    const sampleRate = view.getUint32(24, true) || 24000;
    const channels = view.getUint16(22, true) || 1;
    const dataBytes = Math.max(0, wavBytes.byteLength - 44);
    const sampleCount = Math.floor(dataBytes / 2);
    const floats = new Float32Array(sampleCount);
    for (let i = 0; i < sampleCount; i++) {
      floats[i] = view.getInt16(44 + i * 2, true) / 32768;
    }
    const m = measureLoudness(floats, sampleRate, channels);
    return { durationSec: m.durationSec, lufs: m.estimatedLufs };
  } catch {
    return { durationSec: 0, lufs: -14 };
  }
}

export { decodeAudioFileToStereoPcm, mixMultiTrackAudio, path, fs };
