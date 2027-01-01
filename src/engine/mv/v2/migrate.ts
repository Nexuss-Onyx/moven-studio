/**
 * Backward-Compatible `MV1` -> `MV2` Migration
 *
 * Upgrades discrete v1 scene layers into persistent `MV2` continuous world actors
 * with beat markers, velocity-continuous transitions, and camera drift.
 */

import type { MvProgram } from '../schema';
import {
  MV_V2_MAGIC,
  MV_V2_VERSION,
  type MvProgramV2,
  type MvV2Actor,
  type MvV2BeatMarker,
  type MvV2MatchLink,
  type MvV2Track,
} from './schema';

function stageSizeFor(aspect: MvProgram['meta']['aspect']): { w: number; h: number } {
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

export function upgradeMv1ToMv2(v1: MvProgram): MvProgramV2 {
  const { w: W, h: H } = stageSizeFor(v1.meta.aspect);
  const pal = v1.style.palette;
  const beats: MvV2BeatMarker[] = [];
  const actors: MvV2Actor[] = [];
  const matchLinks: MvV2MatchLink[] = [];

  // Shared ambient sky dome across entire film
  actors.push({
    id: 'world-sky-dome',
    kind: 'environment',
    name: 'Continuous Atmospheric Sky',
    enterSec: -0.5,
    exitSec: Math.max(...v1.timeline.scenes.map((s) => s.end), 4) + 0.5,
    zDepth: -320,
    x: W * 0.5,
    y: H * 0.5,
    w: W * 1.4,
    h: H * 1.4,
    payload: {
      kind: 'environment',
      module: 'sky_dome',
      primaryColor: pal.bg,
      secondaryColor: pal.surface,
      accentColor: pal.primary,
    },
  });

  let prevHeroActorId: string | null = null;

  v1.timeline.scenes.forEach((scene, sIdx) => {
    beats.push({
      id: scene.id,
      label: scene.label,
      role: scene.role,
      start: scene.start,
      end: scene.end,
      sceneRef: scene.id,
      transitionStyle:
        scene.role === 'turn'
          ? 'iris_portal'
          : scene.role === 'climax'
            ? 'luminance_bloom'
            : sIdx === 0
              ? 'cut'
              : 'match_morph',
      notes: scene.notes,
    });

    let sceneHeroId: string | null = null;
    scene.layers.forEach((layer, lIdx) => {
      const unit = layer.layout.unit ?? 'norm';
      const lx = unit === 'norm' ? layer.layout.x * W : layer.layout.x;
      const ly = unit === 'norm' ? layer.layout.y * H : layer.layout.y;
      const lw = unit === 'norm' ? layer.layout.w * W : layer.layout.w;
      const lh = unit === 'norm' ? layer.layout.h * H : layer.layout.h;

      // Skip opaque flat bg rect so the continuous OkLab sky dome shines across scenes
      if (layer.id.endsWith('-bg') && layer.kind === 'shape') return;

      const actorId = `${scene.id}__${layer.id}`;
      const motion: MvV2Track[] = layer.motion
        .filter((m) => m.property !== 'radius')
        .map((m) => ({
          property: m.property as MvV2Track['property'],
          spline: 'keyframed',
          keyframes: m.keyframes.map((k) => ({
            t: scene.start + k.t,
            v: k.v,
            easing: k.easing,
            mode: k.mode,
          })),
        }));

      if (layer.kind === 'text') {
        const isHeadline = layer.textStyle?.role === 'headline';
        if (isHeadline) sceneHeroId = actorId;
        actors.push({
          id: actorId,
          kind: 'kinetic_text',
          name: layer.name,
          enterSec: scene.start + (sIdx === 0 ? -0.5 : 0),
          exitSec: scene.end,
          zDepth: isHeadline ? 10 : 5,
          x: lx,
          y: ly,
          w: lw,
          h: lh,
          motion,
          payload: {
            kind: 'kinetic_text',
            text: layer.text ?? '',
            fontFamily: layer.textStyle?.fontFamily ?? v1.style.typography.displayFont,
            fontSize: layer.textStyle?.fontSize ?? 48,
            fontWeight: layer.textStyle?.fontWeight ?? 700,
            lineHeight: layer.textStyle?.lineHeight ?? 1.12,
            letterSpacing: layer.textStyle?.letterSpacing ?? 0,
            color: layer.textStyle?.color ?? pal.ink,
            align: layer.textStyle?.align ?? 'center',
            maxLines: layer.textStyle?.maxLines ?? 3,
            revealMode: isHeadline ? 'word_mask_slide' : 'baseline_rise',
            revealStartSec: scene.start + (sIdx === 0 ? -0.3 : 0.08),
            revealDurationSec: 0.65,
          },
        });
      } else if (layer.kind === 'image' || layer.kind === 'video') {
        actors.push({
          id: actorId,
          kind: 'media',
          name: layer.name,
          enterSec: scene.start,
          exitSec: scene.end,
          zDepth: -20,
          x: lx,
          y: ly,
          w: lw,
          h: lh,
          motion,
          payload: {
            kind: 'media',
            assetSlot: layer.assetSlot ?? '',
            mediaKind: layer.kind,
            fit: layer.layout.fit === 'fill' ? 'fill' : layer.layout.fit === 'contain' ? 'contain' : 'cover',
            cornerRadius: 20,
            fallbackLabel: layer.name,
            fallbackColor: pal.surface,
            fallbackAccent: pal.primary,
          },
        });
      } else {
        actors.push({
          id: actorId,
          kind: 'squircle',
          name: layer.name,
          enterSec: scene.start,
          exitSec: scene.end,
          zDepth: -40 + lIdx,
          x: lx,
          y: ly,
          w: Math.max(4, lw),
          h: Math.max(4, lh),
          motion,
          payload: {
            kind: 'squircle',
            exponent: 4,
            fill: layer.shapeStyle?.fill ?? pal.primary,
            stroke: layer.shapeStyle?.stroke,
            strokeWidth: layer.shapeStyle?.strokeWidth ?? 0,
          },
        });
      }
    });

    if (prevHeroActorId && sceneHeroId) {
      matchLinks.push({
        id: `ml-${sIdx}`,
        fromActorId: prevHeroActorId,
        toActorId: sceneHeroId,
        atSec: Math.max(0, scene.start - 0.15),
        durationSec: 0.55,
        mode: 'velocity_handoff',
        easing: 'sleekInOut',
        inheritVelocity: true,
      });
    }
    if (sceneHeroId) prevHeroActorId = sceneHeroId;
  });

  const endSec = beats.length > 0 ? Math.max(...beats.map((b) => b.end)) : 8;
  return {
    mv: MV_V2_MAGIC,
    version: MV_V2_VERSION,
    meta: {
      id: v1.meta.id,
      title: v1.meta.title,
      subtitle: v1.meta.subtitle,
      author: v1.meta.author,
      seed: v1.meta.seed,
      aspect: v1.meta.aspect,
      fps: v1.meta.fps,
      resolution: v1.meta.resolution,
      stage: v1.meta.stage,
      motionStyle:
        v1.style.motionStyle === 'atmospheric'
          ? 'atmospheric_story'
          : v1.style.motionStyle === 'editorial' || v1.style.motionStyle === 'kinetic'
            ? 'kinetic_editorial'
            : v1.style.motionStyle === 'geometric'
              ? 'clean_geometric'
              : 'optimistic_daylight',
      mvsRef: v1.meta.mvsRef,
    },
    color: {
      space: 'oklab',
      palette: { ...pal },
    },
    post: {
      grainAmount: v1.style.grainAmount ?? 0.02,
      vignette: 0.16,
      bloom: { enabled: true, threshold: 0.72, strength: 0.25, radius: 18 },
      motionBlur: { enabled: true, shutterAngle: 180, samples: 4, velocityThreshold: 450 },
    },
    camera: {
      x: [
        { t: 0, v: 0 },
        { t: endSec, v: 0 },
      ],
      y: [
        { t: 0, v: 0 },
        { t: endSec, v: 0 },
      ],
      zoom: [
        { t: 0, v: 1.03, easing: 'sleekOut' },
        { t: endSec, v: 1.0 },
      ],
      focusDepth: [{ t: 0, v: 0 }],
      aperture: [{ t: 0, v: 0 }],
      driftAmp: 4,
      driftFreq: 0.35,
    },
    beats,
    actors,
    matchLinks,
    emitters: [],
    assets: v1.assets.map((a) => ({
      id: a.id,
      kind: a.kind === 'overlay' || a.kind === 'graphic' ? 'image' : a.kind === 'voice' ? 'audio_sfx' : a.kind,
      query: a.query,
      source: a.source === 'moven-assets' ? 'unresolved' : a.source,
      fallbackLabel: a.fallback.label,
      fallbackColor: a.fallback.color,
      fallbackAccent: a.fallback.secondaryColor,
      required: a.required,
    })),
    audio: {
      bpm: v1.audio.music?.bpm ?? 100,
      t0: 0,
      masterGainDb: -6,
      fadeOutSec: 1.4,
      seed: v1.meta.seed,
      foleyHits: v1.audio.soundCues.map((c, idx) => ({
        id: c.id || `fx-${idx}`,
        fx: c.type === 'type_click' ? 'click' : c.type === 'brand_resolve' ? 'chime' : 'pop',
        atSec: c.at,
        vel: Math.round(Math.min(1, c.gain) * 90),
      })),
    },
    exports: {
      format: v1.exports.format,
      quality: v1.exports.quality,
      resolution: v1.exports.resolution,
      fps: v1.exports.fps,
      includeAudio: true,
      sampleRate: 48000,
    },
  };
}
