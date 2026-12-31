import type { GoogleGenAI } from '@google/genai';
import { buildModifyContext, sanitizeModifyPlan } from '../../src/engine/studio/modify.ts';
import type { ModifyPlan } from '../../src/engine/studio/modifyTypes.ts';
import type { StudioProject } from '../../src/engine/studio/types.ts';

export const MODIFY_PLAN_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    strategy: {
      type: 'string',
      enum: ['patch', 'rewrite', 'restage'],
    },
    summary: { type: 'string' },
    rationale: { type: 'string' },
    affectedStages: {
      type: 'array',
      items: { type: 'integer' },
    },
    requiresTts: { type: 'boolean' },
    requiresResync: { type: 'boolean' },
    requiresRender: { type: 'boolean' },
    restageFromStage: { type: 'integer' },
    ops: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          op: {
            type: 'string',
            enum: [
              'mastering_set',
              'mastering_adjust',
              'bpm_set',
              'bpm_adjust',
              'aspect_set',
              'voice_set',
              'style_set',
              'program_meta_set',
              'act_set',
              'closing_extend',
              'movement_set',
              'movements_replace',
              'script_meta_set',
              'decision_set',
              'feedback_resolve',
            ],
          },
          value: { type: 'object' },
          deltas: {
            type: 'object',
            properties: {
              warmthDb: { type: 'number' },
              presenceDb: { type: 'number' },
              airDb: { type: 'number' },
              deEsserAmount: { type: 'number' },
              compressionAmount: { type: 'number' },
              roomMix: { type: 'number' },
              bedLevel: { type: 'number' },
              bedDucking: { type: 'number' },
              outputTrimDb: { type: 'number' },
            },
          },
          delta: { type: 'number' },
          seconds: { type: 'number' },
          voiceName: { type: 'string' },
          ttsModel: { type: 'string' },
          motionStyle: { type: 'string' },
          title: { type: 'string' },
          subtitle: { type: 'string' },
          actIndex: { type: 'integer' },
          actId: { type: 'string' },
          movementIndex: { type: 'integer' },
          movementId: { type: 'string' },
          patch: { type: 'object' },
          movements: { type: 'array', items: { type: 'object' } },
          creativeDirection: { type: 'object' },
          feedbackId: { type: 'string' },
          status: { type: 'string', enum: ['open', 'resolved'] },
        },
        required: ['op'],
      },
    },
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          header: { type: 'string' },
          options: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                description: { type: 'string' },
              },
              required: ['label', 'description'],
            },
          },
          multiple: { type: 'boolean' },
        },
        required: ['question', 'header', 'options', 'multiple'],
      },
    },
  },
  required: ['strategy', 'summary', 'rationale', 'affectedStages', 'ops'],
} as const;

const MODIFY_PLANNER_SYSTEM_INSTRUCTION = `You are the Moven Studio Modification Planner.
Your job is to turn user or viewer feedback on a finished or in-progress film into a strict, minimal, reversible ModifyPlan JSON object.

STRATEGY CLASSIFICATION:
1. "patch" — local reversible tweaks that keep claims, structure, and approved intent intact (EQ/warmth/mastering, BPM nudge 82-130, act title/subtitle/transition, closing hold, pause ms, typography copy, resolve a feedback note).
2. "rewrite" — changes spoken prose, movement structure, act sequence, metaphor execution, or variant direction while corePromise and verified facts remain true. Emit movement_set or movements_replace; set requiresResync=true and requiresTts=true.
3. "restage" — feedback invalidates an upstream stage (new verified facts -> stage 3, changed audience/purpose/method -> stage 1 or 2, new references, or contradiction in approved intent). Set restageFromStage (1..11) and explain cleanly; never silently patch a wrong fact.

HARD RULES:
- Emit ONLY whitelisted ops: mastering_set, mastering_adjust, bpm_set, bpm_adjust, aspect_set, voice_set, style_set, program_meta_set, act_set, closing_extend, movement_set, movements_replace, script_meta_set, decision_set, feedback_resolve.
- For mastering_adjust, put numeric adjustments inside "deltas" using exact field names: warmthDb, presenceDb, airDb, deEsserAmount, compressionAmount, roomMix, bedLevel, bedDucking, outputTrimDb.
- For mastering_set, put exact fields inside "value" (same numeric names plus optional space/bed enums).
- For bpm_adjust, use {"op":"bpm_adjust","delta":4}. For bpm_set, note schema uses numeric value or prefer bpm_adjust.
- Preserve corePromise and verified facts unless restaging.
- When decision.purpose is "product_ad", keep spoken/display copy completely free of technical jargon regardless of underlying stack.
- Never recommend, enforce, pad, or compress toward any runtime, minute limit, word quota, or duration target.
- If feedback is genuinely ambiguous between two incompatible films, leave ops empty and emit questions[] (2-4 concise options each, at most one "(Recommended)" first option, never include "Type your own answer").
- Never emit checksums or snapshots; the deterministic server engine computes them.`;

export interface PlanModificationDeps {
  ai: GoogleGenAI;
  ensureKeyConfigured: () => string | null;
  withRetry: <T>(fn: () => Promise<T>, maxAttempts?: number) => Promise<T>;
}

export async function planModification(
  deps: PlanModificationDeps,
  params: {
    feedback: string;
    feedbackId?: string;
    timestampSec?: number;
    selectedVariantId?: string;
    project: StudioProject;
  }
): Promise<{ plan: ModifyPlan; suggestion: string }> {
  const keyErr = deps.ensureKeyConfigured();
  if (keyErr) {
    const err = new Error(keyErr) as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const feedback = String(params.feedback ?? '').trim();
  if (!feedback) {
    const err = new Error('Enter a feedback note to generate a modification plan.') as Error & {
      status?: number;
    };
    err.status = 400;
    throw err;
  }

  const compactContext = buildModifyContext(params.project, feedback, {
    feedbackId: params.feedbackId,
    timestampSec: params.timestampSec,
    selectedVariantId: params.selectedVariantId,
  });

  const prompt = [
    'CURRENT PROJECT CONTEXT (compact, no base64 audio):',
    JSON.stringify(compactContext, null, 2),
    '',
    'USER / VIEWER FEEDBACK TO PLAN:',
    feedback,
    typeof params.timestampSec === 'number'
      ? `Pinned timestamp: ${params.timestampSec.toFixed(1)}s`
      : '',
    params.selectedVariantId ? `Selected variant: ${params.selectedVariantId}` : '',
    '',
    'Return a strict JSON ModifyPlan matching the schema.',
  ]
    .filter(Boolean)
    .join('\n');

  const interaction = await deps.withRetry(() =>
    deps.ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction: MODIFY_PLANNER_SYSTEM_INSTRUCTION,
      input: prompt,
      generation_config: { thinking_level: 'high' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: MODIFY_PLAN_RESPONSE_SCHEMA,
      },
      store: false,
    })
  );

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('Modification planner returned empty output.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Modification planner returned invalid JSON.');
  }

  const turnId =
    params.feedbackId || `turn-${(params.project.revisions?.length ?? 0) + 1}`;
  const plan = sanitizeModifyPlan(parsed, params.project, turnId);
  const suggestion = plan.rationale
    ? `${plan.summary} ${plan.rationale}`
    : plan.summary;

  return { plan, suggestion };
}
