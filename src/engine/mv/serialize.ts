/**
 * Moven Motion Program — Canonical Normalizer & Stable Serializer
 */

import { stableStringify } from '../mvs/serialize';
import { MV_MAGIC, type MvLayer, type MvProgram } from './schema';

function normalizeLayer(layer: MvLayer): MvLayer {
  const motion = [...layer.motion]
    .map((track) => ({
      ...track,
      keyframes: [...track.keyframes].sort((a, b) => a.t - b.t),
    }))
    .sort((a, b) => a.property.localeCompare(b.property));

  const children = layer.children ? layer.children.map(normalizeLayer).sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0) || a.id.localeCompare(b.id)) : undefined;

  return {
    ...layer,
    motion,
    ...(children ? { children } : {}),
  };
}

/**
 * Normalize ordering of scenes, layers, keyframes, assets, and cues
 * so logically equivalent `.mv` programs serialize byte-identically.
 */
export function normalizeMv(program: MvProgram): MvProgram {
  const scenes = [...program.timeline.scenes]
    .sort((a, b) => a.start - b.start || a.id.localeCompare(b.id))
    .map((scene) => ({
      ...scene,
      layers: [...scene.layers]
        .map(normalizeLayer)
        .sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0) || a.id.localeCompare(b.id)),
      ...(scene.cueRefs ? { cueRefs: [...scene.cueRefs].sort() } : {}),
    }));

  const assets = [...program.assets].sort((a, b) => a.id.localeCompare(b.id));
  const voiceCues = [...program.audio.voiceCues].sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
  const soundCues = [...program.audio.soundCues].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));

  return {
    ...program,
    timeline: {
      durationMode: 'content',
      scenes,
    },
    assets,
    audio: {
      ...program.audio,
      voiceCues,
      soundCues,
    },
  };
}

export function serializeMv(program: MvProgram, opts?: { includeHeader?: boolean }): string {
  const normalized = normalizeMv(program);
  const body = stableStringify(normalized);
  if (opts?.includeHeader === false) return body;
  return `// ${MV_MAGIC} | MOVEN MOTION v${normalized.version} | ID ${normalized.meta.id}\n${body}\n`;
}
