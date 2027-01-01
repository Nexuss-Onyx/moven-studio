/**
 * Moven Standard Format — `.mvn` Single-File Specification (v1.0.0)
 *
 * A `.mvn` file is a self-contained, deterministic motion design bundle combining:
 * 1. Format Header & Integrity Checksum (MVN1 magic, semver, FNV-1a 64-bit-folded hash)
 * 2. Video Taxonomy Classification & Target Export Envelope (360p -> 8K, 24 -> 120fps)
 * 3. Declarative Scene Graph & Act Timeline (compiled into sweep-line IntervalIndex)
 * 4. Procedural Motion Expressions (TypeScript-compatible curve/spring/spline presets)
 * 5. Voiceover & Procedural Audio/Foley Cue Sheet
 * 6. Asset Manifest (ready for external Moven-Assets repository search/resolve)
 */

import type { CompiledScore } from '../audio/score';
import type {
  CompiledAssetEntry,
  CompiledCaptionEntry,
  MotionRenderPlan,
  MvAspectRatio,
  MvExportProfile,
  MvProgram,
} from '../mv/schema';
import type {
  AssetCreditRecord,
  AudioEnvelopeTable,
  MediaAuditMetrics,
  MotionRenderPlanV2,
  MvProgramV2,
  MvV2AssetKind,
  ResolvedAssetManifest,
} from '../mv/v2/schema';
import type { FilmAuditReport } from './auditor';

export const MVN_MAGIC = 'MVN2';
export const MVN_VERSION = '2.3.0';

export interface MvnChapter {
  id: string;
  title: string;
  t: number;
}

/**
 * Standardized motion design video archetypes.
 */
export type VideoType =
  | 'storytelling'
  | 'product_launch'
  | 'descriptive'
  | 'kinetic_typography'
  | 'data_narrative'
  | 'logo_ident';

export type RenderBackendPreset = 'generic_scene_graph';

export type ResolutionId = '360p' | '480p' | '720p' | '1080p' | '1440p' | '2160p' | '4320p';

export interface ResolutionPreset {
  id: ResolutionId;
  label: string;
  tier: string;
  width: number;
  height: number;
  recommendedBitrateMbps: number;
}

export const RESOLUTION_PRESETS: ResolutionPreset[] = [
  { id: '360p', label: '360p', tier: 'Standard', width: 640, height: 360, recommendedBitrateMbps: 1.5 },
  { id: '480p', label: '480p', tier: 'Standard', width: 854, height: 480, recommendedBitrateMbps: 3 },
  { id: '720p', label: '720p', tier: 'HD', width: 1280, height: 720, recommendedBitrateMbps: 6 },
  { id: '1080p', label: '1080p', tier: 'Full HD', width: 1920, height: 1080, recommendedBitrateMbps: 12 },
  { id: '1440p', label: '1440p', tier: '2K QHD', width: 2560, height: 1440, recommendedBitrateMbps: 24 },
  { id: '2160p', label: '2160p', tier: '4K UHD', width: 3840, height: 2160, recommendedBitrateMbps: 48 },
  { id: '4320p', label: '4320p', tier: '8K Master', width: 7680, height: 4320, recommendedBitrateMbps: 120 },
];

export const FPS_PRESETS = [24, 30, 48, 60, 120] as const;
export type FpsPreset = (typeof FPS_PRESETS)[number];

export type QualityTier = 'normal' | 'high' | 'ultra' | 'master';

export const QUALITY_MULTIPLIERS: Record<QualityTier, { label: string; bitrateFactor: number; dprScale: number }> = {
  normal: { label: 'Normal', bitrateFactor: 0.7, dprScale: 1 },
  high: { label: 'High', bitrateFactor: 1.0, dprScale: 1 },
  ultra: { label: 'Ultra', bitrateFactor: 1.6, dprScale: 1.25 },
  master: { label: 'Master', bitrateFactor: 2.5, dprScale: 1.5 },
};

export type VoiceFlavorId =
  | 'storyteller_warm'
  | 'minimalist_narrator'
  | 'optimistic_founder'
  | 'documentary_deep'
  | 'playful_guide'
  | 'crisp_broadcast';

export interface VoiceCue {
  id: string;
  start: number;
  end: number;
  text: string;
  flavor?: VoiceFlavorId;
  emphasis?: 'calm' | 'bright' | 'warm' | 'tense' | 'triumphant';
}

export type SoundCueType =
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

export interface SoundCue {
  id: string;
  time: number;
  type: SoundCueType;
  gain?: number;
  pitch?: number; // multiplier
}

export type TransitionType =
  | 'cut'
  | 'emerald_wipe'
  | 'iris_zoom_out'
  | 'camera_pull'
  | 'hard_obsidian'
  | 'sunrise_bloom'
  | 'iris_cream_clear'
  | 'cross_morph';

export interface MvnTrackKeyframe {
  t: number;
  v: number;
}

export interface MvnSceneAct {
  id: string;
  title: string;
  role: 'hook' | 'tension' | 'build' | 'proof' | 'turn' | 'climax' | 'resolve';
  start: number;
  end: number;
  /** Optional negative pre-roll seconds so Frame 0 thumbnail is already legible */
  preRollSec?: number;
  transitionIn: TransitionType;
  subtitle?: string;
  palette: {
    bg: string;
    primary: string;
    accent: string;
    ink: string;
  };
  /** Optional smooth C² spline tracks evaluated in O(log n) */
  tracks?: Record<string, MvnTrackKeyframe[]>;
}

