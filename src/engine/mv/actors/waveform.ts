/**
 * MV2 Actors — Audio-Reactive Waveform & Morphing Tick/Radial Dial Evaluator
 */

import { evalKeyframes } from '../primitives/splines';
import { buildMorphingRulerTicks, computeWaveformBars, type RulerTickGeom } from '../vector/parametric';
import type { WaveformActorPayload } from '../v2/schema';

export interface EvaluatedWaveform {
  bars: number[];
  visibleCount: number;
  dialMorph: number;
  ticks: RulerTickGeom[];
}

export function evaluateWaveform(
  payload: WaveformActorPayload,
  timeSec: number,
  audioSample: { rms: number; low: number; mid: number; high: number },
  actorW: number
): EvaluatedWaveform {
  const visibleCount = Math.max(
    1,
    Math.min(
      payload.barCount,
      Math.round(evalKeyframes(payload.visibleCountTrack, timeSec, payload.barCount, 'keyframed'))
    )
  );
  const bars = computeWaveformBars(
    payload.barCount,
    timeSec,
    audioSample,
    payload.audioReactivity ?? 0.72,
    payload.minHeight ?? 14,
    (payload.maxHeight ?? 130) * (payload.energyScale ?? 1)
  );
  const dialMorph = evalKeyframes(payload.dialMorphTrack, timeSec, 0, 'keyframed');
  const ticks =
    payload.mode === 'ruler_ticks' || payload.mode === 'radial_dial'
      ? buildMorphingRulerTicks(
          payload.barCount,
          actorW,
          payload.dialRadius ?? Math.min(actorW * 0.34, 190),
          dialMorph,
          5,
          14,
          30
        )
      : [];

  return { bars, visibleCount, dialMorph, ticks };
}
