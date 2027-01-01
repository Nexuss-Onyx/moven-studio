/**
 * Moven Script Format — `.mvs` v1.0.0 Schema & JSON Schema Contract
 *
 * `.mvs` is the meaning/script source layer:
 * - Owns: script, narration, on-screen text, visual intent, tone, audience,
 *   key facts, beat order, pause/landing intent, and asset hints.
 * - Does NOT own: frame math, render code, animation engine state, or export encoding.
 */

export const MVS_MAGIC = 'MVS1' as const;
export const MVS_VERSION = '1.0.0' as const;

export const MVS_SCENE_ROLES = [
  'hook',
  'build',
  'tension',
  'turn',
  'proof',
  'climax',
  'resolve',
] as const;

export type MvsSceneRole = (typeof MVS_SCENE_ROLES)[number];

export const MVS_METHODS = ['narrative', 'descriptive', 'expository', 'persuasive'] as const;
export type MvsMethod = (typeof MVS_METHODS)[number];

export const MVS_PURPOSES = [
  'product_ad',
  'lesson_lecture',
  'documentary',
  'informative_formality',
] as const;
export type MvsPurpose = (typeof MVS_PURPOSES)[number];

export const MVS_PAUSE_INTENTS = [
  'none',
  'breath_catch',
  'thought_settle',
  'dramatic_turn',
  'scene_drift',
  'landing_hold',
] as const;
export type MvsPauseIntent = (typeof MVS_PAUSE_INTENTS)[number];

export const MVS_EMPHASIS_LEVELS = ['quiet', 'warm', 'steady', 'bright', 'tense', 'triumphant'] as const;
export type MvsEmphasisLevel = (typeof MVS_EMPHASIS_LEVELS)[number];

