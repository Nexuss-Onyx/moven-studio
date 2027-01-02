/**
 * Stage 3 Pipeline HTTP Router (`/api/runs/*`)
 *
 * Exposes run CRUD, 11-stage execution, report inspection/approval,
 * blocker resolution, feedback -> ModifyPlan revisions, higher-quality re-renders,
 * and parity artifact streaming (.mvn, mastered master.wav, credits).
 */

import fs from 'node:fs';
import { Router } from 'express';
import { approveReport, listReports, readReport } from '../tools/reportStore.ts';
import { getExportJob, startExportJob } from '../render/exportService.ts';
import {
  executePipelineRun,
  rerenderVariantHigherQuality,
  submitRunFeedback,
  type DirectorDeps,
} from './director.ts';
import { approveStage, clearRunBlocker, summarizeRun } from './stageMachine.ts';
import {
  createRun,
  getRun,
  listRuns,
  readRunArtifactBuffer,
  readRunArtifactText,
  saveRun,
  writeRunArtifact,
} from './store.ts';
import { PIPELINE_STAGES, type PipelineRun, type StageNumber } from './types.ts';

function sanitizeRunForClient(run: PipelineRun): Omit<PipelineRun, 'studioProject'> & { hasStudioProject: boolean } {
  const { studioProject, ...rest } = run;
  return {
    ...rest,
    hasStudioProject: Boolean(studioProject),
  };
}

