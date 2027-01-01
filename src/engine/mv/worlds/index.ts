/**
 * Moven Reusable Parametric World Builders
 *
 * General-purpose multi-plane environments parameterized by color & timing.
 * Zero hardcoded stories, brands, or demo names.
 */

import type { MvV2Actor, MvV2ColorKeyframe } from '../v2/schema';

export function buildSkyDomeActor(opts: {
  id?: string;
  enterSec?: number;
  exitSec: number;
  w?: number;
  h?: number;
  skyTopTracks: MvV2ColorKeyframe[];
  skyBottomTracks: MvV2ColorKeyframe[];
  accentColor?: string;
  sunArcTrack?: Array<{ t: number; v: number }>;
  seed?: number;
}): MvV2Actor {
  return {
    id: opts.id ?? 'world-sky-dome',
    kind: 'environment',
    name: 'OkLab Sky Dome',
    enterSec: opts.enterSec ?? -0.5,
    exitSec: opts.exitSec,
    zDepth: -460,
    x: (opts.w ?? 1920) * 0.5,
    y: (opts.h ?? 1080) * 0.5,
    w: (opts.w ?? 1920) * 1.9,
    h: (opts.h ?? 1080) * 1.9,
    payload: {
      kind: 'environment',
      module: 'sky_dome',
      primaryColor: opts.skyTopTracks[0]?.color ?? '#0E1322',
      secondaryColor: opts.skyBottomTracks[0]?.color ?? '#1E2942',
      accentColor: opts.accentColor,
      skyTopTracks: opts.skyTopTracks,
      skyBottomTracks: opts.skyBottomTracks,
      sunArcTrack: opts.sunArcTrack,
      seed: opts.seed ?? 41,
    },
  };
}

export function buildParallaxSkylineActor(opts: {
  id: string;
  enterSec: number;
  exitSec: number;
  zDepth: number;
  y?: number;
  w?: number;
  h?: number;
  primaryColor: string;
  secondaryColor?: string;
  accentColor?: string;
  buildingCount?: number;
  litRatio?: number;
  seed?: number;
}): MvV2Actor {
  return {
    id: opts.id,
    kind: 'environment',
    name: 'Parallax Skyline',
    enterSec: opts.enterSec,
    exitSec: opts.exitSec,
    zDepth: opts.zDepth,
    x: (opts.w ?? 1920) * 0.5,
    y: opts.y ?? 760,
    w: (opts.w ?? 1920) * 1.65,
    h: opts.h ?? 680,
    payload: {
      kind: 'environment',
      module: 'parallax_skyline',
      primaryColor: opts.primaryColor,
      secondaryColor: opts.secondaryColor,
      accentColor: opts.accentColor,
      buildingCount: opts.buildingCount ?? 18,
      litRatio: opts.litRatio ?? 0.38,
      seed: opts.seed ?? 99,
    },
  };
}

export function buildRoomFrameActor(opts: {
  id: string;
  enterSec: number;
  exitSec: number;
  wallColor: string;
  trimColor: string;
  lampAccent: string;
  lampOnTrack?: Array<{ t: number; v: number }>;
}): MvV2Actor {
  return {
    id: opts.id,
    kind: 'environment',
    name: 'Architectural Room Window',
    enterSec: opts.enterSec,
    exitSec: opts.exitSec,
    zDepth: -180,
    x: 960,
    y: 540,
    w: 2240,
    h: 1280,
    payload: {
      kind: 'environment',
      module: 'room_frame',
      primaryColor: opts.wallColor,
      secondaryColor: opts.trimColor,
      accentColor: opts.lampAccent,
      lampOnTrack: opts.lampOnTrack,
    },
  };
}

export function buildBotanicalActor(opts: {
  id: string;
  enterSec: number;
  exitSec: number;
  x: number;
  y: number;
  w?: number;
  h?: number;
  zDepth?: number;
  stemColor: string;
  blossomPrimary: string;
  blossomSecondary: string;
  growthTrack: Array<{ t: number; v: number }>;
  seed?: number;
}): MvV2Actor {
  return {
    id: opts.id,
    kind: 'environment',
    name: 'Growing Botanical Vine',
    enterSec: opts.enterSec,
    exitSec: opts.exitSec,
    zDepth: opts.zDepth ?? -95,
    x: opts.x,
    y: opts.y,
    w: opts.w ?? 640,
    h: opts.h ?? 580,
    payload: {
      kind: 'environment',
      module: 'botanical_growth',
      primaryColor: opts.stemColor,
      accentColor: opts.blossomPrimary,
      secondaryColor: opts.blossomSecondary,
      growthTrack: opts.growthTrack,
      seed: opts.seed ?? 707,
    },
  };
}
