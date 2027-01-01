/**
 * Moven Motion Program — `.mv` v1.0.0 Schema & JSON Schema Contract
 *
 * `.mv` is the declarative, deterministic motion/clip program layer:
 * - Owns: content-driven timeline, scenes, layers, transforms, keyframes, easing,
 *   springs, transitions, camera moves, asset slots, audio cue refs, export profile.
 * - Does NOT own: prose/script authorship, asset downloading, arbitrary runtime code.
 */

import type { MvsSceneRole } from '../mvs/schema';
import type { MvAnchor, MvCameraDef, MvFitMode, MvLayoutBox, MvPrimitiveKeyframe, MvTransitionKind, MvTransitionSpec } from './primitives';

export const MV_MAGIC = 'MV1' as const;
export const MV_VERSION = '1.0.0' as const;

export const MV_LAYER_KINDS = [
  'video',
  'image',
  'text',
  'shape',
  'overlay',
  'caption',
  'group',
] as const;
export type MvLayerKind = (typeof MV_LAYER_KINDS)[number];

export const MV_MOTION_PROPERTIES = [
  'x',
  'y',
  'scale',
  'scaleX',
  'scaleY',
  'rotationDeg',
  'opacity',
  'blur',
  'progress',
  'radius',
] as const;
export type MvMotionProperty = (typeof MV_MOTION_PROPERTIES)[number];

export const MV_BLEND_MODES = [
  'normal',
  'multiply',
  'screen',
  'overlay',
  'soft-light',
  'hard-light',
  'darken',
  'lighten',
] as const;
export type MvBlendMode = (typeof MV_BLEND_MODES)[number];

export const MV_SHAPE_KINDS = [
  'rect',
  'rounded_rect',
  'circle',
  'ellipse',
  'ring',
  'arc',
  'line',
  'grid',
  'progress_rail',
  'aperture',
  'glow',
] as const;
export type MvShapeKind = (typeof MV_SHAPE_KINDS)[number];

export const MV_ASSET_SLOT_KINDS = [
  'video',
  'image',
  'overlay',
  'graphic',
  'font',
  'lut',
  'audio_music',
  'audio_sfx',
  'voice',
] as const;
export type MvAssetSlotKind = (typeof MV_ASSET_SLOT_KINDS)[number];

export type MvAspectRatio = '16:9' | '9:16' | '1:1' | '4:5';
export type MvResolutionId = '360p' | '480p' | '720p' | '1080p' | '1440p' | '2160p' | '4320p';

export interface MvMeta {
  id: string;
  title: string;
  subtitle: string;
  author?: string;
  seed: number;
  aspect: MvAspectRatio;
  fps: number;
  resolution: MvResolutionId;
  stage: 'rough' | 'final';
  mvsRef?: {
    id: string;
    version: string;
    title: string;
  };
}

export interface MvPalette {
  bg: string;
  surface: string;
  primary: string;
  accent: string;
  ink: string;
  muted: string;
  highlight: string;
  indigo: string;
  obsidian: string;
}

export interface MvTypography {
  displayFont: string;
  bodyFont: string;
  monoFont?: string;
  titleWeight?: number;
  bodyWeight?: number;
}

export interface MvStyle {
  palette: MvPalette;
  typography: MvTypography;
  motionStyle: 'editorial' | 'kinetic' | 'atmospheric' | 'geometric';
  safeArea?: boolean;
  showChrome?: boolean;
  grainAmount?: number; // 0..0.15 seeded deterministic grain
}

export interface MvMotionTrack {
  property: MvMotionProperty;
  keyframes: MvPrimitiveKeyframe[];
  delaySec?: number;
  staggerSec?: number;
  staggerIndex?: number;
}

export interface MvEffect {
  type: 'opacity' | 'blur' | 'grade' | 'shadow' | 'vignette';
  amount: number;
  color?: string;
  params?: Record<string, number | string | boolean>;
}

export interface MvTextStyle {
  role?: 'eyebrow' | 'headline' | 'subtitle' | 'caption' | 'label' | 'stat';
  fontFamily?: string;
  fontSize?: number; // logical px at 1920x1080 stage
  fontWeight?: number;
  lineHeight?: number; // multiplier (e.g. 1.15)
  letterSpacing?: number; // px
  color?: string;
  backgroundColor?: string;
  backgroundOpacity?: number;
  backgroundRadius?: number;
  align?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  maxLines?: number;
  uppercase?: boolean;
  paddingX?: number;
  paddingY?: number;
}

export interface MvShapeStyle {
  shape: MvShapeKind;
  fill?: string;
  fillOpacity?: number;
  stroke?: string;
  strokeOpacity?: number;
  strokeWidth?: number;
  radius?: number;
  cornerRadius?: number;
  startAngle?: number;
  endAngle?: number;
  gradientTo?: string;
  secondaryColor?: string;
  columns?: number;
  rows?: number;
}

