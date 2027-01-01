/**
 * MV2 Continuous World Compiler & Deterministic Frame Evaluator
 *
 * `compileMv2ToRenderPlan(program)`:
 *   1. Validates MV2 program & determinism scan
 *   2. Pre-bakes all fixed-dt particle emitters (`1/120 s` -> 30 Hz lookup tables)
 *   3. Synthesizes/extracts audio envelopes from `program.audio` (fast 12 kHz analysis
 *      rate during compile unless `audioSampleRate` override is given — export renders 48 kHz!)
 *   4. Emits a pure JSON-serializable `MotionRenderPlanV2`
 *
 * `evaluateRenderPlanV2Frame(plan, timeSec)`:
 *   Pure deterministic `f(plan, t)` with zero mutable caches or side effects.
 */

import { sampleAudioEnvelope } from '../../audio/envelope';
import { renderMv2Audio, type RenderedAudioArtifact } from '../../audio/offlineRender';
import { clamp, clamp01 } from '../../math/curves';
import { computeChecksum } from '../../mvn/hash';
import { bakeParticleEmitter } from '../physics/particles';
import { evaluateCamera25D, projectWorldPoint } from '../primitives/camera25d';
import { computeSquashStretch } from '../primitives/physics';
import { evalKeyframes, evalKeyframesVelocity, resolveEase } from '../primitives/splines';
import { parseMv2 } from './parser';
import {
  type AssetCreditRecord,
  type AudioEnvelopeTable,
  type EvaluatedActorState,
  type EvaluatedFrameV2,
  type EvaluatedMatchLinkState,
  type MotionRenderPlanV2,
  type MvProgramV2,
  type MvV2Actor,
  type MvV2Track,
  type ResolvedAssetManifest,
} from './schema';

export function stageSizeForAspect(aspect: MvProgramV2['meta']['aspect']): { w: number; h: number } {
  switch (aspect) {
    case '9:16':
      return { w: 1080, h: 1920 };
    case '1:1':
      return { w: 1080, h: 1080 };
    case '4:5':
      return { w: 1080, h: 1350 };
    case '16:9':
    default:
      return { w: 1920, h: 1080 };
  }
}

export interface CompileMv2Options {
  /** Skip offline audio rendering during ultra-fast checks (defaults to false). */
  skipAudioRender?: boolean;
  /** Sample rate for envelope extraction (defaults to 24000; export uses 48000). */
  audioSampleRate?: number;
  /** Stage 2 resolved local asset manifest (pinned locker / procedural / inline). */
  resolvedAssets?: ResolvedAssetManifest;
  /** Stage 2 license/attribution credit ledger. */
  credits?: AssetCreditRecord[];
  /** Stage 2 mixed multi-track audio envelopes (overrides procedural-only envelopes). */
  audioEnvelopesOverride?: AudioEnvelopeTable;
}

export interface CompileMv2Result {
  ok: boolean;
  plan: MotionRenderPlanV2 | null;
  audioArtifact: RenderedAudioArtifact | null;
  diagnostics: MotionRenderPlanV2['diagnostics'];
}

export function compileMv2ToRenderPlan(
  program: MvProgramV2,
  opts?: CompileMv2Options
): CompileMv2Result {
  const parsed = parseMv2(program);
  if (!parsed.ok || !parsed.program) {
    return { ok: false, plan: null, audioArtifact: null, diagnostics: parsed.diagnostics };
  }

  const p = parsed.program;
  const { w: stageWidth, h: stageHeight } = stageSizeForAspect(p.meta.aspect);
  const beats = [...p.beats].sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
  const duration = Number(Math.max(0.5, beats.reduce((mx, b) => Math.max(mx, b.end), 0)).toFixed(4));
  const actors = [...p.actors].sort(
    (a, b) => a.zDepth - b.zDepth || a.enterSec - b.enterSec || a.id.localeCompare(b.id)
  );
  const matchLinks = [...p.matchLinks].sort((a, b) => a.atSec - b.atSec || a.id.localeCompare(b.id));
  const bakedEmitters = p.emitters.map((em) => bakeParticleEmitter(em, 30));

  let audioArtifact: RenderedAudioArtifact | null = null;
  let audioEnvelopes: AudioEnvelopeTable = {
    sampleRateHz: 60,
    durationSec: duration,
    rms: [],
    low: [],
    mid: [],
    high: [],
    beatTimes: [],
    peakRms: 0,
  };

  const audioStems = p.audio.stems ?? [];
  const audioEventCount =
    (p.audio.score?.events.length ?? 0) + (p.audio.foleyHits?.length ?? 0) + audioStems.length;

  if (opts?.audioEnvelopesOverride) {
    audioEnvelopes = opts.audioEnvelopesOverride;
  } else if (!opts?.skipAudioRender && (p.audio.score?.events.length ?? 0) + (p.audio.foleyHits?.length ?? 0) > 0) {
    audioArtifact = renderMv2Audio(p.audio, duration, {
      sampleRate: opts?.audioSampleRate ?? 24000,
      envelopeRateHz: 60,
    });
    audioEnvelopes = audioArtifact.envelopes;
  } else {
    const beatDur = 60 / Math.max(40, p.audio.bpm || 108);
    const beatTimes: number[] = [];
    for (let bt = p.audio.t0 || 0; bt < duration; bt += beatDur) {
      if (bt >= 0) beatTimes.push(Math.round(bt * 1000) / 1000);
    }
    audioEnvelopes.beatTimes = beatTimes;
  }

  const hasAudioStem = Boolean(
    opts?.audioEnvelopesOverride ||
      (audioArtifact && audioArtifact.peakLinear > 0.005) ||
      audioStems.length > 0
  );

  const plan: MotionRenderPlanV2 = {
    mv: p.mv,
    version: p.version,
    id: p.meta.id,
    title: p.meta.title,
    subtitle: p.meta.subtitle,
    author: p.meta.author ?? '',
    seed: p.meta.seed,
    aspect: p.meta.aspect,
    fps: p.meta.fps,
    stageWidth,
    stageHeight,
    duration,
    motionStyle: p.meta.motionStyle,
    color: p.color,
    post: p.post,
    camera: p.camera,
    beats,
    actors,
    matchLinks,
    bakedEmitters,
    assets: p.assets,
    resolvedAssets: opts?.resolvedAssets,
    credits: opts?.credits,
    audioEnvelopes,
    audioEventCount,
    audioStems: audioStems.length > 0 ? audioStems : undefined,
    loudnessTargetLufs: p.audio.loudnessTargetLufs,
    hasAudioStem,
    bpm: p.audio.bpm,
    diagnostics: parsed.diagnostics,
  };

  return { ok: true, plan, audioArtifact, diagnostics: parsed.diagnostics };
}

