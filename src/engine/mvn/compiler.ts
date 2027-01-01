/**
 * Moven `.mvn` Compiler, Validator & Single-File Serializer (v2.1)
 *
 * Accepts either:
 * 1. Stage 1 `.mv` `MvProgram` via `compileMvToMvn(mvProgram, options?)`
 * 2. Legacy `MvnSourceProgram` via `compileMvn(program)` (synthesizes canonical `MotionRenderPlan`)
 *
 * Guarantees:
 * - Deterministic FNV-1a checksum over the full deterministic payload
 * - O(n) C² Natural Cubic Spline coefficient caching
 * - O(n log n) sorted bytecode instruction schedule
 * - Backward-compatible `MVN1` / legacy `MVN2` deserialization & migration
 */

import { buildNaturalCubicSpline, IntervalIndex } from '../math';
import {
  buildSceneLayersFromTemplate,
  buildTemplateCamera,
  compileMvToRenderPlan,
  type MotionRenderPlan,
  type MvPalette,
  type MvProgram,
  type MvTransitionKind,
} from '../mv';
import {
  compileMv2ToRenderPlan,
  evaluateRenderPlanV2Frame,
  type AssetCreditRecord,
  type AudioEnvelopeTable,
  type MvProgramV2,
  type ResolvedAssetManifest,
} from '../mv/v2';
import { auditMv2Plan, auditMvnProgram } from './auditor';
import { computeChecksum } from './hash';
import {
  MVN_MAGIC,
  MVN_VERSION,
  type CompiledMvnFile,
  type FpsPreset,
  type MvnBytecodeOp,
  type MvnCompileResult,
  type MvnDiagnostic,
  type MvnSceneAct,
  type MvnScriptRef,
  type MvnSourceProgram,
  type SerializedSpline,
  type TransitionType,
} from './schema';

export { computeChecksum };

const ALLOWED_LEGACY_TRANSITIONS = new Set<TransitionType>([
  'cut',
  'emerald_wipe',
  'iris_zoom_out',
  'camera_pull',
  'hard_obsidian',
  'sunrise_bloom',
  'iris_cream_clear',
  'cross_morph',
]);

function toLegacyTransition(kind: MvTransitionKind): TransitionType {
  if (ALLOWED_LEGACY_TRANSITIONS.has(kind as TransitionType)) return kind as TransitionType;
  switch (kind) {
    case 'wipe_left':
    case 'wipe_right':
    case 'wipe_up':
    case 'wipe_down':
      return 'emerald_wipe';
    case 'iris_open':
    case 'iris_close':
      return 'iris_zoom_out';
    case 'camera_handoff':
      return 'camera_pull';
    case 'fade':
    case 'crossfade':
    case 'morph_handoff':
    default:
      return 'cross_morph';
  }
}

function nearestFpsPreset(fps: number): FpsPreset {
  const presets: FpsPreset[] = [24, 30, 48, 60, 120];
  let best: FpsPreset = 30;
  let minDiff = Infinity;
  for (const p of presets) {
    const diff = Math.abs(p - fps);
    if (diff < minDiff) {
      minDiff = diff;
      best = p;
    }
  }
  return best;
}

/**
 * Synthesize a canonical `MotionRenderPlan` from a legacy `MvnSourceProgram`
 * so legacy bundles run through the exact same data-driven renderer.
 */