export interface MvnAssetRef {
  id: string;
  kind: 'font' | 'vector' | 'image' | 'video' | 'audio' | 'shader' | 'lut' | MvV2AssetKind;
  query: string;
  source: 'procedural' | 'moven-assets' | 'inline';
  uri?: string;
  fallbackPreset?: string;
}

export interface MvnScriptRef {
  id: string;
  version: string;
  title: string;
  mvsChecksum?: string;
}

export interface MvnSourceProgram {
  id: string;
  title: string;
  subtitle: string;
  type: VideoType;
  /** Rendering engine preset. Only the data-driven scene graph renderer is supported. */
  rendererPreset: RenderBackendPreset;
  /** Explicit versioned render engine id */
  engineId?: 'moven-render-plan-v1' | 'moven-render-plan-v2' | 'generic_scene_graph';
  duration: number; // Content-driven extent (no artificial runtime ceiling)
  bpm: number;
  aspect: MvAspectRatio;
  defaultResolution: ResolutionId;
  defaultFps: FpsPreset;
  seed: number;
  author: string;
  voiceFlavor: VoiceFlavorId;
  languagePreset: 'moven-dsl-ts' | 'moven-frame-v1' | 'declarative-json';
  /** Studio pipeline stage: rough cut vs finalized master */
  stage?: 'rough' | 'final';
  /** Listener-friendly chapter markers for scrubber/screen readers */
  chapters?: MvnChapter[];
  /** Compiled deterministic beat-grid musical score & foley */
  score?: CompiledScore;
  acts: MvnSceneAct[];
  voiceCues: VoiceCue[];
  soundCues: SoundCue[];
  assets: MvnAssetRef[];
  /** Optional lineage reference to source `.mvs` script */
  scriptRef?: MvnScriptRef;
  /** Optional Stage 1 `.mv` source program compiled into this bundle */
  motionProgram?: MvProgram;
  /** Optional Stage 1 v2 continuous `.mv` source program */
  motionProgramV2?: MvProgramV2;
  /** Optional export profile metadata */
  exportProfile?: MvExportProfile;
  /** Custom DSL expression header representing the programmable frame code */
  sourceCode: string;
  palette: {
    cream: string;
    ink: string;
    emerald: string;
    emeraldLight: string;
    amber: string;
    cyan: string;
    indigo: string;
    violet: string;
    obsidian: string;
    sunriseTop: string;
    sunriseMid: string;
    sunriseGold: string;
  };
}

/**
 * Compiled bytecode instruction emitted into the single `.mvn` bundle.
 */
export interface MvnBytecodeOp {
  op: 'SCENE_ENTER' | 'SCENE_EXIT' | 'TRANSITION' | 'AUDIO_CUE' | 'VOICE_CUE' | 'SPLINE_EVAL' | 'ASSET_BIND';
  t: number;
  targetId: string;
  payload?: string | number;
}

/**
 * Precomputed C² spline table cached in serialized form inside `.mvn`.
 */
export interface SerializedSpline {
  key: string;
  xs: number[];
  ys: number[];
  b: number[];
  c: number[];
  d: number[];
}

export interface CompiledMvnMetrics {
  actCount: number;
  voiceCueCount: number;
  soundCueCount: number;
  assetCount: number;
  bytecodeOpCount: number;
  splineTableCount: number;
  layerCount: number;
  captionCount: number;
  compiledBytes: number;
  complexityClass: 'O(n log n) compile / O(log n + m) frame';
}

export interface CompiledMvnFile {
  magic: typeof MVN_MAGIC;
  version: typeof MVN_VERSION;
  checksum: string;
  compiledAt: string;
  engineId?: 'moven-render-plan-v1' | 'moven-render-plan-v2' | 'generic_scene_graph';
  program: MvnSourceProgram;
  /** Stage 1 deterministic motion render plan (authoritative for preview & export) */
  renderPlan?: MotionRenderPlan;
  /** Stage 1 v2 continuous world render plan (preferred when present) */
  renderPlanV2?: MotionRenderPlanV2;
  /** Frame-indexed RMS/band energy envelopes extracted from offline audio render */
  audioEnvelopes?: AudioEnvelopeTable;
  /** Quantitative 10-gate anti-slideshow audit metrics */
  motionAuditMetrics?: {
    persistentActorRatio: number;
    avgCameraSpeed: number;
    depthPlaneCount: number;
    matchLinkCount: number;
    kineticTextRatio: number;
    deadHoldSec: number;
    uniqueActorKinds: number;
    hasAudioStem: boolean;
  };
  /** Resolved asset slot manifest entries with fallback status */
  assetManifest?: CompiledAssetEntry[];
  /** Stage 2 content-addressed resolved local asset manifest (offline-ready) */
  resolvedAssets?: ResolvedAssetManifest;
  /** Stage 2 license & attribution credit records */
  credits?: AssetCreditRecord[];
  /** Stage 2 media, licensing, resolution, and loudness audit metrics */
  mediaAuditMetrics?: MediaAuditMetrics;
  /** Normalized caption track for frame renderer & export subtitles */
  captionTrack?: CompiledCaptionEntry[];
  /** Export profile defaults carried inside the bundle */
  exportProfile?: MvExportProfile;
  /** Optional lineage reference to source `.mvs` script */
  scriptRef?: MvnScriptRef;
  ops: MvnBytecodeOp[];
  splines: SerializedSpline[];
  audit: FilmAuditReport;
  metrics: CompiledMvnMetrics;
}

export interface MvnDiagnostic {
  level: 'error' | 'warning' | 'info';
  code: string;
  message: string;
}

export interface MvnCompileResult {
  ok: boolean;
  bundle: CompiledMvnFile | null;
  diagnostics: MvnDiagnostic[];
}
