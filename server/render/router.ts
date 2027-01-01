/**
 * Express Router for Stage 1 Compile, Validate & Remotion Export Pipeline (`/api/render/*`)
 */

import fs from 'node:fs';
import { Router } from 'express';
import { GOLDEN_MVS_FIXTURES, parseMvs, serializeMvs, validateMvs } from '../../src/engine/mvs';
import { buildMvFromMvs, parseMv, serializeMv, validateMv } from '../../src/engine/mv';
import { compileMvToMvn, deserializeMvn, serializeMvn } from '../../src/engine/mvn';
import {
  getExportJob,
  listExportJobs,
  startExportJob,
  validateAndResolveExportRequest,
} from './exportService';

export function createRenderRouter(): Router {
  const router = Router();

  // Golden fixtures catalog (read-only AI authoring templates)
  router.get('/fixtures', (_req, res) => {
    res.json({
      fixtures: Object.entries(GOLDEN_MVS_FIXTURES).map(([key, doc]) => ({
        key,
        id: doc.id,
        title: doc.title,
        subtitle: doc.subtitle,
        method: doc.intent.method,
        purpose: doc.intent.purpose,
        sceneCount: doc.scenes.length,
        document: doc,
      })),
    });
  });

  // Validate `.mvs`, `.mv`, or `.mvn`
  router.post('/validate', (req, res) => {
    const { kind, payload } = req.body as { kind?: 'mvs' | 'mv' | 'mvn'; payload?: unknown };
    if (kind === 'mvs') {
      const result = typeof payload === 'string' ? parseMvs(payload) : validateMvs(payload);
      res.status(result.ok ? 200 : 400).json(result);
      return;
    }
    if (kind === 'mv') {
      const result = typeof payload === 'string' ? parseMv(payload) : validateMv(payload);
      res.status(result.ok ? 200 : 400).json(result);
      return;
    }
    if (kind === 'mvn') {
      const text = typeof payload === 'string' ? payload : JSON.stringify(payload ?? {});
      const result = deserializeMvn(text);
      res.status(result.ok ? 200 : 400).json(result);
      return;
    }
    res.status(400).json({ ok: false, error: 'kind must be one of: mvs, mv, mvn.' });
  });

  // Full deterministic compile pipeline: `.mvs` -> `.mv` -> `.mvn`
  router.post('/compile', (req, res) => {
    const { mvs, mv, decisions } = req.body as {
      mvs?: unknown;
      mv?: unknown;
      decisions?: Record<string, unknown>;
    };

    try {
      let mvsDoc = null;
      let mvsText: string | undefined;
      if (mvs !== undefined) {
        const parsedMvs = parseMvs(mvs);
        if (!parsedMvs.ok || !parsedMvs.document) {
          res.status(400).json({ ok: false, stage: 'mvs', diagnostics: parsedMvs.diagnostics });
          return;
        }
        mvsDoc = parsedMvs.document;
        mvsText = serializeMvs(mvsDoc);
      }

      const mvProgram = mv !== undefined ? (() => {
        const parsedMv = parseMv(mv);
        if (!parsedMv.ok || !parsedMv.program) {
          res.status(400).json({ ok: false, stage: 'mv', diagnostics: parsedMv.diagnostics });
          return null;
        }
        return parsedMv.program;
      })() : mvsDoc ? buildMvFromMvs(mvsDoc, decisions) : null;

      if (!mvProgram) {
        if (!res.headersSent) {
          res.status(400).json({ ok: false, error: 'Provide either "mvs" or "mv" input.' });
        }
        return;
      }

      const mvnRes = compileMvToMvn(
        mvProgram,
        mvsDoc ? { scriptRef: { id: mvsDoc.id, version: mvsDoc.version, title: mvsDoc.title } } : undefined
      );
      if (!mvnRes.ok || !mvnRes.bundle) {
        res.status(400).json({ ok: false, stage: 'mvn', diagnostics: mvnRes.diagnostics });
        return;
      }

      res.json({
        ok: true,
        mvs: mvsDoc,
        serializedMvs: mvsText,
        mv: mvProgram,
        serializedMv: serializeMv(mvProgram),
        mvn: mvnRes.bundle,
        serializedMvn: serializeMvn(mvnRes.bundle),
        checksum: mvnRes.bundle.checksum,
        diagnostics: mvnRes.diagnostics,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  // Dry-run validate export config without starting Chrome
  router.post('/jobs/validate', (req, res) => {
    const validated = validateAndResolveExportRequest(req.body);
    if (!validated.ok) {
      res.status(400).json({ ok: false, error: validated.error });
      return;
    }
    res.json({ ok: true, checksum: validated.bundle.checksum, config: validated.config });
  });

  // Start headless Remotion export job
  router.post('/jobs', (req, res) => {
    const started = startExportJob(req.body);
    if (!started.ok) {
      res.status(400).json({ ok: false, error: started.error });
      return;
    }
    res.status(202).json({ ok: true, job: started.job });
  });

  router.get('/jobs', (_req, res) => {
    res.json({ jobs: listExportJobs() });
  });

  router.get('/jobs/:id', (req, res) => {
    const job = getExportJob(req.params.id);
    if (!job) {
      res.status(404).json({ ok: false, error: `Export job "${req.params.id}" not found.` });
      return;
    }
    res.json({ ok: true, job });
  });

  router.get('/jobs/:id/file', (req, res) => {
    const job = getExportJob(req.params.id);
    if (!job || !job.outputPath || job.status !== 'completed' || !fs.existsSync(job.outputPath)) {
      res.status(404).json({ ok: false, error: 'Export file not ready or not found.' });
      return;
    }
    const contentType = job.format === 'webm' ? 'video/webm' : 'video/mp4';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${job.fileName ?? `${job.id}.${job.format}`}"`);
    res.setHeader('X-Moven-Checksum', job.mvnChecksum);
    fs.createReadStream(job.outputPath).pipe(res);
  });

  return router;
}