export function synthesizeRenderPlanFromLegacy(program: MvnSourceProgram): MotionRenderPlan {
  const pal: MvPalette = {
    bg: program.palette.cream || '#F7F5F0',
    surface: '#EFECE5',
    primary: program.palette.emerald || '#1A5C45',
    accent: program.palette.amber || '#C98A2E',
    ink: program.palette.ink || '#171917',
    muted: '#525852',
    highlight: program.palette.emeraldLight || '#8CF4A5',
    indigo: program.palette.indigo || '#1B243A',
    obsidian: program.palette.obsidian || '#0E1211',
  };
  const typography = {
    displayFont: '"Space Grotesk", "DM Sans", sans-serif',
    bodyFont: '"DM Sans", "Inter", sans-serif',
    monoFont: '"JetBrains Mono", monospace',
    titleWeight: 700,
    bodyWeight: 400,
  };

  const sortedActs = [...program.acts].sort((a, b) => a.start - b.start);
  const scenes = sortedActs.map((act, idx) => {
    const dur = Math.max(0.001, Number((act.end - act.start).toFixed(4)));
    const scenePal: MvPalette = {
      ...pal,
      bg: act.palette.bg || pal.bg,
      primary: act.palette.primary || pal.primary,
      accent: act.palette.accent || pal.accent,
      ink: act.palette.ink || pal.ink,
    };
    const isFirst = idx === 0;
    const isLast = idx === sortedActs.length - 1;
    const layers = buildSceneLayersFromTemplate({
      sceneId: act.id,
      role: act.role,
      duration: dur,
      eyebrow: act.role,
      headline: act.title || program.title,
      subtitle: act.subtitle || '',
      palette: scenePal,
      typography,
      isFirst,
      isLast,
    });
    return {
      id: act.id,
      label: act.title,
      role: act.role,
      start: act.start,
      end: act.end,
      duration: dur,
      preRollSec: act.preRollSec ?? 0,
      transitionIn: {
        kind: act.transitionIn,
        durationSec: act.transitionIn === 'cut' ? 0 : 0.55,
        easing: 'sleekInOut' as const,
      },
      backgroundColor: scenePal.bg,
      palette: scenePal,
      camera: buildTemplateCamera(act.role, dur),
      layers,
      cueIds: [],
      prevSceneId: idx > 0 ? sortedActs[idx - 1].id : null,
    };
  });

  const captions = program.voiceCues
    .filter((vc) => vc.text.trim().length > 0)
    .map((vc) => ({
      id: vc.id,
      sceneId: sortedActs.find((a) => vc.start >= a.start && vc.start <= a.end)?.id ?? sortedActs[0]?.id ?? 'scene-1',
      start: vc.start,
      end: vc.end,
      text: vc.text.trim(),
      emphasis: vc.emphasis === 'calm' ? ('quiet' as const) : vc.emphasis,
    }));

  const stageW = program.aspect === '9:16' ? 1080 : program.aspect === '1:1' ? 1080 : program.aspect === '4:5' ? 1080 : 1920;
  const stageH = program.aspect === '9:16' ? 1920 : program.aspect === '1:1' ? 1080 : program.aspect === '4:5' ? 1350 : 1080;

  return {
    planVersion: '1.0.0',
    engineId: 'moven-render-plan-v1',
    id: program.id,
    title: program.title,
    subtitle: program.subtitle,
    author: program.author,
    seed: program.seed,
    stageWidth: stageW,
    stageHeight: stageH,
    aspect: program.aspect,
    fps: program.defaultFps,
    duration: program.duration,
    style: {
      palette: pal,
      typography,
      motionStyle: 'editorial',
      safeArea: false,
      showChrome: true,
      grainAmount: 0.015,
    },
    scenes,
    captions,
    voiceCues: program.voiceCues.map((vc) => ({
      id: vc.id,
      sceneId: sortedActs.find((a) => vc.start >= a.start && vc.start <= a.end)?.id ?? sortedActs[0]?.id ?? 'scene-1',
      textRef: vc.text,
      start: vc.start,
      end: vc.end,
      emphasis: vc.emphasis === 'calm' ? 'quiet' : vc.emphasis,
    })),
    soundCues: program.soundCues.map((sc) => ({
      id: sc.id,
      type: sc.type,
      at: sc.time,
      gain: sc.gain ?? 0.42,
      pitch: sc.pitch,
    })),
    assets: program.assets.map((a) => ({
      id: a.id,
      kind:
        a.kind === 'audio' || a.kind === 'audio_ambience'
          ? 'audio_music'
          : a.kind === 'audio_voice'
            ? 'voice'
            : a.kind === 'vector' || a.kind === 'shader' || a.kind === 'svg' || a.kind === 'displacement'
              ? 'graphic'
              : a.kind,
      query: a.query,
      source: a.source === 'inline' ? 'local' : a.source,
      resolvedUri: a.uri,
      status: a.source === 'procedural' ? 'procedural' : a.uri ? 'resolved' : 'fallback_warning',
      fallback: {
        mode: 'procedural_frame',
        label: a.fallbackPreset || a.query || a.id,
      },
    })),
    exports: program.exportProfile ?? {
      format: 'mp4',
      quality: 'normal',
      resolution: program.defaultResolution,
      fps: program.defaultFps,
      includeAudio: true,
    },
    sourceHash: computeChecksum(JSON.stringify({ id: program.id, acts: sortedActs, voiceCues: program.voiceCues })),
    mvsRef: program.scriptRef,
  };
}