export interface MvVisibleRange {
  startSec: number;
  endSec: number;
}

export interface MvLayer {
  id: string;
  kind: MvLayerKind;
  name?: string;
  zIndex?: number;
  assetSlot?: string;
  text?: string;
  textStyle?: MvTextStyle;
  shapeStyle?: MvShapeStyle;
  layout: MvLayoutBox;
  motion: MvMotionTrack[];
  effects?: MvEffect[];
  blend?: MvBlendMode;
  opacity?: number;
  visibleRange?: MvVisibleRange;
  children?: MvLayer[];
  /** Optional scene-local metadata for template tracing */
  meta?: Record<string, string | number | boolean>;
}

export interface MvScene {
  id: string;
  label: string;
  role: MvsSceneRole;
  start: number;
  end: number;
  /** Positive pre-roll seconds so Frame 0 thumbnail is already legible */
  preRollSec?: number;
  transitionIn: MvTransitionSpec;
  backgroundColor?: string;
  paletteOverride?: Partial<MvPalette>;
  layers: MvLayer[];
  camera?: MvCameraDef;
  cueRefs?: string[];
  notes?: string;
}

export interface MvAssetSlot {
  id: string;
  kind: MvAssetSlotKind;
  query: string;
  tags?: string[];
  source: 'procedural' | 'moven-assets' | 'local' | 'unresolved';
  resolvedUri?: string;
  fallback: {
    mode: 'procedural_frame' | 'solid_color' | 'gradient' | 'hide';
    label: string;
    color?: string;
    secondaryColor?: string;
  };
  licenseRef?: string;
  required?: boolean;
}

export interface MvVoiceCue {
  id: string;
  sceneId: string;
  textRef: string;
  start: number;
  end: number;
  emphasis?: 'quiet' | 'warm' | 'steady' | 'bright' | 'tense' | 'triumphant';
  voiceName?: string;
}

export interface MvSoundCue {
  id: string;
  sceneId?: string;
  type:
    | 'type_click'
    | 'cursor_slide'
    | 'pill_pop'
    | 'wipe_whoosh'
    | 'tick_scroll'
    | 'chime_bloom'
    | 'bubble_pop'
    | 'bubble_deflect'
    | 'synapse_link'
    | 'streak_step'
    | 'midnight_pulse'
    | 'sunrise_swell'
    | 'brand_resolve';
  at: number;
  gain: number;
  pitch?: number;
}

export interface MvMusicConfig {
  trackSlot?: string;
  bpm: number;
  startSec: number;
  gain: number;
  duckUnderVoiceDb: number;
  fadeInSec?: number;
  fadeOutSec?: number;
}

export interface MvExportProfile {
  format: 'mp4' | 'webm';
  quality: 'normal' | 'high' | 'ultra' | 'master';
  resolution: MvResolutionId;
  fps: number;
  includeAudio: boolean;
}

export interface MvTimeline {
  /** Duration is always content-driven from scenes/cues; never a fixed cap */
  durationMode: 'content';
  scenes: MvScene[];
}

export interface MvProgram {
  mv: typeof MV_MAGIC;
  version: typeof MV_VERSION;
  meta: MvMeta;
  style: MvStyle;
  timeline: MvTimeline;
  assets: MvAssetSlot[];
  audio: {
    voiceCues: MvVoiceCue[];
    soundCues: MvSoundCue[];
    music?: MvMusicConfig;
  };
  transitions?: Record<string, MvTransitionSpec>;
  exports: MvExportProfile;
}

export type MvDiagnosticLevel = 'error' | 'warning' | 'info';

export interface MvDiagnostic {
  level: MvDiagnosticLevel;
  code: string;
  path: string;
  message: string;
}

export interface MvValidationResult {
  ok: boolean;
  diagnostics: MvDiagnostic[];
}

export interface MvParseResult {
  ok: boolean;
  program: MvProgram | null;
  diagnostics: MvDiagnostic[];
}

/* ============================================================================
 * Compiled Internal Render Plan (`MotionRenderPlan`) & Frame Evaluation State
 * ========================================================================== */

export interface CompiledCaptionEntry {
  id: string;
  sceneId: string;
  start: number;
  end: number;
  text: string;
  emphasis?: MvVoiceCue['emphasis'];
}

export interface CompiledAssetEntry {
  id: string;
  kind: MvAssetSlotKind;
  query: string;
  source: MvAssetSlot['source'];
  resolvedUri?: string;
  status: 'procedural' | 'resolved' | 'fallback_warning';
  fallback: MvAssetSlot['fallback'];
  licenseRef?: string;
}

