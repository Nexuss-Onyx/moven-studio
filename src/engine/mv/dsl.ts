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
  type MediaEditSpec,
  type MediaGridCellSpec,
  type MediaGridLayout,
  type MediaMockupSpec,
  type MvProgramV2,
  type MvV2Actor,
  type MvV2AssetConstraints,
  type MvV2AssetSlot,
  type MvV2AudioStem,
  type MvV2BeatMarker,
  type MvV2FoleyHit,
  type MvV2Keyframe,
  type MvV2MatchLink,
  type MvV2MorphKey,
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

  assetConstraints(slotId: string, constraints: MvV2AssetConstraints): this {
    const slot = this.prog.assets.find((a) => a.id === slotId);
    if (slot) {
      slot.constraints = { ...slot.constraints, ...constraints };
    }
    return this;
  }

  pinAsset(slotId: string, sha256: string, resolvedRef?: string): this {
    const slot = this.prog.assets.find((a) => a.id === slotId);
    if (slot) {
      slot.pinnedSha256 = sha256;
      slot.source = 'local';
      if (resolvedRef) slot.resolvedRef = resolvedRef;
    }
    return this;
  }

  media(
    id: string,
    opts: {
      assetSlot: string;
      mediaKind: 'image' | 'video' | 'svg';
      enterSec: number;
      exitSec: number;
      x?: number;
      y?: number;
      w?: number;
      h?: number;
      zDepth?: number;
      opacity?: number;
      rotationDeg?: number;
      scale?: number;
      fit?: 'cover' | 'contain' | 'fill';
      cornerRadius?: number;
      fallbackLabel?: string;
      fallbackColor?: string;
      fallbackAccent?: string;
      edit?: MediaEditSpec;
      morphStates?: MvV2MorphKey[];
      motion?: MvV2Track[];
      parentId?: string;
      maskId?: string;
      muted?: boolean;
      volume?: number;
    }
  ): this {
    this.prog.actors.push({
      id,
      kind: 'media',
      enterSec: opts.enterSec,
      exitSec: opts.exitSec,
      parentId: opts.parentId,
      maskId: opts.maskId,
      zDepth: opts.zDepth ?? 0,
      x: opts.x ?? 960,
      y: opts.y ?? 540,
      w: opts.w ?? 1920,
      h: opts.h ?? 1080,
      scale: opts.scale,
      rotationDeg: opts.rotationDeg,
      opacity: opts.opacity,
      motion: opts.motion,
      payload: {
        kind: 'media',
        assetSlot: opts.assetSlot,
        mediaKind: opts.mediaKind,
        fit: opts.fit ?? opts.edit?.fit ?? 'cover',
        cornerRadius: opts.cornerRadius ?? opts.edit?.cornerRadius ?? 0,
        fallbackLabel: opts.fallbackLabel,
        fallbackColor: opts.fallbackColor,
        fallbackAccent: opts.fallbackAccent,
        morphStates: opts.morphStates,
        edit: opts.edit,
        muted: opts.muted ?? true,
        volume: opts.volume ?? 0,
      },
    });
    return this;
  }

  mediaGrid(
    id: string,
    opts: {
      layout: MediaGridLayout;
      cells: MediaGridCellSpec[];
      enterSec: number;
      exitSec: number;
      x?: number;
      y?: number;
      w?: number;
      h?: number;
      zDepth?: number;
      gapPx?: number;
      cornerRadius?: number;
      dividerColor?: string;
      wipeDurationSec?: number;
      motion?: MvV2Track[];
    }
  ): this {
    this.prog.actors.push({
      id,
      kind: 'media_grid',
      enterSec: opts.enterSec,
      exitSec: opts.exitSec,
      zDepth: opts.zDepth ?? 0,
      x: opts.x ?? 960,
      y: opts.y ?? 540,
      w: opts.w ?? 1720,
      h: opts.h ?? 880,
      motion: opts.motion,
      payload: {
        kind: 'media_grid',
        layout: opts.layout,
        gapPx: opts.gapPx ?? 18,
        cornerRadius: opts.cornerRadius ?? 22,
        dividerColor: opts.dividerColor,
        cells: opts.cells,
        wipeDurationSec: opts.wipeDurationSec ?? 0.75,
      },
    });
    return this;
  }

  mockup(
    id: string,
    opts: {
      device: MediaMockupSpec['kind'];
      assetSlot: string;
      mediaKind?: 'image' | 'video' | 'svg';
      enterSec: number;
      exitSec: number;
      x?: number;
      y?: number;
      w?: number;
      h?: number;
      zDepth?: number;
      frameColor?: string;
      reflection?: boolean;
      bevel?: boolean;
      urlBar?: string;
      edit?: MediaEditSpec;
      motion?: MvV2Track[];
      parentId?: string;
    }
  ): this {
    return this.media(id, {
      assetSlot: opts.assetSlot,
      mediaKind: opts.mediaKind ?? 'image',
      enterSec: opts.enterSec,
      exitSec: opts.exitSec,
      x: opts.x ?? 960,
      y: opts.y ?? 540,
      w: opts.w ?? 520,
      h: opts.h ?? 840,
      zDepth: opts.zDepth ?? 20,
      motion: opts.motion,
      parentId: opts.parentId,
      edit: {
        ...opts.edit,
        mockup: {
          kind: opts.device,
          frameColor: opts.frameColor,
          reflection: opts.reflection ?? true,
          bevel: opts.bevel ?? true,
          urlBar: opts.urlBar,
        },
      },
    });
  }

  iconActor(
    id: string,
    opts: {
      assetSlot: string;
      enterSec: number;
      exitSec: number;
      x?: number;
      y?: number;
      size?: number;
      zDepth?: number;
      morphStates?: MvV2MorphKey[];
      edit?: MediaEditSpec;
      motion?: MvV2Track[];
      fallbackLabel?: string;
      fallbackColor?: string;
    }
  ): this {
    return this.media(id, {
      assetSlot: opts.assetSlot,
      mediaKind: 'svg',
      enterSec: opts.enterSec,
      exitSec: opts.exitSec,
      x: opts.x ?? 960,
      y: opts.y ?? 540,
      w: opts.size ?? 180,
      h: opts.size ?? 180,
      zDepth: opts.zDepth ?? 35,
      fit: 'contain',
      morphStates: opts.morphStates,
      edit: opts.edit,
      motion: opts.motion,
      fallbackLabel: opts.fallbackLabel,
      fallbackColor: opts.fallbackColor,
    });
  }

  lut(slotId: string, strength = 0.72, query?: string): this {
    if (!this.prog.assets.some((a) => a.id === slotId)) {
      this.prog.assets.push({
        id: slotId,
        kind: 'lut',
        query: query ?? slotId,
        source: 'unresolved',
      });
    }
    this.prog.post.lutAssetSlot = slotId;
    this.prog.post.lutStrength = Math.max(0, Math.min(1, strength));
    return this;
  }

  audioStem(stem: MvV2AudioStem): this {
    if (!this.prog.audio.stems) {
      this.prog.audio.stems = [];
    }
    this.prog.audio.stems.push(stem);
    return this;
  }

  loudness(targetLufs: -14 | -16 | -23, exportStems = false): this {
    this.prog.audio.loudnessTargetLufs = targetLufs;
    this.prog.audio.exportStems = exportStems;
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