/**
 * Convert a `.mv` `MvProgram` into an `MvnSourceProgram` envelope while preserving
 * the exact original `motionProgram` for lossless compilation and round-tripping.
 */
export function mvProgramToMvnSource(
  mv: MvProgram,
  options?: { scriptRef?: MvnScriptRef }
): MvnSourceProgram {
  const scenes = [...mv.timeline.scenes].sort((a, b) => a.start - b.start);
  const totalDuration = Number(Math.max(0.1, scenes.reduce((max, s) => Math.max(max, s.end), 0)).toFixed(4));
  const pal = mv.style.palette;

  const acts: MvnSceneAct[] = scenes.map((s) => {
    const headlineLayer = s.layers.find((l) => l.kind === 'text' && l.textStyle?.role === 'headline');
    const subLayer = s.layers.find((l) => l.kind === 'text' && l.textStyle?.role === 'subtitle');
    return {
      id: s.id,
      title: headlineLayer?.text || s.label,
      role: s.role,
      start: s.start,
      end: s.end,
      preRollSec: s.preRollSec,
      transitionIn: toLegacyTransition(s.transitionIn.kind),
      subtitle: subLayer?.text || '',
      palette: {
        bg: s.paletteOverride?.bg ?? s.backgroundColor ?? pal.bg,
        primary: s.paletteOverride?.primary ?? pal.primary,
        accent: s.paletteOverride?.accent ?? pal.accent,
        ink: s.paletteOverride?.ink ?? (s.role === 'turn' || s.role === 'climax' ? '#F6F4EF' : pal.ink),
      },
    };
  });

  const scriptRef: MvnScriptRef | undefined =
    options?.scriptRef ??
    (mv.meta.mvsRef
      ? {
          id: mv.meta.mvsRef.id,
          version: mv.meta.mvsRef.version,
          title: mv.meta.mvsRef.title,
        }
      : undefined);

  return {
    id: mv.meta.id,
    title: mv.meta.title,
    subtitle: mv.meta.subtitle,
    type: 'storytelling',
    rendererPreset: 'generic_scene_graph',
    engineId: 'moven-render-plan-v1',
    duration: totalDuration,
    bpm: mv.audio.music?.bpm ?? 96,
    aspect: mv.meta.aspect,
    defaultResolution: mv.meta.resolution,
    defaultFps: nearestFpsPreset(mv.meta.fps),
    seed: mv.meta.seed,
    author: mv.meta.author ?? '',
    voiceFlavor: 'storyteller_warm',
    languagePreset: 'declarative-json',
    stage: mv.meta.stage,
    chapters: acts.map((a) => ({ id: a.id, title: a.title, t: a.start })),
    acts,
    voiceCues: mv.audio.voiceCues.map((vc) => ({
      id: vc.id,
      start: vc.start,
      end: vc.end,
      text: vc.textRef,
      emphasis: vc.emphasis === 'quiet' || vc.emphasis === 'steady' ? 'calm' : vc.emphasis,
    })),
    soundCues: mv.audio.soundCues.map((sc) => ({
      id: sc.id,
      time: sc.at,
      type: sc.type,
      gain: sc.gain,
      pitch: sc.pitch,
    })),
    assets: mv.assets.map((slot) => ({
      id: slot.id,
      kind:
        slot.kind === 'audio_music' || slot.kind === 'audio_sfx' || slot.kind === 'voice'
          ? 'audio'
          : slot.kind === 'overlay' || slot.kind === 'graphic'
            ? 'vector'
            : slot.kind,
      query: slot.query,
      source: slot.source === 'procedural' ? 'procedural' : slot.source === 'local' ? 'inline' : 'moven-assets',
      uri: slot.resolvedUri,
      fallbackPreset: slot.fallback.label,
    })),
    scriptRef,
    motionProgram: mv,
    exportProfile: mv.exports,
    sourceCode: `// MV1 compiled into MVN2 (${mv.meta.id})\n`,
    palette: {
      cream: pal.bg,
      ink: pal.ink,
      emerald: pal.primary,
      emeraldLight: pal.highlight,
      amber: pal.accent,
      cyan: '#26D0FE',
      indigo: pal.indigo,
      violet: '#6F3BE8',
      obsidian: pal.obsidian,
      sunriseTop: pal.indigo,
      sunriseMid: pal.accent,
      sunriseGold: '#FFD166',
    },
  };
}