function getTrack(actor: MvV2Actor, prop: MvV2Track['property']): MvV2Track | undefined {
  return actor.motion?.find((t) => t.property === prop);
}

function evalProp(actor: MvV2Actor, prop: MvV2Track['property'], t: number, fallback: number): number {
  const tr = getTrack(actor, prop);
  if (!tr) return fallback;
  return evalKeyframes(tr.keyframes, t, fallback, tr.spline ?? 'keyframed');
}

function evalPropVel(actor: MvV2Actor, prop: MvV2Track['property'], t: number): number {
  const tr = getTrack(actor, prop);
  if (!tr) return 0;
  return evalKeyframesVelocity(tr.keyframes, t, tr.spline ?? 'keyframed');
}

/**
 * Pure deterministic frame evaluation `frame(plan, timeSec)`.
 */
export function evaluateRenderPlanV2Frame(
  plan: MotionRenderPlanV2,
  timeSec: number
): EvaluatedFrameV2 {
  const clampedTimeSec = clamp(timeSec, 0, plan.duration);
  const frameIndex = Math.round(clampedTimeSec * plan.fps);
  const camera = evaluateCamera25D(plan.camera, clampedTimeSec, plan.seed);
  const audioSample = sampleAudioEnvelope(plan.audioEnvelopes, clampedTimeSec);

  const activeBeat =
    plan.beats.find((b) => clampedTimeSec >= b.start && clampedTimeSec < b.end) ??
    plan.beats[plan.beats.length - 1] ??
    null;

  const actorById = new Map<string, MvV2Actor>();
  for (const a of plan.actors) actorById.set(a.id, a);

  const cache = new Map<string, EvaluatedActorState>();

  const evalActor = (actor: MvV2Actor, depth = 0): EvaluatedActorState => {
    const existing = cache.get(actor.id);
    if (existing) return existing;

    const active = clampedTimeSec >= actor.enterSec && clampedTimeSec <= actor.exitSec;
    const localTime = clampedTimeSec - actor.enterSec;

    const lx = evalProp(actor, 'x', clampedTimeSec, actor.x);
    const ly = evalProp(actor, 'y', clampedTimeSec, actor.y);
    const lz = evalProp(actor, 'z', clampedTimeSec, actor.zDepth);
    const w = Math.max(1, evalProp(actor, 'w', clampedTimeSec, actor.w));
    const h = Math.max(1, evalProp(actor, 'h', clampedTimeSec, actor.h));
    const baseScale = evalProp(actor, 'scale', clampedTimeSec, actor.scale ?? 1);
    let sx = evalProp(actor, 'scaleX', clampedTimeSec, baseScale);
    let sy = evalProp(actor, 'scaleY', clampedTimeSec, baseScale);
    let rot = evalProp(actor, 'rotationDeg', clampedTimeSec, actor.rotationDeg ?? 0);
    let op = clamp01(evalProp(actor, 'opacity', clampedTimeSec, actor.opacity ?? 1));
    const blurPx = Math.max(0, evalProp(actor, 'blur', clampedTimeSec, 0));

    let vx = evalPropVel(actor, 'x', clampedTimeSec);
    let vy = evalPropVel(actor, 'y', clampedTimeSec);

    // Optional automatic volume-preserving squash & stretch
    if (actor.secondary?.squashStretch && actor.secondary.squashStretch > 0) {
      const ss = computeSquashStretch(vx, vy, actor.secondary.squashStretch);
      sx *= ss.sx;
      sy *= ss.sy;
    }

    let worldX = lx;
    let worldY = ly;
    let worldZ = lz;

    if (actor.parentId && depth < 12) {
      const parentDef = actorById.get(actor.parentId);
      if (parentDef) {
        const ps = evalActor(parentDef, depth + 1);
        const rad = (ps.rotationDeg * Math.PI) / 180;
        const c = Math.cos(rad);
        const s = Math.sin(rad);
        const px = lx * ps.scaleX;
        const py = ly * ps.scaleY;
        worldX = ps.worldX + px * c - py * s;
        worldY = ps.worldY + px * s + py * c;
        worldZ = ps.worldZ + lz;
        sx *= ps.scaleX;
        sy *= ps.scaleY;
        rot += ps.rotationDeg;
        op *= ps.opacity;
        vx += ps.velocityX;
        vy += ps.velocityY;
      }
    }

    const projected = projectWorldPoint(
      worldX,
      worldY,
      worldZ,
      camera,
      plan.stageWidth,
      plan.stageHeight
    );

    const state: EvaluatedActorState = {
      actor,
      active,
      localTime,
      worldX,
      worldY,
      worldZ,
      w,
      h,
      scaleX: sx,
      scaleY: sy,
      rotationDeg: rot,
      opacity: op,
      blurPx,
      trimStart: evalProp(actor, 'trimStart', clampedTimeSec, 0),
      trimEnd: evalProp(actor, 'trimEnd', clampedTimeSec, 1),
      trimOffset: evalProp(actor, 'trimOffset', clampedTimeSec, 0),
      morphProgress: clamp01(evalProp(actor, 'morphProgress', clampedTimeSec, 0)),
      progress: clamp01(evalProp(actor, 'progress', clampedTimeSec, 0)),
      value: evalProp(actor, 'value', clampedTimeSec, 0),
      glow: Math.max(0, evalProp(actor, 'glow', clampedTimeSec, 0)),
      expressionWeight: clamp01(evalProp(actor, 'expressionWeight', clampedTimeSec, 1)),
      velocityX: vx,
      velocityY: vy,
      screenX: projected.screenX,
      screenY: projected.screenY,
      screenScale: projected.screenScale,
      depthBlurPx: projected.depthBlurPx,
    };

    cache.set(actor.id, state);
    return state;
  };

  const evaluatedAll = plan.actors.map((a) => evalActor(a));
  const activeActors = evaluatedAll
    .filter((st) => st.active && st.opacity > 0.004)
    .sort((a, b) => a.worldZ - b.worldZ || a.actor.zDepth - b.actor.zDepth);

  const activeMatchLinks: EvaluatedMatchLinkState[] = [];
  for (const ml of plan.matchLinks) {
    if (clampedTimeSec >= ml.atSec && clampedTimeSec <= ml.atSec + ml.durationSec) {
      const raw = clamp01((clampedTimeSec - ml.atSec) / Math.max(1e-4, ml.durationSec));
      const progress = resolveEase(ml.easing)(raw);
      activeMatchLinks.push({
        link: ml,
        progress,
        fromActor: cache.get(ml.fromActorId) ?? null,
        toActor: cache.get(ml.toActorId) ?? null,
      });
    }
  }

  let maxActorSpeed = 0;
  for (const a of activeActors) {
    if (a.actor.kind === 'environment' || a.actor.kind === 'light') continue;
    const spd = Math.hypot(a.velocityX, a.velocityY);
    if (spd > maxActorSpeed) maxActorSpeed = spd;
  }

  const estimatedMotionEnergy = Math.round((maxActorSpeed + camera.speedPxPerSec) * 10) / 10;

  return {
    timeSec,
    clampedTimeSec,
    frameIndex,
    fps: plan.fps,
    duration: plan.duration,
    camera,
    activeBeat,
    actors: activeActors,
    activeMatchLinks,
    audioSample,
    warnings: [],
    estimatedMotionEnergy,
  };
}

export function hashEvaluatedFrameV2(frame: EvaluatedFrameV2): string {
  const payload = {
    t: Math.round(frame.clampedTimeSec * 10000),
    fi: frame.frameIndex,
    cam: [
      Math.round(frame.camera.x * 100),
      Math.round(frame.camera.y * 100),
      Math.round(frame.camera.zoom * 1000),
      Math.round(frame.camera.rollDeg * 100),
    ],
    actors: frame.actors.map((a) => [
      a.actor.id,
      Math.round(a.screenX * 10),
      Math.round(a.screenY * 10),
      Math.round(a.scaleX * 1000),
      Math.round(a.scaleY * 1000),
      Math.round(a.rotationDeg * 10),
      Math.round(a.opacity * 1000),
      Math.round(a.morphProgress * 1000),
      Math.round(a.value * 100),
    ]),
    links: frame.activeMatchLinks.map((l) => [l.link.id, Math.round(l.progress * 1000)]),
  };
  return computeChecksum(JSON.stringify(payload));
}
