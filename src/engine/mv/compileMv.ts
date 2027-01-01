/**
 * `.mv` -> `MotionRenderPlan` Compiler & Pure Frame Evaluator
 *
 * Implements the locked Stage 1 contract:
 *   evaluate(programOrPlan, timeSec) -> EvaluatedFrameState
 * Same input + same timeSec => strictly identical numeric state.
 */

import { computeChecksum } from '../mvn/hash';
import { clamp01 } from '../math/curves';
import {
  evaluateCamera,
  evaluateKeyframes,
  evaluateTransform,
  evaluateTransition,
} from './primitives';
import { validateMv } from './parser';
import { normalizeMv, serializeMv } from './serialize';
import type {
  CompiledAssetEntry,
  CompiledCaptionEntry,
  CompiledScenePlan,
  EvaluatedFrameState,
  EvaluatedLayerState,
  EvaluatedSceneFrame,
  MotionRenderPlan,
  MvAspectRatio,
  MvDiagnostic,
  MvLayer,
  MvProgram,
} from './schema';

export function stageDimensionsForAspect(aspect: MvAspectRatio): { width: number; height: number } {
  switch (aspect) {
    case '9:16':
      return { width: 1080, height: 1920 };
    case '1:1':
      return { width: 1080, height: 1080 };
    case '4:5':
      return { width: 1080, height: 1350 };
    case '16:9':
    default:
      return { width: 1920, height: 1080 };
  }
}

export interface CompileMvResult {
  ok: boolean;
  plan: MotionRenderPlan | null;
  diagnostics: MvDiagnostic[];
}

/**
 * Compile a validated `.mv` program into a normalized, frame-evaluable `MotionRenderPlan`.
 */
export function compileMvToRenderPlan(program: MvProgram): CompileMvResult {
  const validation = validateMv(program);
  const diagnostics: MvDiagnostic[] = [...validation.diagnostics];
  if (!validation.ok) {
    return { ok: false, plan: null, diagnostics };
  }

  const normalized = normalizeMv(program);
  const { width: stageWidth, height: stageHeight } = stageDimensionsForAspect(normalized.meta.aspect);

  const assets: CompiledAssetEntry[] = normalized.assets.map((slot) => {
    const isResolved = slot.source === 'local' || (slot.source === 'moven-assets' && Boolean(slot.resolvedUri));
    const isProcedural = slot.source === 'procedural';
    const status: CompiledAssetEntry['status'] = isResolved
      ? 'resolved'
      : isProcedural
        ? 'procedural'
        : 'fallback_warning';

    if (status === 'fallback_warning') {
      diagnostics.push({
        level: 'warning',
        code: 'MV_ASSET_FALLBACK',
        path: `$.assets.${slot.id}`,
        message: `Asset slot "${slot.id}" (${slot.kind}) is unresolved; using visible fallback "${slot.fallback.label}".`,
      });
    }

    return {
      id: slot.id,
      kind: slot.kind,
      query: slot.query,
      source: slot.source,
      resolvedUri: slot.resolvedUri,
      status,
      fallback: { ...slot.fallback },
      licenseRef: slot.licenseRef,
    };
  });

  const scenes: CompiledScenePlan[] = normalized.timeline.scenes.map((scene, idx) => {
    const palette = {
      ...normalized.style.palette,
      ...(scene.paletteOverride ?? {}),
    };
    const duration = Math.max(0.001, Number((scene.end - scene.start).toFixed(4)));
    return {
      id: scene.id,
      label: scene.label,
      role: scene.role,
      start: scene.start,
      end: scene.end,
      duration,
      preRollSec: scene.preRollSec ?? 0,
      transitionIn: scene.transitionIn,
      backgroundColor: scene.backgroundColor ?? palette.bg,
      palette,
      camera: scene.camera,
      layers: scene.layers,
      cueIds: scene.cueRefs ? [...scene.cueRefs] : [],
      prevSceneId: idx > 0 ? normalized.timeline.scenes[idx - 1].id : null,
    };
  });

  const totalDuration = scenes.reduce((max, s) => Math.max(max, s.end), 0);

  const captions: CompiledCaptionEntry[] = normalized.audio.voiceCues
    .filter((vc) => vc.textRef.trim().length > 0)
    .map((vc) => ({
      id: vc.id,
      sceneId: vc.sceneId,
      start: vc.start,
      end: vc.end,
      text: vc.textRef.trim(),
      emphasis: vc.emphasis,
    }));

  const canonicalSerialized = serializeMv(normalized, { includeHeader: false });
  const sourceHash = computeChecksum(canonicalSerialized);

  const plan: MotionRenderPlan = {
    planVersion: '1.0.0',
    engineId: 'moven-render-plan-v1',
    id: normalized.meta.id,
    title: normalized.meta.title,
    subtitle: normalized.meta.subtitle,
    author: normalized.meta.author ?? '',
    seed: normalized.meta.seed,
    stageWidth,
    stageHeight,
    aspect: normalized.meta.aspect,
    fps: normalized.meta.fps,
    duration: Number(totalDuration.toFixed(4)),
    style: normalized.style,
    scenes,
    captions,
    voiceCues: normalized.audio.voiceCues,
    soundCues: normalized.audio.soundCues,
    music: normalized.audio.music,
    assets,
    exports: normalized.exports,
    sourceHash,
    mvsRef: normalized.meta.mvsRef,
  };

  diagnostics.push({
    level: 'info',
    code: 'MV_COMPILE_OK',
    path: '$',
    message: `Compiled ${scenes.length} scene(s), ${captions.length} caption cue(s), ${assets.length} asset slot(s) (${sourceHash.slice(0, 8)}).`,
  });

  return { ok: true, plan, diagnostics };
}