export function validateSourceProgram(program: MvnSourceProgram): MvnDiagnostic[] {
  const diags: MvnDiagnostic[] = [];

  if (!program.id || !program.title) {
    diags.push({ level: 'error', code: 'MVN_E001', message: 'Program id and title are required.' });
  }
  if (!Number.isFinite(program.duration) || program.duration <= 0) {
    diags.push({ level: 'error', code: 'MVN_E002', message: 'Duration must be a positive finite number.' });
  }
  if (!Array.isArray(program.acts) || program.acts.length === 0) {
    diags.push({ level: 'error', code: 'MVN_E003', message: 'Program must contain at least one scene act.' });
    return diags;
  }

  for (const act of program.acts) {
    if (act.end <= act.start) {
      diags.push({
        level: 'error',
        code: 'MVN_E004',
        message: `Act "${act.id}" has invalid interval [${act.start}, ${act.end}].`,
      });
    }
    if (act.start < 0 || act.end > program.duration + 0.01) {
      diags.push({
        level: 'warning',
        code: 'MVN_W002',
        message: `Act "${act.id}" extends beyond program duration ${program.duration}s.`,
      });
    }
  }

  return diags;
}

/**
 * Compile a Stage 1 `.mv` program directly into a deterministic `.mvn` bundle.
 */
export function compileMvToMvn(
  mv: MvProgram,
  options?: { scriptRef?: MvnScriptRef }
): MvnCompileResult {
  const planRes = compileMvToRenderPlan(mv);
  if (!planRes.ok || !planRes.plan) {
    return {
      ok: false,
      bundle: null,
      diagnostics: planRes.diagnostics.map((d) => ({
        level: d.level,
        code: d.code,
        message: `[${d.path}] ${d.message}`,
      })),
    };
  }
  const sourceProgram = mvProgramToMvnSource(mv, options);
  const compiled = compileMvn(sourceProgram, { renderPlanOverride: planRes.plan });
  return {
    ok: compiled.ok,
    bundle: compiled.bundle,
    diagnostics: [
      ...planRes.diagnostics
        .filter((d) => d.level === 'warning')
        .map((d) => ({ level: d.level, code: d.code, message: `[${d.path}] ${d.message}` })),
      ...compiled.diagnostics,
    ],
  };
}

/**
 * Compile a Stage 1 v2 / Stage 2 continuous `.mv` (`MV2`) program into a self-contained `MVN2.3` bundle.
 */
