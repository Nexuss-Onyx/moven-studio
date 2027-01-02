/**
 * File-backed Stage 3 Run Store (`data/runs/<runId>/`)
 *
 * Uses atomic temp-file writes + rename, strict ID/path confinement,
 * and deterministic artifact persistence for `.mvs`, `.mv2`, `.mvn`, WAV audio, and credits.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRunState, summarizeRun } from './stageMachine.ts';
import type { CreateRunInput, PipelineRun, PipelineRunSummary } from './types.ts';

const RUN_ID_PATTERN = /^[A-Za-z0-9_-]{3,80}$/;

export function getRunsRoot(): string {
  const configured = process.env.MOVEN_RUNS_DIR?.trim();
  return configured ? path.resolve(configured) : path.resolve(process.cwd(), 'data', 'runs');
}

export function assertValidRunId(runId: string): string {
  const clean = String(runId ?? '').trim();
  if (!RUN_ID_PATTERN.test(clean)) {
    throw new Error(`Invalid runId "${runId}". Must match /^[A-Za-z0-9_-]{3,80}$/.`);
  }
  return clean;
}

export function resolveRunDir(runId: string): string {
  const valid = assertValidRunId(runId);
  const root = getRunsRoot();
  const dir = path.resolve(root, valid);
  if (!dir.startsWith(root + path.sep)) {
    throw new Error('Run directory escapes configured runs root.');
  }
  return dir;
}

export function resolveRunArtifactPath(runId: string, relativePath: string): string {
  const dir = resolveRunDir(runId);
  const clean = String(relativePath ?? '').trim();
  if (!clean || clean.includes('..') || clean.includes('\\') || clean.includes('\0') || path.isAbsolute(clean)) {
    throw new Error(`Invalid artifact path "${relativePath}".`);
  }
  const full = path.resolve(dir, clean);
  if (!full.startsWith(dir + path.sep)) {
    throw new Error(`Artifact path "${relativePath}" escapes run directory.`);
  }
  return full;
}

export function generateRunId(seedText?: string): string {
  const now = new Date();
  const stamp = now.toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
  const digest = crypto
    .createHash('sha256')
    .update(`${seedText ?? ''}|${stamp}|${crypto.randomUUID()}`)
    .digest('hex')
    .slice(0, 6);
  return `run-${stamp}-${digest}`;
}

function atomicWrite(filePath: string, data: string | Uint8Array): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = path.join(
    dir,
    `.tmp.${path.basename(filePath)}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}`,
  );
  fs.writeFileSync(tmpPath, data);
  fs.renameSync(tmpPath, filePath);
}

export function saveRun(run: PipelineRun): PipelineRun {
  const filePath = resolveRunArtifactPath(run.runId, 'run.json');
  const updated: PipelineRun = {
    ...run,
    updatedAt: run.updatedAt || new Date().toISOString(),
  };
  atomicWrite(filePath, JSON.stringify(updated, null, 2));
  return updated;
}

export function createRun(input: CreateRunInput): PipelineRun {
  const runId = input.runId ? assertValidRunId(input.runId) : generateRunId(input.brief);
  const run = createRunState(input, runId);
  fs.mkdirSync(resolveRunDir(runId), { recursive: true });
  return saveRun(run);
}

export function getRun(runId: string): PipelineRun | null {
  let filePath: string;
  try {
    filePath = resolveRunArtifactPath(runId, 'run.json');
  } catch {
    return null;
  }
  if (!fs.existsSync(filePath)) return null;
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as PipelineRun;
  } catch {
    return null;
  }
}

export function updateRun(runId: string, updater: (current: PipelineRun) => PipelineRun): PipelineRun {
  const current = getRun(runId);
  if (!current) {
    throw new Error(`Run "${runId}" not found.`);
  }
  const next = updater(current);
  next.updatedAt = new Date().toISOString();
  return saveRun(next);
}

export function listRuns(): PipelineRunSummary[] {
  const root = getRunsRoot();
  if (!fs.existsSync(root)) return [];
  const entries = fs.readdirSync(root, { withFileTypes: true });
  const runs: PipelineRunSummary[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const run = getRun(entry.name);
    if (run) {
      runs.push(summarizeRun(run));
    }
  }
  runs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return runs;
}

export function writeRunArtifact(runId: string, relativePath: string, data: string | Uint8Array): string {
  const full = resolveRunArtifactPath(runId, relativePath);
  atomicWrite(full, data);
  return relativePath;
}

export function readRunArtifactText(runId: string, relativePath: string): string | null {
  const full = resolveRunArtifactPath(runId, relativePath);
  if (!fs.existsSync(full)) return null;
  return fs.readFileSync(full, 'utf8');
}

export function readRunArtifactBuffer(runId: string, relativePath: string): Buffer | null {
  const full = resolveRunArtifactPath(runId, relativePath);
  if (!fs.existsSync(full)) return null;
  return fs.readFileSync(full);
}

export function deleteRun(runId: string): boolean {
  const dir = resolveRunDir(runId);
  if (!fs.existsSync(dir)) return false;
  fs.rmSync(dir, { recursive: true, force: true });
  return true;
}
