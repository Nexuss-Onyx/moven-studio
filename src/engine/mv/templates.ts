/**
 * Data-Driven `.mv` Motion Templates (NO hardcoded demo stories)
 *
 * Reusable structural templates parameterized purely by scene meaning,
 * role, palette, typography, and scene duration.
 */

import type { MvsSceneRole } from '../mvs/schema';
import type { MvLayer, MvPalette, MvTypography } from './schema';
import type { MvCameraDef, MvTransitionSpec } from './primitives';

export interface SceneTemplateContext {
  sceneId: string;
  role: MvsSceneRole;
  duration: number;
  eyebrow: string;
  headline: string;
  subtitle: string;
  caption?: string;
  assetSlotId?: string;
  assetSlotKind?: 'video' | 'image';
  palette: MvPalette;
  typography: MvTypography;
  isFirst: boolean;
  isLast: boolean;
}

export function selectTemplateTransition(
  role: MvsSceneRole,
  prevRole: MvsSceneRole | null,
  pauseIntent: string
): MvTransitionSpec {
  if (!prevRole || role === 'hook') {
    return { kind: 'cut', durationSec: 0 };
  }
  if (role === 'resolve') {
    return { kind: 'crossfade', durationSec: 0.75, easing: 'sleekInOut' };
  }
  if (pauseIntent === 'dramatic_turn') {
    return { kind: 'iris_open', durationSec: 0.65, easing: 'sleekInOut' };
  }
  if (pauseIntent === 'scene_drift') {
    return { kind: 'camera_handoff', durationSec: 0.7, easing: 'sleekInOut' };
  }
  switch (role) {
    case 'build':
      return { kind: 'wipe_left', durationSec: 0.55, easing: 'sleekInOut' };
    case 'tension':
      return { kind: 'hard_obsidian', durationSec: 0.5, easing: 'easeInOutCubic' };
    case 'turn':
      return { kind: 'iris_open', durationSec: 0.65, easing: 'sleekInOut' };
    case 'proof':
      return { kind: 'camera_handoff', durationSec: 0.6, easing: 'sleekOut' };
    case 'climax':
      return { kind: 'sunrise_bloom', durationSec: 0.65, easing: 'sleekInOut' };
    default:
      return { kind: 'crossfade', durationSec: 0.55, easing: 'sleekInOut' };
  }
}

export function buildTemplateCamera(role: MvsSceneRole, duration: number): MvCameraDef {
  const end = Math.max(1.5, duration);
  switch (role) {
    case 'hook':
      return {
        zoom: [
          { t: 0, v: 1.03, easing: 'sleekOut' },
          { t: end, v: 1.0 },
        ],
        focusX: [{ t: 0, v: 0.5 }],
        focusY: [{ t: 0, v: 0.48 }],
      };
    case 'build':
    case 'proof':
      return {
        x: [
          { t: 0, v: -14, easing: 'easeInOut' },
          { t: end, v: 10 },
        ],
        zoom: [
          { t: 0, v: 1.0, easing: 'easeInOut' },
          { t: end, v: 1.025 },
        ],
      };
    case 'turn':
    case 'climax':
      return {
        zoom: [
          { t: 0, v: 1.05, easing: 'sleekOut' },
          { t: end, v: 1.0 },
        ],
        y: [
          { t: 0, v: 12, easing: 'sleekOut' },
          { t: end, v: -6 },
        ],
      };
    case 'resolve':
    default:
      return {
        zoom: [
          { t: 0, v: 1.02, easing: 'sleekOut' },
          { t: end, v: 1.0 },
        ],
      };
  }
}

/**
 * Generates a rich, layered, balanced motion composition purely from scene data.
 */