export function compileMv2ToMvn(
  mv2: MvProgramV2,
  options?: {
    scriptRef?: MvnScriptRef;
    skipAudioRender?: boolean;
    audioSampleRate?: number;
    resolvedAssets?: ResolvedAssetManifest;
    credits?: AssetCreditRecord[];
    audioEnvelopesOverride?: AudioEnvelopeTable;
    measuredLufs?: number;
    truePeakDbTp?: number;
  }
): {
  ok: boolean;
  bundle: CompiledMvnFile | null;
  audioArtifact: import('../audio/offlineRender').RenderedAudioArtifact | null;
  diagnostics: MvnDiagnostic[];
} {
  const planRes = compileMv2ToRenderPlan(mv2, {
    skipAudioRender: options?.skipAudioRender,
    audioSampleRate: options?.audioSampleRate ?? 24000,
    resolvedAssets: options?.resolvedAssets,
    credits: options?.credits,
    audioEnvelopesOverride: options?.audioEnvelopesOverride,
  });

  if (!planRes.ok || !planRes.plan) {
    return {
      ok: false,
      bundle: null,
      audioArtifact: null,
      diagnostics: planRes.diagnostics.map((d) => ({
        level: d.level,
        code: d.code,
        message: `[${d.path}] ${d.message}`,
      })),
    };
  }

  const plan = planRes.plan;
  const { report: audit, metrics: motionAuditMetrics, mediaMetrics: mediaAuditMetrics } = auditMv2Plan(
    plan,
    evaluateRenderPlanV2Frame,
    {
      measuredLufs: options?.measuredLufs,
      truePeakDbTp: options?.truePeakDbTp,
    }
  );
  const pal = mv2.color.palette;

  const acts: MvnSceneAct[] = plan.beats.map((b) => ({
    id: b.id,
    title: b.label,
    role: b.role,
    start: b.start,
    end: b.end,
    preRollSec: b.start <= 0 ? 0.45 : 0,
    transitionIn: b.transitionStyle === 'luminance_bloom' ? 'sunrise_bloom' : b.transitionStyle === 'iris_portal' ? 'iris_zoom_out' : 'cross_morph',
    palette: {
      bg: pal.bg ?? '#0E1322',
      primary: pal.primary ?? '#FF6B4A',
      accent: pal.accent ?? '#63D2FF',
      ink: pal.ink ?? '#F8FAFC',
    },
  }));

  const mapAssetKind = (
    k: MvProgramV2['assets'][number]['kind']
  ): CompiledMvnFile['assetManifest'] extends Array<infer T> | undefined
    ? T extends { kind: infer K }
      ? K
      : never
    : never => {
    switch (k) {
      case 'audio_ambience':
      case 'audio_music':
        return 'audio_music';
      case 'audio_sfx':
        return 'audio_sfx';
      case 'audio_voice':
        return 'voice';
      case 'svg':
      case 'displacement':
      case 'font':
        return 'graphic';
      case 'lut':
        return 'lut';
      case 'overlay':
        return 'overlay';
      case 'video':
        return 'video';
      case 'image':
      default:
        return 'image';
    }
  };

  const manifestBySlot = new Map(
    (options?.resolvedAssets?.entries ?? []).map((e) => [e.slotId, e] as const)
  );

  const sourceProgram: MvnSourceProgram = {
    id: plan.id,
    title: plan.title,
    subtitle: plan.subtitle,
    type: plan.motionStyle === 'atmospheric_story' ? 'storytelling' : 'product_launch',
    rendererPreset: 'generic_scene_graph',
    engineId: 'moven-render-plan-v2',
    duration: plan.duration,
    bpm: plan.bpm,
    aspect: plan.aspect,
    defaultResolution: mv2.meta.resolution,
    defaultFps: nearestFpsPreset(plan.fps),
    seed: plan.seed,
    author: plan.author,
    voiceFlavor: 'storyteller_warm',
    languagePreset: 'declarative-json',
    stage: mv2.meta.stage,
    chapters: acts.map((a) => ({ id: a.id, title: a.title, t: a.start })),
    score: mv2.audio.score,
    acts,
    voiceCues: [],
    soundCues: mv2.audio.foleyHits.map((f) => ({
      id: f.id,
      time: f.atSec,
      type: f.fx === 'tick' ? 'tick_scroll' : f.fx === 'whoosh' ? 'wipe_whoosh' : f.fx === 'chime' ? 'chime_bloom' : 'bubble_pop',
      gain: f.vel ? f.vel / 127 : 0.7,
      pitch: f.pitch,
    })),
    assets: plan.assets.map((a) => {
      const pinned = manifestBySlot.get(a.id);
      return {
        id: a.id,
        kind: a.kind,
        query: a.query,
        source:
          pinned?.source === 'procedural' || a.source === 'procedural'
            ? 'procedural'
            : pinned?.source === 'inline' || a.source === 'inline'
              ? 'inline'
              : 'moven-assets',
        uri: pinned?.localUri ?? a.resolvedRef,
        fallbackPreset: a.fallbackLabel,
      };
    }),
    scriptRef: options?.scriptRef,
    motionProgramV2: mv2,
    exportProfile: {
      format: mv2.exports.format,
      quality: mv2.exports.quality,
      resolution: mv2.exports.resolution,
      fps: mv2.exports.fps,
      includeAudio: mv2.exports.includeAudio,
    },
    sourceCode: `// MV2 Continuous Cinema compiled into MVN${MVN_VERSION} (${plan.id})\n`,
    palette: {
      cream: pal.bg ?? '#F7F5F0',
      ink: pal.ink ?? '#171917',
      emerald: pal.primary ?? '#1A5C45',
      emeraldLight: pal.highlight ?? '#8CF4A5',
      amber: pal.accent ?? '#F59E0B',
      cyan: pal.cyan ?? '#38BDF8',
      indigo: pal.indigo ?? '#1E2942',
      violet: pal.violet ?? '#8B5CF6',
      obsidian: pal.obsidian ?? '#090C14',
      sunriseTop: pal.sunriseTop ?? '#1B2542',
      sunriseMid: pal.sunriseMid ?? '#F97316',
      sunriseGold: pal.sunriseGold ?? '#FDE68A',
    },
  };

  const ops: MvnBytecodeOp[] = [];
  for (const act of acts) {
    ops.push({ op: 'SCENE_ENTER', t: act.start, targetId: act.id, payload: act.role });
    ops.push({ op: 'SCENE_EXIT', t: act.end, targetId: act.id });
  }
  for (const ml of plan.matchLinks) {
    ops.push({ op: 'TRANSITION', t: ml.atSec, targetId: ml.id, payload: ml.mode });
  }
  for (const hit of mv2.audio.foleyHits) {
    ops.push({ op: 'AUDIO_CUE', t: hit.atSec, targetId: hit.id, payload: hit.fx });
  }
  for (const stem of mv2.audio.stems ?? []) {
    ops.push({ op: 'AUDIO_CUE', t: stem.startSec, targetId: stem.id, payload: stem.role });
  }
  for (const slot of plan.assets) {
    const pinned = manifestBySlot.get(slot.id);
    ops.push({
      op: 'ASSET_BIND',
      t: 0,
      targetId: slot.id,
      payload: pinned ? `${pinned.source}:${pinned.sha256.slice(0, 12)}` : slot.source,
    });
  }
  ops.sort((a, b) => a.t - b.t || a.op.localeCompare(b.op) || a.targetId.localeCompare(b.targetId));

  const sortedAssetHashes = [...(options?.resolvedAssets?.entries ?? [])]
    .sort((a, b) => a.slotId.localeCompare(b.slotId))
    .map((e) => [e.slotId, e.sha256, e.source]);
  const sortedStemSpecs = [...(mv2.audio.stems ?? [])]
    .sort((a, b) => a.startSec - b.startSec || a.id.localeCompare(b.id))
    .map((s) => [s.id, s.assetSlot, s.role, s.startSec, s.endSec ?? null, s.gainDb, s.pan, s.trimInSec ?? 0, s.trimOutSec ?? null]);

  const hashPayload = JSON.stringify({
    id: plan.id,
    version: plan.version,
    actors: plan.actors.map((a) => [a.id, a.enterSec, a.exitSec, a.zDepth, a.x, a.y]),
    beats: plan.beats,
    matchLinks: plan.matchLinks,
    emitters: plan.bakedEmitters.length,
    audioEvents: plan.audioEventCount,
    assetHashes: sortedAssetHashes,
    audioStems: sortedStemSpecs,
    loudnessTargetLufs: plan.loudnessTargetLufs ?? null,
    lutAssetSlot: plan.post.lutAssetSlot ?? null,
  });
  const checksum = computeChecksum(hashPayload);

  const bundle: CompiledMvnFile = {
    magic: MVN_MAGIC,
    version: MVN_VERSION,
    checksum,
    compiledAt: new Date().toISOString(),
    engineId: 'moven-render-plan-v2',
    program: sourceProgram,
    renderPlanV2: plan,
    audioEnvelopes: plan.audioEnvelopes,
    motionAuditMetrics,
    mediaAuditMetrics,
    resolvedAssets: options?.resolvedAssets,
    credits: options?.credits,
    assetManifest: plan.assets.map((a) => {
      const pinned = manifestBySlot.get(a.id);
      return {
        id: a.id,
        kind: mapAssetKind(a.kind),
        query: a.query,
        source:
          pinned?.source === 'procedural' || a.source === 'procedural'
            ? 'procedural'
            : pinned?.source === 'inline' || a.source === 'inline' || pinned?.source === 'locker'
              ? 'local'
              : 'moven-assets',
        resolvedUri: pinned?.localUri ?? a.resolvedRef,
        status:
          pinned?.source === 'procedural' || a.source === 'procedural'
            ? 'procedural'
            : pinned?.source === 'locker' || pinned?.source === 'inline' || a.resolvedRef
              ? 'resolved'
              : 'fallback_warning',
        fallback: { mode: 'procedural_frame', label: a.fallbackLabel ?? a.id },
      };
    }),
    captionTrack: [],
    exportProfile: sourceProgram.exportProfile,
    scriptRef: options?.scriptRef,
    ops,
    splines: [],
    audit,
    metrics: {
      actCount: acts.length,
      voiceCueCount: 0,
      soundCueCount: plan.audioEventCount,
      assetCount: plan.assets.length,
      bytecodeOpCount: ops.length,
      splineTableCount: plan.actors.reduce((sum, a) => sum + (a.motion?.length ?? 0), 0),
      layerCount: plan.actors.length,
      captionCount: 0,
      compiledBytes: JSON.stringify(plan).length,
      complexityClass: 'O(n log n) compile / O(log n + m) frame',
    },
  };

  return {
    ok: true,
    bundle,
    audioArtifact: planRes.audioArtifact,
    diagnostics: [
      ...planRes.diagnostics.map((d) => ({
        level: d.level,
        code: d.code,
        message: `[${d.path}] ${d.message}`,
      })),
      {
        level: 'info',
        code: 'MVN2_V2_OK',
        message: `Compiled MV2 continuous world (MVN${MVN_VERSION}): ${plan.actors.length} actors, ${plan.matchLinks.length} match links, ${plan.bakedEmitters.length} baked emitters, ${plan.assets.length} asset slots, ${plan.audioEventCount} audio events · Audit ${audit.score}/100 (${audit.checks.length} gates, ${checksum.slice(0, 8)}).`,
      },
    ],
  };
}

