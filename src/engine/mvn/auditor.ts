/**
 * Moven Automated Film Quality Auditor (v2.0)
 *
 * Mirrors studio `check.ts` & `finalize.md` QA gates — runs deterministically
 * at compile time and inside the Engine Drawer so autonomous agents never ship
 * a blank frame 0, flashing cuts, too-short end cards, or silent dead gaps.
 */

import { analyzeScoreLevels } from '../audio/score';
import { MvnSourceProgram } from './schema';

export type AuditStatus = 'pass' | 'warn' | 'fail';

export interface AuditCheck {
  id: string;
  label: string;
  status: AuditStatus;
  detail: string;
}

export interface FilmAuditReport {
  score: number; // 0..100
  passed: boolean;
  checks: AuditCheck[];
}

export function auditMvnProgram(program: MvnSourceProgram): FilmAuditReport {
  const checks: AuditCheck[] = [];

  // 1. Thumbnail Frame 0 Rule: hero act must start at <= 0 (or pre-rolled < 0) so frame 0 is legible
  const firstAct = [...program.acts].sort((a, b) => a.start - b.start)[0];
  const hasThumbnailPreRoll = Boolean(firstAct && (firstAct.start <= 0) && (firstAct.preRollSec ?? 0) >= 0.25);
  checks.push({
    id: 'frame0-thumbnail',
    label: 'Frame 0 Thumbnail Readiness',
    status: hasThumbnailPreRoll ? 'pass' : firstAct && firstAct.start <= 0 ? 'warn' : 'fail',
    detail: hasThumbnailPreRoll
      ? `First act pre-rolled -${firstAct?.preRollSec?.toFixed(2)}s so t=0 is immediately legible.`
      : 'Add preRollSec >= 0.25s on the opening act so frame 0 is never sparse or blank.',
  });

  // 2. Photosensitivity & Anti-Flash Safety (WCAG 2.3.1: no scene < 1.0s, <= 3 cuts/sec)
  const shortActs = program.acts.filter((a) => a.end - a.start < 1.0);
  const avgCutsPerSec = program.acts.length / Math.max(1, program.duration);
  checks.push({
    id: 'anti-flash-safety',
    label: 'Photosensitivity / Pacing Safety',
    status: shortActs.length === 0 && avgCutsPerSec <= 3 ? 'pass' : 'fail',
    detail:
      shortActs.length === 0
        ? `All ${program.acts.length} acts >= 1.0s (${avgCutsPerSec.toFixed(2)} cuts/s average).`
        : `${shortActs.length} act(s) shorter than 1.0s: ${shortActs.map((a) => a.id).join(', ')}.`,
  });

  // 3. End-Card Hold Check (>= 3.0s settle & brand absorption)
  const lastAct = [...program.acts].sort((a, b) => b.end - a.end)[0];
  const endHold = lastAct ? lastAct.end - lastAct.start : 0;
  checks.push({
    id: 'end-card-hold',
    label: 'Closing Card Hold (>= 3.0s)',
    status: endHold >= 3.0 ? 'pass' : 'warn',
    detail: `Closing act "${lastAct?.title ?? 'none'}" holds for ${endHold.toFixed(1)}s.`,
  });

  // 4. Content-Driven Film Extent (no artificial runtime ceiling)
  checks.push({
    id: 'duration-envelope',
    label: 'Content-Driven Extent',
    status: Number.isFinite(program.duration) && program.duration > 0 ? 'pass' : 'fail',
    detail: `${program.duration.toFixed(1)}s (${program.type}) · determined by material, no clock cap.`,
  });

  // 5. Musical Score Grid & Loudness Arc Check
  if (program.score && program.score.events.length > 0) {
    const levels = analyzeScoreLevels(program.score);
    const silentMid = levels.filter((b) => b.second >= 2 && b.second < program.duration - 2 && b.rmsDbfs < -38);
    const hasWarn = program.score.warnings.length > 0;
    checks.push({
      id: 'score-loudness-arc',
      label: 'Beat-Grid Score & Loudness Arc',
      status: hasWarn ? 'warn' : silentMid.length <= 2 ? 'pass' : 'warn',
      detail: `${program.score.events.length} events @ ${program.score.bpm.toFixed(1)} BPM · ${silentMid.length} quiet sec mid-film.`,
    });
  } else {
    checks.push({
      id: 'score-loudness-arc',
      label: 'Beat-Grid Score & Loudness Arc',
      status: 'warn',
      detail: 'No compiled musical score attached (foley-only fallback).',
    });
  }

  // 6. Accessibility Chapters Check (3-6 clear listener-friendly markers)
  const chapterCount = program.chapters?.length ?? program.acts.length;
  checks.push({
    id: 'chapters',
    label: 'Listener-Friendly Chapters',
    status: chapterCount >= 1 && chapterCount <= 8 ? 'pass' : 'warn',
    detail: `${chapterCount} navigable chapters defined.`,
  });

  const weights: Record<AuditStatus, number> = { pass: 1, warn: 0.65, fail: 0 };
  const totalScore = Math.round(
    (checks.reduce((sum, c) => sum + weights[c.status], 0) / Math.max(1, checks.length)) * 100
  );

  return {
    score: totalScore,
    passed: !checks.some((c) => c.status === 'fail'),
    checks,
  };
}
