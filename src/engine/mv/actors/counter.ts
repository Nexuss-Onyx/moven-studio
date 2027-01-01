/**
 * MV2 Actors — Rolling Numerical Counter, Odometer Digits & Live Clock Formatter
 */

import { evalKeyframes } from '../primitives/splines';
import type { CounterActorPayload } from '../v2/schema';

export interface EvaluatedCounter {
  rawValue: number;
  formatted: string;
  fracPart: number;
}

export function formatCounterValue(val: number, payload: CounterActorPayload): string {
  const prefix = payload.prefix ?? '';
  const suffix = payload.suffix ?? '';
  switch (payload.format) {
    case 'decimal1':
      return `${prefix}${val.toFixed(1)}${suffix}`;
    case 'percent':
      return `${prefix}${Math.round(val)}%`;
    case 'mm_ss': {
      const total = Math.max(0, Math.round(val));
      const m = Math.floor(total / 60);
      const s = total % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    case 'hh_mm_pm': {
      const mins = Math.max(0, Math.round(val));
      const h24 = Math.floor(mins / 60) % 24;
      const m = mins % 60;
      const period = h24 >= 12 ? 'PM' : 'AM';
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      return `${h12}:${String(m).padStart(2, '0')} ${period}`;
    }
    case 'unit':
    case 'integer':
    default:
      return `${prefix}${Math.round(val)}${suffix}`;
  }
}

export function evaluateCounter(payload: CounterActorPayload, timeSec: number, trackValue?: number): EvaluatedCounter {
  const raw =
    payload.keyframes && payload.keyframes.length > 0
      ? evalKeyframes(payload.keyframes, timeSec, payload.from, 'keyframed')
      : trackValue !== undefined
        ? trackValue
        : payload.from;

  const formatted = formatCounterValue(raw, payload);
  const fracPart = Math.abs(raw - Math.floor(raw));
  return { rawValue: raw, formatted, fracPart };
}