/**
 * Compile an `MvnSourceProgram` (or legacy program) into a single self-contained `.mvn` bundle.
 */
export function compileMvn(
  program: MvnSourceProgram,
  options?: { renderPlanOverride?: MotionRenderPlan }
): MvnCompileResult {
  const diagnostics = validateSourceProgram(program);
  if (diagnostics.some((d) => d.level === 'error')) {
    return { ok: false, bundle: null, diagnostics };
  }

  // Produce authoritative MotionRenderPlan
  let renderPlan: MotionRenderPlan | undefined = options?.renderPlanOverride;
  if (!renderPlan) {
    if (program.motionProgram) {
      const planRes = compileMvToRenderPlan(program.motionProgram);
      if (planRes.ok && planRes.plan) {
        renderPlan = planRes.plan;
      } else {
        for (const d of planRes.diagnostics.filter((x) => x.level === 'error')) {
          diagnostics.push({ level: 'error', code: d.code, message: `[${d.path}] ${d.message}` });
        }
        return { ok: false, bundle: null, diagnostics };
      }
    } else {
      renderPlan = synthesizeRenderPlanFromLegacy(program);
    }
  }

  const ops: MvnBytecodeOp[] = [];
  const splines: SerializedSpline[] = [];

  const sortedActs = [...program.acts].sort((a, b) => a.start - b.start);
  for (const act of sortedActs) {
    ops.push({ op: 'SCENE_ENTER', t: act.start, targetId: act.id, payload: act.role });
    ops.push({ op: 'TRANSITION', t: act.start, targetId: act.id, payload: act.transitionIn });
    ops.push({ op: 'SCENE_EXIT', t: act.end, targetId: act.id });

    if (act.tracks) {
      for (const [trackName, knots] of Object.entries(act.tracks)) {
        if (knots.length >= 2) {
          const sortedKnots = [...knots].sort((a, b) => a.t - b.t);
          const xs = sortedKnots.map((k) => k.t);
          const ys = sortedKnots.map((k) => k.v);
          try {
            const sp = buildNaturalCubicSpline(xs, ys);
            const key = `${act.id}.${trackName}`;
            splines.push({
              key,
              xs: Array.from(sp.xs),
              ys: Array.from(sp.ys),
              b: Array.from(sp.b),
              c: Array.from(sp.c),
              d: Array.from(sp.d),
            });
            ops.push({ op: 'SPLINE_EVAL', t: act.start, targetId: key, payload: sortedKnots.length });
          } catch (err) {
            diagnostics.push({
              level: 'error',
              code: 'MVN_E005',
              message: `Spline compile failed for ${act.id}.${trackName}: ${(err as Error).message}`,
            });
          }
        }
      }
    }
  }

  for (const vc of program.voiceCues) {
    ops.push({ op: 'VOICE_CUE', t: vc.start, targetId: vc.id, payload: vc.text });
  }
  for (const sc of program.soundCues) {
    ops.push({ op: 'AUDIO_CUE', t: sc.time, targetId: sc.id, payload: sc.type });
  }
  for (const asset of renderPlan.assets) {
    ops.push({ op: 'ASSET_BIND', t: 0, targetId: asset.id, payload: asset.status });
  }

  // O(n log n) deterministic bytecode timeline ordering
  ops.sort((a, b) => a.t - b.t || a.op.localeCompare(b.op) || a.targetId.localeCompare(b.targetId));

  if (diagnostics.some((d) => d.level === 'error')) {
    return { ok: false, bundle: null, diagnostics };
  }

  const audit = auditMvnProgram(program, renderPlan);
  const layerCount = renderPlan.scenes.reduce((sum, s) => sum + s.layers.length, 0);
  const payloadForHash = JSON.stringify({ program, renderPlan, ops, splines });
  const checksum = computeChecksum(payloadForHash);

  const bundle: CompiledMvnFile = {
    magic: MVN_MAGIC,
    version: MVN_VERSION,
    checksum,
    compiledAt: new Date().toISOString(),
    engineId: 'moven-render-plan-v1',
    program: {
      ...program,
      engineId: 'moven-render-plan-v1',
    },
    renderPlan,
    assetManifest: renderPlan.assets,
    captionTrack: renderPlan.captions,
    exportProfile: renderPlan.exports,
    scriptRef: program.scriptRef,
    ops,
    splines,
    audit,
    metrics: {
      actCount: program.acts.length,
      voiceCueCount: program.voiceCues.length,
      soundCueCount: program.soundCues.length + (program.score?.events.length ?? 0),
      assetCount: renderPlan.assets.length,
      bytecodeOpCount: ops.length,
      splineTableCount: splines.length,
      layerCount,
      captionCount: renderPlan.captions.length,
      compiledBytes: payloadForHash.length,
      complexityClass: 'O(n log n) compile / O(log n + m) frame',
    },
  };

  diagnostics.push({
    level: 'info',
    code: 'MVN_OK',
    message: `Compiled ${program.acts.length} scenes, ${layerCount} layers, ${ops.length} ops · Audit ${audit.score}/100 (${checksum.slice(0, 8)}).`,
  });

  return { ok: true, bundle, diagnostics };
}

