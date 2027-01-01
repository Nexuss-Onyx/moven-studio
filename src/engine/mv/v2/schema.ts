/**
 * Moven Motion Language v2 (`MV2`) — Continuous Cinema & Pro Motion Schema
 *
 * Unlike slide-based timelines, an `MV2` program defines ONE continuous 2.5D world:
 *   - Persistent `actors[]` live across dramatic beats (`enterSec`..`exitSec`).
 *   - `matchLinks[]` morph silhouettes and transfer velocity continuously across cuts.
 *   - `camera` moves along C² splines with perspective parallax, rack focus, and micro-drift.
 *   - `emitters[]` bake deterministic fixed-dt particle/burst/deflection physics.
 *   - `audio` locks procedural 48 kHz score/foley stems & RMS envelopes directly to frames.
 *
 * Strictly declarative, deterministic, zero arbitrary runtime code.
 */

import type { CompiledScore, FoleyName } from '../../audio/score';
import type { MvsSceneRole } from '../../mvs/schema';
import type { MvAspectRatio, MvResolutionId } from '../schema';
import type { MvEasingSpec } from '../primitives';

export const MV_V2_MAGIC = 'MV2' as const;
export const MV_V2_VERSION = '2.0.0' as const;

export type MvV2BlendMode =
  | 'source-over'
  | 'screen'
  | 'multiply'
  | 'overlay'
  | 'lighter'
  | 'color-dodge'
  | 'soft-light';

export type MvV2ColorSpace = 'oklab' | 'oklch';

export type MvV2MotionStyle =
  | 'optimistic_daylight'
  | 'kinetic_editorial'
  | 'atmospheric_story'
  | 'clean_geometric';

export interface MvV2Keyframe<T = number> {
  t: number; // film time in seconds (global world clock)
  v: T;
  easing?: MvEasingSpec;
  /** Optional explicit tangent velocity (units/sec) for Hermite C¹/C² continuity */
  velIn?: number;
  velOut?: number;
  mode?: 'ease' | 'spring' | 'hold' | 'step';
  stiffness?: number;
  damping?: number;
  mass?: number;
}

export interface MvV2ColorKeyframe {
  t: number;
  color: string;
  easing?: MvEasingSpec;
}

export interface MvV2Track {
  property:
    | 'x'
    | 'y'
    | 'z'
    | 'w'
    | 'h'
    | 'scale'
    | 'scaleX'
    | 'scaleY'
    | 'rotationDeg'
    | 'opacity'
    | 'trimStart'
    | 'trimEnd'
    | 'trimOffset'
    | 'morphProgress'
    | 'blur'
    | 'progress'
    | 'value'
    | 'glow'
    | 'expressionWeight';
  keyframes: MvV2Keyframe<number>[];
  /** Optional compound velocity-matched curve mode */
  spline?: 'linear' | 'keyframed' | 'natural_cubic' | 'hermite';
}

export interface MvV2ColorGrade {
  exposure?: number; // -2..2
  contrast?: number; // 0.5..1.8
  saturation?: number; // 0..2
  temperature?: number; // -1..1
  tint?: number; // -1..1
}

export interface MvV2ColorSpec {
  space: MvV2ColorSpace;
  palette: Record<string, string>;
  grade?: MvV2ColorGrade;
}

export interface MvV2PostFxSpec {
  grainAmount: number; // 0..0.15
  vignette: number; // 0..0.8
  chromaticFringe?: number; // 0..4 px
  bloom?: {
    enabled: boolean;
    threshold: number; // 0..1
    strength: number; // 0..1.2
    radius: number; // 4..48
  };
  motionBlur?: {
    enabled: boolean;
    shutterAngle: number; // 90..360 deg
    samples: number; // 2..6
    velocityThreshold: number; // px/sec
  };
}

export interface CameraTrack25D {
  x?: MvV2Keyframe<number>[];
  y?: MvV2Keyframe<number>[];
  z?: MvV2Keyframe<number>[];
  zoom?: MvV2Keyframe<number>[];
  rollDeg?: MvV2Keyframe<number>[];
  fov?: number; // perspective focal length factor (default 900)
  focusDepth?: MvV2Keyframe<number>[];
  aperture?: MvV2Keyframe<number>[]; // blur px per 100 units depth offset
  shake?: Array<{ atSec: number; durationSec: number; ampPx: number; freqHz?: number }>;
  /** Subtle perpetual perceptual drift so holds are never dead bitmaps */
  driftAmp?: number;
  driftFreq?: number;
}

