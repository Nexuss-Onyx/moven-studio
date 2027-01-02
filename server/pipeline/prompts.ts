/**
 * Stage 3 Prompt Assembly (`server/pipeline/prompts.ts`)
 *
 * Loads Instruction/System-Prompt.md, Instruction/TOOLS.md, active stage instruction,
 * relevant craft skills, and approved prior reports from the session.
 * Guarantees assembled prompts contain ZERO runtime/word-count targets.
 */

import fs from 'node:fs';
import path from 'node:path';
import { readReport } from '../tools/reportStore.ts';
import { PIPELINE_STAGES, type PipelineRun, type StageNumber } from './types.ts';

const INSTRUCTION_DIR = path.resolve(process.cwd(), 'Instruction');

const RUNTIME_TARGET_BAN_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  { label: 'target seconds', regex: /\btarget\s+seconds?\b/gi },
  { label: 'target duration', regex: /\btarget\s+duration\b/gi },
  { label: 'word count quota', regex: /\btarget\s+(?:spoken\s+)?word\s+count\b/gi },
  { label: 'under N min', regex: /\bunder\s+\d+\s*(?:min|mins|minute|minutes)\b/gi },
  { label: 'duration target range', regex: /\b\d+\s*[-–]\s*\d+\s*words\b/gi },
  { label: 'approx seconds target', regex: /~\s*\d+\s*seconds?\s+total\b/gi },
];

export interface AssembledStagePrompt {
  stage: StageNumber;
  systemPrompt: string;
  userPrompt: string;
  loadedFiles: string[];
  approvedPriorReports: string[];
  doctrineClean: boolean;
  doctrineViolations: string[];
}

function safeReadInstruction(relPath: string): string | null {
  const full = path.resolve(INSTRUCTION_DIR, relPath);
  if (!full.startsWith(INSTRUCTION_DIR + path.sep) || !fs.existsSync(full)) return null;
  try {
    return fs.readFileSync(full, 'utf8');
  } catch {
    return null;
  }
}

export function sanitizePromptText(text: string): string {
  return text
    .replace(/\b(?:under\s+\d+\s*(?:min|mins|minute|minutes))\b/gi, 'content-driven scope')
    .replace(/~\s*\d+\s*seconds?\s+total/gi, 'content-driven extent')
    .replace(/\btarget\s+(?:spoken\s+)?word\s+count\b/gi, 'natural spoken depth')
    .replace(/\btarget\s+duration\b/gi, 'content-driven extent')
    .replace(/\btarget\s+seconds?\b/gi, 'natural extent');
}

export function findDoctrineViolations(text: string): string[] {
  const hits: string[] = [];
  for (const { label, regex } of RUNTIME_TARGET_BAN_PATTERNS) {
    regex.lastIndex = 0;
    if (regex.test(text)) {
      hits.push(label);
    }
  }
  return hits;
}

function truncateSection(text: string, maxChars: number): string {
  const clean = text.trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, maxChars)}\n\n[...trimmed for prompt budget...]`;
}

function loadSkillsForStage(
  stage: StageNumber,
  method?: string,
  purpose?: string,
): { text: string; files: string[] } {
  const chunks: string[] = [];
  const files: string[] = [];

  const technicalByStage: Partial<Record<StageNumber, string[]>> = {
    5: ['SKILLS_MVS.md'],
    7: ['SKILLS_MV2.md', 'SKILLS_MV.md', 'SKILLS_ASSETS.md'],
    8: ['SKILLS_MVN.md', 'SKILLS_ASSETS.md'],
    9: ['SKILLS_MVN.md'],
    10: ['SKILLS_MVN.md'],
  };

  for (const rel of technicalByStage[stage] ?? []) {
    const content = safeReadInstruction(rel);
    if (content) {
      files.push(`Instruction/${rel}`);
      chunks.push(`## Technical Reference: ${rel}\n${truncateSection(content, 2400)}`);
    }
  }

  if (stage === 4 || stage === 5 || stage === 6 || stage === 7) {
    const candidates: string[] = [];
    if (method) candidates.push(`Skills/Method-${method}.md`, `Skills/${method}.md`);
    if (purpose) candidates.push(`Skills/Purpose-${purpose}.md`, `Skills/${purpose}.md`);
    for (const rel of candidates) {
      const content = safeReadInstruction(rel);
      if (content) {
        files.push(`Instruction/${rel}`);
        chunks.push(`## Craft Skill: ${rel}\n${truncateSection(content, 1800)}`);
      }
    }
  }

  return { text: chunks.join('\n\n'), files };
}

