/**
 * Moven Motion Program — `.mv` Parser, Semantic Validator & Determinism Guard
 */

import { isKnownEasingPreset, isKnownTransitionKind } from './primitives';
import {
  MV_ASSET_SLOT_KINDS,
  MV_BLEND_MODES,
  MV_LAYER_KINDS,
  MV_MAGIC,
  MV_MOTION_PROPERTIES,
  MV_VERSION,
  type MvDiagnostic,
  type MvLayer,
  type MvParseResult,
  type MvProgram,
  type MvValidationResult,
} from './schema';

const LAYER_KIND_SET = new Set<string>(MV_LAYER_KINDS);
const MOTION_PROP_SET = new Set<string>(MV_MOTION_PROPERTIES);
const BLEND_SET = new Set<string>(MV_BLEND_MODES);
const ASSET_KIND_SET = new Set<string>(MV_ASSET_SLOT_KINDS);

const NON_DETERMINISTIC_KEYS = new Set([
  'eval',
  'code',
  'renderFn',
  'script',
  'onFrame',
  'callback',
  'fetchUrl',
  'runtimeHook',
]);

const NON_DETERMINISTIC_TEXT_RE = /\b(Math\.random|Date\.now|performance\.now|eval\s*\(|new\s+Function|fetch\s*\(|XMLHttpRequest)\b/;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function scanDeterminism(node: unknown, path: string, err: (code: string, path: string, msg: string) => void): void {
  if (Array.isArray(node)) {
    node.forEach((item, i) => scanDeterminism(item, `${path}[${i}]`, err));
    return;
  }
  if (isRecord(node)) {
    for (const [k, v] of Object.entries(node)) {
      if (NON_DETERMINISTIC_KEYS.has(k)) {
        err('MV_E090', `${path}.${k}`, `Non-deterministic or executable key "${k}" is forbidden in .mv.`);
      }
      scanDeterminism(v, `${path}.${k}`, err);
    }
    return;
  }
  if (typeof node === 'string' && !path.includes('.text') && !path.includes('.textRef') && !path.includes('.query') && !path.includes('.notes')) {
    if (NON_DETERMINISTIC_TEXT_RE.test(node)) {
      err('MV_E091', path, `Non-deterministic runtime expression detected in "${node.slice(0, 60)}".`);
    }
  }
}

function validateLayer(
  layer: unknown,
  path: string,
  slotIds: Set<string>,
  seenLayerIds: Set<string>,
  err: (code: string, path: string, msg: string) => void,
  warn: (code: string, path: string, msg: string) => void
): void {
  if (!isRecord(layer)) {
    err('MV_E040', path, 'Layer must be an object.');
    return;
  }
  const id = typeof layer.id === 'string' ? layer.id.trim() : '';
  if (!id) {
    err('MV_E041', `${path}.id`, 'Layer id is required.');
  } else if (seenLayerIds.has(id)) {
    err('MV_E042', `${path}.id`, `Duplicate layer id "${id}" in scene.`);
  } else {
    seenLayerIds.add(id);
  }

  if (typeof layer.kind !== 'string' || !LAYER_KIND_SET.has(layer.kind)) {
    err('MV_E043', `${path}.kind`, `Unknown layer kind "${String(layer.kind)}". Expected one of: ${MV_LAYER_KINDS.join(', ')}.`);
  }

  if (layer.blend !== undefined && (typeof layer.blend !== 'string' || !BLEND_SET.has(layer.blend))) {
    err('MV_E044', `${path}.blend`, `Unknown blend mode "${String(layer.blend)}".`);
  }

  if (!isRecord(layer.layout)) {
    err('MV_E045', `${path}.layout`, 'Layer layout object (x, y, w, h) is required.');
  } else {
    for (const k of ['x', 'y', 'w', 'h'] as const) {
      if (typeof layer.layout[k] !== 'number' || !Number.isFinite(layer.layout[k])) {
        err('MV_E046', `${path}.layout.${k}`, `layout.${k} must be a finite number.`);
      }
    }
  }

  if (layer.assetSlot !== undefined) {
    if (typeof layer.assetSlot !== 'string' || !slotIds.has(layer.assetSlot)) {
      err('MV_E047', `${path}.assetSlot`, `Unknown assetSlot reference "${String(layer.assetSlot)}". Declare it under $.assets.`);
    }
  } else if (layer.kind === 'video' || layer.kind === 'image' || layer.kind === 'overlay') {
    warn('MV_W010', `${path}.assetSlot`, `${layer.kind} layer has no assetSlot; renderer will show a safe procedural fallback.`);
  }

  if (!Array.isArray(layer.motion)) {
    err('MV_E048', `${path}.motion`, 'layer.motion must be an array of motion tracks.');
  } else {
    layer.motion.forEach((track, ti) => {
      const tp = `${path}.motion[${ti}]`;
      if (!isRecord(track)) {
        err('MV_E049', tp, 'Motion track must be an object.');
        return;
      }
      if (typeof track.property !== 'string' || !MOTION_PROP_SET.has(track.property)) {
        err('MV_E050', `${tp}.property`, `Unknown motion property "${String(track.property)}".`);
      }
      if (!Array.isArray(track.keyframes) || track.keyframes.length === 0) {
        err('MV_E051', `${tp}.keyframes`, 'Motion track must define at least one keyframe.');
      } else {
        track.keyframes.forEach((kf, ki) => {
          const kp = `${tp}.keyframes[${ki}]`;
          if (!isRecord(kf) || typeof kf.t !== 'number' || !Number.isFinite(kf.t) || typeof kf.v !== 'number' || !Number.isFinite(kf.v)) {
            err('MV_E052', kp, 'Keyframe requires finite numeric t and v.');
            return;
          }
          if (typeof kf.easing === 'string' && !isKnownEasingPreset(kf.easing)) {
            err('MV_E053', `${kp}.easing`, `Unknown easing preset "${kf.easing}".`);
          }
        });
      }
    });
  }

  if (layer.visibleRange !== undefined) {
    if (
      !isRecord(layer.visibleRange) ||
      typeof layer.visibleRange.startSec !== 'number' ||
      typeof layer.visibleRange.endSec !== 'number' ||
      layer.visibleRange.endSec < layer.visibleRange.startSec
    ) {
      err('MV_E054', `${path}.visibleRange`, 'visibleRange requires valid startSec <= endSec.');
    }
  }

  if (layer.kind === 'group' && Array.isArray(layer.children)) {
    layer.children.forEach((child, ci) =>
      validateLayer(child, `${path}.children[${ci}]`, slotIds, seenLayerIds, err, warn)
    );
  }
}

export function validateMv(input: unknown, opts?: { minEndingHoldSec?: number }): MvValidationResult {
  const diagnostics: MvDiagnostic[] = [];
  const err = (code: string, path: string, message: string) => {
    diagnostics.push({ level: 'error', code, path, message });
  };
  const warn = (code: string, path: string, message: string) => {
    diagnostics.push({ level: 'warning', code, path, message });
  };

  if (!isRecord(input)) {
    err('MV_E001', '$', 'Root .mv document must be a JSON object.');
    return { ok: false, diagnostics };
  }

  // Determinism guard across the entire tree
  scanDeterminism(input, '$', err);

  if (input.mv !== MV_MAGIC) {
    err('MV_E002', '$.mv', `Expected magic "${MV_MAGIC}", got ${JSON.stringify(input.mv)}.`);
  }
  if (typeof input.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(input.version)) {
    err('MV_E003', '$.version', 'Version must be a semver string.');
  } else if (input.version.split('.')[0] !== MV_VERSION.split('.')[0]) {
    err('MV_E004', '$.version', `Unsupported major version "${input.version}".`);
  }

  // meta
  if (!isRecord(input.meta)) {
    err('MV_E010', '$.meta', 'meta object is required.');
  } else {
    if (typeof input.meta.id !== 'string' || !input.meta.id.trim()) err('MV_E011', '$.meta.id', 'meta.id is required.');
    if (typeof input.meta.title !== 'string' || !input.meta.title.trim()) err('MV_E012', '$.meta.title', 'meta.title is required.');
    if (typeof input.meta.seed !== 'number' || !Number.isFinite(input.meta.seed)) err('MV_E013', '$.meta.seed', 'meta.seed must be a finite integer.');
    if (typeof input.meta.fps !== 'number' || !Number.isFinite(input.meta.fps) || input.meta.fps < 12 || input.meta.fps > 120) {
      err('MV_E014', '$.meta.fps', 'meta.fps must be between 12 and 120.');
    }
    if (!['16:9', '9:16', '1:1', '4:5'].includes(String(input.meta.aspect))) {
      err('MV_E015', '$.meta.aspect', 'meta.aspect must be 16:9, 9:16, 1:1, or 4:5.');
    }
  }

  // style
  if (!isRecord(input.style) || !isRecord(input.style.palette) || !isRecord(input.style.typography)) {
    err('MV_E018', '$.style', 'style.palette and style.typography objects are required.');
  }

  // assets
  const slotIds = new Set<string>();
  if (!Array.isArray(input.assets)) {
    err('MV_E020', '$.assets', 'assets must be an array.');
  } else {
    input.assets.forEach((slot, i) => {
      const sp = `$.assets[${i}]`;
      if (!isRecord(slot)) {
        err('MV_E021', sp, 'Asset slot must be an object.');
        return;
      }
      const id = typeof slot.id === 'string' ? slot.id.trim() : '';
      if (!id) err('MV_E022', `${sp}.id`, 'Asset slot id is required.');
      else if (slotIds.has(id)) err('MV_E023', `${sp}.id`, `Duplicate asset slot id "${id}".`);
      else slotIds.add(id);

      if (typeof slot.kind !== 'string' || !ASSET_KIND_SET.has(slot.kind)) {
        err('MV_E024', `${sp}.kind`, `Unknown asset slot kind "${String(slot.kind)}".`);
      }
      if (!isRecord(slot.fallback) || typeof slot.fallback.mode !== 'string' || typeof slot.fallback.label !== 'string') {
        err('MV_E025', `${sp}.fallback`, 'Each asset slot must declare a safe fallback { mode, label }.');
      }
    });
  }

  // timeline & scenes
  const sceneIds = new Set<string>();
  const minEndingHold = opts?.minEndingHoldSec ?? 3.0;
  if (!isRecord(input.timeline)) {
    err('MV_E030', '$.timeline', 'timeline object is required.');
  } else {
    if (input.timeline.durationMode !== 'content') {
      err('MV_E031', '$.timeline.durationMode', 'durationMode must be "content" (no fixed duration cap/target).');
    }
    if (!Array.isArray(input.timeline.scenes) || input.timeline.scenes.length === 0) {
      err('MV_E032', '$.timeline.scenes', 'timeline.scenes must contain at least one scene.');
    } else {
      const scenes = input.timeline.scenes;
      let prevStart = -Infinity;
      scenes.forEach((scene, i) => {
        const sp = `$.timeline.scenes[${i}]`;
        if (!isRecord(scene)) {
          err('MV_E033', sp, 'Scene must be an object.');
          return;
        }
        const id = typeof scene.id === 'string' ? scene.id.trim() : '';
        if (!id) err('MV_E034', `${sp}.id`, 'Scene id is required.');
        else if (sceneIds.has(id)) err('MV_E035', `${sp}.id`, `Duplicate scene id "${id}".`);
        else sceneIds.add(id);

        if (typeof scene.start !== 'number' || typeof scene.end !== 'number' || !Number.isFinite(scene.start) || !Number.isFinite(scene.end)) {
          err('MV_E036', sp, 'Scene start and end must be finite numbers.');
        } else {
          if (scene.start < 0) err('MV_E037', `${sp}.start`, 'Scene start cannot be negative.');
          if (scene.end <= scene.start) err('MV_E038', `${sp}.end`, `Scene "${id}" has invalid range [${scene.start}, ${scene.end}].`);
          if (scene.start < prevStart) {
            err('MV_E039', `${sp}.start`, `Scene "${id}" starts out of order (${scene.start} < ${prevStart}).`);
          }
          prevStart = scene.start;
          if (scene.end - scene.start < 1.0) {
            warn('MV_W001', sp, `Scene "${id}" duration ${(scene.end - scene.start).toFixed(2)}s is under 1.0s anti-flash guidance.`);
          }
        }

        if (!isRecord(scene.transitionIn) || typeof scene.transitionIn.kind !== 'string' || !isKnownTransitionKind(scene.transitionIn.kind)) {
          err('MV_E060', `${sp}.transitionIn`, `Invalid or unknown transitionIn.kind "${String(isRecord(scene.transitionIn) ? scene.transitionIn.kind : undefined)}".`);
        }

        if (!Array.isArray(scene.layers) || scene.layers.length === 0) {
          err('MV_E061', `${sp}.layers`, `Scene "${id}" must contain at least one layer.`);
        } else {
          const seenLayerIds = new Set<string>();
          scene.layers.forEach((layer, li) =>
            validateLayer(layer, `${sp}.layers[${li}]`, slotIds, seenLayerIds, err, warn)
          );
        }
      });

      // Frame 0 readability rule
      const first = scenes[0];
      if (isRecord(first)) {
        if (typeof first.start === 'number' && first.start > 0) {
          err('MV_E070', '$.timeline.scenes[0].start', 'Opening scene must start at t=0 so frame 0 is never empty.');
        }
        const preRoll = typeof first.preRollSec === 'number' ? first.preRollSec : 0;
        if (preRoll < 0.25) {
          err('MV_E071', '$.timeline.scenes[0].preRollSec', 'Opening scene requires preRollSec >= 0.25 for readable Frame 0.');
        }
      }

      // Ending hold rule
      const last = scenes[scenes.length - 1];
      if (isRecord(last) && typeof last.start === 'number' && typeof last.end === 'number') {
        const hold = last.end - last.start;
        if (hold < minEndingHold) {
          err('MV_E072', `$.timeline.scenes[${scenes.length - 1}]`, `Closing scene hold (${hold.toFixed(2)}s) must be >= ${minEndingHold.toFixed(1)}s.`);
        }
      }
    }
  }

  // audio cue refs
  if (!isRecord(input.audio)) {
    err('MV_E080', '$.audio', 'audio object with voiceCues and soundCues is required.');
  } else {
    if (!Array.isArray(input.audio.voiceCues)) {
      err('MV_E081', '$.audio.voiceCues', 'audio.voiceCues must be an array.');
    } else {
      input.audio.voiceCues.forEach((vc, i) => {
        const vp = `$.audio.voiceCues[${i}]`;
        if (!isRecord(vc)) {
          err('MV_E082', vp, 'voiceCue must be an object.');
          return;
        }
        if (typeof vc.sceneId !== 'string' || !sceneIds.has(vc.sceneId)) {
          err('MV_E083', `${vp}.sceneId`, `voiceCue references unknown sceneId "${String(vc.sceneId)}".`);
        }
        if (typeof vc.start !== 'number' || typeof vc.end !== 'number' || vc.end < vc.start) {
          err('MV_E084', vp, 'voiceCue requires valid numeric start <= end.');
        }
      });
    }
    if (!Array.isArray(input.audio.soundCues)) {
      err('MV_E085', '$.audio.soundCues', 'audio.soundCues must be an array.');
    } else {
      input.audio.soundCues.forEach((sc, i) => {
        const sp = `$.audio.soundCues[${i}]`;
        if (!isRecord(sc)) {
          err('MV_E086', sp, 'soundCue must be an object.');
          return;
        }
        if (sc.sceneId !== undefined && (typeof sc.sceneId !== 'string' || !sceneIds.has(sc.sceneId))) {
          err('MV_E087', `${sp}.sceneId`, `soundCue references unknown sceneId "${String(sc.sceneId)}".`);
        }
        if (typeof sc.at !== 'number' || !Number.isFinite(sc.at) || sc.at < 0) {
          err('MV_E088', `${sp}.at`, 'soundCue.at must be a non-negative finite number.');
        }
      });
    }
    if (isRecord(input.audio.music) && input.audio.music.trackSlot !== undefined) {
      if (typeof input.audio.music.trackSlot !== 'string' || !slotIds.has(input.audio.music.trackSlot)) {
        err('MV_E089', '$.audio.music.trackSlot', `music.trackSlot references unknown asset slot "${String(input.audio.music.trackSlot)}".`);
      }
    }
  }

  // exports
  if (!isRecord(input.exports)) {
    err('MV_E095', '$.exports', 'exports profile object is required.');
  }

  return {
    ok: !diagnostics.some((d) => d.level === 'error'),
    diagnostics,
  };
}

export function parseMv(raw: string | unknown, opts?: { minEndingHoldSec?: number }): MvParseResult {
  let candidate: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.replace(/^\/\/[^\n]*\n/, '').trim();
    try {
      candidate = JSON.parse(trimmed);
    } catch (err) {
      return {
        ok: false,
        program: null,
        diagnostics: [
          {
            level: 'error',
            code: 'MV_E000',
            path: '$',
            message: `Malformed .mv JSON: ${(err as Error).message}`,
          },
        ],
      };
    }
  }
  const validation = validateMv(candidate, opts);
  if (!validation.ok) {
    return {
      ok: false,
      program: null,
      diagnostics: validation.diagnostics,
    };
  }
  return {
    ok: true,
    program: candidate as MvProgram,
    diagnostics: validation.diagnostics,
  };
}

export type { MvLayer };