export interface CompiledScenePlan {
  id: string;
  label: string;
  role: MvsSceneRole;
  start: number;
  end: number;
  duration: number;
  preRollSec: number;
  transitionIn: MvTransitionSpec;
  backgroundColor: string;
  palette: MvPalette;
  camera?: MvCameraDef;
  layers: MvLayer[];
  cueIds: string[];
  prevSceneId: string | null;
}

export interface MotionRenderPlan {
  planVersion: '1.0.0';
  engineId: 'moven-render-plan-v1';
  id: string;
  title: string;
  subtitle: string;
  author: string;
  seed: number;
  stageWidth: number;
  stageHeight: number;
  aspect: MvAspectRatio;
  fps: number;
  duration: number;
  style: MvStyle;
  scenes: CompiledScenePlan[];
  captions: CompiledCaptionEntry[];
  voiceCues: MvVoiceCue[];
  soundCues: MvSoundCue[];
  music?: MvMusicConfig;
  assets: CompiledAssetEntry[];
  exports: MvExportProfile;
  sourceHash: string;
  mvsRef?: MvMeta['mvsRef'];
}

export interface EvaluatedLayerState {
  id: string;
  kind: MvLayerKind;
  zIndex: number;
  visible: boolean;
  localProgress: number;
  x: number;
  y: number;
  w: number;
  h: number;
  originX: number;
  originY: number;
  centerX: number;
  centerY: number;
  scaleX: number;
  scaleY: number;
  rotationDeg: number;
  opacity: number;
  blur: number;
  progress: number;
  radius?: number;
  blend: MvBlendMode;
  anchor: MvAnchor;
  fit: MvFitMode;
  text?: string;
  textStyle?: MvTextStyle;
  shapeStyle?: MvShapeStyle;
  asset?: CompiledAssetEntry;
  effects: MvEffect[];
  children: EvaluatedLayerState[];
}

export interface EvaluatedSceneFrame {
  sceneId: string;
  label: string;
  role: MvsSceneRole;
  localTimeSec: number;
  progress: number;
  backgroundColor: string;
  palette: MvPalette;
  camera: {
    x: number;
    y: number;
    zoom: number;
    rotationDeg: number;
    focusX: number;
    focusY: number;
  };
  layers: EvaluatedLayerState[];
}

export interface EvaluatedFrameState {
  timeSec: number;
  clampedTimeSec: number;
  duration: number;
  frameIndex: number;
  fps: number;
  activeScene: EvaluatedSceneFrame | null;
  outgoingScene: EvaluatedSceneFrame | null;
  transition: {
    kind: MvTransitionKind;
    active: boolean;
    progress: number;
    incomingAlpha: number;
    incomingOffsetX: number;
    incomingOffsetY: number;
    incomingScale: number;
    outgoingAlpha: number;
    outgoingOffsetX: number;
    outgoingOffsetY: number;
    outgoingScale: number;
    clipKind: 'none' | 'wipe_left' | 'wipe_right' | 'wipe_up' | 'wipe_down' | 'iris';
    clipAmount: number;
    tintColor?: string;
    tintAlpha: number;
  };
  activeCaption: CompiledCaptionEntry | null;
  warnings: string[];
}

/**
 * Portable JSON Schema summary for `.mv` v1 AI authoring & tooling.
 */
export const MV_JSON_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://moven.studio/schemas/mv-v1.schema.json',
  title: 'Moven Motion Program (.mv v1)',
  type: 'object',
  required: ['mv', 'version', 'meta', 'style', 'timeline', 'assets', 'audio', 'exports'],
  properties: {
    mv: { const: MV_MAGIC },
    version: { const: MV_VERSION },
    meta: {
      type: 'object',
      required: ['id', 'title', 'subtitle', 'seed', 'aspect', 'fps', 'resolution', 'stage'],
      properties: {
        id: { type: 'string', minLength: 1 },
        title: { type: 'string', minLength: 1 },
        subtitle: { type: 'string' },
        author: { type: 'string' },
        seed: { type: 'integer' },
        aspect: { enum: ['16:9', '9:16', '1:1', '4:5'] },
        fps: { type: 'number', minimum: 12, maximum: 120 },
        resolution: { enum: ['360p', '480p', '720p', '1080p', '1440p', '2160p', '4320p'] },
        stage: { enum: ['rough', 'final'] },
      },
    },
    timeline: {
      type: 'object',
      required: ['durationMode', 'scenes'],
      properties: {
        durationMode: { const: 'content' },
        scenes: { type: 'array', minItems: 1 },
      },
    },
    assets: { type: 'array' },
    audio: {
      type: 'object',
      required: ['voiceCues', 'soundCues'],
    },
    exports: {
      type: 'object',
      required: ['format', 'quality', 'resolution', 'fps', 'includeAudio'],
    },
  },
} as const;
