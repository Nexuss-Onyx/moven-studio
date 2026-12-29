/**
 * Moven Motion Design Video Taxonomy & Industry Pattern Standards
 *
 * Autonomous AI agents select a VideoType blueprint to ensure pacing,
 * emotional contrast, transition density, and duration align with elite
 * motion design craftsmanship (not generic slideshows).
 */

import { VideoType } from './schema';

export interface VideoTypeStandard {
  type: VideoType;
  label: string;
  idealDurationSec: [number, number];
  maxCutsPer10s: number;
  arcPattern: string[];
  recommendedBpm: [number, number];
  cameraStyle: string;
  transitionLanguage: string;
  description: string;
}

export const VIDEO_TAXONOMY: Record<VideoType, VideoTypeStandard> = {
  storytelling: {
    type: 'storytelling',
    label: 'Storytelling',
    idealDurationSec: [28, 58],
    maxCutsPer10s: 3.2,
    arcPattern: ['hook', 'tension', 'build', 'turn', 'climax', 'resolve'],
    recommendedBpm: [96, 122],
    cameraStyle: 'Continuous spatial pullback + intimate close-ups + shared-element morphs',
    transitionLanguage: 'Iris wipes, velocity-matched zooms, light-to-dark emotional contrast cuts',
    description: 'Continuous narrative arc that turns an idea or product into a cohesive, emotionally paced visual film.',
  },
  product_launch: {
    type: 'product_launch',
    label: 'Product Launch',
    idealDurationSec: [18, 45],
    maxCutsPer10s: 4.5,
    arcPattern: ['hook', 'build', 'proof', 'climax', 'resolve'],
    recommendedBpm: [116, 134],
    cameraStyle: 'Dynamic snap-pans with crisp spring settles and UI depth planes',
    transitionLanguage: 'Mask sweeps, kinetic type wipes, rhythmic beat cuts',
    description: 'High-energy optimistic showcase spotlighting core capabilities, precision, and brand promise.',
  },
  descriptive: {
    type: 'descriptive',
    label: 'Descriptive / Explainer',
    idealDurationSec: [25, 58],
    maxCutsPer10s: 2.8,
    arcPattern: ['hook', 'build', 'proof', 'resolve'],
    recommendedBpm: [90, 112],
    cameraStyle: 'Steady architectural framing with clear diagram morphs and callouts',
    transitionLanguage: 'Smooth element handoffs, morphing containers, gentle cross-fades',
    description: 'Clarifies complex systems through visual metaphors, progressive diagrams, and calm pacing.',
  },
  kinetic_typography: {
    type: 'kinetic_typography',
    label: 'Kinetic Typography',
    idealDurationSec: [12, 40],
    maxCutsPer10s: 6.0,
    arcPattern: ['hook', 'build', 'climax', 'resolve'],
    recommendedBpm: [122, 148],
    cameraStyle: 'Locked optical center with dramatic scale/tracking pulses',
    transitionLanguage: 'Word-mask pushes, cursor transforms, baseline slides',
    description: 'Expressive type-driven cadence locked tightly to voiceover syllables and percussion hits.',
  },
  data_narrative: {
    type: 'data_narrative',
    label: 'Data Narrative',
    idealDurationSec: [20, 55],
    maxCutsPer10s: 3.0,
    arcPattern: ['hook', 'proof', 'turn', 'resolve'],
    recommendedBpm: [98, 118],
    cameraStyle: 'Controlled parallax tracking along timelines and growing spline curves',
    transitionLanguage: 'Counter morphs, bar-to-line expansions, axis zooms',
    description: 'Turns metrics and milestones into exhilarating visual momentum with tabular spring counters.',
  },
  logo_ident: {
    type: 'logo_ident',
    label: 'Logo Ident',
    idealDurationSec: [3, 8],
    maxCutsPer10s: 5.0,
    arcPattern: ['hook', 'climax', 'resolve'],
    recommendedBpm: [110, 130],
    cameraStyle: 'Centered geometric elegance with subtle overshoot pop',
    transitionLanguage: 'Shape morph, radial bloom, instant crisp lockup',
    description: 'Signature sonic and geometric sting for intros, outros, and autonomous brand tags.',
  },
};

export const VIDEO_TYPE_LIST: VideoTypeStandard[] = Object.values(VIDEO_TAXONOMY);
