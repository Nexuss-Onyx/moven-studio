/**
 * Canonical Stable Serializer for `.mv` v2 (`MV2`)
 */

import type { MvProgramV2 } from './schema';

function stableNormalize(val: unknown): unknown {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? Math.round(val * 100000) / 100000 : 0;
  }
  if (Array.isArray(val)) return val.map(stableNormalize);
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(val as Record<string, unknown>).sort()) {
      const v = (val as Record<string, unknown>)[k];
      if (v !== undefined) out[k] = stableNormalize(v);
    }
    return out;
  }
  return val;
}

export function normalizeMv2(program: MvProgramV2): MvProgramV2 {
  return {
    ...program,
    beats: [...program.beats].sort((a, b) => a.start - b.start || a.id.localeCompare(b.id)),
    actors: [...program.actors].sort(
      (a, b) => a.zDepth - b.zDepth || a.enterSec - b.enterSec || a.id.localeCompare(b.id)
    ),
    matchLinks: [...program.matchLinks].sort((a, b) => a.atSec - b.atSec || a.id.localeCompare(b.id)),
    emitters: [...program.emitters].sort((a, b) => a.startSec - b.startSec || a.id.localeCompare(b.id)),
    assets: [...program.assets].sort((a, b) => a.id.localeCompare(b.id)),
    audio: program.audio.stems
      ? {
          ...program.audio,
          stems: [...program.audio.stems].sort(
            (a, b) => a.startSec - b.startSec || a.id.localeCompare(b.id)
          ),
        }
      : program.audio,
  };
}

export function serializeMv2(program: MvProgramV2, includeHeader = true): string {
  const normalized = normalizeMv2(program);
  const body = JSON.stringify(stableNormalize(normalized), null, 2);
  if (!includeHeader) return body;
  return `// MV2 | MOVEN CONTINUOUS MOTION v${normalized.version} | ID ${normalized.meta.id}\n${body}\n`;
}
