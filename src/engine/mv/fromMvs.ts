/**
 * Moven Authoring Pipeline — `.mvs` + Decisions -> `.mv` Program Builder
 *
 * Maps normalized `.mvs` script meaning into a complete, deterministic,
 * validated `.mv` motion program with ZERO hardcoded demo story content.
 */

import { mvsToScenePlan, normalizeMvs, type MvsDocument } from '../mvs';
import {
  MV_MAGIC,
  MV_VERSION,
  type MvAspectRatio,
  type MvAssetSlot,
  type MvPalette,
  type MvProgram,
  type MvResolutionId,
  type MvScene,
  type MvSoundCue,
  type MvTypography,
  type MvVoiceCue,
} from './schema';
import { buildSceneLayersFromTemplate, buildTemplateCamera, selectTemplateTransition } from './templates';

export interface MvBuildDecisions {
  aspect?: MvAspectRatio;
  fps?: number;
  resolution?: MvResolutionId;
  bpm?: number;
  seed?: number;
  stage?: 'rough' | 'final';
  motionStyle?: 'editorial' | 'kinetic' | 'atmospheric' | 'geometric';
  palette?: Partial<MvPalette>;
  typography?: Partial<MvTypography>;
  author?: string;
  includeCaptions?: boolean;
  /** Optional explicit per-scene timing overrides (e.g. from real spoken audio in later stages) */
  sceneTimings?: Array<{ sceneId: string; startSec: number; endSec: number }>;
  exportQuality?: 'normal' | 'high' | 'ultra' | 'master';
  exportFormat?: 'mp4' | 'webm';
}

const DEFAULT_PALETTES: Record<NonNullable<MvBuildDecisions['motionStyle']>, MvPalette> = {
  editorial: {
    bg: '#F7F5F0',
    surface: '#EFECE5',
    primary: '#1A5C45',
    accent: '#C98A2E',
    ink: '#171917',
    muted: '#525852',
    highlight: '#E2D6BF',
    indigo: '#1B243A',
    obsidian: '#0E1211',
  },
  kinetic: {
    bg: '#F9F8F6',
    surface: '#ECEFF2',
    primary: '#0F9D67',
    accent: '#D97706',
    ink: '#141518',
    muted: '#525965',
    highlight: '#D9F5E8',
    indigo: '#1E293B',
    obsidian: '#0B0D10',
  },
  atmospheric: {
    bg: '#F3F1EC',
    surface: '#E6E4DC',
    primary: '#236B58',
    accent: '#B57B40',
    ink: '#1C1B18',
    muted: '#5A5851',
    highlight: '#D4E2DA',
    indigo: '#1D223B',
    obsidian: '#0C0E12',
  },
  geometric: {
    bg: '#FAFAFA',
    surface: '#F0F1F3',
    primary: '#1E7A50',
    accent: '#D48A1E',
    ink: '#18181B',
    muted: '#52525B',
    highlight: '#E4E7EB',
    indigo: '#1F2937',
    obsidian: '#09090B',
  },
};

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h % 900000) + 100000;
}

/**
 * Build a deterministic `.mv` v1 program from an `.mvs` document + optional director decisions.
 */
