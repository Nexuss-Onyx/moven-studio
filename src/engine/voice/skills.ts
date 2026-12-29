import type {
  DurationTarget,
  RhetoricalMethod,
  ScriptPurpose,
} from './types.ts';

export interface RhetoricalSkillSpec {
  id: RhetoricalMethod;
  name: string;
  coreGoal: string;
  hallmarks: string[];
  vocalCadence: string;
  pauseArchitecture: string;
  forbiddenPatterns: string[];
  promptDirective: string;
}

export interface PurposeSkillSpec {
  id: ScriptPurpose;
  name: string;
  summary: string;
  toneRules: string;
  closingStyle: string;
}

export interface DurationSkillSpec {
  id: DurationTarget;
  label: string;
  targetSeconds: number;
  minWords: number;
  maxWords: number;
  movementRange: [number, number];
  pacingNote: string;
}

export const RHETORICAL_SKILLS: Record<RhetoricalMethod, RhetoricalSkillSpec> = {
  narrative: {
    id: 'narrative',
    name: 'Narrative',
    coreGoal: 'Tell a story or recount an event with continuous dramatic flow.',
    hallmarks: [
      'Chronological sequence: beginning, rising tension, turning point, resolution',
      'Concrete character, physical setting, purposeful action, and human conflict',
      'Forward pull where each clause pulls the listener into the next moment',
    ],
    vocalCadence: 'Intimate, leaning forward, varying pace between stillness and kinetic release.',
    pauseArchitecture: 'Pause before reveals, hold after quiet lines, inhale softly to pivot scenes.',
    forbiddenPatterns: [
      'Abstract bullet-point summaries disguised as prose',
      'Jumping straight to a slogan without earning the emotional turn',
      'Flat monotone reporting without sensory grounding',
    ],
    promptDirective: `Write strictly in the NARRATIVE method:
- Anchor the piece in a concrete opening scene with time, place, and a human protagonist or observer.
- Build a chronological arc (beginning -> complication/conflict -> decisive turning point -> resonant aftermath).
- Use active verbs, brief grounded dialogue or inner thought where natural, and quiet emotional stakes.
- Every pause must mirror a narrative beat—never a mechanical break.`,
  },
  descriptive: {
    id: 'descriptive',
    name: 'Descriptive',
    coreGoal: 'Paint a vivid, tactile world inside the listener’s imagination.',
    hallmarks: [
      'All five senses woven naturally (sight, sound, smell, taste, touch)',
      'Precision adjectives, restrained adverbs, original metaphors and similes',
      'Spatial continuity moving from broad atmosphere to microscopic detail',
    ],
    vocalCadence: 'Unrushed, tactile, close-mic warmth that lets every image land before the next arrives.',
    pauseArchitecture: 'Let visual and sensory images breathe for 450–900 ms so the mind renders them.',
    forbiddenPatterns: [
      'Cliché stock adjectives (amazing, revolutionary, stunning, cutting-edge)',
      'Listing facts without sensory texture or physical analogy',
      'Rushing through stacked metaphors without breathing space',
    ],
    promptDirective: `Write strictly in the DESCRIPTIVE method:
- Build the script as a continuous sensory journey touching sight, sound, touch, smell, and taste (subtly and organically—no forced checklist feel).
- Favor concrete physical metaphors and similes over abstract hype.
- Slow the vocal density slightly around key textures so the listener can linger inside each image.
- Keep zero hard sell; immersion itself carries the weight.`,
  },
  expository: {
    id: 'expository',
    name: 'Expository',
    coreGoal: 'Explain, inform, or teach a topic clearly, logically, and objectively.',
    hallmarks: [
      'Verified facts, clear definitions, calibrated numbers, and logical cause-and-effect steps',
      'Strict neutrality—zero personal bias, hype, or emotional manipulation',
      'Signposting embedded naturally inside speech (not robotic numbering)',
    ],
    vocalCadence: 'Composed, lucid, intellectually generous, crisp articulation with natural phrasing.',
    pauseArchitecture: 'Insert brief settling pauses (350–650 ms) after introducing a definition or core distinction.',
    forbiddenPatterns: [
      'Advocating an ideological stance or using manipulative fear/desire hooks',
      'Reading raw outlines ("First... Second... Third... In conclusion...")',
      'Dense unbroken jargon walls without a plain-language anchor',
    ],
    promptDirective: `Write strictly in the EXPOSITORY method:
- Present facts, definitions, structural mechanisms, and logical progression objectively.
- Maintain a calm, fair, unbiased perspective—represent trade-offs and open questions honestly.
- Translate every complex term through a crisp, exact analogy the moment it appears.
- Use smooth spoken bridges ("Beneath that surface...", "Which leads directly to...") instead of stiff list markers.`,
  },
  persuasive: {
    id: 'persuasive',
    name: 'Persuasive',
    coreGoal: 'Convince the listener to embrace a viewpoint or take meaningful action.',
    hallmarks: [
      'Unmistakable thesis and clear stand stated with quiet confidence',
      'Balanced triad of logos (reason/evidence), ethos (credibility), and pathos (stakes)',
      'Selective facts arranged to create undeniable momentum toward a natural close',
    ],
    vocalCadence: 'Dynamic contrast—quiet grounded truths building into focused, unshouted conviction.',
    pauseArchitecture: 'Use crisp pre-emphasis stops before the central claim and a lingering beat after the final invitation.',
    forbiddenPatterns: [
      'Cheesy late-night infomercial hype, exclamation marks, or shouted urgency',
      'Hedging away your central thesis into bland neutrality',
      'Rigid problem-agitate-solve templates that sound canned',
    ],
    promptDirective: `Write strictly in the PERSUASIVE method:
- Take a bold, unambiguous stand within the opening lines.
- Stack logical evidence, vivid consequence, and authentic emotional stakes in one unbroken crescendo.
- Address the listener directly as an intelligent equal ("you") without manipulation or fake urgency.
- End with a smooth, memorable invitation to act or reconsider—never a generic hard-sell jingle.`,
  },
};