export interface MvV2BeatMarker {
  id: string;
  label: string;
  role: MvsSceneRole;
  start: number;
  end: number;
  sceneRef?: string;
  transitionStyle?:
    | 'match_morph'
    | 'object_wipe'
    | 'camera_whip'
    | 'iris_portal'
    | 'luminance_bloom'
    | 'dark_snap'
    | 'match_cut_velocity'
    | 'cut';
  notes?: string;
}

export interface MvV2BoilSpec {
  enabled: boolean;
  fps?: number; // house default 12
  amplitudePx?: number; // house default 1.6
  seed?: number;
}

export interface MvV2SecondaryPhysics {
  /** Follow-through lag behind parent/own velocity (seconds) */
  lagSec?: number;
  /** Automatic volume-preserving squash & stretch from vertical/radial acceleration */
  squashStretch?: number; // 0..0.45
  /** Spring stiffness for secondary settle */
  stiffness?: number;
  damping?: number;
}

export interface MvV2MorphKey {
  t: number;
  /** SVG path string OR named squircle/circle/pill/rect/star shortcut */
  path: string;
  easing?: MvEasingSpec;
}

export type MvV2ActorKind =
  | 'vector'
  | 'squircle'
  | 'kinetic_text'
  | 'cursor'
  | 'counter'
  | 'waveform'
  | 'rig'
  | 'particles'
  | 'ribbon'
  | 'light'
  | 'environment'
  | 'callout'
  | 'media'
  | 'caption'
  | 'group';

// --- Actor Payloads ---

export interface VectorActorPayload {
  kind: 'vector';
  path: string; // canonical SVG path `d`
  fill?: string;
  fillTracks?: MvV2ColorKeyframe[];
  stroke?: string;
  strokeWidth?: number;
  lineCap?: 'round' | 'butt' | 'square';
  lineJoin?: 'round' | 'bevel' | 'miter';
  glowColor?: string;
  glowBlur?: number;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  /** Optional parametric morph sequence */
  morphStates?: MvV2MorphKey[];
}

export interface SquircleActorPayload {
  kind: 'squircle';
  exponent?: number; // 2 = ellipse, 4 = Apple squircle, 5 = crisp card
  fill?: string;
  fillTracks?: MvV2ColorKeyframe[];
  gradientTo?: string;
  gradientToTracks?: MvV2ColorKeyframe[];
  gradientAngleDeg?: number;
  stroke?: string;
  strokeWidth?: number;
  glowColor?: string;
  glowBlur?: number;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetY?: number;
  label?: string;
  labelColor?: string;
  labelFont?: string;
  labelSize?: number;
  icon?: 'none' | 'play' | 'pause' | 'arrow' | 'check' | 'dot_pair';
}

export interface TextEditStep {
  atSec: number;
  /** Delete N trailing characters before typing `insert` */
  deleteCount?: number;
  insert?: string;
  charsPerSec?: number;
}

export interface KineticTextPayload {
  kind: 'kinetic_text';
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight?: number;
  lineHeight?: number;
  letterSpacing?: number;
  color: string;
  colorTracks?: MvV2ColorKeyframe[];
  align?: 'left' | 'center' | 'right';
  maxLines?: number;
  revealMode:
    | 'typewriter'
    | 'word_mask_slide'
    | 'char_stagger_spring'
    | 'baseline_rise'
    | 'tracking_contract'
    | 'blur_sharpen'
    | 'instant';
  revealStartSec?: number;
  revealDurationSec?: number;
  charsPerSec?: number;
  edits?: TextEditStep[];
  showCaret?: boolean;
  caretColor?: string;
  highlightColor?: string;
  backgroundColor?: string;
  backgroundRadius?: number;
  paddingX?: number;
  paddingY?: number;
}

export interface CursorActorPayload {
  kind: 'cursor';
  style: 'caret' | 'pointer';
  color: string;
  tag?: string;
  tagBg?: string;
  tagColor?: string;
  heightPx?: number;
  blinkHz?: number;
  clicks?: Array<{ atSec: number; radiusPx?: number; color?: string }>;
}

export interface CounterActorPayload {
  kind: 'counter';
  from: number;
  to: number;
  keyframes?: MvV2Keyframe<number>[];
  format: 'integer' | 'decimal1' | 'percent' | 'mm_ss' | 'hh_mm_pm' | 'unit';
  suffix?: string;
  prefix?: string;
  fontFamily: string;
  fontSize: number;
  fontWeight?: number;
  color: string;
  colorTracks?: MvV2ColorKeyframe[];
  odometerRoll?: boolean;
  /** Optional glowing colon/digit index accent (e.g. `11:58`) */
  accentSplit?: string;
  accentColor?: string;
}