export function buildSceneLayersFromTemplate(ctx: SceneTemplateContext): MvLayer[] {
  const { sceneId, role, duration, eyebrow, headline, subtitle, assetSlotId, assetSlotKind, palette, typography, isFirst, isLast } = ctx;
  const centered = role === 'hook' || role === 'resolve';
  const darkScene = role === 'turn' || role === 'climax';
  const bg = darkScene ? (role === 'turn' ? palette.indigo : palette.obsidian) : palette.bg;
  const ink = darkScene ? '#F6F4EF' : palette.ink;
  const mutedInk = darkScene ? '#C6CDD8' : palette.muted;
  const accent = role === 'climax' || role === 'turn' ? palette.accent : palette.primary;

  // Entry/exit timing ensures Frame 0 is immediately readable and closing scene holds cleanly
  const enterStart = isFirst ? -0.35 : 0;
  const enterEnd = isFirst ? 0.3 : 0.72;
  const exitStart = Math.max(enterEnd + 0.5, duration - (isLast ? 0.05 : 0.35));
  const exitOpacity = isLast ? 1 : 0.15;

  const layers: MvLayer[] = [
    // 0. Base solid surface
    {
      id: `${sceneId}-bg`,
      kind: 'shape',
      name: 'Backdrop Surface',
      zIndex: 0,
      layout: { x: 0, y: 0, w: 1, h: 1, anchor: 'top-left', unit: 'norm' },
      shapeStyle: { shape: 'rect', fill: bg, fillOpacity: 1 },
      motion: [],
    },
    // 1. Soft atmospheric radial light glow
    {
      id: `${sceneId}-glow`,
      kind: 'shape',
      name: 'Ambient Light Glow',
      zIndex: 1,
      layout: { x: centered ? 0.5 : 0.28, y: centered ? 0.36 : 0.32, w: 0.75, h: 0.9, anchor: 'center', unit: 'norm' },
      shapeStyle: {
        shape: 'glow',
        fill: accent,
        secondaryColor: palette.accent,
        fillOpacity: darkScene ? 0.24 : 0.16,
      },
      motion: [
        {
          property: 'x',
          keyframes: [
            { t: 0, v: -36, easing: 'easeInOut' },
            { t: duration, v: 36 },
          ],
        },
        {
          property: 'scale',
          keyframes: [
            { t: 0, v: 0.96, easing: 'easeInOut' },
            { t: duration * 0.5, v: 1.06, easing: 'easeInOut' },
            { t: duration, v: 0.98 },
          ],
        },
      ],
    },
    // 2. Architectural subtle structural grid
    {
      id: `${sceneId}-grid`,
      kind: 'shape',
      name: 'Structural Grid',
      zIndex: 2,
      layout: { x: 0, y: 0, w: 1, h: 1, anchor: 'top-left', unit: 'norm' },
      shapeStyle: {
        shape: 'grid',
        stroke: ink,
        strokeOpacity: darkScene ? 0.08 : 0.045,
        strokeWidth: 1,
        columns: 12,
        rows: 7,
      },
      motion: [],
    },
  ];

  // 3. Optional media asset slot (cleanly falls back to architectural placeholder when unresolved)
  if (assetSlotId) {
    layers.push({
      id: `${sceneId}-media-slot`,
      kind: assetSlotKind ?? 'image',
      name: 'Scene Visual Slot',
      zIndex: 4,
      assetSlot: assetSlotId,
      layout: centered
        ? { x: 0.5, y: 0.22, w: 0.28, h: 0.22, anchor: 'center', unit: 'norm', fit: 'cover' }
        : { x: 0.76, y: 0.45, w: 0.34, h: 0.46, anchor: 'center', unit: 'norm', fit: 'cover' },
      motion: [
        {
          property: 'opacity',
          keyframes: [
            { t: enterStart, v: isFirst ? 0.92 : 0.1, easing: 'sleekOut' },
            { t: enterEnd, v: 0.95 },
            { t: exitStart, v: 0.95, easing: 'easeIn' },
            { t: duration, v: exitOpacity },
          ],
        },
        {
          property: 'scale',
          keyframes: [
            { t: 0, v: 1.0, easing: 'easeInOut' },
            { t: duration, v: 1.04 },
          ],
        },
      ],
    });
  } else {
    // Minimal geometric aperture motif when no media slot is declared
    layers.push({
      id: `${sceneId}-motif`,
      kind: 'shape',
      name: 'Aperture Motif',
      zIndex: 4,
      layout: centered
        ? { x: 0.5, y: 0.22, w: 200, h: 200, anchor: 'center', unit: 'px' }
        : { x: 0.77, y: 0.45, w: 320, h: 320, anchor: 'center', unit: 'px' },
      shapeStyle: {
        shape: 'aperture',
        stroke: accent,
        secondaryColor: palette.accent,
        fill: palette.ink,
        strokeWidth: 3,
      },
      motion: [
        {
          property: 'rotationDeg',
          keyframes: [
            { t: 0, v: 0, easing: 'linear' },
            { t: duration, v: role === 'resolve' ? 28 : 48 },
          ],
        },
        {
          property: 'scale',
          keyframes: [
            { t: enterStart, v: 0.92, easing: 'sleekOut' },
            { t: enterEnd, v: 1.0 },
          ],
        },
      ],
    });
  }

  // 4. Accent rule bar (normalized so it stays centered & proportional across 16:9, 9:16, 1:1)
  layers.push({
    id: `${sceneId}-rule`,
    kind: 'shape',
    name: 'Accent Rule',
    zIndex: 6,
    layout: centered
      ? { x: 0.5, y: 0.372, w: 0.042, h: 0.004, anchor: 'center', unit: 'norm' }
      : { x: 0.09, y: 0.295, w: 0.042, h: 0.004, anchor: 'center-left', unit: 'norm' },
    shapeStyle: {
      shape: 'rounded_rect',
      fill: accent,
      fillOpacity: 0.95,
      cornerRadius: 2,
    },
    motion: [
      {
        property: 'scaleX',
        keyframes: [
          { t: enterStart, v: isFirst ? 0.9 : 0.1, easing: 'sleekOut' },
          { t: enterEnd, v: 1.0 },
        ],
      },
    ],
  });

  // 5. Eyebrow / scene role marker
  layers.push({
    id: `${sceneId}-eyebrow`,
    kind: 'text',
    name: 'Scene Role Label',
    zIndex: 7,
    text: eyebrow.toUpperCase(),
    layout: centered
      ? { x: 0.5, y: 0.415, w: 0.65, h: 0.05, anchor: 'center', unit: 'norm' }
      : { x: 0.09, y: 0.34, w: 0.46, h: 0.05, anchor: 'center-left', unit: 'norm' },
    textStyle: {
      role: 'eyebrow',
      fontFamily: typography.monoFont || typography.displayFont,
      fontSize: 20,
      fontWeight: 700,
      letterSpacing: 3.2,
      color: accent,
      align: centered ? 'center' : 'left',
      verticalAlign: 'middle',
      maxLines: 1,
      uppercase: true,
    },
    motion: [
      {
        property: 'opacity',
        keyframes: [
          { t: enterStart, v: isFirst ? 0.9 : 0, easing: 'sleekOut' },
          { t: enterEnd, v: 0.92 },
          { t: exitStart, v: 0.92, easing: 'easeIn' },
          { t: duration, v: exitOpacity },
        ],
      },
      {
        property: 'y',
        keyframes: [
          { t: enterStart, v: isFirst ? 0 : 16, easing: 'sleekOut' },
          { t: enterEnd, v: 0 },
        ],
      },
    ],
  });

  // 6. Primary headline
  layers.push({
    id: `${sceneId}-headline`,
    kind: 'text',
    name: 'Primary Headline',
    zIndex: 8,
    text: headline,
    layout: centered
      ? { x: 0.5, y: 0.52, w: 0.76, h: 0.19, anchor: 'center', unit: 'norm' }
      : { x: 0.09, y: 0.465, w: 0.5, h: 0.22, anchor: 'center-left', unit: 'norm' },
    textStyle: {
      role: 'headline',
      fontFamily: typography.displayFont,
      fontSize: role === 'hook' ? 88 : role === 'resolve' ? 82 : 70,
      fontWeight: typography.titleWeight ?? 700,
      lineHeight: 1.08,
      letterSpacing: -1.6,
      color: ink,
      align: centered ? 'center' : 'left',
      verticalAlign: 'middle',
      maxLines: 3,
    },
    motion: [
      {
        property: 'opacity',
        keyframes: [
          { t: enterStart, v: isFirst ? 1 : 0, easing: 'sleekOut' },
          { t: enterEnd, v: 1 },
          { t: exitStart, v: 1, easing: 'easeIn' },
          { t: duration, v: exitOpacity },
        ],
      },
      {
        property: 'y',
        keyframes: [
          { t: enterStart, v: isFirst ? 0 : 28, easing: 'sleekOut' },
          { t: enterEnd, v: 0 },
        ],
      },
    ],
  });

  // 7. Subtitle / supporting statement
  if (subtitle.trim()) {
    layers.push({
      id: `${sceneId}-subtitle`,
      kind: 'text',
      name: 'Supporting Subtitle',
      zIndex: 8,
      text: subtitle,
      layout: centered
        ? { x: 0.5, y: 0.665, w: 0.66, h: 0.11, anchor: 'center', unit: 'norm' }
        : { x: 0.09, y: 0.625, w: 0.47, h: 0.12, anchor: 'center-left', unit: 'norm' },
      textStyle: {
        role: 'subtitle',
        fontFamily: typography.bodyFont,
        fontSize: 32,
        fontWeight: typography.bodyWeight ?? 400,
        lineHeight: 1.32,
        color: mutedInk,
        align: centered ? 'center' : 'left',
        verticalAlign: 'middle',
        maxLines: 3,
      },
      motion: [
        {
          property: 'opacity',
          keyframes: [
            { t: enterStart + 0.08, v: isFirst ? 0.92 : 0, easing: 'sleekOut' },
            { t: enterEnd + 0.12, v: 0.94 },
            { t: exitStart, v: 0.94, easing: 'easeIn' },
            { t: duration, v: exitOpacity },
          ],
        },
        {
          property: 'y',
          keyframes: [
            { t: enterStart + 0.08, v: isFirst ? 0 : 18, easing: 'sleekOut' },
            { t: enterEnd + 0.12, v: 0 },
          ],
        },
      ],
    });
  }

  // 8. Progress rail anchored along safe lower margin
  layers.push({
    id: `${sceneId}-rail`,
    kind: 'shape',
    name: 'Scene Progress Rail',
    zIndex: 9,
    layout: { x: 0.5, y: 0.935, w: 0.82, h: 0.005, anchor: 'center', unit: 'norm' },
    shapeStyle: {
      shape: 'progress_rail',
      fill: accent,
      stroke: ink,
      strokeOpacity: darkScene ? 0.18 : 0.12,
      cornerRadius: 3,
    },
    motion: [
      {
        property: 'progress',
        keyframes: [
          { t: 0, v: 0, easing: 'linear' },
          { t: duration, v: 1 },
        ],
      },
    ],
  });

  return layers;
}
