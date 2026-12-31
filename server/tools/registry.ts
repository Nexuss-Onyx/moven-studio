import { z } from 'zod';
import { applyModifyPlan, rollbackToRevision } from '../../src/engine/studio/modify.ts';
import type {
  ClarificationQuestion,
  ModifyPlan,
  QuestionAnswerItem,
  RevisionRecord,
} from '../../src/engine/studio/modifyTypes.ts';
import type { StudioProject } from '../../src/engine/studio/types.ts';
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
 * Single source of truth for all 10 runtime Moven Studio tools.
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
