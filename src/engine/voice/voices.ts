import type {
  GeminiVoiceName,
  MasteringSettings,
  RhetoricalMethod,
  ScriptPurpose,
  VoiceProfile,
} from './types.ts';

/**
 * Curated catalog of free-tier Gemini 3.8 TTS voice personas.
 * Tuned for natural continuous broadcasting rather than robotic dictation.
 */
export const VOICE_PROFILES: VoiceProfile[] = [
  {
    name: 'Charon',
    timbre: 'Grounded, resonant baritone with warm lower-mid chest tone',
    register: 'Low-Mid',
    deliveryCharacter: 'Measured authority, documentary gravitas, unhurried breath phrasing',
    bestPurposes: ['documentary', 'informative_formal', 'lesson_lecture'],
    bestMethods: ['expository', 'narrative'],
    defaultSpace: 'documentary_stage',
    defaultWarmthDb: 1.5,
    defaultPresenceDb: 1.8,
  },
  {
    name: 'Kore',
    timbre: 'Clear, velvet alto with articulated consonants and close-mic intimacy',
    register: 'Mid-Alto',
    deliveryCharacter: 'Composure, warmth, intelligent conversational elegance',
    bestPurposes: ['product_ad', 'lesson_lecture', 'informative_formal'],
    bestMethods: ['descriptive', 'expository', 'persuasive'],
    defaultSpace: 'intimate_studio',
    defaultWarmthDb: 1.0,
    defaultPresenceDb: 2.2,
  },
  {
    name: 'Fenrir',
    timbre: 'Textured, kinetic tenor-baritone with crisp persuasive edge',
    register: 'Mid-Low',
    deliveryCharacter: 'Forward momentum, sharp contrast between whisper and conviction',
    bestPurposes: ['product_ad', 'documentary'],
    bestMethods: ['persuasive', 'narrative'],
    defaultSpace: 'intimate_studio',
    defaultWarmthDb: 2.0,
    defaultPresenceDb: 2.5,
  },
  {
    name: 'Zephyr',
    timbre: 'Airy, lyrical timbre with luminous upper harmonics',
    register: 'Mid-High',
    deliveryCharacter: 'Sensory imagery, fluid cadence, contemplative warmth',
    bestPurposes: ['documentary', 'product_ad', 'lesson_lecture'],
    bestMethods: ['descriptive', 'narrative'],
    defaultSpace: 'warm_hall',
    defaultWarmthDb: 0.8,
    defaultPresenceDb: 1.4,
  },
  {
    name: 'Puck',
    timbre: 'Agile, bright conversational voice with lively inflection range',
    register: 'Mid',
    deliveryCharacter: 'Engaging curiosity, crisp rhythmic pivots, approachable clarity',
    bestPurposes: ['product_ad', 'lesson_lecture'],
    bestMethods: ['persuasive', 'narrative', 'expository'],
    defaultSpace: 'dry_booth',
    defaultWarmthDb: 0.5,
    defaultPresenceDb: 2.0,
  },
];

export function getVoiceProfile(name: GeminiVoiceName): VoiceProfile {
  return VOICE_PROFILES.find((v) => v.name === name) ?? VOICE_PROFILES[1];
}

export function recommendVoice(
  method: RhetoricalMethod,
  purpose: ScriptPurpose,
): GeminiVoiceName {
  let best = VOICE_PROFILES[0];
  let bestScore = -1;
  for (const profile of VOICE_PROFILES) {
    let score = 0;
    if (profile.bestMethods.includes(method)) score += 2;
    if (profile.bestPurposes.includes(purpose)) score += 2;
    if (score > bestScore) {
      bestScore = score;
      best = profile;
    }
  }
  return best.name;
}

export function buildDefaultMastering(
  method: RhetoricalMethod,
  purpose: ScriptPurpose,
  voiceName: GeminiVoiceName,
): MasteringSettings {
  const profile = getVoiceProfile(voiceName);

  const spaceByPurpose: Record<ScriptPurpose, MasteringSettings['space']> = {
    product_ad: 'intimate_studio',
    lesson_lecture: 'dry_booth',
    documentary: 'documentary_stage',
    informative_formal: 'warm_hall',
  };

  const bedByMethod: Record<RhetoricalMethod, MasteringSettings['bed']> = {
    narrative: 'cinema_pad',
    descriptive: 'warm_vinyl',
    expository: 'studio_room_tone',
    persuasive: 'cinema_pad',
  };

  const roomMixBySpace: Record<MasteringSettings['space'], number> = {
    dry_booth: 0.04,
    intimate_studio: 0.1,
    warm_hall: 0.16,
    documentary_stage: 0.18,
  };

  const space = spaceByPurpose[purpose] ?? profile.defaultSpace;
  const bed = purpose === 'informative_formal' ? 'studio_room_tone' : bedByMethod[method];

  return {
    space,
    bed,
    warmthDb: profile.defaultWarmthDb,
    presenceDb: profile.defaultPresenceDb,
    airDb: method === 'descriptive' ? 2.4 : 1.5,
    deEsserAmount: 0.45,
    compressionAmount: purpose === 'product_ad' ? 0.62 : 0.45,
    roomMix: roomMixBySpace[space],
    bedLevel: bed === 'studio_room_tone' ? 0.06 : 0.14,
    bedDucking: 0.8,
    outputTrimDb: 0,
    bypassDsp: false,
  };
}