export function buildMvFromMvs(doc: MvsDocument, decisions: MvBuildDecisions = {}): MvProgram {
  const normalized = normalizeMvs(doc);
  const plan = mvsToScenePlan(normalized);

  const motionStyle: MvProgram['style']['motionStyle'] =
    decisions.motionStyle ??
    (normalized.intent.purpose === 'documentary'
      ? 'atmospheric'
      : normalized.intent.purpose === 'product_ad'
        ? 'kinetic'
        : normalized.intent.purpose === 'lesson_lecture'
          ? 'geometric'
          : 'editorial');

  const palette: MvPalette = {
    ...DEFAULT_PALETTES[motionStyle],
    ...(decisions.palette ?? {}),
  };

  const typography: MvTypography = {
    displayFont: decisions.typography?.displayFont ?? '"Space Grotesk", "DM Sans", "Inter", sans-serif',
    bodyFont: decisions.typography?.bodyFont ?? '"DM Sans", "Inter", system-ui, sans-serif',
    monoFont: decisions.typography?.monoFont ?? '"JetBrains Mono", "IBM Plex Mono", monospace',
    titleWeight: decisions.typography?.titleWeight ?? 700,
    bodyWeight: decisions.typography?.bodyWeight ?? 400,
  };

  const aspect: MvAspectRatio = decisions.aspect ?? '16:9';
  const fps = decisions.fps ?? 30;
  const resolution: MvResolutionId = decisions.resolution ?? '720p';
  const bpm =
    decisions.bpm ??
    (normalized.intent.purpose === 'documentary'
      ? 88
      : normalized.intent.purpose === 'product_ad'
        ? 104
        : normalized.intent.purpose === 'lesson_lecture'
          ? 94
          : 96);
  const seed = decisions.seed ?? hashSeed(`${normalized.id}|${normalized.title}|${motionStyle}`);

  const assets: MvAssetSlot[] = [];
  const scenes: MvScene[] = [];
  const voiceCues: MvVoiceCue[] = [];
  const soundCues: MvSoundCue[] = [];

  // Optional music bed slot
  const musicSlotId = 'slot-music-bed';
  assets.push({
    id: musicSlotId,
    kind: 'audio_music',
    query: `${normalized.intent.purpose} ${normalized.intent.toneKeywords.slice(0, 3).join(' ')}`,
    tags: [...normalized.intent.toneKeywords, normalized.intent.purpose],
    source: 'procedural',
    fallback: {
      mode: 'hide',
      label: 'Procedural score bed',
    },
    required: false,
  });

  let cursor = 0;
  plan.beats.forEach((beat, idx) => {
    const isFirst = idx === 0;
    const isLast = idx === plan.beats.length - 1;
    const override = decisions.sceneTimings?.find((t) => t.sceneId === beat.sceneId);
    const minHold = isLast ? 3.8 : 2.8;

    const start = Number((override ? Math.max(cursor, override.startSec) : cursor).toFixed(2));
    const rawDuration = override
      ? Math.max(minHold, override.endSec - start)
      : Math.max(minHold, beat.estimatedSpeakingSec + beat.suggestedPauseSec);
    const end = Number((start + rawDuration).toFixed(2));
    const duration = Number((end - start).toFixed(2));
    cursor = end;

    // Declare primary visual asset slot if the scene provides a visual/image/video hint
    const visualHint = beat.assetHints.find((h) => h.kind === 'video' || h.kind === 'image');
    let sceneVisualSlotId: string | undefined;
    if (visualHint) {
      sceneVisualSlotId = `slot-${beat.sceneId}-visual`;
      assets.push({
        id: sceneVisualSlotId,
        kind: visualHint.kind,
        query: visualHint.description,
        tags: [beat.role, visualHint.mood ?? 'neutral', ...normalized.intent.toneKeywords.slice(0, 2)],
        source: 'unresolved',
        fallback: {
          mode: 'procedural_frame',
          label: visualHint.description.slice(0, 48),
          color: palette.surface,
          secondaryColor: palette.primary,
        },
        required: Boolean(visualHint.required),
      });
    }

    const prevRole = idx > 0 ? plan.beats[idx - 1].role : null;
    const transitionIn = selectTemplateTransition(beat.role, prevRole, beat.pauseIntent);

    const layers = buildSceneLayersFromTemplate({
      sceneId: beat.sceneId,
      role: beat.role,
      duration,
      eyebrow: beat.role,
      headline: beat.headline || beat.label,
      subtitle: beat.subtitle,
      caption: beat.caption,
      assetSlotId: sceneVisualSlotId,
      assetSlotKind: visualHint?.kind === 'video' ? 'video' : 'image',
      palette,
      typography,
      isFirst,
      isLast,
    });

    const voiceCueId = `vc-${idx + 1}`;
    const soundCueId = `sc-${idx + 1}`;

    if (beat.displayText.trim()) {
      voiceCues.push({
        id: voiceCueId,
        sceneId: beat.sceneId,
        textRef: beat.displayText,
        start,
        end: Number(Math.min(end, start + Math.max(1.2, beat.estimatedSpeakingSec)).toFixed(2)),
        emphasis: beat.emphasis,
        voiceName: normalized.voice.voiceName,
      });
    }

    soundCues.push({
      id: soundCueId,
      sceneId: beat.sceneId,
      type: isFirst ? 'type_click' : isLast ? 'brand_resolve' : beat.role === 'climax' ? 'sunrise_swell' : 'chime_bloom',
      at: Number((start + 0.08).toFixed(2)),
      gain: beat.role === 'climax' ? 0.62 : 0.42,
    });

    scenes.push({
      id: beat.sceneId,
      label: beat.label,
      role: beat.role,
      start,
      end,
      preRollSec: isFirst ? 0.5 : undefined,
      transitionIn,
      paletteOverride: beat.role === 'turn' ? { bg: palette.indigo } : beat.role === 'climax' ? { bg: palette.obsidian } : undefined,
      layers,
      camera: buildTemplateCamera(beat.role, duration),
      cueRefs: beat.displayText.trim() ? [voiceCueId, soundCueId] : [soundCueId],
      notes: beat.visualIntent,
    });
  });

  return {
    mv: MV_MAGIC,
    version: MV_VERSION,
    meta: {
      id: normalized.id,
      title: normalized.title,
      subtitle: normalized.subtitle,
      author: decisions.author ?? normalized.brief.collaboratorName ?? normalized.brief.brandName ?? '',
      seed,
      aspect,
      fps,
      resolution,
      stage: decisions.stage ?? 'rough',
      mvsRef: {
        id: normalized.id,
        version: normalized.version,
        title: normalized.title,
      },
    },
    style: {
      palette,
      typography,
      motionStyle,
      safeArea: false,
      showChrome: true,
      grainAmount: motionStyle === 'atmospheric' ? 0.03 : 0.015,
    },
    timeline: {
      durationMode: 'content',
      scenes,
    },
    assets,
    audio: {
      voiceCues,
      soundCues,
      music: {
        trackSlot: musicSlotId,
        bpm,
        startSec: 0,
        gain: 0.34,
        duckUnderVoiceDb: -9,
        fadeInSec: 0.8,
        fadeOutSec: 1.6,
      },
    },
    exports: {
      format: decisions.exportFormat ?? 'mp4',
      quality: decisions.exportQuality ?? 'normal',
      resolution,
      fps,
      includeAudio: true,
    },
  };
}