function evaluateLayer(
  layer: MvLayer,
  localTimeSec: number,
  sceneDuration: number,
  stageW: number,
  stageH: number,
  assetMap: Map<string, CompiledAssetEntry>,
  warnings: string[]
): EvaluatedLayerState {
  const isVisibleByRange =
    !layer.visibleRange ||
    (localTimeSec >= layer.visibleRange.startSec && localTimeSec <= layer.visibleRange.endSec);

  const deltas: Record<string, number> = {};
  for (const track of layer.motion) {
    deltas[track.property] = evaluateKeyframes(track.keyframes, localTimeSec, deltas[track.property] ?? (track.property === 'scale' || track.property === 'scaleX' || track.property === 'scaleY' || track.property === 'opacity' ? 1 : 0), {
      delaySec: track.delaySec,
      staggerSec: track.staggerSec,
      staggerIndex: track.staggerIndex,
    });
  }

  const baseOpacity = layer.opacity ?? 1;
  const opacityVal = clamp01((deltas.opacity ?? 1) * baseOpacity);

  const transform = evaluateTransform(layer.layout, stageW, stageH, {
    x: deltas.x ?? 0,
    y: deltas.y ?? 0,
    scale: deltas.scale ?? 1,
    scaleX: deltas.scaleX ?? 1,
    scaleY: deltas.scaleY ?? 1,
    rotationDeg: deltas.rotationDeg ?? 0,
    opacity: opacityVal,
  });

  const asset = layer.assetSlot ? assetMap.get(layer.assetSlot) : undefined;
  if (asset && asset.status === 'fallback_warning') {
    warnings.push(`Asset slot "${asset.id}" unresolved; rendering fallback "${asset.fallback.label}".`);
  }

  const children = (layer.children ?? []).map((child) =>
    evaluateLayer(child, localTimeSec, sceneDuration, stageW, stageH, assetMap, warnings)
  );

  return {
    id: layer.id,
    kind: layer.kind,
    zIndex: layer.zIndex ?? 0,
    visible: isVisibleByRange && transform.opacity > 0.001,
    localProgress: clamp01(localTimeSec / Math.max(0.001, sceneDuration)),
    x: transform.left,
    y: transform.top,
    w: transform.width,
    h: transform.height,
    originX: transform.originX,
    originY: transform.originY,
    centerX: transform.centerX,
    centerY: transform.centerY,
    scaleX: transform.scaleX,
    scaleY: transform.scaleY,
    rotationDeg: transform.rotationDeg,
    opacity: transform.opacity,
    blur: Math.max(0, deltas.blur ?? 0),
    progress: clamp01(deltas.progress ?? localTimeSec / Math.max(0.001, sceneDuration)),
    radius: deltas.radius,
    blend: layer.blend ?? 'normal',
    anchor: layer.layout.anchor ?? 'center',
    fit: layer.layout.fit ?? 'cover',
    text: layer.text,
    textStyle: layer.textStyle,
    shapeStyle: layer.shapeStyle,
    asset,
    effects: layer.effects ?? [],
    children,
  };
}