export const MVS_ASSET_HINT_KINDS = [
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
export type MvsAssetHintKind = (typeof MVS_ASSET_HINT_KINDS)[number];

export interface MvsBrief {
  idea: string;
  audience: string;
  keyDetails: string;
  brandName?: string;
  collaboratorName?: string;
  tagline?: string;
}

export interface MvsIntent {
  method: MvsMethod;
  purpose: MvsPurpose;
  toneKeywords: string[];
  corePromise: string;
  emotionalArc: string;
}

export interface MvsPronunciationNote {
  term: string;
  pronunciation: string;
}

export interface MvsVoiceConfig {
  voiceName?: string;
  language?: string;
  paceNotes?: string;
  pronunciationNotes?: MvsPronunciationNote[];
}

export interface MvsNarration {
  /** Spoken delivery text (may contain prosody cues like <breath> or <pause:400ms>) */
  spokenText: string;
  /** Clean viewer-readable text without spoken-only markup tags */
  displayText: string;
}

export interface MvsOnScreenText {
  headline?: string;
  subtitle?: string;
  caption?: string;
}

export interface MvsAssetHint {
  id?: string;
  kind: MvsAssetHintKind;
  description: string;
  mood?: string;
  required?: boolean;
}

export interface MvsScene {
  id: string;
  label: string;
  role: MvsSceneRole;
  narration: MvsNarration;
  onScreenText: MvsOnScreenText;
  visualIntent: string;
  pauseIntent: MvsPauseIntent;
  emphasis: MvsEmphasisLevel;
  notes?: string;
  assetHints: MvsAssetHint[];
}

export interface MvsCaptionsConfig {
  enabled: boolean;
  styleHint?: 'editorial_clean' | 'cinema_lower_third' | 'minimal_center' | 'lecture_crisp';
}

export interface MvsMetadata {
  createdAt: string;
  updatedAt: string;
  authoringSource: 'human' | 'ai_director' | 'fixture' | 'import' | 'studio';
  revision?: number;
  tags?: string[];
}

export interface MvsDocument {
  mvs: typeof MVS_MAGIC;
  version: typeof MVS_VERSION;
  id: string;
  title: string;
  subtitle: string;
  brief: MvsBrief;
  intent: MvsIntent;
  voice: MvsVoiceConfig;
  scenes: MvsScene[];
  captions: MvsCaptionsConfig;
  metadata: MvsMetadata;
}

export type MvsDiagnosticLevel = 'error' | 'warning' | 'info';

export interface MvsDiagnostic {
  level: MvsDiagnosticLevel;
  code: string;
  path: string;
  reason: string;
}

export interface MvsValidationResult {
  ok: boolean;
  diagnostics: MvsDiagnostic[];
}

export interface MvsParseResult {
  ok: boolean;
  document: MvsDocument | null;
  diagnostics: MvsDiagnostic[];
}

export interface MvsScenePlanBeat {
  index: number;
  sceneId: string;
  label: string;
  role: MvsSceneRole;
  spokenText: string;
  displayText: string;
  headline: string;
  subtitle: string;
  caption: string;
  visualIntent: string;
  pauseIntent: MvsPauseIntent;
  emphasis: MvsEmphasisLevel;
  notes: string;
  assetHints: MvsAssetHint[];
  estimatedSpeakingSec: number;
  suggestedPauseSec: number;
}

export interface MvsScenePlan {
  mvsId: string;
  mvsVersion: string;
  title: string;
  subtitle: string;
  method: MvsMethod;
  purpose: MvsPurpose;
  toneKeywords: string[];
  corePromise: string;
  emotionalArc: string;
  audience: string;
  brandName?: string;
  collaboratorName?: string;
  tagline?: string;
  voice: MvsVoiceConfig;
  captions: MvsCaptionsConfig;
  beats: MvsScenePlanBeat[];
  totalEstimatedSec: number;
}

/**
 * Portable JSON Schema (Draft 2020-12) for AI authoring & external validators.
 */
export const MVS_JSON_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://moven.studio/schemas/mvs-v1.schema.json',
  title: 'Moven Script Document (.mvs v1)',
  type: 'object',
  additionalProperties: false,
  required: ['mvs', 'version', 'id', 'title', 'subtitle', 'brief', 'intent', 'voice', 'scenes', 'captions', 'metadata'],
  properties: {
    mvs: { const: MVS_MAGIC },
    version: { const: MVS_VERSION },
    id: { type: 'string', minLength: 1 },
    title: { type: 'string', minLength: 1 },
    subtitle: { type: 'string' },
    brief: {
      type: 'object',
      additionalProperties: false,
      required: ['idea', 'audience', 'keyDetails'],
      properties: {
        idea: { type: 'string', minLength: 1 },
        audience: { type: 'string', minLength: 1 },
        keyDetails: { type: 'string' },
        brandName: { type: 'string' },
        collaboratorName: { type: 'string' },
        tagline: { type: 'string' },
      },
    },
    intent: {
      type: 'object',
      additionalProperties: false,
      required: ['method', 'purpose', 'toneKeywords', 'corePromise', 'emotionalArc'],
      properties: {
        method: { enum: [...MVS_METHODS] },
        purpose: { enum: [...MVS_PURPOSES] },
        toneKeywords: { type: 'array', items: { type: 'string' }, minItems: 1 },
        corePromise: { type: 'string', minLength: 1 },
        emotionalArc: { type: 'string', minLength: 1 },
      },
    },
    voice: {
      type: 'object',
      additionalProperties: false,
      properties: {
        voiceName: { type: 'string' },
        language: { type: 'string' },
        paceNotes: { type: 'string' },
        pronunciationNotes: {
          type: 'array',
          items: {
            type: 'object',
            required: ['term', 'pronunciation'],
            properties: {
              term: { type: 'string', minLength: 1 },
              pronunciation: { type: 'string', minLength: 1 },
            },
          },
        },
      },
    },
    scenes: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'label', 'role', 'narration', 'onScreenText', 'visualIntent', 'pauseIntent', 'emphasis', 'assetHints'],
        properties: {
          id: { type: 'string', minLength: 1 },
          label: { type: 'string', minLength: 1 },
          role: { enum: [...MVS_SCENE_ROLES] },
          narration: {
            type: 'object',
            required: ['spokenText', 'displayText'],
            properties: {
              spokenText: { type: 'string' },
              displayText: { type: 'string' },
            },
          },
          onScreenText: {
            type: 'object',
            properties: {
              headline: { type: 'string' },
              subtitle: { type: 'string' },
              caption: { type: 'string' },
            },
          },
          visualIntent: { type: 'string', minLength: 1 },
          pauseIntent: { enum: [...MVS_PAUSE_INTENTS] },
          emphasis: { enum: [...MVS_EMPHASIS_LEVELS] },
          notes: { type: 'string' },
          assetHints: {
            type: 'array',
            items: {
              type: 'object',
              required: ['kind', 'description'],
              properties: {
                id: { type: 'string' },
                kind: { enum: [...MVS_ASSET_HINT_KINDS] },
                description: { type: 'string', minLength: 1 },
                mood: { type: 'string' },
                required: { type: 'boolean' },
              },
            },
          },
        },
      },
    },
    captions: {
      type: 'object',
      additionalProperties: false,
      required: ['enabled'],
      properties: {
        enabled: { type: 'boolean' },
        styleHint: { enum: ['editorial_clean', 'cinema_lower_third', 'minimal_center', 'lecture_crisp'] },
      },
    },
    metadata: {
      type: 'object',
      additionalProperties: false,
      required: ['createdAt', 'updatedAt', 'authoringSource'],
      properties: {
        createdAt: { type: 'string', minLength: 1 },
        updatedAt: { type: 'string', minLength: 1 },
        authoringSource: { enum: ['human', 'ai_director', 'fixture', 'import', 'studio'] },
        revision: { type: 'integer', minimum: 1 },
        tags: { type: 'array', items: { type: 'string' } },
      },
    },
  },
} as const;
