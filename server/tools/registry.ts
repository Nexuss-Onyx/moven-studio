import { z } from 'zod';
import type { MvProgramV2, MvV2AssetKind } from '../../src/engine/mv/v2/schema.ts';
import { formatCreditsMarkdown } from '../../src/engine/assets/credits.ts';
import { applyModifyPlan, rollbackToRevision } from '../../src/engine/studio/modify.ts';
import type {
  ClarificationQuestion,
  ModifyPlan,
  QuestionAnswerItem,
  RevisionRecord,
} from '../../src/engine/studio/modifyTypes.ts';
import type { StudioProject } from '../../src/engine/studio/types.ts';
import { generateSfxWav } from '../movenAssets/audioGen.ts';
import {
  generateBackgroundSvg,
  generateCubeLut,
  generateDisplacementSvg,
  generateNoiseSvg,
  generateOverlaySvg,
} from '../movenAssets/generators.ts';
import { getSharedAssetLocker } from '../movenAssets/locker.ts';
import { getSharedSearchIndex } from '../movenAssets/sharedIndex.ts';
import { resolveSlotsForProgram } from '../movenAssets/slotResolver.ts';
import type { CategoryId, ResourceKind } from '../movenAssets/types.ts';
import {
  MODIFY_PLAN_RESPONSE_SCHEMA,
  planModification,
  type PlanModificationDeps,
} from './modifyPlanner.ts';
import { answerQuestion, askQuestions } from './questionStore.ts';
import {
  appendReport,
  approveReport,
  listReports,
  readReport,
  writeReport,
} from './reportStore.ts';

export interface ToolDefinition {
  name: string;
  alias?: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface RegisteredTool extends ToolDefinition {
  handler: (input: unknown, deps: PlanModificationDeps) => Promise<unknown> | unknown;
}

const sessionIdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/);

const questionSchema = z.object({
  sessionId: sessionIdSchema,
  context: z.string().optional(),
  questions: z
    .array(
      z.object({
        question: z.string().min(1),
        header: z.string().min(1).max(30),
        options: z
          .array(
            z.object({
              label: z.string().min(1),
              description: z.string(),
            })
          )
          .min(2)
          .max(4),
        multiple: z.boolean(),
      })
    )
    .min(1),
});

const readReportSchema = z.object({
  sessionId: sessionIdSchema,
  name: z.string().min(1),
  requireApproved: z.boolean().optional(),
});

const writeReportSchema = z.object({
  sessionId: sessionIdSchema,
  name: z.string().min(1),
  markdown: z.string(),
  json: z.unknown().optional(),
});

const appendReportSchema = z.object({
  sessionId: sessionIdSchema,
  name: z.string().min(1),
  markdown: z.string().default(''),
  turnLogRow: z.string().optional(),
});

const approveReportSchema = z.object({
  sessionId: sessionIdSchema,
  name: z.string().min(1),
  approver: z.string().optional(),
});

const listReportsSchema = z.object({
  sessionId: sessionIdSchema,
});

const planModificationSchema = z.object({
  feedback: z.string().min(1),
  feedbackId: z.string().optional(),
  timestampSec: z.number().optional(),
  selectedVariantId: z.string().optional(),
  project: z.record(z.string(), z.unknown()),
});

const applyModificationSchema = z.object({
  project: z.record(z.string(), z.unknown()),
  plan: z.record(z.string(), z.unknown()),
  feedback: z.string().optional(),
  feedbackId: z.string().optional(),
});

const rollbackModificationSchema = z.object({
  project: z.record(z.string(), z.unknown()),
  revisionId: z.string().min(1),
});

const listRevisionsSchema = z.object({
  project: z.record(z.string(), z.unknown()).optional(),
  sessionId: sessionIdSchema.optional(),
});

const assetKindEnum = z.enum([
  'image', 'video', 'svg',
  'audio_music', 'audio_sfx', 'audio_ambience', 'audio_voice',
  'font', 'lut', 'overlay', 'displacement',
]);