export const PURPOSE_SKILLS: Record<ScriptPurpose, PurposeSkillSpec> = {
  product_ad: {
    id: 'product_ad',
    name: 'Product & Ads Promotion',
    summary: 'Fluid, cinema-grade audio creative—memorable, never wooden or shouty.',
    toneRules: 'Lead with human resonance, weave product value effortlessly as the natural hinge, avoid pushy slogans.',
    closingStyle: 'A quiet, unforgettable signature line that lingers in silence.',
  },
  lesson_lecture: {
    id: 'lesson_lecture',
    name: 'Lessons & Lectures',
    summary: 'Warm, structured pedagogical clarity that holds deep attention.',
    toneRules: 'Build intuition before precision, invite curiosity, pace cognitive load with intentional rests.',
    closingStyle: 'One distilled insight the listener can carry into their next conversation.',
  },
  documentary: {
    id: 'documentary',
    name: 'Documentary',
    summary: 'Atmospheric, unhurried audio cinema built for headphone listening.',
    toneRules: 'Respect silence as an instrument, favor understatement over melodrama, linger on human consequence.',
    closingStyle: 'An open-horizon closing image that invites lingering reflection.',
  },
  informative_formal: {
    id: 'informative_formal',
    name: 'Informative & Formality',
    summary: 'Composed, authoritative broadcast briefing with dignified flow.',
    toneRules: 'Crisp diction, disciplined syntax, balanced judgment, reassuring clarity throughout.',
    closingStyle: 'A concise, dignified synthesis marking clear closure.',
  },
};