export interface WaveformActorPayload {
  kind: 'waveform';
  barCount: number;
  /** Animated visible bar count keyframes (e.g. 2 -> 6 -> 16 -> 36) */
  visibleCountTrack?: MvV2Keyframe<number>[];
  colors: string[]; // alternates cleanly across bars
  barWidth?: number;
  gap?: number;
  minHeight?: number;
  maxHeight?: number;
  cornerRadius?: number;
  /** Blend between deterministic procedural rhythm and real baked audio RMS envelope */
  audioReactivity?: number; // 0..1
  energyScale?: number;
  mode?: 'bars' | 'dots' | 'ruler_ticks' | 'radial_dial';
  /** For `radial_dial` mode: morph progress 0=flat ruler, 1=circular ring */
  dialMorphTrack?: MvV2Keyframe<number>[];
  dialRadius?: number;
}

export type RigExpression = 'neutral' | 'focused' | 'happy' | 'startled' | 'sleepy' | 'waving';

export interface RigActorPayload {
  kind: 'rig';
  archetype: 'squircle_duo' | 'teardrop_duo' | 'minimal_orb' | 'pointer_bot';
  bodyColor: string;
  bodyColorTracks?: MvV2ColorKeyframe[];
  eyeColor?: string;
  accentColor?: string;
  eyeShape?: 'pill' | 'dot' | 'line';
  /** Scheduled facial expressions & gestures */
  expressions: Array<{ t: number; state: RigExpression }>;
  /** Optional IK target coordinates in actor-local space for left/right hands */
  leftHandTarget?: MvV2Keyframe<{ x: number; y: number }>[];
  rightHandTarget?: MvV2Keyframe<{ x: number; y: number }>[];
  /** Optional prop in right hand */
  prop?: 'none' | 'pencil' | 'mug' | 'spark';
  /** Blink seed & interval */
  blinkSeed?: number;
  blinkIntervalSec?: number;
  /** Show ground contact shadow */
  castShadow?: boolean;
  /** Smoothly morph body from `pill` -> `rig` (`0..1`) */
  bodyMorph?: MvV2Keyframe<number>[];
}

export interface RibbonActorPayload {
  kind: 'ribbon';
  fromActorId?: string;
  toActorId?: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  sag?: number;
  waveAmp?: number;
  waveFreq?: number;
  colorStart: string;
  colorEnd: string;
  strokeWidth?: number;
  glowBlur?: number;
  beadCount?: number;
}

export interface LightActorPayload {
  kind: 'light';
  lightType: 'radial_glow' | 'lamp_cone' | 'rim_light' | 'sunrise_bloom';
  color: string;
  colorTracks?: MvV2ColorKeyframe[];
  secondaryColor?: string;
  intensity: number; // 0..1.5
  coneAngleDeg?: number;
  coneLength?: number;
  softness?: number;
}

export interface EnvironmentActorPayload {
  kind: 'environment';
  module: 'sky_dome' | 'parallax_skyline' | 'room_frame' | 'botanical_growth' | 'ui_window' | 'focus_desk';
  primaryColor: string;
  secondaryColor?: string;
  accentColor?: string;
  skyTopTracks?: MvV2ColorKeyframe[];
  skyBottomTracks?: MvV2ColorKeyframe[];
  sunArcTrack?: MvV2Keyframe<number>[]; // 0=sunset/dusk, 0.5=night, 1=sunrise
  growthTrack?: MvV2Keyframe<number>[]; // for botanical vine + blossoms 0..1
  windowCount?: number;
  buildingCount?: number;
  litRatio?: number;
  seed?: number;
  /** For `room_frame`: optional inner color/dimming */
  lampOnTrack?: MvV2Keyframe<number>[];
}

export interface CalloutActorPayload {
  kind: 'callout';
  title: string;
  subtitle?: string;
  targetX: number;
  targetY: number;
  anchorX: number;
  anchorY: number;
  color: string;
  textColor: string;
  fontFamily: string;
}

export interface MediaActorPayload {
  kind: 'media';
  assetSlot: string;
  mediaKind: 'image' | 'video';
  fit?: 'cover' | 'contain' | 'fill';
  cornerRadius?: number;
  fallbackLabel?: string;
  fallbackColor?: string;
  fallbackAccent?: string;
}