const searchAssetsSchema = z.object({
  query: z.string().max(240).optional().default(''),
  category: z.string().max(64).optional(),
  kind: z.string().max(64).optional(),
  limit: z.number().int().min(1).max(50).optional().default(12),
  commercialSafeOnly: z.boolean().optional().default(false),
});

const resolveAssetSlotsSchema = z.object({
  mv2: z.record(z.string(), z.unknown()),
  offlineOnly: z.boolean().optional().default(false),
  includeLive: z.boolean().optional().default(false),
  commercialSafeOnly: z.boolean().optional().default(true),
  useFileUris: z.boolean().optional().default(false),
});

const pinAssetSchema = z.object({
  kind: assetKindEnum,
  url: z.string().url().optional(),
  generator: z.object({
    type: z.enum(['lut', 'sfx', 'background', 'overlay', 'noise', 'displacement']),
    id: z.string().trim().min(1).max(100),
    durationSec: z.number().min(0.1).max(30).optional(),
    seed: z.number().int().optional(),
    color: z.string().max(32).optional(),
  }).optional(),
  slotId: z.string().trim().min(1).max(120).optional(),
  provider: z.string().trim().max(120).optional(),
  pinned: z.boolean().optional().default(true),
  license: z.object({
    id: z.string().trim().min(1).max(120),
    author: z.string().max(160).optional(),
    sourceUrl: z.string().max(1024).optional(),
    attributionRequired: z.boolean().optional(),
    attributionText: z.string().max(512).optional(),
  }).optional(),
});

const inspectLockerSchema = z.object({
  kind: assetKindEnum.optional(),
});

// Lightweight server-side revision log index by sessionId so GET /api/tools/modify/revisions?sessionId=... works cleanly
const sessionRevisionsMap = new Map<string, RevisionRecord[]>();

export function recordSessionRevision(sessionId: string | undefined, revisions: RevisionRecord[] | undefined): void {
  if (!sessionId || !Array.isArray(revisions)) return;
  sessionRevisionsMap.set(sessionId, revisions);
}

export function getSessionRevisions(sessionId: string): RevisionRecord[] {
  return sessionRevisionsMap.get(sessionId) ?? [];
}

/**
 * Single source of truth for all 14 runtime Moven Studio tools.
 * Instruction/TOOLS.md mirrors these exact names, descriptions, and JSON Schemas.
 */