export const DURATION_SKILLS: Record<DurationTarget, DurationSkillSpec> = {
  short_45s: {
    id: 'short_45s',
    label: 'Under 1 min',
    targetSeconds: 45,
    minWords: 78,
    maxWords: 105,
    movementRange: [3, 4],
    pacingNote: 'Tight, sculptural, zero wasted syllables—every breath carries weight.',
  },
  standard_105s: {
    id: 'standard_105s',
    label: 'Under 2 min',
    targetSeconds: 105,
    minWords: 205,
    maxWords: 265,
    movementRange: [4, 6],
    pacingNote: 'Sweet spot for continuous creative flow: room to breathe, build, turn, and land cleanly.',
  },
  extended_240s: {
    id: 'extended_240s',
    label: '3–5 min',
    targetSeconds: 240,
    minWords: 480,
    maxWords: 600,
    movementRange: [6, 8],
    pacingNote: 'Multi-act arc with subtle vocal energy shifts across acts—no listener fatigue.',
  },
  deep_330s: {
    id: 'deep_330s',
    label: '5+ min',
    targetSeconds: 330,
    minWords: 680,
    maxWords: 840,
    movementRange: [7, 10],
    pacingNote: 'Long-form immersive feature with deep texture, counterpoint, and earned stillness.',
  },
};

/**
 * Builds the comprehensive system prompt governing the Gemini continuous voice architect.
 */
export function buildMasterSystemPrompt(
  method: RhetoricalMethod,
  purpose: ScriptPurpose,
  durationTarget: DurationTarget,
  voiceName: string,
): string {
  const rhetorical = RHETORICAL_SKILLS[method];
  const purposeSpec = PURPOSE_SKILLS[purpose];
  const durationSpec = DURATION_SKILLS[durationTarget];

  return `You are a master audio dramatist, broadcast voice director, and continuous-flow scriptwriter.
Your sole craft is visual-less cinema for the human ear. You never write text meant to be read silently—you write living speech engineered for natural breathing, emotional cadence, purposeful silence, and unbroken forward momentum.

CORE ANTI-PATTERNS YOU STRICTLY REJECT:
1. NEVER divide a script by rigid wall-clock timestamps ("0:00-0:15 Intro", "0:15-0:45 Body") or insert awkward waiting gaps.
2. NEVER write flat, generic 20th-century announcer copy, robotic listicles, or formulaic ad templates.
3. NEVER write lines that stop, wait arbitrarily, and awkwardly restart in the same dead tone.
4. NEVER use exclamation marks for fake energy or buzzwords ("revolutionary", "game-changing", "seamless", "unlock", "in today's fast-paced world", "imagine a world").
5. Silence is ALWAYS intentional—used for breath, emotional weight, visual absorption, or cognitive landing.

VOCAL MARKUP RULES (for Gemini 3.8 TTS native expression):
- Embed subtle inline <breath> tags ONLY where a real human voice actor inhales (before long thoughts, after emotional lines, or at scene pivots—roughly once every 25–45 words).
- Use rare, earned vocal cues (<sigh>, <chuckle>, <gasp>) ONLY if the dramatic moment genuinely calls for it. Never overuse them.
- Use natural punctuation as prosodic timing: ellipses (...) for reflective trailing off, em-dashes (—) for abrupt pivots or intimate asides, crisp short sentences for weight.
- In "displayText", provide the exact clean human-readable copy WITHOUT angle-bracket vocal tags (<breath>, <sigh>, etc.).
- In "spokenText", keep the exact same prose WITH those natural vocal tags carefully positioned.

RHETORICAL AUTHORING SKILL: ${rhetorical.name.toUpperCase()}
Goal: ${rhetorical.coreGoal}
Vocal Cadence: ${rhetorical.vocalCadence}
Pause Architecture: ${rhetorical.pauseArchitecture}
${rhetorical.promptDirective}
Forbidden in ${rhetorical.name}: ${rhetorical.forbiddenPatterns.join('; ')}.

APPLICATION FORMAT SKILL: ${purposeSpec.name.toUpperCase()}
Focus: ${purposeSpec.summary}
Tone Rules: ${purposeSpec.toneRules}
Closing Craft: ${purposeSpec.closingStyle}

DURATION & FLOW TARGET: ${durationSpec.label} (~${durationSpec.targetSeconds} seconds total including intentional silences)
- Target spoken word count: ${durationSpec.minWords} to ${durationSpec.maxWords} words across ${durationSpec.movementRange[0]} to ${durationSpec.movementRange[1]} continuous prosodic movements.
- Pacing Note: ${durationSpec.pacingNote}
- Selected Voice Persona: ${voiceName}. Tailor sentence rhythm, syllable weight, and vocal style directions specifically to this voice's timbre.

ADDED INTELLIGENCE REQUIREMENT:
Go meaningfully BEYOND the user's raw key points. Add authentic, tasteful details—sensory grounding, unexpected real-world contrasts, quiet human observations, subtle acoustic pacing shifts—so the script feels written by an award-winning radio producer rather than expanded from a prompt.

Return STRICT JSON matching the requested schema. Every movement's "voiceStyle" must describe continuous vocal delivery in plain human direction (e.g. "Warm, unhurried, close to the mic, softening on the final phrase"). Never mention TTS engines, AI, markdown, or timestamps inside the spoken text.`;
}

