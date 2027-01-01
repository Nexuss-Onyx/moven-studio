/**
 * MV2 Actors — Kinetic Typography Choreography Engine
 *
 * Pure deterministic solver computing per-word/char transforms, typewriter with
 * live backspace edits, tracking contraction, baseline mask slide, and blur sharpen.
 */

import { clamp01, Easing } from '../../math/curves';
import type { KineticTextPayload } from '../v2/schema';

export interface EvaluatedTextUnit {
  text: string;
  xOffset: number;
  yOffset: number;
  opacity: number;
  blurPx: number;
  scale: number;
  clipProgress: number; // 0..1 mask wipe
}

export interface EvaluatedKineticText {
  displayText: string;
  caretVisible: boolean;
  caretAtEnd: boolean;
  trackingExtraPx: number;
  units: EvaluatedTextUnit[];
  overallOpacity: number;
  isEditing: boolean;
}

/**
 * Evaluate live typewriter string with optional backspace-delete & retype edits.
 * Strictly deterministic for any cold seek `timeSec`.
 */
export function evaluateTypewriterWithEdits(
  payload: KineticTextPayload,
  timeSec: number
): { text: string; caretVisible: boolean; isEditing: boolean } {
  const start = payload.revealStartSec ?? 0;
  const cps = payload.charsPerSec ?? 22;
  const baseText = payload.text;

  if (timeSec < start) {
    return { text: '', caretVisible: payload.showCaret ?? false, isEditing: false };
  }

  let current = baseText.slice(0, Math.min(baseText.length, Math.floor((timeSec - start) * cps)));
  let isEditing = (timeSec - start) * cps < baseText.length;

  if (payload.edits && payload.edits.length > 0) {
    const sortedEdits = [...payload.edits].sort((a, b) => a.atSec - b.atSec);
    // Reconstruct state up through `timeSec` deterministically
    let buf = baseText;
    const baseDoneAt = start + baseText.length / cps;

    if (timeSec >= baseDoneAt) {
      current = buf;
      isEditing = false;
      for (const edit of sortedEdits) {
        if (timeSec < edit.atSec) break;
        const ecps = edit.charsPerSec ?? cps * 1.15;
        const delN = Math.max(0, edit.deleteCount ?? 0);
        const delDur = delN / (ecps * 1.35);
        const ins = edit.insert ?? '';
        const insDur = ins.length / ecps;
        const dt = timeSec - edit.atSec;

        if (dt < delDur) {
          const removed = Math.floor(dt * ecps * 1.35);
          current = buf.slice(0, Math.max(0, buf.length - removed));
          isEditing = true;
          break;
        }
        buf = buf.slice(0, Math.max(0, buf.length - delN));
        if (dt < delDur + insDur) {
          const added = Math.floor((dt - delDur) * ecps);
          current = buf + ins.slice(0, Math.min(ins.length, added));
          isEditing = true;
          break;
        }
        buf = buf + ins;
        current = buf;
        isEditing = false;
      }
    }
  }

  const blink = isEditing || Math.sin(timeSec * Math.PI * 2 * 1.15) > 0;
  return { text: current, caretVisible: Boolean(payload.showCaret && blink), isEditing };
}

export function evaluateKineticText(
  payload: KineticTextPayload,
  timeSec: number
): EvaluatedKineticText {
  const start = payload.revealStartSec ?? 0;
  const dur = Math.max(0.15, payload.revealDurationSec ?? 0.7);
  const mode = payload.revealMode;

  if (mode === 'typewriter') {
    const tw = evaluateTypewriterWithEdits(payload, timeSec);
    return {
      displayText: tw.text,
      caretVisible: tw.caretVisible,
      caretAtEnd: true,
      trackingExtraPx: 0,
      units: [
        {
          text: tw.text,
          xOffset: 0,
          yOffset: 0,
          opacity: 1,
          blurPx: 0,
          scale: 1,
          clipProgress: 1,
        },
      ],
      overallOpacity: 1,
      isEditing: tw.isEditing,
    };
  }

  if (mode === 'instant') {
    return {
      displayText: payload.text,
      caretVisible: false,
      caretAtEnd: false,
      trackingExtraPx: 0,
      units: [
        {
          text: payload.text,
          xOffset: 0,
          yOffset: 0,
          opacity: 1,
          blurPx: 0,
          scale: 1,
          clipProgress: 1,
        },
      ],
      overallOpacity: 1,
      isEditing: false,
    };
  }

  const rawProgress = clamp01((timeSec - start) / dur);

  if (mode === 'tracking_contract') {
    const e = Easing.sleekOut(rawProgress);
    return {
      displayText: payload.text,
      caretVisible: false,
      caretAtEnd: false,
      trackingExtraPx: (1 - e) * payload.fontSize * 0.28,
      units: [
        {
          text: payload.text,
          xOffset: 0,
          yOffset: (1 - e) * 18,
          opacity: e,
          blurPx: (1 - e) * 4,
          scale: 1 + (1 - e) * 0.04,
          clipProgress: 1,
        },
      ],
      overallOpacity: e,
      isEditing: false,
    };
  }

  if (mode === 'blur_sharpen') {
    const e = Easing.easeOutQuart(rawProgress);
    return {
      displayText: payload.text,
      caretVisible: false,
      caretAtEnd: false,
      trackingExtraPx: (1 - e) * 6,
      units: [
        {
          text: payload.text,
          xOffset: 0,
          yOffset: (1 - e) * 12,
          opacity: Math.min(1, e * 1.15),
          blurPx: (1 - e) * 14,
          scale: 1.04 - e * 0.04,
          clipProgress: 1,
        },
      ],
      overallOpacity: Math.min(1, e * 1.15),
      isEditing: false,
    };
  }

  // Word or char staggered reveal modes
  const isChar = mode === 'char_stagger_spring';
  const parts = isChar ? Array.from(payload.text) : payload.text.split(/\s+/).filter(Boolean);
  const count = Math.max(1, parts.length);
  const staggerSpan = count > 1 ? 0.58 : 0;

  const units: EvaluatedTextUnit[] = parts.map((part, idx) => {
    const unitStart = (idx / Math.max(1, count - 1)) * staggerSpan;
    const unitDur = Math.max(0.28, 1 - staggerSpan);
    const localU = clamp01((rawProgress - unitStart) / unitDur);
    const eased = isChar ? Easing.snappyPop(localU) : Easing.sleekOut(localU);
    return {
      text: part,
      xOffset: 0,
      yOffset: mode === 'baseline_rise' ? (1 - eased) * payload.fontSize * 0.65 : (1 - eased) * payload.fontSize * 0.95,
      opacity: clamp01(localU * 2.2),
      blurPx: (1 - clamp01(localU)) * (mode === 'word_mask_slide' ? 2 : 0),
      scale: isChar ? 0.85 + 0.15 * eased : 1,
      clipProgress: mode === 'word_mask_slide' ? Easing.sleekOut(localU) : 1,
    };
  });

  return {
    displayText: payload.text,
    caretVisible: false,
    caretAtEnd: false,
    trackingExtraPx: 0,
    units,
    overallOpacity: clamp01(rawProgress * 3),
    isEditing: false,
  };
}