/**
 * Assemble the strict prompt envelope for a given pipeline stage.
 * Always loads System-Prompt + TOOLS + active stage instructions + relevant skills + approved prior reports.
 */
export function assembleStagePrompt(
  run: PipelineRun,
  stageNumber: StageNumber,
  options?: {
    method?: string;
    purpose?: string;
    extraContext?: string;
  },
): AssembledStagePrompt {
  const spec = PIPELINE_STAGES.find((s) => s.n === stageNumber);
  if (!spec) {
    throw new Error(`Unknown stage number: ${stageNumber}`);
  }

  const loadedFiles: string[] = [];
  const systemChunks: string[] = [];

  const corePrompt = safeReadInstruction('System-Prompt.md');
  if (corePrompt) {
    loadedFiles.push('Instruction/System-Prompt.md');
    systemChunks.push(truncateSection(sanitizePromptText(corePrompt), 5000));
  }

  const toolsDoc = safeReadInstruction('TOOLS.md');
  if (toolsDoc) {
    loadedFiles.push('Instruction/TOOLS.md');
    systemChunks.push(`## Tools Contract (Summary)\n${truncateSection(sanitizePromptText(toolsDoc), 2600)}`);
  }

  const stageFile = safeReadInstruction(spec.instructionFile);
  if (stageFile) {
    loadedFiles.push(`Instruction/${spec.instructionFile}`);
    systemChunks.push(`## Active Stage ${spec.n}: ${spec.name}\n${truncateSection(sanitizePromptText(stageFile), 4200)}`);
  }

  const skills = loadSkillsForStage(stageNumber, options?.method, options?.purpose);
  loadedFiles.push(...skills.files);
  if (skills.text) {
    systemChunks.push(sanitizePromptText(skills.text));
  }

  systemChunks.push(
    [
      '## Stage 3 Non-Negotiable Rules',
      '- Never ask the user about method, purpose, voice, BPM, style, resolution, fps, duration, or word count.',
      '- Extent is strictly content-driven: never pad, compress, or target a clock or word count.',
      `- Variant count: ${run.requestedVariantCount} (${run.variantCountSource}). Same core message, verified facts, and ending meaning; only the making differs.`,
      '- Silent delivery baseline: 480p / 30 fps / normal / 16:9.',
    ].join('\n'),
  );

  // Load approved prior reports from the session store
  const approvedPriorReports: string[] = [];
  const priorSections: string[] = [];
  for (const prev of run.stages) {
    if (prev.n >= stageNumber) break;
    if (prev.status !== 'approved' && prev.status !== 'done') continue;
    try {
      const r = readReport({
        sessionId: run.sessionId,
        name: prev.reportName,
        requireApproved: false,
      });
      approvedPriorReports.push(prev.reportName);
      priorSections.push(`### Prior Report: ${prev.reportName}\n${truncateSection(sanitizePromptText(r.markdown), 1600)}`);
    } catch {
      if (prev.summary) {
        priorSections.push(`### Prior Stage ${prev.n} (${prev.name})\n${sanitizePromptText(prev.summary)}`);
      }
    }
  }

  const attachmentLines =
    run.attachments.length > 0
      ? run.attachments.map((a) => {
          const note = a.unreadableReason
            ? `UNREADABLE: ${a.unreadableReason}`
            : a.textExcerpt
              ? `excerpt: ${truncateSection(a.textExcerpt, 500)}`
              : `${a.kind}, ${a.sizeBytes} bytes`;
          return `- ${a.name} (${a.mimeType}) — ${note}`;
        })
      : ['- (none)'];

  const userPrompt = sanitizePromptText(
    [
      `# Run ${run.runId} · Revision ${run.activeRevision} · Stage ${spec.n} (${spec.name})`,
      `## User Brief\n${run.brief}`,
      `## Attachments\n${attachmentLines.join('\n')}`,
      priorSections.length > 0 ? `## Approved Prior Reports\n${priorSections.join('\n\n')}` : '',
      options?.extraContext ? `## Additional Stage Context\n${options.extraContext}` : '',
    ]
      .filter(Boolean)
      .join('\n\n'),
  );

  const systemPrompt = systemChunks.join('\n\n');
  const violations = [
    ...findDoctrineViolations(systemPrompt),
    ...findDoctrineViolations(userPrompt),
  ];

  return {
    stage: stageNumber,
    systemPrompt,
    userPrompt,
    loadedFiles,
    approvedPriorReports,
    doctrineClean: violations.length === 0,
    doctrineViolations: Array.from(new Set(violations)),
  };
}
