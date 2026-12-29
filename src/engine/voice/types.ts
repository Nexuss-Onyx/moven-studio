export type RhetoricalMethod =
  | 'narrative'
  | 'descriptive'
  | 'expository'
  | 'persuasive';

export type ScriptPurpose =
  | 'product_ad'
  | 'lesson_lecture'
  | 'documentary'
  | 'informative_formal';

export type DurationTarget =
  | 'short_45s'
  | 'standard_105s'
  | 'extended_240s'
  | 'deep_330s';

export type GeminiVoiceName = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export type TtsEngineModel = 'gemini-3.8-flash-tts' | 'gemini-3.8-flash-lite-tts';

export type AcousticSpaceId =
  | 'dry_booth'
  | 'intimate_studio'
  | 'warm_hall'
  | 'documentary_stage';

export type AmbientBedId =
  | 'pure_voice'
  | 'studio_room_tone'
  | 'cinema_pad'
  | 'warm_vinyl';

export type PauseIntent =
  | 'breath_catch'
  | 'thought_settle'
  | 'dramatic_turn'
  | 'scene_drift'
  | 'cadence_close';

export interface ProsodicMovement {
  id: string;
  label: string;
  /** Exact spoken text incorporating natural breathing/vocal tags for Gemini 3.8 TTS */
  spokenText: string;
  /** Clean readable display copy without engine markup */
  displayText: string;
  /** Continuous vocal direction passed via speech_metadata.style */
  voiceStyle: string;
  /** Emotional weight from 0 (hushed/reflective) to 1 (heightened/commanding) */
  emotionalIntensity: number;
  /** Relative speaking cadence hint */
  pace: 'measured' | 'conversational' | 'flowing' | 'brisk';
  /** Intentional silence duration following this movement (milliseconds) */
  intentionalPauseMs: number;
  /** Why the pause exists — never arbitrary timer waits */
  pauseIntent: PauseIntent;
  /** Creative detail or subtext added beyond the raw prompt */
  craftNote: string;
  /** Overlap crossfade used if stitched from multi-chunk PCM */
  crossfadeMs: number;
}

export interface MasteringSettings {
  space: AcousticSpaceId;
  bed: AmbientBedId;
  /** Low-shelf warmth around 140 Hz (dB, -4 to +6) */
  warmthDb: number;
  /** Presence boost around 3.2 kHz (dB, -4 to +6) */
  presenceDb: number;
  /** Air shelf around 10 kHz (dB, -4 to +6) */
  airDb: number;
  /** De-esser attenuation depth around 6.5 kHz (0 to 1) */
  deEsserAmount: number;
  /** Optical compressor drive / amount (0 to 1) */
  compressionAmount: number;
  /** Reverb wet mix (0 to 0.45) */
  roomMix: number;
  /** Ambient bed baseline level (0 to 0.4) */
  bedLevel: number;
  /** Sidechain ducking sensitivity when voice speaks (0 to 1) */
  bedDucking: number;
  /** Master output gain trim (dB, -6 to +4) */
  outputTrimDb: number;
  /** Master bypass to A/B raw TTS vs DSP mastered output */
  bypassDsp: boolean;
}

export interface VoiceScriptPlan {
  id: string;
  title: string;
  subtitle: string;
  topic: string;
  keyDetails: string;
  method: RhetoricalMethod;
  purpose: ScriptPurpose;
  durationTarget: DurationTarget;
  voiceName: GeminiVoiceName;
  ttsModel: TtsEngineModel;
  creativeDirection: {
    arcSummary: string;
    vocalPersona: string;
    pacingStrategy: string;
    detailsAddedBeyondPrompt: string[];
    emotionalCurve: number[];
  };
  movements: ProsodicMovement[];
  masteringPreset: MasteringSettings;
  estimatedDurationSec: number;
  createdAt: string;
  isDemo?: boolean;
}

export interface VoiceProfile {
  name: GeminiVoiceName;
  timbre: string;
  register: string;
  deliveryCharacter: string;
  bestPurposes: ScriptPurpose[];
  bestMethods: RhetoricalMethod[];
  defaultSpace: AcousticSpaceId;
  defaultWarmthDb: number;
  defaultPresenceDb: number;
}

export interface MovementTiming {
  id: string;
  label: string;
  startSec: number;
  endSec: number;
  pauseStartSec: number;
  pauseEndSec: number;
  pauseIntent: PauseIntent;
}

export interface LoudnessMetrics {
  peakDb: number;
  rmsDb: number;
  estimatedLufs: number;
  crestFactorDb: number;
  durationSec: number;
  sampleRate: number;
  channels: number;
}

export interface SynthesizedAudioAsset {
  planId: string;
  mimeType: string;
  wavBase64: string;
  sampleRate: number;
  durationSec: number;
  ttsModel: TtsEngineModel;
  voiceName: GeminiVoiceName;
  synthesisMode: 'unified_pass' | 'stitched_movements';
  movementTimings: MovementTiming[];
  metrics: LoudnessMetrics;
  generatedAt: string;
}

export interface ContinuityAudit {
  wordCount: number;
  estimatedSpeakingSec: number;
  totalIntentionalPauseSec: number;
  totalDurationSec: number;
  breathCueCount: number;
  movementCount: number;
  hasRoboticChopPatterns: boolean;
  warnings: string[];
  continuityScore: number;
  methodAlignmentNotes: string[];
}

export interface GenerateScriptRequest {
  idea: string;
  keyDetails: string;
  method: RhetoricalMethod;
  purpose: ScriptPurpose;
  durationTarget: DurationTarget;
  voiceName: GeminiVoiceName;
  ttsModel: TtsEngineModel;
  customDirection?: string;
}

export interface SynthesizeRequest {
  plan: VoiceScriptPlan;
  ttsModel?: TtsEngineModel;
  voiceName?: GeminiVoiceName;
}
