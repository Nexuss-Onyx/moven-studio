import type { AssetMood } from '../../services/assetsApi';
import type { DurationTarget } from '../voice/types';
import { stripVocalTags } from '../voice/prosody';
import type { MotionStylePreset, StudioProject } from './types';

export interface ProjectAssetQuery {
  prompt: string;
  mood: AssetMood;
  aspectRatio: '16:9' | '9:16' | '1:1' | '4:5';
  hex: string;
  durationSec: number;
  includeLive: boolean;
}

export interface ProjectGeneratorUrls {
  lutCubeUrl: string;
  backgroundSvgUrl: string;
  overlaySvgUrl: string;
  grainSvgUrl: string;
  displacementSvgUrl: string;
  patternSvgUrl: string;
  sfxUrls: {
    whoosh: string;
    impact: string;
    pop: string;
    click: string;
    chime: string;
  };
  ambienceUrl: string;
}

const MOOD_BY_MOTION_STYLE: Record<MotionStylePreset, AssetMood> = {
  optimistic_daylight: 'clean',
  kinetic_editorial: 'editorial',
  atmospheric_story: 'cinematic',
  clean_geometric: 'minimal',
};

const HEX_BY_MOTION_STYLE: Record<MotionStylePreset, string> = {
  optimistic_daylight: '38d962',
  kinetic_editorial: '14b86e',
  atmospheric_story: '7c3aed',
  clean_geometric: '22c55e',
};

const DURATION_SEC_BY_TARGET: Record<DurationTarget, number> = {
  short_45s: 45,
  standard_105s: 105,
  extended_240s: 240,
  deep_330s: 300,
};

const LUT_BY_MOOD: Record<AssetMood, string> = {
  cinematic: 'teal-orange-cinema',
  clean: 'nordic-clean-saas',
  energetic: 'commercial-punch',
  minimal: 'matte-fade-studio',
  editorial: 'warm-editorial-daylight',
  dark: 'noir-high-contrast',
};

const BG_BY_MOOD: Record<AssetMood, string> = {
  cinematic: 'diagonal-aurora',
  clean: 'mesh-glow',
  energetic: 'radial-spotlight',
  minimal: 'perspective-grid',
  editorial: 'topographic-contours',
  dark: 'orbital-rings',
};

const OVERLAY_BY_MOOD: Record<AssetMood, string> = {
  cinematic: 'anamorphic-flare',
  clean: 'dust-motes',
  energetic: 'prism-streak',
  minimal: 'vignette-cinema',
  editorial: 'light-leak-warm',
  dark: 'smoke-plume',
};

const DISPLACEMENT_BY_MOOD: Record<AssetMood, string> = {
  cinematic: 'radial-ripple',
  clean: 'wave-h',
  energetic: 'rgb-split-bars',
  minimal: 'wave-v',
  editorial: 'turbulence',
  dark: 'scan-glitch',
};

const AMBIENCE_BY_MOOD: Record<AssetMood, string> = {
  cinematic: 'wind-ambience',
  clean: 'room-tone',
  energetic: 'city-hum',
  minimal: 'room-tone',
  editorial: 'rain-ambience',
  dark: 'vinyl-crackle',
};

/**
 * Pure mapper translating a StudioProject into a live Moven Assets shot-kit bundle query.
 */
export function buildProjectAssetQuery(
  project: Pick<StudioProject, 'brief' | 'decision' | 'mvnProgram'>,
  includeLive = false,
): ProjectAssetQuery {
  const mood = MOOD_BY_MOTION_STYLE[project.decision.motionStyle] ?? 'clean';
  const hex = HEX_BY_MOTION_STYLE[project.decision.motionStyle] ?? '38d962';
  const rawPrompt = `${project.brief.brandName || 'Moven'} ${project.brief.tagline || ''} ${project.brief.idea || ''}`
    .replace(/\s+/g, ' ')
    .trim();
  const prompt = (rawPrompt || 'modern motion film').slice(0, 240);
  const rawDuration =
    project.mvnProgram?.duration ||
    DURATION_SEC_BY_TARGET[project.decision.durationTarget] ||
    45;
  const durationSec = Math.max(5, Math.min(300, Math.round(rawDuration)));

  return {
    prompt,
    mood,
    aspectRatio: project.decision.aspect === '9:16' || project.decision.aspect === '1:1'
      ? project.decision.aspect
      : '16:9',
    hex,
    durationSec,
    includeLive,
  };
}

/**
 * Builds deterministic relative URLs pointing to the integrated /api/v1/generators/* endpoints
 * for any StudioProject without requiring a network round-trip first.
 */
export function buildProjectGeneratorUrls(
  project: Pick<StudioProject, 'brief' | 'decision' | 'mvnProgram'>,
): ProjectGeneratorUrls {
  const q = buildProjectAssetQuery(project, false);
  const lut = LUT_BY_MOOD[q.mood];
  const bg = BG_BY_MOOD[q.mood];
  const overlay = OVERLAY_BY_MOOD[q.mood];
  const disp = DISPLACEMENT_BY_MOOD[q.mood];
  const amb = AMBIENCE_BY_MOOD[q.mood];

  return {
    lutCubeUrl: `/api/v1/generators/lut/${lut}.cube`,
    backgroundSvgUrl: `/api/v1/generators/background/${bg}.svg?c1=${encodeURIComponent(`#${q.hex}`)}`,
    overlaySvgUrl: `/api/v1/generators/overlay/${overlay}.svg`,
    grainSvgUrl: '/api/v1/generators/noise.svg?freq=0.9&octaves=3&opacity=0.16',
    displacementSvgUrl: `/api/v1/generators/displacement/${disp}.svg`,
    patternSvgUrl: '/api/v1/generators/pattern/dot-grid.svg',
    sfxUrls: {
      whoosh: '/api/v1/generators/sfx/whoosh.wav?duration=0.75',
      impact: '/api/v1/generators/sfx/impact.wav?duration=1.2',
      pop: '/api/v1/generators/sfx/pop.wav',
      click: '/api/v1/generators/sfx/click.wav',
      chime: '/api/v1/generators/sfx/chime.wav',
    },
    ambienceUrl: `/api/v1/generators/sfx/${amb}.wav?duration=5`,
  };
}

/**
 * Converts a project's continuous script movements into caption cue lines for /api/v1/generators/captions.
 */
export function buildCaptionLinesFromProject(
  project: Pick<StudioProject, 'script' | 'mvnProgram'>,
): Array<{ startSec: number; endSec: number; text: string }> {
  const movements = project.script.movements ?? [];
  const totalSec = Math.max(10, project.mvnProgram.duration || 60);
  if (movements.length === 0) return [];

  const step = totalSec / movements.length;
  return movements
    .map((mv, idx) => {
      const startSec = Number((idx * step).toFixed(2));
      const endSec = Number(Math.max(startSec + 0.5, (idx + 1) * step - 0.15).toFixed(2));
      const text = stripVocalTags(mv.displayText || mv.spokenText || '').trim().slice(0, 400);
      return { startSec, endSec, text };
    })
    .filter((line) => line.text.length > 0);
}
