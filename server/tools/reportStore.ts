import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '../..', '.moven-sessions');

export const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;
export const FLAT_REPORT_PATTERN = /^STAGE-\d{1,2}-[A-Za-z0-9-]+\.md(\.json)?$/;
export const BUNDLE_REPORT_PATTERN = /^STAGE-\d{1,2}-[A-Za-z0-9-]+\/[A-Za-z0-9._-]+\.(md|json)$/;
export const MODIFY_REPORT_PATTERN = /^MODIFY-[A-Za-z0-9-]+\.md(\.json)?$/;

export type ReportStatus = 'Approved' | 'Pending review' | 'Unknown';

export interface ReportEntrySummary {
  name: string;
  stage: number | null;
  status: ReportStatus;
  hasJson: boolean;
  updatedAt: string;
}

export interface ReadReportResult {
  name: string;
  path: string;
  markdown: string;
  status: ReportStatus;
  json?: unknown;
}

export function getSessionsRoot(): string {
  const configured = process.env.MOVEN_REPORT_DIR?.trim();
  return configured ? path.resolve(configured) : DEFAULT_ROOT;
}

export function assertValidSessionId(sessionId: string): string {
  const clean = String(sessionId ?? '').trim();
  if (!SESSION_ID_PATTERN.test(clean)) {
    throw new Error(
      `Invalid sessionId "${clean}". Must match /^[A-Za-z0-9_-]{1,80}$/.`
    );
  }
  return clean;
}

export function assertValidReportName(rawName: string): string {
  const name = String(rawName ?? '').trim();
  if (
    !name ||
    name.includes('..') ||
    name.includes('\\') ||
    name.includes('\0') ||
    path.isAbsolute(name)
  ) {
    throw new Error(`Invalid report name "${rawName}". Path traversal and absolute paths are forbidden.`);
  }
  const ok =
    FLAT_REPORT_PATTERN.test(name) ||
    BUNDLE_REPORT_PATTERN.test(name) ||
    MODIFY_REPORT_PATTERN.test(name);
  if (!ok) {
    throw new Error(
      `Report name "${rawName}" must match STAGE-N-<slug>.md(.json), STAGE-N-<slug>/<file>.(md|json), or MODIFY-<slug>.md(.json).`
    );
  }
  return name;
}

export function resolveSessionReportDir(sessionId: string): string {
  const validId = assertValidSessionId(sessionId);
  const root = getSessionsRoot();
  const sessionDir = path.resolve(root, validId);
  if (!sessionDir.startsWith(root + path.sep)) {
    throw new Error('Session directory escapes configured report root.');
  }
  const reportDir = path.resolve(sessionDir, 'REPORT');
  if (!reportDir.startsWith(sessionDir + path.sep)) {
    throw new Error('Report directory escapes session directory.');
  }
  return reportDir;
}

export function resolveReportPath(sessionId: string, rawName: string): {
  reportDir: string;
  name: string;
  filePath: string;
} {
  const reportDir = resolveSessionReportDir(sessionId);
  const name = assertValidReportName(rawName);
  const filePath = path.resolve(reportDir, name);
  if (!filePath.startsWith(reportDir + path.sep)) {
    throw new Error(`Resolved report path escapes ${reportDir}.`);
  }

  // Verify symlink confinement if directories already exist on disk
  if (fs.existsSync(reportDir)) {
    const realReportDir = fs.realpathSync(reportDir);
    const parentDir = path.dirname(filePath);
    if (fs.existsSync(parentDir)) {
      const realParent = fs.realpathSync(parentDir);
      if (realParent !== realReportDir && !realParent.startsWith(realReportDir + path.sep)) {
        throw new Error('Report parent directory escapes session REPORT/ boundary via symlink.');
      }
    }
  }

  return { reportDir, name, filePath };
}

function atomicWriteFile(filePath: string, content: string): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = path.join(
    dir,
    `.tmp.${path.basename(filePath)}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}`
  );
  fs.writeFileSync(tmpPath, content, 'utf8');
  fs.renameSync(tmpPath, filePath);
}