/**
 * Serialize a compiled `.mvn` bundle to a single-file portable envelope.
 */
export function serializeMvn(bundle: CompiledMvnFile): string {
  const header = `// ${MVN_MAGIC} | MOVEN MOTION BUNDLE v${bundle.version} | CHECKSUM ${bundle.checksum}\n`;
  return header + JSON.stringify(bundle, null, 2);
}

/**
 * Parse, migrate (MVN1 / legacy MVN2), and integrity-verify a `.mvn` single file.
 */
export function deserializeMvn(raw: string): MvnCompileResult {
  const diagnostics: MvnDiagnostic[] = [];
  const jsonText = raw.replace(/^\/\/[^\n]*\n/, '').trim();
  let parsed: CompiledMvnFile;
  try {
    parsed = JSON.parse(jsonText) as CompiledMvnFile;
  } catch (err) {
    return {
      ok: false,
      bundle: null,
      diagnostics: [{ level: 'error', code: 'MVN_E010', message: `Malformed .mvn JSON: ${(err as Error).message}` }],
    };
  }
  if (parsed.magic !== MVN_MAGIC && (parsed.magic as string) !== 'MVN1') {
    return {
      ok: false,
      bundle: null,
      diagnostics: [{ level: 'error', code: 'MVN_E011', message: `Invalid magic header: expected ${MVN_MAGIC} (or MVN1).` }],
    };
  }
  if ((parsed.magic as string) === 'MVN1') {
    diagnostics.push({
      level: 'info',
      code: 'MVN_MIGRATE_V1',
      message: 'Migrated legacy MVN1 bundle to MVN2 with synthesized MotionRenderPlan.',
    });
  }

  // Re-validate and re-compile to guarantee runtime spline, renderPlan & checksum safety
  const recompiled = parsed.program.motionProgramV2
    ? compileMv2ToMvn(parsed.program.motionProgramV2, {
        scriptRef: parsed.scriptRef,
        resolvedAssets: parsed.resolvedAssets,
        credits: parsed.credits,
        audioEnvelopesOverride: parsed.resolvedAssets ? parsed.audioEnvelopes : undefined,
        measuredLufs: parsed.mediaAuditMetrics?.audioLufs,
        truePeakDbTp: parsed.mediaAuditMetrics?.audioTruePeakDbTp,
      })
    : compileMvn(parsed.program);
  if (recompiled.ok && recompiled.bundle && parsed.checksum && recompiled.bundle.checksum !== parsed.checksum) {
    diagnostics.push({
      level: 'warning',
      code: 'MVN_W010',
      message: `Checksum refreshed (${parsed.checksum.slice(0, 8)} -> ${recompiled.bundle.checksum.slice(0, 8)}).`,
    });
  }
  return {
    ok: recompiled.ok,
    bundle: recompiled.bundle,
    diagnostics: [...diagnostics, ...recompiled.diagnostics],
  };
}

/**
 * Build an O(log n + m) runtime act index from a compiled bundle.
 */
export function createActIndex(bundle: CompiledMvnFile): IntervalIndex<MvnSceneAct> {
  return new IntervalIndex<MvnSceneAct>(bundle.program.acts);
}
