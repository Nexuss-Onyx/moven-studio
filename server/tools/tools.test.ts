import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { GoogleGenAI } from '@google/genai';
import { buildOptimisticSeedProject } from '../../src/engine/studio/sync';
import { createToolsRouter } from './router';
import { assertSafePublicUrl } from './research';

async function withTestServer(
  run: (baseUrl: string, reportDir: string) => Promise<void>
): Promise<void> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moven-tools-test-'));
  const prevDir = process.env.MOVEN_REPORT_DIR;
  process.env.MOVEN_REPORT_DIR = tmpDir;

  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use(
    '/api/tools',
    createToolsRouter({
      ai: {} as GoogleGenAI,
      ensureKeyConfigured: () => 'GEMINI_API_KEY is not configured.',
      withRetry: (fn) => fn(),
    })
  );

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    await run(baseUrl, tmpDir);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (prevDir === undefined) delete process.env.MOVEN_REPORT_DIR;
    else process.env.MOVEN_REPORT_DIR = prevDir;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

test('HTTP /api/tools end-to-end: schemas, reports lifecycle, path guard, questions, and modify/rollback', async () => {
  await withTestServer(async (baseUrl) => {
    const sessionId = 'e2e-session-01';

    // 1. Schema discovery
    const schemasRes = await fetch(`${baseUrl}/api/tools/schemas`);
    assert.equal(schemasRes.status, 200);
    const schemasJson = (await schemasRes.json()) as { tools: Array<{ name: string }> };
    assert.equal(schemasJson.tools.length, 14);
    assert.ok(schemasJson.tools.some((t) => t.name === 'read_report'));
    assert.ok(schemasJson.tools.some((t) => t.name === 'plan_modification'));
    assert.ok(schemasJson.tools.some((t) => t.name === 'search_assets'));
    assert.ok(schemasJson.tools.some((t) => t.name === 'resolve_asset_slots'));
    assert.ok(schemasJson.tools.some((t) => t.name === 'pin_asset'));
    assert.ok(schemasJson.tools.some((t) => t.name === 'inspect_locker'));

    // 2. Write report + JSON sidecar
    const writeRes = await fetch(`${baseUrl}/api/tools/reports/write`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        name: 'STAGE-2-Decide-Methods-and-Config.md',
        markdown: '# Stage 2\n\nStatus: Pending review\n\nLocked method: narrative.\n',
        json: { method: 'narrative', purpose: 'product_ad', bpm: 104 },
      }),
    });
    assert.equal(writeRes.status, 200);
    const writeJson = (await writeRes.json()) as { ok: boolean; status: string };
    assert.equal(writeJson.ok, true);
    assert.equal(writeJson.status, 'Pending review');

    // 3. List reports
    const listRes = await fetch(`${baseUrl}/api/tools/reports/list?sessionId=${sessionId}`);
    assert.equal(listRes.status, 200);
    const listJson = (await listRes.json()) as {
      reports: Array<{ name: string; stage: number; status: string; hasJson: boolean }>;
    };
    assert.equal(listJson.reports.length, 1);
    assert.equal(listJson.reports[0].stage, 2);
    assert.equal(listJson.reports[0].hasJson, true);
    assert.equal(listJson.reports[0].status, 'Pending review');

    // 4. Read with requireApproved=true blocks pending artifact
    const blockedRes = await fetch(
      `${baseUrl}/api/tools/reports/read?sessionId=${sessionId}&name=STAGE-2-Decide-Methods-and-Config.md&requireApproved=true`
    );
    assert.equal(blockedRes.status, 409);

    // 5. Approve report then read succeeds
    const approveRes = await fetch(`${baseUrl}/api/tools/reports/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        name: 'STAGE-2-Decide-Methods-and-Config.md',
        approver: 'Maya',
      }),
    });
    assert.equal(approveRes.status, 200);
    const readApprovedRes = await fetch(
      `${baseUrl}/api/tools/reports/read?sessionId=${sessionId}&name=STAGE-2-Decide-Methods-and-Config.md&requireApproved=true`
    );
    assert.equal(readApprovedRes.status, 200);
    const readApproved = (await readApprovedRes.json()) as { status: string; json: { method: string } };
    assert.equal(readApproved.status, 'Approved');
    assert.equal(readApproved.json.method, 'narrative');

    // 6. Generic invoke alias READ works
    const aliasRes = await fetch(`${baseUrl}/api/tools/invoke/READ`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        name: 'STAGE-2-Decide-Methods-and-Config.md',
        requireApproved: true,
      }),
    });
    assert.equal(aliasRes.status, 200);

    // 7. Cumulative Stage 3 append preserves earlier findings + turn log
    const append1 = await fetch(`${baseUrl}/api/tools/reports/append`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        name: 'STAGE-3-Research-and-Information-Gathering.md',
        markdown: '- Fact A verified.',
        turnLogRow: '| t1 | query A | 1 source |',
      }),
    });
    assert.equal(append1.status, 200);
    const append2 = await fetch(`${baseUrl}/api/tools/reports/append`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        name: 'STAGE-3-Research-and-Information-Gathering.md',
        markdown: '- Fact B verified.',
        turnLogRow: '| t2 | query B | 2 sources |',
      }),
    });
    assert.equal(append2.status, 200);
    const stage3Read = (await (
      await fetch(
        `${baseUrl}/api/tools/reports/read?sessionId=${sessionId}&name=STAGE-3-Research-and-Information-Gathering.md`
      )
    ).json()) as { markdown: string };
    assert.ok(stage3Read.markdown.includes('Fact A verified.'));
    assert.ok(stage3Read.markdown.includes('Fact B verified.'));
    assert.ok(stage3Read.markdown.includes('query A'));
    assert.ok(stage3Read.markdown.includes('query B'));

    // 8. Path traversal rejected
    for (const badName of ['../secret.md', '/etc/passwd', 'STAGE-1-Ok\\evil.md', 'STAGE-1-A/../../x.md']) {
      const badRes = await fetch(
        `${baseUrl}/api/tools/reports/read?sessionId=${sessionId}&name=${encodeURIComponent(badName)}`
      );
      assert.equal(badRes.status, 400, `Expected 400 for bad path "${badName}"`);
    }

    // 9. Clarification question lifecycle
    const askRes = await fetch(`${baseUrl}/api/tools/question`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        context: 'Niche proprietary API requested without docs.',
        questions: [
          {
            question: 'Which product docs should ground this film?',
            header: 'Source docs',
            options: [
              { label: 'Attached README (Recommended)', description: 'Use the uploaded repo docs.' },
              { label: 'Public website', description: 'Use public launch pages only.' },
            ],
            multiple: false,
          },
        ],
      }),
    });
    assert.equal(askRes.status, 200);
    const asked = (await askRes.json()) as { questionRequestId: string; status: string };
    assert.equal(asked.status, 'pending');

    const pendingRes = await fetch(`${baseUrl}/api/tools/question/pending?sessionId=${sessionId}`);
    const pendingJson = (await pendingRes.json()) as { pending: { questionRequestId: string } | null };
    assert.equal(pendingJson.pending?.questionRequestId, asked.questionRequestId);

    const answerRes = await fetch(`${baseUrl}/api/tools/question/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        questionRequestId: asked.questionRequestId,
        answers: [{ questionIndex: 0, selectedLabels: ['Attached README (Recommended)'] }],
      }),
    });
    assert.equal(answerRes.status, 200);

    const clearedPending = (await (
      await fetch(`${baseUrl}/api/tools/question/pending?sessionId=${sessionId}`)
    ).json()) as { pending: null };
    assert.equal(clearedPending.pending, null);

    // 10. Reject duplicate (Recommended) option
    const dupRecRes = await fetch(`${baseUrl}/api/tools/question`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        questions: [
          {
            question: 'Pick one?',
            header: 'Test',
            options: [
              { label: 'A (Recommended)', description: 'A' },
              { label: 'B (Recommended)', description: 'B' },
            ],
            multiple: false,
          },
        ],
      }),
    });
    assert.equal(dupRecRes.status, 400);

    // 11. Modify apply -> revisions -> rollback
    const project = buildOptimisticSeedProject();
    const initialBpm = project.decision.bpm;
    const applyRes = await fetch(`${baseUrl}/api/tools/modify/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        project,
        plan: {
          id: 'p-1',
          turnId: 't-1',
          strategy: 'patch',
          summary: 'Nudge BPM up by 6',
          rationale: 'Tighter rhythm',
          affectedStages: [8, 11],
          requiresTts: false,
          requiresResync: false,
          requiresRender: true,
          ops: [{ op: 'bpm_adjust', delta: 6 }],
          createdAt: new Date().toISOString(),
        },
        feedback: 'Make the pacing a bit quicker',
      }),
    });
    assert.equal(applyRes.status, 200);
    const applied = (await applyRes.json()) as {
      project: typeof project;
      revision: { id: string; checksumBefore: string; checksumAfter: string };
      skippedOps: unknown[];
    };
    assert.equal(applied.skippedOps.length, 0);
    assert.equal(applied.project.decision.bpm, initialBpm + 6);
    assert.notEqual(applied.revision.checksumBefore, applied.revision.checksumAfter);

    const revsRes = await fetch(`${baseUrl}/api/tools/modify/revisions?sessionId=${sessionId}`);
    assert.equal(revsRes.status, 200);
    const revsJson = (await revsRes.json()) as { revisions: Array<{ id: string }> };
    assert.equal(revsJson.revisions.length, 1);

    const rollbackRes = await fetch(`${baseUrl}/api/tools/modify/rollback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        project: applied.project,
        revisionId: applied.revision.id,
      }),
    });
    assert.equal(rollbackRes.status, 200);
    const rolled = (await rollbackRes.json()) as { project: typeof project };
    assert.equal(rolled.project.decision.bpm, initialBpm);
    assert.equal(rolled.project.revisions?.length, 2);

    // 12. Plan returns clean error (no silent fake fallback) when API key is missing
    const planRes = await fetch(`${baseUrl}/api/tools/modify/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ feedback: 'Make it warmer', project }),
    });
    assert.equal(planRes.status, 400);
    const planErr = (await planRes.json()) as { error: string };
    assert.match(planErr.error, /GEMINI_API_KEY/);

    // 13. Stage 2 asset tools via generic invoke route
    const searchRes = await fetch(`${baseUrl}/api/tools/invoke/search_assets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'whoosh', limit: 5, commercialSafeOnly: true }),
    });
    assert.equal(searchRes.status, 200);
    const searchJson = (await searchRes.json()) as { items: unknown[]; total: number };
    assert.ok(Array.isArray(searchJson.items));

    const pinRes = await fetch(`${baseUrl}/api/tools/invoke/pin_asset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'lut',
        generator: { type: 'lut', id: 'nordic-clean-saas' },
        slotId: 'test-lut-slot',
      }),
    });
    assert.equal(pinRes.status, 200);
    const pinned = (await pinRes.json()) as { sha256: string; slotId: string; kind: string };
    assert.equal(pinned.slotId, 'test-lut-slot');
    assert.equal(pinned.kind, 'lut');
    assert.match(pinned.sha256, /^[a-f0-9]{64}$/);

    const inspectRes = await fetch(`${baseUrl}/api/tools/invoke/inspect_locker`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'lut' }),
    });
    assert.equal(inspectRes.status, 200);
    const inspected = (await inspectRes.json()) as { items: Array<{ sha256: string }>; totalBytes: number; quotaBytes: number; pinnedCount: number };
    assert.ok(inspected.items.some((i) => i.sha256 === pinned.sha256));
    assert.ok(inspected.totalBytes > 0);
    assert.ok(inspected.quotaBytes > 0);
    assert.ok(inspected.pinnedCount >= 1);

    const resolveRes = await fetch(`${baseUrl}/api/tools/invoke/resolve_asset_slots`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        offlineOnly: true,
        mv2: {
          mv: 'MV2',
          version: '2.0.0',
          meta: { id: 'tool-resolve-test', title: 'Tool Resolve Test', subtitle: '', seed: 7, aspect: '16:9', fps: 24, resolution: '480p', stage: 'final', motionStyle: 'clean_geometric' },
          color: { space: 'oklab', palette: { bg: '#0b1220', primary: '#10b981' } },
          post: { grainAmount: 0, vignette: 0 },
          camera: {},
          beats: [{ id: 'b1', label: 'Intro', role: 'hook', start: 0, end: 3 }],
          actors: [],
          matchLinks: [],
          emitters: [],
          assets: [{ id: 'grade-lut', kind: 'lut', query: 'nordic clean saas', source: 'unresolved', required: true }],
          audio: { bpm: 100, t0: 0, masterGainDb: 0, fadeOutSec: 0.3, seed: 7, foleyHits: [] },
          exports: { format: 'mp4', quality: 'high', resolution: '480p', fps: 24, includeAudio: false, sampleRate: 48000 },
        },
      }),
    });
    assert.equal(resolveRes.status, 200);
    const resolved = (await resolveRes.json()) as { ok: boolean; creditsMarkdown: string; resolvedAssets: { entries: Array<{ slotId: string; sha256: string }> } };
    assert.equal(resolved.ok, true);
    assert.equal(resolved.resolvedAssets.entries[0].slotId, 'grade-lut');
    assert.match(resolved.creditsMarkdown, /Tool Resolve Test/);
  });
});

test('SSRF guard blocks loopback, private, link-local metadata, and non-http schemes', async () => {
  await assert.rejects(() => assertSafePublicUrl('http://127.0.0.1:3000/api/tools/schemas'));
  await assert.rejects(() => assertSafePublicUrl('http://localhost:3000/'));
  await assert.rejects(() => assertSafePublicUrl('http://169.254.169.254/latest/meta-data/'));
  await assert.rejects(() => assertSafePublicUrl('http://10.0.0.5/internal'));
  await assert.rejects(() => assertSafePublicUrl('file:///etc/passwd'));
});