export function extractReportStatus(markdown: string): ReportStatus {
  const match = markdown.match(/^\s*(?:\*{0,2})Status(?:\*{0,2})\s*:\s*(Approved|Pending review)\b/im);
  if (!match) return 'Unknown';
  return match[1].toLowerCase() === 'approved' ? 'Approved' : 'Pending review';
}

function parseStageNumber(name: string): number | null {
  const m = name.match(/^STAGE-(\d{1,2})-/);
  return m ? Number(m[1]) : null;
}

function sidecarPathFor(filePath: string, name: string): { sidecarPath: string; sidecarName: string } {
  if (name.endsWith('.json')) {
    return { sidecarPath: filePath, sidecarName: name };
  }
  return { sidecarPath: `${filePath}.json`, sidecarName: `${name}.json` };
}

function relativeDisplayPath(sessionId: string, name: string): string {
  return `${sessionId}/REPORT/${name}`;
}

export function writeReport(params: {
  sessionId: string;
  name: string;
  markdown: string;
  json?: unknown;
}): { ok: true; path: string; jsonPath?: string; status: ReportStatus } {
  const { name, filePath } = resolveReportPath(params.sessionId, params.name);
  if (name.endsWith('.json')) {
    const serialized =
      typeof params.json === 'string'
        ? params.json
        : JSON.stringify(params.json ?? JSON.parse(params.markdown || '{}'), null, 2);
    atomicWriteFile(filePath, serialized);
    return {
      ok: true,
      path: relativeDisplayPath(params.sessionId, name),
      jsonPath: relativeDisplayPath(params.sessionId, name),
      status: 'Unknown',
    };
  }

  const content = String(params.markdown ?? '');
  if (!content.trim()) {
    throw new Error('markdown content cannot be empty.');
  }
  atomicWriteFile(filePath, content);

  let jsonPath: string | undefined;
  if (params.json !== undefined) {
    const { sidecarPath, sidecarName } = sidecarPathFor(filePath, name);
    atomicWriteFile(sidecarPath, JSON.stringify(params.json, null, 2));
    jsonPath = relativeDisplayPath(params.sessionId, sidecarName);
  }

  return {
    ok: true,
    path: relativeDisplayPath(params.sessionId, name),
    ...(jsonPath ? { jsonPath } : {}),
    status: extractReportStatus(content),
  };
}

export function readReport(params: {
  sessionId: string;
  name: string;
  requireApproved?: boolean;
}): ReadReportResult {
  const { name, filePath } = resolveReportPath(params.sessionId, params.name);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Report "${params.sessionId}/REPORT/${name}" not found.`);
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  if (name.endsWith('.json')) {
    let parsed: unknown = undefined;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error(`Report JSON "${name}" is malformed.`);
    }
    return {
      name,
      path: relativeDisplayPath(params.sessionId, name),
      markdown: '',
      status: 'Unknown',
      json: parsed,
    };
  }

  const status = extractReportStatus(raw);
  if (params.requireApproved && status !== 'Approved') {
    throw new Error(
      `Report "${name}" has status "${status}" and is not approved yet. Approval is required before downstream consumption.`
    );
  }

  let json: unknown = undefined;
  const { sidecarPath } = sidecarPathFor(filePath, name);
  if (fs.existsSync(sidecarPath)) {
    try {
      json = JSON.parse(fs.readFileSync(sidecarPath, 'utf8'));
    } catch {
      // Leave json undefined if sidecar cannot be parsed
    }
  }

  return {
    name,
    path: relativeDisplayPath(params.sessionId, name),
    markdown: raw,
    status,
    ...(json !== undefined ? { json } : {}),
  };
}

export function appendReport(params: {
  sessionId: string;
  name: string;
  markdown: string;
  turnLogRow?: string;
}): { ok: true; path: string; bytesWritten: number } {
  const { name, filePath } = resolveReportPath(params.sessionId, params.name);
  if (name.endsWith('.json')) {
    throw new Error('append_report supports markdown reports only.');
  }

  const addition = String(params.markdown ?? '').trim();
  const turnRow = params.turnLogRow ? String(params.turnLogRow).trim() : '';
  if (!addition && !turnRow) {
    throw new Error('Provide markdown or turnLogRow content to append.');
  }

  let existing = '';
  if (fs.existsSync(filePath)) {
    existing = fs.readFileSync(filePath, 'utf8');
  } else {
    existing = `# ${name.replace(/\.md$/, '')}\n\nStatus: Pending review\n`;
  }

  const chunks = [existing.trimEnd()];
  if (addition) {
    chunks.push('', addition);
  }
  if (turnRow) {
    const marker = '## Research Turn Log';
    if (!existing.includes(marker)) {
      chunks.push('', marker, '', turnRow);
    } else {
      chunks.push(turnRow);
    }
  }
  const combined = `${chunks.join('\n')}\n`;
  atomicWriteFile(filePath, combined);

  return {
    ok: true,
    path: relativeDisplayPath(params.sessionId, name),
    bytesWritten: Buffer.byteLength(combined, 'utf8'),
  };
}

