import { Router } from 'express';
import { applyModifyPlan, rollbackToRevision } from '../../src/engine/studio/modify.ts';
import type { ModifyPlan, QuestionAnswerItem } from '../../src/engine/studio/modifyTypes.ts';
import type { StudioProject } from '../../src/engine/studio/types.ts';
import { planModification, type PlanModificationDeps } from './modifyPlanner.ts';
import { answerQuestion, askQuestions, getPendingQuestion } from './questionStore.ts';
import {
  getSessionRevisions,
  getToolByName,
  getToolDefinitions,
  recordSessionRevision,
} from './registry.ts';
import {
  appendReport,
  approveReport,
  listReports,
  readReport,
  writeReport,
} from './reportStore.ts';

function statusFromError(err: unknown): number {
  const status = (err as { status?: number })?.status;
  if (typeof status === 'number' && status >= 400 && status < 600) return status;
  const msg = err instanceof Error ? err.message : '';
  if (/not found/i.test(msg)) return 404;
  if (/not approved|Pending review/i.test(msg)) return 409;
  if (
    /invalid|forbidden|escapes|required|must match|must provide|must be|exceeds|malformed|cannot be empty|missing text|empty option|more than one|at least one/i.test(
      msg
    )
  ) {
    return 400;
  }
  return 500;
}