function evaluateScene(
  scene: CompiledScenePlan,
  timeSec: number,
  stageW: number,
  stageH: number,
  assetMap: Map<string, CompiledAssetEntry>,
  warnings: string[]
): EvaluatedSceneFrame {
  const localTimeSec = Math.max(0, Math.min(scene.duration, timeSec - scene.start));
  const progress = clamp01(localTimeSec / Math.max(0.001, scene.duration));
  const camera = evaluateCamera(scene.camera, localTimeSec);
  const layers = scene.layers
    .map((layer) => evaluateLayer(layer, localTimeSec, scene.duration, stageW, stageH, assetMap, warnings))
    .sort((a, b) => a.zIndex - b.zIndex || a.id.localeCompare(b.id));

  return {
    sceneId: scene.id,
    label: scene.label,
    role: scene.role,
    localTimeSec,
    progress,
    backgroundColor: scene.backgroundColor,
    palette: scene.palette,
    camera,
    layers,
  };
}

function isMotionRenderPlan(value: MvProgram | MotionRenderPlan): value is MotionRenderPlan {
  return (value as MotionRenderPlan).engineId === 'moven-render-plan-v1';
}

/**
 * Pure frame-evaluation contract:
 * `evaluate(programOrPlan, timeSec) -> EvaluatedFrameState`
 * Safe clamping for out-of-range times; zero mutable state or side effects.
 */
export function evaluateRenderPlanFrame(
  programOrPlan: MvProgram | MotionRenderPlan,
  timeSec: number
): EvaluatedFrameState {
  const plan = isMotionRenderPlan(programOrPlan)
    ? programOrPlan
    : (() => {
        const compiled = compileMvToRenderPlan(programOrPlan);
        if (!compiled.ok || !compiled.plan) {
          throw new Error(`Cannot evaluate invalid .mv program: ${compiled.diagnostics[0]?.message ?? 'unknown error'}`);
        }
        return compiled.plan;
      })();

  const safeTime = Number.isFinite(timeSec) ? timeSec : 0;
  const clampedTimeSec = Math.max(0, Math.min(plan.duration, safeTime));
  const frameIndex = Math.round(clampedTimeSec * plan.fps);
  const warnings: string[] = [];

  if (plan.scenes.length === 0) {
    return {
      timeSec: safeTime,
      clampedTimeSec,
      duration: plan.duration,
      frameIndex,
      fps: plan.fps,
      activeScene: null,
      outgoingScene: null,
      transition: {
        ...evaluateTransition({ kind: 'cut' }, 0),
      },
      activeCaption: null,
      warnings: ['No scenes present in render plan.'],
    };
  }

  let activeIdx = plan.scenes.findIndex((s) => clampedTimeSec >= s.start && clampedTimeSec < s.end);
  if (activeIdx === -1) {
    activeIdx = clampedTimeSec < plan.scenes[0].start ? 0 : plan.scenes.length - 1;
  }
  const activeDef = plan.scenes[activeIdx];
  const elapsedInScene = clampedTimeSec - activeDef.start;
  const transition = evaluateTransition(activeDef.transitionIn, elapsedInScene);

  const assetMap = new Map<string, CompiledAssetEntry>(plan.assets.map((a) => [a.id, a]));
  const activeScene = evaluateScene(activeDef, clampedTimeSec, plan.stageWidth, plan.stageHeight, assetMap, warnings);

  let outgoingScene: EvaluatedSceneFrame | null = null;
  if (transition.active && activeIdx > 0) {
    const prevDef = plan.scenes[activeIdx - 1];
    // Hold outgoing scene at its final frame during transition handoff
    outgoingScene = evaluateScene(prevDef, prevDef.end, plan.stageWidth, plan.stageHeight, assetMap, warnings);
  }

  const activeCaption =
    plan.captions.find((c) => clampedTimeSec >= c.start && clampedTimeSec <= c.end) ?? null;

  return {
    timeSec: safeTime,
    clampedTimeSec,
    duration: plan.duration,
    frameIndex,
    fps: plan.fps,
    activeScene,
    outgoingScene,
    transition: {
      kind: transition.kind,
      active: transition.active,
      progress: transition.progress,
      incomingAlpha: transition.incomingAlpha,
      incomingOffsetX: transition.incomingOffsetX,
      incomingOffsetY: transition.incomingOffsetY,
      incomingScale: transition.incomingScale,
      outgoingAlpha: transition.outgoingAlpha,
      outgoingOffsetX: transition.outgoingOffsetX,
      outgoingOffsetY: transition.outgoingOffsetY,
      outgoingScale: transition.outgoingScale,
      clipKind: transition.clipKind,
      clipAmount: transition.clipAmount,
      tintColor: transition.tintColor,
      tintAlpha: transition.tintAlpha,
    },
    activeCaption,
    warnings: Array.from(new Set(warnings)),
  };
}