export interface CaptionActorPayload {
  kind: 'caption';
  text: string;
  fontFamily: string;
  fontSize?: number;
  color?: string;
  bgColor?: string;
  bgOpacity?: number;
}

export interface GroupActorPayload {
  kind: 'group';
}

export type MvV2ActorPayload =
  | VectorActorPayload
  | SquircleActorPayload
  | KineticTextPayload
  | CursorActorPayload
  | CounterActorPayload
  | WaveformActorPayload
  | RigActorPayload
  | RibbonActorPayload
  | LightActorPayload
  | EnvironmentActorPayload
  | CalloutActorPayload
  | MediaActorPayload
  | CaptionActorPayload
  | GroupActorPayload
  | { kind: 'particles'; emitterId: string };

export interface MvV2Actor {
  id: string;
  kind: MvV2ActorKind;
  name?: string;
  enterSec: number;
  exitSec: number;
  parentId?: string;
  maskId?: string;
  zDepth: number; // <0 background, 0 subject plane, >0 foreground
  /** Default position/size in stage px (1920x1080 base coordinate space) */
  x: number;
  y: number;
  w: number;
  h: number;
  pivotX?: number; // 0..1 relative to w/h (default 0.5)
  pivotY?: number;
  scale?: number;
  rotationDeg?: number;
  opacity?: number;
  blendMode?: MvV2BlendMode;
  motion?: MvV2Track[];
  boil?: MvV2BoilSpec;
  secondary?: MvV2SecondaryPhysics;
  payload: MvV2ActorPayload;
}

export interface MvV2MatchLink {
  id: string;
  fromActorId: string;
  toActorId: string;
  atSec: number;
  durationSec: number;
  mode: 'morph' | 'velocity_handoff' | 'iris_portal' | 'object_wipe';
  easing?: MvEasingSpec;
  inheritVelocity?: boolean;
}

export interface MvV2Deflector {
  id: string;
  atSec: number;
  durationSec: number;
  x: number;
  y: number;
  radiusPx: number;
  impulseSpeed: number;
  spinRadPerSec?: number;
  /** Optional actor ID whose world position drives the deflector */
  followActorId?: string;
}

export interface MvV2ParticleEmitter {
  id: string;
  preset: 'burst' | 'bubbles' | 'blossom' | 'stars' | 'pollen' | 'sparks';
  originX: number;
  originY: number;
  spreadX?: number;
  spreadY?: number;
  startSec: number;
  endSec: number;
  count: number;
  seed: number;
  colors: string[];
  speedMin?: number;
  speedMax?: number;
  gravityY?: number;
  drag?: number;
  sizeMin?: number;
  sizeMax?: number;
  lifeSec?: number;
  icons?: Array<'heart' | 'dot' | 'pause' | 'play' | 'spark' | 'flower' | 'star'>;
  deflectors?: MvV2Deflector[];
  /** Optional curve anchor for blossom emitters along a growing vine */
  vineOrigin?: { x: number; y: number; radiusX: number; radiusY: number };
}

export interface MvV2FoleyHit {
  id: string;
  fx: FoleyName;
  atSec: number;
  dur?: number;
  vel?: number; // 1..127
  pitch?: number; // multiplier 0.5..2.0
  pan?: number; // -1..1
}

export interface MvV2AudioSpec {
  bpm: number;
  t0: number;
  masterGainDb: number;
  fadeOutSec: number;
  seed: number;
  score?: CompiledScore;
  foleyHits: MvV2FoleyHit[];
  voiceTrack?: {
    ref?: string;
    durationSec?: number;
    wordTimings?: Array<{ word: string; startSec: number; endSec: number }>;
  };
  ducking?: {
    db: number;
    attackSec: number;
    releaseSec: number;
  };
}

export interface MvV2AssetSlot {
  id: string;
  kind: 'image' | 'video' | 'audio_music' | 'audio_sfx' | 'font' | 'lut';
  query: string;
  source: 'unresolved' | 'procedural' | 'local' | 'inline';
  resolvedRef?: string;
  fallbackLabel?: string;
  fallbackColor?: string;
  fallbackAccent?: string;
  required?: boolean;
}

