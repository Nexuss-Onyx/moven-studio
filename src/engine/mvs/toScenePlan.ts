/**
 * Moven Script Format — `.mvs` -> `MvsScenePlan` mapping
 *
 * Transforms normalized script meaning into an ordered sequence of motion-ready beats,
 * preserving role order, narration, on-screen text, pause/emphasis intent, and asset hints.
 */

import { normalizeMvs, stripSpokenMarkup } from './parser';
import type { MvsDocument, MvsPauseIntent, MvsScenePlan, MvsScenePlanBeat } from './schema';

const PAUSE_SEC_BY_INTENT: Record<MvsPauseIntent, number> = {
  none: 0.25,
  breath_catch: 0.45,
  thought_settle: 0.7,
  dramatic_turn: 0.9,
  scene_drift: 0.8,
  landing_hold: 1.15,
};

function estimateWords(text: string): number {
  const clean = stripSpokenMarkup(text);
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

export function estimateSceneSpeakingSec(text: string, purpose: MvsDocument['intent']['purpose']): number {
  const words = estimateWords(text);
  if (words === 0) return 0;
  const wpm =
    purpose === 'documentary'
      ? 118
      : purpose === 'lesson_lecture'
        ? 128
        : purpose === 'informative_formality'
          ? 126
          : 138;
  return Number(((words / wpm) * 60).toFixed(2));
}

export function mvsToScenePlan(doc: MvsDocument): MvsScenePlan {
  const normalized = normalizeMvs(doc);

  const beats: MvsScenePlanBeat[] = normalized.scenes.map((scene, index) => {
    const cleanDisplay = scene.narration.displayText || stripSpokenMarkup(scene.narration.spokenText);
    const estSpeak = estimateSceneSpeakingSec(scene.narration.spokenText || cleanDisplay, normalized.intent.purpose);
    const pauseSec = PAUSE_SEC_BY_INTENT[scene.pauseIntent] ?? 0.45;
    const isClosing = index === normalized.scenes.length - 1;
    const minBeatSec = isClosing ? 3.6 : 2.8;
    const effectiveSpeak = Math.max(estSpeak, minBeatSec - pauseSec);

    return {
      index,
      sceneId: scene.id,
      label: scene.label,
      role: scene.role,
      spokenText: scene.narration.spokenText,
      displayText: cleanDisplay,
      headline: scene.onScreenText.headline || scene.label,
      subtitle: scene.onScreenText.subtitle || '',
      caption: scene.onScreenText.caption || cleanDisplay,
      visualIntent: scene.visualIntent,
      pauseIntent: scene.pauseIntent,
      emphasis: scene.emphasis,
      notes: scene.notes || '',
      assetHints: scene.assetHints.map((h) => ({ ...h })),
      estimatedSpeakingSec: Number(effectiveSpeak.toFixed(2)),
      suggestedPauseSec: Number(pauseSec.toFixed(2)),
    };
  });

  const totalEstimatedSec = Number(
    beats.reduce((sum, b) => sum + b.estimatedSpeakingSec + b.suggestedPauseSec, 0).toFixed(2)
  );

  return {
    mvsId: normalized.id,
    mvsVersion: normalized.version,
    title: normalized.title,
    subtitle: normalized.subtitle,
    method: normalized.intent.method,
    purpose: normalized.intent.purpose,
    toneKeywords: [...normalized.intent.toneKeywords],
    corePromise: normalized.intent.corePromise,
    emotionalArc: normalized.intent.emotionalArc,
    audience: normalized.brief.audience,
    brandName: normalized.brief.brandName,
    collaboratorName: normalized.brief.collaboratorName,
    tagline: normalized.brief.tagline,
    voice: { ...normalized.voice },
    captions: { ...normalized.captions },
    beats,
    totalEstimatedSec,
  };
}