export function createPipelineRouter(deps: DirectorDeps = {}): Router {
  const router = Router();

  // List all server-owned runs (newest first)
  router.get('/', (_req, res) => {
    res.json({ runs: listRuns() });
  });

  // Create a new run from attachments + freeform text and execute stages 1..11
  router.post('/', async (req, res) => {
    try {
      const body = req.body as {
        brief?: string;
        attachments?: Array<{
          name: string;
          mimeType?: string;
          sizeBytes?: number;
          textExcerpt?: string;
          base64Content?: string;
          unreadableReason?: string;
        }>;
        autoRun?: boolean;
        asyncRun?: boolean;
        autoApproveGates?: boolean;
        executionMode?: 'gemini' | 'deterministic';
        triggerRemotionExport?: boolean;
      };

      const brief = String(body.brief ?? '').trim();
      if (!brief) {
        res.status(400).json({ error: 'Write a message describing the film you want to make.' });
        return;
      }

      const mode: 'gemini' | 'deterministic' =
        body.executionMode === 'deterministic'
          ? 'deterministic'
          : process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
            ? 'gemini'
            : 'deterministic';

      let run = createRun({
        brief,
        attachments: (body.attachments ?? []).map((att, idx) => ({
          id: `att-${idx + 1}`,
          name: String(att.name || `attachment-${idx + 1}`),
          mimeType: String(att.mimeType || 'application/octet-stream'),
          sizeBytes: Number(att.sizeBytes || 0),
          textExcerpt: att.textExcerpt,
          unreadableReason: att.unreadableReason,
        })),
        autoApproveGates: body.autoApproveGates !== false,
        executionMode: mode,
      });

      // Persist raw attachment payloads if supplied
      if (Array.isArray(body.attachments)) {
        const nextAttachments = [...run.attachments];
        for (let i = 0; i < body.attachments.length; i++) {
          const raw = body.attachments[i];
          if (raw.base64Content) {
            const safeName = String(raw.name || `file-${i + 1}`).replace(/[^A-Za-z0-9._-]/g, '_');
            const rel = `attachments/${i + 1}-${safeName}`;
            writeRunArtifact(run.runId, rel, Buffer.from(raw.base64Content, 'base64'));
            nextAttachments[i] = { ...nextAttachments[i], storedPath: rel };
          }
        }
        run = saveRun({ ...run, attachments: nextAttachments });
      }

      if (body.autoRun !== false) {
        const execDeps: DirectorDeps = {
          ...deps,
          triggerRemotionExport: Boolean(body.triggerRemotionExport),
          offlineAssetsOnly: true,
        };
        if (body.asyncRun) {
          void executePipelineRun(run.runId, execDeps).catch((err) => {
            console.error(`[pipeline] Background run ${run.runId} error:`, err);
          });
          res.status(202).json({
            ok: true,
            run: sanitizeRunForClient(run),
            summary: summarizeRun(run),
          });
          return;
        }
        run = await executePipelineRun(run.runId, execDeps);
      }

      res.status(201).json({
        ok: true,
        run: sanitizeRunForClient(run),
        summary: summarizeRun(run),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // Get full run state
  router.get('/:runId', (req, res) => {
    const run = getRun(req.params.runId);
    if (!run) {
      res.status(404).json({ error: `Run "${req.params.runId}" not found.` });
      return;
    }
    res.json({
      ok: true,
      run: sanitizeRunForClient(run),
      reports: listReports(run.sessionId).reports,
    });
  });

  // Continue / execute pending stages
  router.post('/:runId/execute', async (req, res) => {
    try {
      const run = await executePipelineRun(req.params.runId, {
        ...deps,
        triggerRemotionExport: Boolean(req.body?.triggerRemotionExport),
        offlineAssetsOnly: true,
      });
      res.json({ ok: true, run: sanitizeRunForClient(run) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // Approve a waiting stage report & optionally continue
  router.post('/:runId/stages/:stageN/approve', async (req, res) => {
    try {
      let run = getRun(req.params.runId);
      if (!run) {
        res.status(404).json({ error: `Run "${req.params.runId}" not found.` });
        return;
      }
      const stageN = Number(req.params.stageN) as StageNumber;
      const spec = PIPELINE_STAGES.find((s) => s.n === stageN);
      if (!spec) {
        res.status(400).json({ error: `Invalid stage number: ${req.params.stageN}.` });
        return;
      }
      try {
        approveReport({ sessionId: run.sessionId, name: spec.reportName, approver: String(req.body?.approver || 'user') });
      } catch {
        // Report may already be approved
      }
      run = approveStage(run, stageN, String(req.body?.approver || 'user'));
      saveRun(run);
      if (req.body?.continueRun !== false) {
        run = await executePipelineRun(run.runId, { ...deps, offlineAssetsOnly: true });
      }
      res.json({ ok: true, run: sanitizeRunForClient(run) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // Resolve a real blocker (e.g. confirm rewrite or cancel)
  router.post('/:runId/blocker/resolve', async (req, res) => {
    try {
      const run = getRun(req.params.runId);
      if (!run) {
        res.status(404).json({ error: `Run "${req.params.runId}" not found.` });
        return;
      }
      const action = String(req.body?.action || 'cancel');

      if (run.blocker?.code === 'rewrite_confirmation' && run.pendingModification) {
        if (action === 'confirm') {
          const lastFb = run.feedbackHistory.find((f) => f.id === run.pendingModification!.feedbackId);
          const result = await submitRunFeedback(
            run.runId,
            {
              feedback: lastFb?.text ?? run.pendingModification.plan.summary,
              variantId: run.pendingModification.variantId,
              confirmRewrite: true,
            },
            deps,
          );
          res.json({
            ok: true,
            action: result.action,
            summary: result.summary,
            run: sanitizeRunForClient(result.run),
          });
          return;
        }
        const cleared = clearRunBlocker({ ...run, pendingModification: undefined }, 'done');
        saveRun(cleared);
        res.json({ ok: true, action: 'cancelled', summary: 'Kept the current version.', run: sanitizeRunForClient(cleared) });
        return;
      }

      const cleared = clearRunBlocker(run, 'pending');
      saveRun(cleared);
      res.json({ ok: true, run: sanitizeRunForClient(cleared) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // Submit plain-language feedback -> ModifyPlan / selective stage re-run / higher-quality re-render
  router.post('/:runId/feedback', async (req, res) => {
    try {
      const result = await submitRunFeedback(
        req.params.runId,
        {
          feedback: String(req.body?.feedback ?? ''),
          variantId: req.body?.variantId,
          timestampSec: typeof req.body?.timestampSec === 'number' ? req.body.timestampSec : undefined,
          confirmRewrite: Boolean(req.body?.confirmRewrite),
        },
        deps,
      );
      res.json({
        ok: true,
        action: result.action,
        summary: result.summary,
        plan: result.plan,
        run: sanitizeRunForClient(result.run),
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // Higher-quality re-render of exact same .mvn package (zero regeneration)
  router.post('/:runId/variants/:variantId/rerender', async (req, res) => {
    try {
      const updated = await rerenderVariantHigherQuality(
        req.params.runId,
        req.params.variantId,
        {
          resolution: req.body?.resolution,
          quality: req.body?.quality,
          fps: req.body?.fps ? Number(req.body.fps) : undefined,
          format: req.body?.format,
        },
        { ...deps, triggerRemotionExport: Boolean(req.body?.triggerRemotionExport) },
      );
      res.json({ ok: true, run: sanitizeRunForClient(updated) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // Trigger a real Remotion export job for a variant's exact .mvn package
  router.post('/:runId/variants/:variantId/export', (req, res) => {
    const run = getRun(req.params.runId);
    if (!run) {
      res.status(404).json({ error: `Run "${req.params.runId}" not found.` });
      return;
    }
    const variant = run.variants.find((v) => v.id === req.params.variantId);
    if (!variant?.mvnPath) {
      res.status(404).json({ error: 'Variant .mvn package not ready.' });
      return;
    }
    const mvnText = readRunArtifactText(run.runId, variant.mvnPath);
    if (!mvnText) {
      res.status(404).json({ error: 'Variant .mvn artifact missing on disk.' });
      return;
    }
    const started = startExportJob({
      serializedMvn: mvnText,
      format: req.body?.format ?? variant.exportProfile.format,
      quality: req.body?.quality ?? variant.exportProfile.quality,
      resolution: req.body?.resolution ?? variant.exportProfile.resolution,
      fps: req.body?.fps ? Number(req.body.fps) : variant.exportProfile.fps,
    });
    if (!started.ok) {
      res.status(400).json({ error: started.error });
      return;
    }
    const updated = saveRun({
      ...run,
      variants: run.variants.map((v) =>
        v.id === variant.id ? { ...v, exportJobId: started.job.id, exportStatus: started.job.status } : v,
      ),
    });
    res.status(202).json({ ok: true, job: started.job, run: sanitizeRunForClient(updated) });
  });

  // Poll export status for a variant
  router.get('/:runId/variants/:variantId/export', (req, res) => {
    const run = getRun(req.params.runId);
    const variant = run?.variants.find((v) => v.id === req.params.variantId);
    if (!variant?.exportJobId) {
      res.json({ ok: true, job: null });
      return;
    }
    const job = getExportJob(variant.exportJobId) ?? null;
    res.json({ ok: true, job });
  });

  // Serve exact .mvn package for preview & download (same source of truth as export)
  router.get('/:runId/variants/:variantId/mvn', (req, res) => {
    const run = getRun(req.params.runId);
    const variant = run?.variants.find((v) => v.id === req.params.variantId);
    if (!run || !variant?.mvnPath) {
      res.status(404).json({ error: 'Variant .mvn package not found.' });
      return;
    }
    const raw = readRunArtifactText(run.runId, variant.mvnPath);
    if (!raw) {
      res.status(404).json({ error: 'Artifact missing on disk.' });
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Moven-Checksum', variant.mvnChecksum ?? '');
    if (req.query.download === '1') {
      res.setHeader('Content-Disposition', `attachment; filename="${run.runId}-${variant.id}-r${run.activeRevision}.mvn"`);
    }
    res.send(raw);
  });

  // Serve exact mastered WAV artifact (preview & export parity)
  router.get('/:runId/variants/:variantId/audio', (req, res) => {
    const run = getRun(req.params.runId);
    const variant = run?.variants.find((v) => v.id === req.params.variantId);
    if (!run || !variant?.audioWavPath) {
      res.status(404).json({ error: 'Variant mastered audio not found.' });
      return;
    }
    const buf = readRunArtifactBuffer(run.runId, variant.audioWavPath);
    if (!buf) {
      res.status(404).json({ error: 'Mastered WAV missing on disk.' });
      return;
    }
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Content-Length', String(buf.byteLength));
    res.setHeader('Cache-Control', 'no-store');
    res.send(buf);
  });

  // Serve credits.md or credits.json
  router.get('/:runId/variants/:variantId/credits', (req, res) => {
    const run = getRun(req.params.runId);
    const variant = run?.variants.find((v) => v.id === req.params.variantId);
    if (!run || !variant) {
      res.status(404).json({ error: 'Variant not found.' });
      return;
    }
    const asJson = req.query.format === 'json';
    const rel = asJson ? variant.creditsJsonPath : variant.creditsPath;
    if (!rel) {
      res.status(404).json({ error: 'Credits file not ready.' });
      return;
    }
    const content = readRunArtifactText(run.runId, rel);
    if (content === null) {
      res.status(404).json({ error: 'Credits file missing on disk.' });
      return;
    }
    res.setHeader('Content-Type', asJson ? 'application/json; charset=utf-8' : 'text/markdown; charset=utf-8');
    res.send(content);
  });

  // Read any visible stage report markdown + JSON sidecar
  router.get('/:runId/reports/:name', (req, res) => {
    const run = getRun(req.params.runId);
    if (!run) {
      res.status(404).json({ error: `Run "${req.params.runId}" not found.` });
      return;
    }
    try {
      const report = readReport({
        sessionId: run.sessionId,
        name: req.params.name,
        requireApproved: false,
      });
      res.json({ ok: true, report });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // Check if a run's archived revision .mvn is still readable (for revision history inspection)
  router.get('/:runId/revisions/:rev/variants/:variantId/mvn', (req, res) => {
    const run = getRun(req.params.runId);
    if (!run) {
      res.status(404).json({ error: 'Run not found.' });
      return;
    }
    const revNum = Number(req.params.rev);
    const revEntry = run.revisions.find((r) => r.revision === revNum);
    const rel = revEntry?.snapshotPaths?.[req.params.variantId] ?? `variants/${req.params.variantId}/rev-${revNum}/film.mvn`;
    try {
      const raw = readRunArtifactText(run.runId, rel);
      if (!raw) {
        res.status(404).json({ error: 'Archived revision artifact not found.' });
        return;
      }
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.send(raw);
    } catch {
      res.status(404).json({ error: 'Archived revision artifact not found.' });
    }
  });

  // Avoid unused import warning in strict builds
  void fs;

  return router;
}