export function approveReport(params: {
  sessionId: string;
  name: string;
  approver?: string;
}): { ok: true; path: string; status: 'Approved'; approvedBy: string; approvedAt: string } {
  const { name, filePath } = resolveReportPath(params.sessionId, params.name);
  if (name.endsWith('.json')) {
    throw new Error('approve_report targets the primary markdown report.');
  }
  if (!fs.existsSync(filePath)) {
    throw new Error(`Report "${params.sessionId}/REPORT/${name}" not found.`);
  }

  const approvedBy = String(params.approver || 'user').trim();
  const approvedAt = new Date().toISOString();
  let content = fs.readFileSync(filePath, 'utf8');

  const statusLineRegex = /^(\s*(?:\*{0,2})Status(?:\*{0,2})\s*:\s*)(?:Pending review|Approved)\b.*$/im;
  if (statusLineRegex.test(content)) {
    content = content.replace(statusLineRegex, `$1Approved`);
  } else {
    content = `Status: Approved\n\n${content}`;
  }

  const approvalNote = `Approved-By: ${approvedBy}\nApproved-At: ${approvedAt}`;
  if (/^Approved-By:/im.test(content)) {
    content = content
      .replace(/^Approved-By:.*$/im, `Approved-By: ${approvedBy}`)
      .replace(/^Approved-At:.*$/im, `Approved-At: ${approvedAt}`);
  } else {
    content = `${content.trimEnd()}\n\n${approvalNote}\n`;
  }

  atomicWriteFile(filePath, content);

  return {
    ok: true,
    path: relativeDisplayPath(params.sessionId, name),
    status: 'Approved',
    approvedBy,
    approvedAt,
  };
}

export function listReports(sessionId: string): { reports: ReportEntrySummary[] } {
  const reportDir = resolveSessionReportDir(sessionId);
  if (!fs.existsSync(reportDir)) {
    return { reports: [] };
  }

  const entries: ReportEntrySummary[] = [];
  const walk = (dir: string, relPrefix: string) => {
    const items = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
      if (item.name.startsWith('.tmp.')) continue;
      const full = path.join(dir, item.name);
      const rel = relPrefix ? `${relPrefix}/${item.name}` : item.name;
      if (item.isDirectory()) {
        walk(full, rel);
      } else if (item.isFile() && item.name.endsWith('.md')) {
        const stat = fs.statSync(full);
        const raw = fs.readFileSync(full, 'utf8');
        const hasJson = fs.existsSync(`${full}.json`);
        entries.push({
          name: rel,
          stage: parseStageNumber(rel),
          status: extractReportStatus(raw),
          hasJson,
          updatedAt: stat.mtime.toISOString(),
        });
      }
    }
  };

  walk(reportDir, '');
  entries.sort((a, b) => {
    const sa = a.stage ?? 999;
    const sb = b.stage ?? 999;
    if (sa !== sb) return sa - sb;
    return a.name.localeCompare(b.name);
  });

  return { reports: entries };
}
