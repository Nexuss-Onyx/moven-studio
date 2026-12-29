import type {
  ContinuityAudit,
  MovementTiming,
  ProsodicMovement,
  RhetoricalMethod,
  VoiceScriptPlan,
} from './types.ts';

const PACE_WPM: Record<ProsodicMovement['pace'], number> = {
  measured: 126,
  conversational: 146,
  flowing: 138,
  brisk: 162,
};

const BREATH_TAG_REGEX = /<(breath|sigh|gasp|chuckle|laugh)>/gi;
const ROBOTIC_PATTERNS: RegExp[] = [
  /\b\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2}\b/,
  /\b(in conclusion|to summarize|moving on to point|number one|number two|first of all|secondly|thirdly)\b/i,
  /\b(in today's fast-paced world|revolutionary|game-changing|unlock the power|cutting-edge|don't miss out|act now)\b/i,
];

export function stripVocalTags(text: string): string {
  return text
    .replace(BREATH_TAG_REGEX, '')
    .replace(/\|[a-z]+\|/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();
}

export function countWords(text: string): number {
  const clean = stripVocalTags(text);
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

export function countBreathCues(text: string): number {
  const matches = text.match(BREATH_TAG_REGEX);
  return matches ? matches.length : 0;
}

export function estimateMovementSpeakingSec(movement: ProsodicMovement): number {
  const words = countWords(movement.spokenText);
  const wpm = PACE_WPM[movement.pace] ?? 140;
  const baseSec = (words / wpm) * 60;
  // Subtle micro-pauses from internal punctuation
  const ellipses = (movement.spokenText.match(/\.\.\./g) ?? []).length * 0.42;
  const dashes = (movement.spokenText.match(/—/g) ?? []).length * 0.22;
  const breaths = countBreathCues(movement.spokenText) * 0.28;
  return Math.max(0.8, baseSec + ellipses + dashes + breaths);
}

export function estimatePlanDurationSec(movements: ProsodicMovement[]): number {
  return movements.reduce((acc, m) => {
    return acc + estimateMovementSpeakingSec(m) + m.intentionalPauseMs / 1000;
  }, 0);
}

export function analyzeContinuity(plan: Pick<VoiceScriptPlan, 'method' | 'movements'>): ContinuityAudit {
  const warnings: string[] = [];
  const methodAlignmentNotes: string[] = [];

  let wordCount = 0;
  let breathCueCount = 0;
  let estimatedSpeakingSec = 0;
  let totalIntentionalPauseSec = 0;
  let hasRoboticChopPatterns = false;

  for (const m of plan.movements) {
    wordCount += countWords(m.spokenText);
    breathCueCount += countBreathCues(m.spokenText);
    estimatedSpeakingSec += estimateMovementSpeakingSec(m);
    totalIntentionalPauseSec += Math.max(0, m.intentionalPauseMs) / 1000;

    for (const pattern of ROBOTIC_PATTERNS) {
      if (pattern.test(m.spokenText)) {
        hasRoboticChopPatterns = true;
        warnings.push(`Movement "${m.label}" contains formulaic phrasing matched by ${pattern.source}.`);
      }
    }

    if (m.intentionalPauseMs > 1600 && m.pauseIntent !== 'cadence_close' && m.pauseIntent !== 'scene_drift') {
      warnings.push(`Movement "${m.label}" holds a ${m.intentionalPauseMs} ms pause; consider trimming to avoid dead air.`);
    }
  }

  if (wordCount > 80 && breathCueCount === 0) {
    warnings.push('No explicit breathing cues detected; adding subtle <breath> marks improves continuous human realism.');
  }

  const pauseRatio = totalIntentionalPauseSec / Math.max(1, estimatedSpeakingSec + totalIntentionalPauseSec);
  if (pauseRatio > 0.28) {
    warnings.push('Silence ratio exceeds 28% of total runtime; pacing may feel overly segmented.');
  }

  // Rhetorical alignment heuristic checks
  const fullText = plan.movements.map((m) => stripVocalTags(m.displayText)).join(' ');
  const methodChecks: Record<RhetoricalMethod, { note: string; pass: boolean }> = {
    narrative: {
      note: 'Chronological scene & human action anchors detected',
      pass: /\b(walked|stood|looked|remember|morning|night|evening|room|desk|moment|then|until)\b/i.test(fullText),
    },
    descriptive: {
      note: 'Multi-sensory texture & figurative imagery detected',
      pass: /\b(like|as if|warm|cold|hum|glow|scent|taste|silver|glass|breath|shadow|light|quiet|weight|salt|metal)\b/i.test(fullText),
    },
    expository: {
      note: 'Objective definition & structured reasoning language detected',
      pass: /\b(means|defined|system|because|data|measure|percent|process|framework|distinction|however|unlike)\b/i.test(fullText),
    },
    persuasive: {
      note: 'Clear thesis & direct listener appeal detected',
      pass: /\b(you|your|must|matter|choose|decide|future|difference|because|truth|question|not|instead)\b/i.test(fullText),
    },
  };

  const check = methodChecks[plan.method];
  if (check.pass) {
    methodAlignmentNotes.push(check.note);
  } else {
    warnings.push(`Strengthen ${plan.method} markers for sharper rhetorical distinction.`);
  }

  if (!hasRoboticChopPatterns) {
    methodAlignmentNotes.push('No rigid timestamp cuts or cliché ad transitions found.');
  }
  if (breathCueCount > 0) {
    methodAlignmentNotes.push(`${breathCueCount} organic breath/vocal cues integrated across ${plan.movements.length} movements.`);
  }

  let score = 100;
  if (hasRoboticChopPatterns) score -= 24;
  score -= Math.min(20, warnings.length * 6);
  if (breathCueCount === 0 && wordCount > 60) score -= 12;
  score = Math.max(20, Math.min(100, Math.round(score)));

  return {
    wordCount,
    estimatedSpeakingSec: Number(estimatedSpeakingSec.toFixed(1)),
    totalIntentionalPauseSec: Number(totalIntentionalPauseSec.toFixed(1)),
    totalDurationSec: Number((estimatedSpeakingSec + totalIntentionalPauseSec).toFixed(1)),
    breathCueCount,
    movementCount: plan.movements.length,
    hasRoboticChopPatterns,
    warnings,
    continuityScore: score,
    methodAlignmentNotes,
  };
}

/**
 * Formats movements into Gemini 3.8 TTS input blocks using native speech_metadata annotations.
 * Passing all movements together in one interaction preserves unbroken room/timbre continuity.
 */
export function buildGeminiTtsInputBlocks(
  movements: ProsodicMovement[],
  useFlashExpressiveTags: boolean,
): Array<{
  type: 'text';
  text: string;
  annotations: Array<{ type: 'speech_metadata'; style: string }>;
}> {
  return movements.map((m) => {
    const text = useFlashExpressiveTags ? m.spokenText.trim() : stripVocalTags(m.spokenText);
    const pauseHint =
      m.intentionalPauseMs >= 800
        ? ' End with a lingering reflective pause.'
        : m.intentionalPauseMs >= 500
          ? ' Leave a natural resting breath at the end.'
          : ' Flow smoothly onward without abrupt stop.';

    return {
      type: 'text',
      text,
      annotations: [
        {
          type: 'speech_metadata',
          style: `${m.voiceStyle.trim()} Pace: ${m.pace}.${pauseHint}`,
        },
      ],
    };
  });
}

/**
 * Estimates per-movement time windows mapped proportionally onto an actual rendered audio duration
 * (when Gemini synthesizes the full continuous script in a single unified pass).
 */
export function mapEstimatedMovementTimings(
  movements: ProsodicMovement[],
  actualTotalSec: number,
): MovementTiming[] {
  const estSpeaking = movements.map((m) => estimateMovementSpeakingSec(m));
  const estPauses = movements.map((m) => Math.max(0.15, m.intentionalPauseMs / 1000));
  const estTotal = estSpeaking.reduce((a, b) => a + b, 0) + estPauses.reduce((a, b) => a + b, 0);
  const scale = estTotal > 0 ? actualTotalSec / estTotal : 1;

  let cursor = 0;
  return movements.map((m, idx) => {
    const startSec = cursor;
    const speakDur = estSpeaking[idx] * scale;
    const pauseDur = estPauses[idx] * scale;
    const pauseStartSec = startSec + speakDur;
    const endSec = idx === movements.length - 1 ? actualTotalSec : pauseStartSec + pauseDur;
    cursor = endSec;
    return {
      id: m.id,
      label: m.label,
      startSec: Number(startSec.toFixed(3)),
      endSec: Number(endSec.toFixed(3)),
      pauseStartSec: Number(Math.min(pauseStartSec, endSec).toFixed(3)),
      pauseEndSec: Number(endSec.toFixed(3)),
      pauseIntent: m.pauseIntent,
    };
  });
}