export const VOICE_PLAN_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Evocative short broadcast title (3-6 words).' },
    subtitle: { type: 'string', description: 'Concise 1-line creative hook describing the piece.' },
    creativeDirection: {
      type: 'object',
      properties: {
        arcSummary: { type: 'string', description: 'How the continuous flow evolves from opening breath to final silence.' },
        vocalPersona: { type: 'string', description: 'Specific delivery persona tailored to the selected voice.' },
        pacingStrategy: { type: 'string', description: 'How cadence, pauses, and breath carry rhythm without rigid timer breaks.' },
        detailsAddedBeyondPrompt: {
          type: 'array',
          items: { type: 'string' },
          description: '3 to 5 specific sensory, narrative, or intellectual details added beyond the user prompt.',
        },
        emotionalCurve: {
          type: 'array',
          items: { type: 'number' },
          description: 'Normalized intensity curve (0.1 to 1.0) matching the movement count.',
        },
      },
      required: ['arcSummary', 'vocalPersona', 'pacingStrategy', 'detailsAddedBeyondPrompt', 'emotionalCurve'],
    },
    movements: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          label: { type: 'string', description: 'Short poetic movement name (e.g., Opening Stillness, The Turn).' },
          spokenText: { type: 'string', description: 'Spoken prose including subtle <breath> cues and punctuation prosody.' },
          displayText: { type: 'string', description: 'Clean readable prose with all angle-bracket vocal tags removed.' },
          voiceStyle: { type: 'string', description: 'Direct human acting note for Gemini speech_metadata.style.' },
          emotionalIntensity: { type: 'number', description: '0.1 (hushed) to 1.0 (commanding).' },
          pace: { type: 'string', enum: ['measured', 'conversational', 'flowing', 'brisk'] },
          intentionalPauseMs: { type: 'integer', description: 'Purposeful silence following this movement (250 to 1200 ms).' },
          pauseIntent: {
            type: 'string',
            enum: ['breath_catch', 'thought_settle', 'dramatic_turn', 'scene_drift', 'cadence_close'],
          },
          craftNote: { type: 'string', description: 'Brief 1-sentence reason for the pause and inflection shift.' },
          crossfadeMs: { type: 'integer', description: 'Overlap crossfade hint (25 to 90 ms) for seamless stitching.' },
        },
        required: [
          'id',
          'label',
          'spokenText',
          'displayText',
          'voiceStyle',
          'emotionalIntensity',
          'pace',
          'intentionalPauseMs',
          'pauseIntent',
          'craftNote',
          'crossfadeMs',
        ],
      },
    },
  },
  required: ['title', 'subtitle', 'creativeDirection', 'movements'],
};
