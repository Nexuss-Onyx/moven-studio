/**
 * Moven Motion DSL v2 — Fluent TypeScript Builder for Continuous Cinema (`MV2`)
 *
 * Lets authors & AI agents craft pro continuous motion films concisely:
 *   new MotionFilm('my-launch', { title, subtitle, motionStyle })
 *     .colorSpace('oklab', palette)
 *     .camera({ x: ..., zoom: ..., driftAmp: 6 })
 *     .beat('hook', 'Hook', 'hook', 0, 4.0, 'match_morph')
 *     .actor({ ... })
 *     .matchLink('a', 'b', 3.6, 0.7, 'morph')
 *     .emit({ ... })
 *     .score(scoreBuilder)
 *     .foley('pop', 1.2)
 *     .build();
 */

import type { CompiledScore, FoleyName, MovenScoreBuilder } from '../audio/score';
import type { MvsSceneRole } from '../mvs/schema';
import type { MvAspectRatio, MvResolutionId } from './schema';
import type { MvEasingSpec } from './primitives';
import {
  MV_V2_MAGIC,
  MV_V2_VERSION,
  type CameraTrack25D,
  type MvProgramV2,
  type MvV2Actor,
  type MvV2AssetSlot,
  type MvV2BeatMarker,
  type MvV2FoleyHit,
  type MvV2Keyframe,
  type MvV2MatchLink,
  type MvV2MotionStyle,
  type MvV2ParticleEmitter,
  type MvV2PostFxSpec,
  type MvV2Track,
} from './v2/schema';

export function track(
  property: MvV2Track['property'],
  keyframes: MvV2Keyframe<number>[],
  spline: MvV2Track['spline'] = 'natural_cubic'
): MvV2Track {
  return { property, keyframes, spline };
}

export class MotionFilm {
  private prog: MvProgramV2;

  constructor(
    id: string,
    opts: {
      title: string;
      subtitle?: string;
      author?: string;
      seed?: number;
      aspect?: MvAspectRatio;
      fps?: number;
      resolution?: MvResolutionId;
      stage?: 'rough' | 'final';
      motionStyle?: MvV2MotionStyle;
      bpm?: number;
      mvsRef?: { id: string; version: string; title: string };
    }
  ) {
    this.prog = {
      mv: MV_V2_MAGIC,
      version: MV_V2_VERSION,
      meta: {
        id,
        title: opts.title,
        subtitle: opts.subtitle ?? '',
        author: opts.author ?? 'Moven Studio',
        seed: opts.seed ?? 2027,
        aspect: opts.aspect ?? '16:9',
        fps: opts.fps ?? 30,
        resolution: opts.resolution ?? '1080p',
        stage: opts.stage ?? 'final',
        motionStyle: opts.motionStyle ?? 'optimistic_daylight',
        mvsRef: opts.mvsRef,
      },
      color: {
        space: 'oklab',
        palette: {
          bg: '#0E1322',
          surface: '#192237',
          primary: '#FF6B4A',
          accent: '#63D2FF',
          ink: '#F8FAFC',
          highlight: '#FFD166',
        },
      },
      post: {
        grainAmount: 0.022,
        vignette: 0.16,
        bloom: { enabled: true, threshold: 0.72, strength: 0.3, radius: 22 },
        motionBlur: { enabled: true, shutterAngle: 180, samples: 4, velocityThreshold: 440 },
      },
      camera: {
        x: [{ t: 0, v: 0 }],
        y: [{ t: 0, v: 0 }],
        zoom: [{ t: 0, v: 1 }],
        driftAmp: 5,
        driftFreq: 0.32,
      },
      beats: [],
      actors: [],
      matchLinks: [],
      emitters: [],
      assets: [],
      audio: {
        bpm: opts.bpm ?? 108,
        t0: 0,
        masterGainDb: -4,
        fadeOutSec: 1.4,
        seed: opts.seed ?? 2027,
        foleyHits: [],
      },
      exports: {
        format: 'mp4',
        quality: 'high',
        resolution: opts.resolution ?? '1080p',
        fps: opts.fps ?? 30,
        includeAudio: true,
        sampleRate: 48000,
      },
    };
  }

  palette(colors: Record<string, string>, space: 'oklab' | 'oklch' = 'oklab'): this {
    this.prog.color = { space, palette: { ...this.prog.color.palette, ...colors } };
    return this;
  }

  postFx(spec: Partial<MvV2PostFxSpec>): this {
    this.prog.post = { ...this.prog.post, ...spec };
    return this;
  }

  camera(cam: CameraTrack25D): this {
    this.prog.camera = cam;
    return this;
  }

  beat(
    id: string,
    label: string,
    role: MvsSceneRole,
    start: number,
    end: number,
    transitionStyle: MvV2BeatMarker['transitionStyle'] = 'match_morph',
    notes?: string
  ): this {
    this.prog.beats.push({ id, label, role, start, end, transitionStyle, notes });
    return this;
  }

  actor(a: MvV2Actor): this {
    this.prog.actors.push(a);
    return this;
  }

  matchLink(
    fromActorId: string,
    toActorId: string,
    atSec: number,
    durationSec = 0.65,
    mode: MvV2MatchLink['mode'] = 'velocity_handoff',
    easing: MvEasingSpec = 'sleekInOut'
  ): this {
    this.prog.matchLinks.push({
      id: `ml-${this.prog.matchLinks.length + 1}`,
      fromActorId,
      toActorId,
      atSec,
      durationSec,
      mode,
      easing,
      inheritVelocity: true,
    });
    return this;
  }

  emitter(em: MvV2ParticleEmitter, actorOpts?: { id?: string; zDepth?: number; enterSec?: number; exitSec?: number }): this {
    this.prog.emitters.push(em);
    if (actorOpts) {
      this.prog.actors.push({
        id: actorOpts.id ?? `fx-${em.id}`,
        kind: 'particles',
        enterSec: actorOpts.enterSec ?? em.startSec,
        exitSec: actorOpts.exitSec ?? em.endSec + (em.lifeSec ?? 2.8),
        zDepth: actorOpts.zDepth ?? 110,
        x: 0,
        y: 0,
        w: 1920,
        h: 1080,
        payload: { kind: 'particles', emitterId: em.id },
      });
    }
    return this;
  }

  asset(slot: MvV2AssetSlot): this {
    this.prog.assets.push(slot);
    return this;
  }

  foley(fx: FoleyName, atSec: number, opts?: Omit<MvV2FoleyHit, 'id' | 'fx' | 'atSec'>): this {
    this.prog.audio.foleyHits.push({
      id: `foley-${this.prog.audio.foleyHits.length + 1}`,
      fx,
      atSec,
      ...opts,
    });
    return this;
  }

  score(scoreOrBuilder: CompiledScore | MovenScoreBuilder, totalDuration?: number): this {
    const compiled =
      typeof (scoreOrBuilder as MovenScoreBuilder).build === 'function'
        ? (scoreOrBuilder as MovenScoreBuilder).build(
            totalDuration ?? Math.max(...this.prog.beats.map((b) => b.end), 8)
          )
        : (scoreOrBuilder as CompiledScore);
    this.prog.audio.score = compiled;
    this.prog.audio.bpm = compiled.bpm;
    this.prog.audio.t0 = compiled.t0;
    this.prog.audio.masterGainDb = compiled.masterGainDb;
    this.prog.audio.fadeOutSec = compiled.fadeOutSec;
    return this;
  }

  build(): MvProgramV2 {
    return this.prog;
  }
}