export interface MvProgramV2 {
  mv: typeof MV_V2_MAGIC;
  version: typeof MV_V2_VERSION;
  meta: {
    id: string;
    title: string;
    subtitle: string;
    author?: string;
    seed: number;
    aspect: MvAspectRatio;
    fps: number;
    resolution: MvResolutionId;
    stage: 'rough' | 'final';
    motionStyle: MvV2MotionStyle;
    mvsRef?: { id: string; version: string; title: string };
  };
  color: MvV2ColorSpec;
  post: MvV2PostFxSpec;
  camera: CameraTrack25D;
  beats: MvV2BeatMarker[];
  actors: MvV2Actor[];
  matchLinks: MvV2MatchLink[];
  emitters: MvV2ParticleEmitter[];
  assets: MvV2AssetSlot[];
  audio: MvV2AudioSpec;
  exports: {
    format: 'mp4' | 'webm';
    quality: 'normal' | 'high' | 'ultra' | 'master';
    resolution: MvResolutionId;
    fps: number;
    includeAudio: boolean;
    sampleRate: 48000 | 44100;
  };
}

// --- Compiled Pre-Baked Particle Frame Record ---

export interface BakedParticle {
  id: number;
  bornAt: number;
  lifeSec: number;
  color: string;
  icon: 'heart' | 'dot' | 'pause' | 'play' | 'spark' | 'flower' | 'star';
  size: number;
  /** Sampled positions at fixed bake fps (30 Hz) for O(1) cold-seek evaluation */
  samples: Array<{ x: number; y: number; rot: number; scale: number; alpha: number }>;
}

export interface BakedEmitter {
  id: string;
  preset: MvV2ParticleEmitter['preset'];
  sampleRateHz: number;
  startSec: number;
  endSec: number;
  particles: BakedParticle[];
}

export interface AudioEnvelopeTable {
  sampleRateHz: number; // e.g. 60 Hz for smooth 60 fps reactivity
  durationSec: number;
  rms: number[]; // normalized 0..1
  low: number[]; // bass energy 0..1
  mid: number[]; // mid/melody energy 0..1
  high: number[]; // treble/transient energy 0..1
  beatTimes: number[];
  peakRms: number;
}

export interface MotionRenderPlanV2 {
  mv: typeof MV_V2_MAGIC;
  version: typeof MV_V2_VERSION;
  id: string;
  title: string;
  subtitle: string;
  author: string;
  seed: number;
  aspect: MvAspectRatio;
  fps: number;
  stageWidth: number;
  stageHeight: number;
  duration: number;
  motionStyle: MvV2MotionStyle;
  color: MvV2ColorSpec;
  post: MvV2PostFxSpec;
  camera: CameraTrack25D;
  beats: MvV2BeatMarker[];
  actors: MvV2Actor[];
  matchLinks: MvV2MatchLink[];
  bakedEmitters: BakedEmitter[];
  assets: MvV2AssetSlot[];
  audioEnvelopes: AudioEnvelopeTable;
  audioEventCount: number;
  hasAudioStem: boolean;
  bpm: number;
  diagnostics: Array<{
    level: 'error' | 'warning' | 'info';
    code: string;
    path: string;
    message: string;
  }>;
}

export interface EvaluatedActorState {
  actor: MvV2Actor;
  active: boolean;
  localTime: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  w: number;
  h: number;
  scaleX: number;
  scaleY: number;
  rotationDeg: number;
  opacity: number;
  blurPx: number;
  trimStart: number;
  trimEnd: number;
  trimOffset: number;
  morphProgress: number;
  progress: number;
  value: number;
  glow: number;
  expressionWeight: number;
  velocityX: number;
  velocityY: number;
  screenX: number;
  screenY: number;
  screenScale: number;
  depthBlurPx: number;
}

export interface EvaluatedCameraState {
  x: number;
  y: number;
  z: number;
  zoom: number;
  rollDeg: number;
  fov: number;
  focusDepth: number;
  aperture: number;
  shakeX: number;
  shakeY: number;
  driftX: number;
  driftY: number;
  speedPxPerSec: number;
}

export interface EvaluatedMatchLinkState {
  link: MvV2MatchLink;
  progress: number; // 0..1
  fromActor: EvaluatedActorState | null;
  toActor: EvaluatedActorState | null;
}

export interface EvaluatedFrameV2 {
  timeSec: number;
  clampedTimeSec: number;
  frameIndex: number;
  fps: number;
  duration: number;
  camera: EvaluatedCameraState;
  activeBeat: MvV2BeatMarker | null;
  actors: EvaluatedActorState[];
  activeMatchLinks: EvaluatedMatchLinkState[];
  audioSample: { rms: number; low: number; mid: number; high: number };
  warnings: string[];
  estimatedMotionEnergy: number; // scalar speed indicator for blur/audit
}