export const TOOL_REGISTRY: RegisteredTool[] = [
  {
    name: 'question',
    description:
      'Ask the user one or more genuine blocker clarification questions (or the Stage 1 niche grounding-source question). Never ask about director-owned settings.',
    inputSchema: {
      type: 'object',
      properties: {
        sessionId: { type: 'string', description: 'Runtime-generated session identifier.' },
        context: { type: 'string', description: 'Optional brief context explaining why the blocker exists.' },
        questions: {
          type: 'array',
          minItems: 1,
          items: {
            type: 'object',
            properties: {
              question: { type: 'string', description: 'Complete, plain-language question.' },
              header: { type: 'string', maxLength: 30, description: 'Very short label (max 30 chars).' },
              options: {
                type: 'array',
                minItems: 2,
                maxItems: 4,
                items: {
                  type: 'object',
                  properties: {
                    label: {
                      type: 'string',
                      description: 'Concise option label. Optional single (Recommended) suffix on the first option only.',
                    },
                    description: { type: 'string', description: 'One-line explanation of this option.' },
                  },
                  required: ['label', 'description'],
                },
              },
              multiple: { type: 'boolean', description: 'True only when non-exclusive multi-select is valid.' },
            },
            required: ['question', 'header', 'options', 'multiple'],
          },
        },
      },
      required: ['sessionId', 'questions'],
    },
    handler: (input) => {
      const parsed = questionSchema.parse(input);
      return askQuestions({
        sessionId: parsed.sessionId,
        context: parsed.context,
        questions: parsed.questions as ClarificationQuestion[],
      });
    },
  },
  {
    name: 'read_report',
    alias: 'READ',
    description:
      'Read a session-scoped markdown report (and companion JSON sidecar if present) from <sessionId>/REPORT/. Supports enforcing Status: Approved before downstream consumption.',
    inputSchema: {
      type: 'object',
      properties: {
        sessionId: { type: 'string', description: 'Runtime-generated session identifier.' },
        name: {
          type: 'string',
          description: 'REPORT-relative path (e.g. STAGE-1-Analyze-Request.md or STAGE-4-End-to-End-Plan/Plan.json).',
        },
        requireApproved: {
          type: 'boolean',
          description: 'When true, throws if the markdown artifact does not carry Status: Approved.',
        },
      },
      required: ['sessionId', 'name'],
    },
    handler: (input) => {
      const parsed = readReportSchema.parse(input);
      return readReport(parsed);
    },
  },
  {
    name: 'write_report',
    description:
      'Atomically write a visible stage markdown artifact (and optional .md.json or bundle .json sidecar) under <sessionId>/REPORT/.',
    inputSchema: {
      type: 'object',
      properties: {
        sessionId: { type: 'string', description: 'Runtime-generated session identifier.' },
        name: {
          type: 'string',
          description: 'REPORT-relative path matching STAGE-N-<slug>.md(.json), STAGE-N-<slug>/<file>.(md|json), or MODIFY-<slug>.md(.json).',
        },
        markdown: { type: 'string', description: 'Complete markdown artifact content carrying Status: Pending review or Approved.' },
        json: { type: 'object', description: 'Optional structured sidecar matching the markdown artifact.' },
      },
      required: ['sessionId', 'name', 'markdown'],
    },
    handler: (input) => {
      const parsed = writeReportSchema.parse(input);
      return writeReport(parsed);
    },
  },
  {
    name: 'append_report',
    description:
      'Append verified findings and optional turn log rows to a cumulative markdown report (such as Stage 3 research) without losing earlier content.',
    inputSchema: {
      type: 'object',
      properties: {
        sessionId: { type: 'string', description: 'Runtime-generated session identifier.' },
        name: { type: 'string', description: 'REPORT-relative markdown path to append to.' },
        markdown: { type: 'string', description: 'New markdown section or findings to append.' },
        turnLogRow: { type: 'string', description: 'Optional markdown row appended under ## Research Turn Log.' },
      },
      required: ['sessionId', 'name', 'markdown'],
    },
    handler: (input) => {
      const parsed = appendReportSchema.parse(input);
      return appendReport(parsed);
    },
  },
  {
    name: 'approve_report',
    description:
      'Flip an artifact status line from Status: Pending review to Status: Approved and record approver and ISO timestamp.',
    inputSchema: {
      type: 'object',
      properties: {
        sessionId: { type: 'string', description: 'Runtime-generated session identifier.' },
        name: { type: 'string', description: 'REPORT-relative primary markdown path to approve.' },
        approver: { type: 'string', description: 'Approver identifier (defaults to "user").' },
      },
      required: ['sessionId', 'name'],
    },
    handler: (input) => {
      const parsed = approveReportSchema.parse(input);
      return approveReport(parsed);
    },
  },
  {
    name: 'list_reports',
    description:
      'List all markdown stage artifacts inside <sessionId>/REPORT/ with stage index, approval status, JSON sidecar availability, and updatedAt timestamp.',
    inputSchema: {
      type: 'object',
      properties: {
        sessionId: { type: 'string', description: 'Runtime-generated session identifier.' },
      },
      required: ['sessionId'],
    },
    handler: (input) => {
      const parsed = listReportsSchema.parse(input);
      return listReports(parsed.sessionId);
    },
  },
  {
    name: 'plan_modification',
    description:
      'Classify multi-turn user/viewer feedback into a structured ModifyPlan (patch, rewrite, or restage) with whitelisted ops or blocker clarification questions using Gemini high thinking.',
    inputSchema: {
      type: 'object',
      properties: {
        feedback: { type: 'string', description: 'User or viewer feedback note to translate into a ModifyPlan.' },
        feedbackId: { type: 'string', description: 'Optional feedback note identifier.' },
        timestampSec: { type: 'number', description: 'Optional pinned film timestamp in seconds.' },
        selectedVariantId: { type: 'string', description: 'Optional selected delivery variant identifier.' },
        project: { type: 'object', description: 'Current StudioProject payload (base64 audio omitted by planner).' },
      },
      required: ['feedback', 'project'],
    },
    handler: (input, deps) => {
      const parsed = planModificationSchema.parse(input);
      return planModification(deps, {
        feedback: parsed.feedback,
        feedbackId: parsed.feedbackId,
        timestampSec: parsed.timestampSec,
        selectedVariantId: parsed.selectedVariantId,
        project: parsed.project as unknown as StudioProject,
      });
    },
  },
  {
    name: 'apply_modification',
    description:
      'Deterministically apply a ModifyPlan to a StudioProject with strict numeric/enum clamps, skippedOps reporting, score/timeline resync, checksums, and an immutable RevisionRecord snapshot.',
    inputSchema: {
      type: 'object',
      properties: {
        project: { type: 'object', description: 'Current StudioProject to modify without mutating in place.' },
        plan: MODIFY_PLAN_RESPONSE_SCHEMA,
        feedback: { type: 'string', description: 'Optional human feedback string recorded on the revision.' },
        feedbackId: { type: 'string', description: 'Optional feedback note ID linked to the revision.' },
      },
      required: ['project', 'plan'],
    },
    handler: (input) => {
      const parsed = applyModificationSchema.parse(input);
      const result = applyModifyPlan(
        parsed.project as unknown as StudioProject,
        parsed.plan as unknown as ModifyPlan,
        parsed.feedback,
        parsed.feedbackId
      );
      recordSessionRevision(result.project.id, result.project.revisions);
      return result;
    },
  },
  {
    name: 'rollback_modification',
    description:
      'Restore decision, script, mvnProgram, planBeats, reviewFindings, and feedback from a stored RevisionRecord snapshot and append a reversible rollback revision.',
    inputSchema: {
      type: 'object',
      properties: {
        project: { type: 'object', description: 'Current StudioProject containing revision history.' },
        revisionId: { type: 'string', description: 'ID of the RevisionRecord whose pre-change snapshot will be restored.' },
      },
      required: ['project', 'revisionId'],
    },
    handler: (input) => {
      const parsed = rollbackModificationSchema.parse(input);
      const result = rollbackToRevision(
        parsed.project as unknown as StudioProject,
        parsed.revisionId
      );
      recordSessionRevision(result.project.id, result.project.revisions);
      return result;
    },
  },
  {
    name: 'list_revisions',
    description:
      'Return the multi-turn revision history log for a StudioProject (from the supplied project object or the active sessionId cache).',
    inputSchema: {
      type: 'object',
      properties: {
        project: { type: 'object', description: 'Optional StudioProject carrying revisions[].' },
        sessionId: { type: 'string', description: 'Optional session or project ID to inspect cached server revisions.' },
      },
    },
    handler: (input) => {
      const parsed = listRevisionsSchema.parse(input);
      if (parsed.project && Array.isArray((parsed.project as Partial<StudioProject>).revisions)) {
        return { revisions: (parsed.project as Partial<StudioProject>).revisions ?? [] };
      }
      if (parsed.sessionId) {
        return { revisions: getSessionRevisions(parsed.sessionId) };
      }
      return { revisions: [] };
    },
  },
  {
    name: 'search_assets',
    description:
      'Search the shared Moven Studio asset index across seed catalog, hydrated presets, and procedural generators with optional category, kind, and commercial-safety filtering.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search keywords (empty lists top matches).' },
        category: { type: 'string', description: 'Optional category ID filter (e.g. sound, visuals, typography-color, textures-overlays).' },
        kind: { type: 'string', description: 'Optional resource kind filter (e.g. image, video, sfx, lut, font, icon).' },
        limit: { type: 'integer', minimum: 1, maximum: 50, description: 'Maximum results to return (default 12).' },
        commercialSafeOnly: { type: 'boolean', description: 'Exclude non-commercial (NC) licenses when true.' },
      },
    },
    handler: (input) => {
      const parsed = searchAssetsSchema.parse(input ?? {});
      const index = getSharedSearchIndex();
      const raw = index.search({
        q: parsed.query,
        category: parsed.category as CategoryId | undefined,
        kind: parsed.kind as ResourceKind | undefined,
        sort: 'relevance',
        limit: parsed.commercialSafeOnly ? Math.min(50, parsed.limit * 2) : parsed.limit,
        offset: 0,
      });
      const items = parsed.commercialSafeOnly
        ? raw.items.filter((it) => !/\b(nc|non-?commercial)\b/i.test(it.license ?? ''))
        : raw.items;
      const sliced = items.slice(0, parsed.limit);
      return {
        items: sliced,
        total: parsed.commercialSafeOnly ? items.length : raw.total,
        tookMs: raw.tookMs,
      };
    },
  },
  {
    name: 'resolve_asset_slots',
    description:
      'Resolve all abstract MvProgramV2.assets[] slots into a pinned, offline-ready ResolvedAssetManifest with deterministic ranking, procedural fallback, and credits.md generation.',
    inputSchema: {
      type: 'object',
      properties: {
        mv2: { type: 'object', description: 'MV2 program JSON document containing assets[] slots.' },
        offlineOnly: { type: 'boolean', description: 'Disallow remote network fetches and use locker/procedural fallback only.' },
        includeLive: { type: 'boolean', description: 'Allow bounded zero-key live provider lookup when offlineOnly is false.' },
        commercialSafeOnly: { type: 'boolean', description: 'Hard-filter out non-commercial assets (default true).' },
        useFileUris: { type: 'boolean', description: 'Emit local file:// URIs suitable for headless rendering.' },
      },
      required: ['mv2'],
    },
    handler: async (input) => {
      const parsed = resolveAssetSlotsSchema.parse(input);
      const mv2 = parsed.mv2 as unknown as MvProgramV2;
      const result = await resolveSlotsForProgram(mv2, {
        searchIndex: getSharedSearchIndex(),
        locker: getSharedAssetLocker(),
        offlineOnly: parsed.offlineOnly,
        includeLive: parsed.includeLive,
        commercialSafeOnly: parsed.commercialSafeOnly,
        useFileUris: parsed.useFileUris,
      });
      const creditsMarkdown = formatCreditsMarkdown(
        mv2.meta?.title ?? 'Moven Film',
        result.credits,
      );
      return { ...result, creditsMarkdown };
    },
  },
  {
    name: 'pin_asset',
    description:
      'Pin an asset into the content-addressed offline AssetLocker from either an allowlisted URL or a deterministic built-in procedural generator (lut, sfx, background, overlay, noise, displacement).',
    inputSchema: {
      type: 'object',
      properties: {
        kind: {
          type: 'string',
          enum: [
            'image', 'video', 'svg',
            'audio_music', 'audio_sfx', 'audio_ambience', 'audio_voice',
            'font', 'lut', 'overlay', 'displacement',
          ],
          description: 'Asset slot kind stored in the locker.',
        },
        url: { type: 'string', description: 'Allowlisted remote HTTPS URL to fetch, verify, and pin.' },
        generator: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['lut', 'sfx', 'background', 'overlay', 'noise', 'displacement'] },
            id: { type: 'string' },
            durationSec: { type: 'number' },
            seed: { type: 'integer' },
            color: { type: 'string' },
          },
          required: ['type', 'id'],
          description: 'Built-in procedural generator spec when pinning offline.',
        },
        slotId: { type: 'string', description: 'Optional logical slot ID to label the resolved entry.' },
        provider: { type: 'string', description: 'Optional provider name override.' },
        pinned: { type: 'boolean', description: 'Protect blob from LRU cache eviction (default true).' },
        license: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            author: { type: 'string' },
            sourceUrl: { type: 'string' },
            attributionRequired: { type: 'boolean' },
            attributionText: { type: 'string' },
          },
          required: ['id'],
        },
      },
      required: ['kind'],
    },
    handler: async (input) => {
      const parsed = pinAssetSchema.parse(input);
      const locker = getSharedAssetLocker();
      let record;
      if (parsed.url) {
        record = await locker.pinFromUrl({
          url: parsed.url,
          kind: parsed.kind as MvV2AssetKind,
          provider: parsed.provider,
          pinned: parsed.pinned,
          license: parsed.license,
        });
      } else if (parsed.generator) {
        const g = parsed.generator;
        let buf: Buffer | null = null;
        let declaredMime = 'application/octet-stream';
        if (g.type === 'lut') {
          const lut = generateCubeLut(g.id);
          if (lut) { buf = Buffer.from(lut.content, 'utf8'); declaredMime = 'text/plain'; }
        } else if (g.type === 'sfx') {
          const wav = generateSfxWav(g.id, g.durationSec, g.seed ?? 42);
          if (wav) { buf = wav.buffer; declaredMime = 'audio/wav'; }
        } else if (g.type === 'background') {
          const svg = generateBackgroundSvg(g.id, { c1: g.color });
          if (svg) { buf = Buffer.from(svg, 'utf8'); declaredMime = 'image/svg+xml'; }
        } else if (g.type === 'overlay') {
          const svg = generateOverlaySvg(g.id, { seed: g.seed, color: g.color });
          if (svg) { buf = Buffer.from(svg, 'utf8'); declaredMime = 'image/svg+xml'; }
        } else if (g.type === 'noise') {
          buf = Buffer.from(generateNoiseSvg({ seed: g.seed ?? 7 }), 'utf8');
          declaredMime = 'image/svg+xml';
        } else if (g.type === 'displacement') {
          const svg = generateDisplacementSvg(g.id, g.seed ?? 17);
          if (svg) { buf = Buffer.from(svg, 'utf8'); declaredMime = 'image/svg+xml'; }
        }
        if (!buf) {
          throw new Error(`Generator ${g.type}:${g.id} not found.`);
        }
        record = await locker.pinBuffer({
          buffer: buf,
          kind: parsed.kind as MvV2AssetKind,
          declaredMimeType: declaredMime,
          provider: parsed.provider ?? `generator:${g.type}:${g.id}`,
          pinned: parsed.pinned,
          license: parsed.license ?? { id: 'CC0-1.0', author: 'Moven Procedural', attributionRequired: false },
        });
      } else {
        throw new Error('Provide either "url" or "generator" to pin an asset.');
      }
      return locker.toResolvedEntry(record, parsed.slotId ?? record.sha256.slice(0, 12));
    },
  },
  {
    name: 'inspect_locker',
    description:
      'Inspect the offline content-addressed AssetLocker inventory, optionally filtered by asset kind, including totalBytes, quotaBytes, and pinnedCount.',
    inputSchema: {
      type: 'object',
      properties: {
        kind: {
          type: 'string',
          enum: [
            'image', 'video', 'svg',
            'audio_music', 'audio_sfx', 'audio_ambience', 'audio_voice',
            'font', 'lut', 'overlay', 'displacement',
          ],
          description: 'Optional asset kind filter.',
        },
      },
    },
    handler: (input) => {
      const parsed = inspectLockerSchema.parse(input ?? {});
      const listing = getSharedAssetLocker().list(parsed.kind as MvV2AssetKind | undefined);
      return {
        items: listing.items,
        count: listing.items.length,
        totalBytes: listing.totalBytes,
        quotaBytes: listing.quotaBytes,
        pinnedCount: listing.pinnedCount,
      };
    },
  },
];

export function getToolDefinitions(): ToolDefinition[] {
  return TOOL_REGISTRY.map(({ name, alias, description, inputSchema }) => ({
    name,
    ...(alias ? { alias } : {}),
    description,
    inputSchema,
  }));
}

export function getToolByName(name: string): RegisteredTool | undefined {
  const lowered = name.trim();
  return TOOL_REGISTRY.find((t) => t.name === lowered || t.alias === lowered);
}

export type AnswerQuestionInput = {
  sessionId: string;
  questionRequestId: string;
  answers: QuestionAnswerItem[];
};

export { answerQuestion };