export function createToolsRouter(deps: PlanModificationDeps): Router {
  const router = Router();

  // Schema discovery (single source of truth)
  router.get('/schemas', (_req, res) => {
    res.json({ tools: getToolDefinitions() });
  });

  // Generic invoke endpoint for autonomous agent runtimes
  router.post('/invoke/:name', async (req, res) => {
    const tool = getToolByName(req.params.name);
    if (!tool) {
      res.status(404).json({ error: `Tool "${req.params.name}" is not registered.` });
      return;
    }
    try {
      const result = await tool.handler(req.body, deps);
      res.json(result);
    } catch (err) {
      res.status(statusFromError(err)).json({
        error: err instanceof Error ? err.message : 'Tool invocation failed.',
      });
    }
  });

  // Question tool endpoints
  router.post('/question', (req, res) => {
    try {
      const { sessionId, questions, context } = req.body ?? {};
      const result = askQuestions({ sessionId, questions, context });
      res.json({
        questionRequestId: result.questionRequestId,
        status: result.status,
        request: result.request,
      });
    } catch (err) {
      res.status(statusFromError(err)).json({
        error: err instanceof Error ? err.message : 'Failed to record clarification question.',
      });
    }
  });

  router.get('/question/pending', (req, res) => {
    try {
      const sessionId = String(req.query.sessionId ?? '').trim();
      const pending = getPendingQuestion(sessionId);
      res.json({ pending });
    } catch (err) {
      res.status(statusFromError(err)).json({
        error: err instanceof Error ? err.message : 'Failed to fetch pending question.',
      });
    }
  });

  router.post('/question/answer', (req, res) => {
    try {
      const { sessionId, questionRequestId, answers } = req.body as {
        sessionId: string;
        questionRequestId: string;
        answers: QuestionAnswerItem[];
      };
      const result = answerQuestion({ sessionId, questionRequestId, answers });
      res.json(result);
    } catch (err) {
      res.status(statusFromError(err)).json({
        error: err instanceof Error ? err.message : 'Failed to record answer.',
      });
    }
  });

  // Report store endpoints
  router.get('/reports/list', (req, res) => {
    try {
      const sessionId = String(req.query.sessionId ?? '').trim();
      res.json(listReports(sessionId));
    } catch (err) {
      res.status(statusFromError(err)).json({
        error: err instanceof Error ? err.message : 'Failed to list reports.',
      });
    }
  });

  router.get('/reports/read', (req, res) => {
    try {
      const sessionId = String(req.query.sessionId ?? '').trim();
      const name = String(req.query.name ?? '').trim();
      const requireApproved = req.query.requireApproved === 'true';
      const result = readReport({ sessionId, name, requireApproved });
      res.json(result);
    } catch (err) {
      res.status(statusFromError(err)).json({
        error: err instanceof Error ? err.message : 'Failed to read report.',
      });
    }
  });

  router.post('/reports/write', (req, res) => {
    try {
      const { sessionId, name, markdown, json } = req.body ?? {};
      const result = writeReport({ sessionId, name, markdown, json });
      res.json(result);
    } catch (err) {
      res.status(statusFromError(err)).json({
        error: err instanceof Error ? err.message : 'Failed to write report.',
      });
    }
  });

  router.post('/reports/append', (req, res) => {
    try {
      const { sessionId, name, markdown, turnLogRow } = req.body ?? {};
      const result = appendReport({ sessionId, name, markdown, turnLogRow });
      res.json(result);
    } catch (err) {
      res.status(statusFromError(err)).json({
        error: err instanceof Error ? err.message : 'Failed to append report.',
      });
    }
  });

  router.post('/reports/approve', (req, res) => {
    try {
      const { sessionId, name, approver } = req.body ?? {};
      const result = approveReport({ sessionId, name, approver });
      res.json(result);
    } catch (err) {
      res.status(statusFromError(err)).json({
        error: err instanceof Error ? err.message : 'Failed to approve report.',
      });
    }
  });

  // Modify engine endpoints
  router.post('/modify/plan', async (req, res) => {
    try {
      const { feedback, feedbackId, timestampSec, project, selectedVariantId } = req.body ?? {};
      if (!project || typeof project !== 'object') {
        res.status(400).json({ error: 'A valid StudioProject object is required.' });
        return;
      }
      const result = await planModification(deps, {
        feedback,
        feedbackId,
        timestampSec,
        selectedVariantId,
        project: project as StudioProject,
      });
      res.json(result);
    } catch (err) {
      res.status(statusFromError(err)).json({
        error: err instanceof Error ? err.message : 'Failed to plan modification.',
      });
    }
  });

  router.post('/modify/apply', (req, res) => {
    try {
      const { project, plan, feedback, feedbackId, sessionId } = req.body ?? {};
      if (!project || !plan) {
        res.status(400).json({ error: 'Both project and plan are required.' });
        return;
      }
      const result = applyModifyPlan(
        project as StudioProject,
        plan as ModifyPlan,
        feedback,
        feedbackId
      );
      recordSessionRevision(sessionId || result.project.id, result.project.revisions);
      res.json(result);
    } catch (err) {
      res.status(statusFromError(err)).json({
        error: err instanceof Error ? err.message : 'Failed to apply modification plan.',
      });
    }
  });

  router.post('/modify/rollback', (req, res) => {
    try {
      const { project, revisionId, sessionId } = req.body ?? {};
      if (!project || !revisionId) {
        res.status(400).json({ error: 'Both project and revisionId are required.' });
        return;
      }
      const result = rollbackToRevision(project as StudioProject, String(revisionId));
      recordSessionRevision(sessionId || result.project.id, result.project.revisions);
      res.json(result);
    } catch (err) {
      res.status(statusFromError(err)).json({
        error: err instanceof Error ? err.message : 'Failed to rollback revision.',
      });
    }
  });

  router.get('/modify/revisions', (req, res) => {
    const id = String(req.query.sessionId || req.query.projectId || '').trim();
    const bodyRevs = (req.body as { project?: StudioProject } | undefined)?.project?.revisions;
    if (Array.isArray(bodyRevs)) {
      res.json({ revisions: bodyRevs });
      return;
    }
    res.json({ revisions: id ? getSessionRevisions(id) : [] });
  });

  router.post('/modify/revisions', (req, res) => {
    const project = req.body?.project as StudioProject | undefined;
    const id = String(req.body?.sessionId || project?.id || '').trim();
    if (Array.isArray(project?.revisions)) {
      res.json({ revisions: project.revisions });
      return;
    }
    res.json({ revisions: id ? getSessionRevisions(id) : [] });
  });

  return router;
}
