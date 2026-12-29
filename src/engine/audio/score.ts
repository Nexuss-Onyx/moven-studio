/**
 * Moven Musical Score Engine (v2.0)
 *
 * Inspired by studio motion-film scoring methodology:
 * - Pick tempo from the cut (e.g. 95.24 BPM -> 0.63s per beat).
 * - Phase the beat grid (`t0`) so bar lines land on major visual transitions.
 * - Music events snap to the beat grid; foley snaps to exact frame seconds.
 * - Pure deterministic data: identical playback live, in scrubbing, in RMS loudness
 *   auditing, and in Standard MIDI File (.mid) export.
 */

export type ScorePatch = 'marimba' | 'vibes' | 'glock' | 'ep' | 'keys' | 'pluck' | 'bass' | 'pad';

export type DrumName =
  | 'kick'
  | 'snare'
  | 'clap'
  | 'sidestick'
  | 'hat'
  | 'openhat'
  | 'shaker'
  | 'woodblock';

export type FoleyName =
  | 'tick'
  | 'click'
  | 'doubleclick'
  | 'pop'
  | 'ding'
  | 'chime'
  | 'sparkle'
  | 'whoosh'
  | 'revswell'
  | 'roll'
  | 'boing'
  | 'thud';

export interface ScoreProgramDef {
  track: string;
  patch: ScorePatch;
  pan?: number; // -1..1
  gainDb?: number; // dB offset
  reverb?: number; // 0..1
  bright?: number; // 0..2
}

export type ScoreEvent =
  | { kind: 'note'; t: number; dur: number; track: string; midi: number; vel: number }
  | { kind: 'drum'; t: number; drum: DrumName; vel: number }
  | { kind: 'fx'; t: number; fx: FoleyName; dur: number; vel: number; pitch: number; pan: number };

export interface CompiledScore {
  bpm: number;
  t0: number;
  masterGainDb: number;
  fadeOutSec: number;
  programs: ScoreProgramDef[];
  events: ScoreEvent[];
  totalDuration: number;
  warnings: string[];
}

export interface ScoreLevelBucket {
  second: number;
  rmsDbfs: number;
  eventCount: number;
  label: 'silent' | 'bed' | 'groove' | 'hit';
}

const NOTE_SEMITONES: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

const VALID_PATCHES = new Set<string>(['marimba', 'vibes', 'glock', 'ep', 'keys', 'pluck', 'bass', 'pad']);
const VALID_DRUMS = new Set<string>(['kick', 'snare', 'clap', 'sidestick', 'hat', 'openhat', 'shaker', 'woodblock']);
const VALID_FOLEY = new Set<string>([
  'tick', 'click', 'doubleclick', 'pop', 'ding', 'chime', 'sparkle', 'whoosh', 'revswell', 'roll', 'boing', 'thud',
]);

export function parseMidi(note: string | number): number {
  if (typeof note === 'number') return Math.round(note);
  const m = note.trim().match(/^([A-G][#b]?)(-?\d)$/);
  if (!m) return 60;
  const semi = NOTE_SEMITONES[m[1]] ?? 0;
  const oct = parseInt(m[2], 10);
  return (oct + 1) * 12 + semi;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Deterministic PRNG for subtle humanization without breaking reproducibility.
 */
function seededJitter(state: { s: number }): number {
  state.s = (state.s + 0x6d2b79f5) >>> 0;
  let t = Math.imul(state.s ^ (state.s >>> 15), 1 | state.s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
}

/**
 * Fluent declarative score recorder — mirrors `score(S, kit)` studio design.
 */
export class MovenScoreBuilder {
  private bpmVal = 110;
  private t0Val = 0;
  private masterGainDb = -6;
  private fadeOutSec = 1.2;
  private programs: ScoreProgramDef[] = [];
  private events: ScoreEvent[] = [];
  private warnings: string[] = [];
  private rng = { s: 42026 };

  seed(n: number): this {
    this.rng.s = n >>> 0;
    return this;
  }

  tempo(bpm: number, opts?: { t0?: number }): this {
    this.bpmVal = Math.max(40, Math.min(240, bpm));
    this.t0Val = opts?.t0 ?? 0;
    return this;
  }

  beat(n: number): number {
    return this.t0Val + n * (60 / this.bpmVal);
  }

  toBeat(t: number): number {
    return ((t - this.t0Val) * this.bpmVal) / 60;
  }

  program(track: string, patch: ScorePatch, opts?: Omit<ScoreProgramDef, 'track' | 'patch'>): this {
    if (!VALID_PATCHES.has(patch)) {
      this.warnings.push(`Unknown patch "${patch}" on track "${track}" (falling back to marimba).`);
    }
    this.programs.push({ track, patch: VALID_PATCHES.has(patch) ? patch : 'marimba', ...opts });
    return this;
  }

  private resolveTime(spec: { beat?: number; beats?: number; t?: number; dur?: number }): { t: number; dur: number } {
    const bDur = 60 / this.bpmVal;
    const t = spec.t !== undefined ? spec.t : this.beat(spec.beat ?? 0);
    const dur = spec.dur !== undefined ? spec.dur : (spec.beats ?? 0.5) * bDur;
    return { t, dur: Math.max(0.02, dur) };
  }

  private pushEvent(ev: ScoreEvent): void {
    if (ev.t < -0.1) return; // Drop events far before film start
    if (ev.t < 0) ev.t = 0; // Snap near-zero entrance hits cleanly to frame 0
    this.events.push(ev);
  }

  note(
    track: string,
    pitch: string | number,
    spec: { beat?: number; beats?: number; t?: number; dur?: number; vel?: number }
  ): this {
    const { t, dur } = this.resolveTime(spec);
    const vel = Math.max(1, Math.min(127, Math.round((spec.vel ?? 68) + seededJitter(this.rng) * 3)));
    this.pushEvent({ kind: 'note', t, dur, track, midi: parseMidi(pitch), vel });
    return this;
  }

  chord(
    track: string,
    pitches: (string | number)[],
    spec: { beat?: number; beats?: number; t?: number; dur?: number; vel?: number; spread?: number }
  ): this {
    const { t, dur } = this.resolveTime(spec);
    const spread = spec.spread ?? 0.018;
    pitches.forEach((p, idx) => {
      const vel = Math.max(1, Math.min(127, Math.round((spec.vel ?? 56) + seededJitter(this.rng) * 3)));
      this.pushEvent({ kind: 'note', t: t + idx * spread, dur, track, midi: parseMidi(p), vel });
    });
    return this;
  }

  pattern(
    track: string,
    str: string,
    opts: { from: number; step?: number; repeat?: number; pitch: (string | number)[]; vel?: number; dur?: number }
  ): this {
    const step = opts.step ?? 0.5;
    const repeat = opts.repeat ?? 1;
    const bDur = 60 / this.bpmVal;
    const baseVel = opts.vel ?? 64;
    let pIdx = 0;
    for (let r = 0; r < repeat; r++) {
      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        if (ch === 'x' || ch === 'X' || ch === 'o') {
          const vel = ch === 'X' ? Math.min(127, baseVel + 16) : ch === 'o' ? Math.max(16, baseVel - 20) : baseVel;
          const p = opts.pitch[pIdx % opts.pitch.length];
          pIdx++;
          this.note(track, p, {
            beat: opts.from + (r * str.length + i) * step,
            dur: opts.dur ?? step * bDur * 0.88,
            vel,
          });
        }
      }
    }
    return this;
  }

  run(
    track: string,
    pitches: (string | number)[],
    opts: { t: number; step?: number; vel?: number; cresc?: number; dur?: number }
  ): this {
    const step = opts.step ?? 0.09;
    const baseVel = opts.vel ?? 50;
    const cresc = opts.cresc ?? 6;
    pitches.forEach((p, idx) => {
      this.note(track, p, {
        t: opts.t + idx * step,
        dur: opts.dur ?? step * 2.6,
        vel: Math.min(127, baseVel + idx * cresc),
      });
    });
    return this;
  }

  drum(name: DrumName, spec: { beat?: number; t?: number; vel?: number }): this {
    if (!VALID_DRUMS.has(name)) {
      this.warnings.push(`Unknown drum "${name}" (silent).`);
      return this;
    }
    const { t } = this.resolveTime(spec);
    const vel = Math.max(1, Math.min(127, Math.round((spec.vel ?? 78) + seededJitter(this.rng) * 4)));
    this.pushEvent({ kind: 'drum', t, drum: name, vel });
    return this;
  }

  drums(
    lanes: Partial<Record<DrumName, string>>,
    opts: { from: number; step?: number; repeat?: number; vel?: number }
  ): this {
    const step = opts.step ?? 0.5;
    const repeat = opts.repeat ?? 1;
    const baseVel = opts.vel ?? 76;
    for (const [drumName, patternStr] of Object.entries(lanes) as [DrumName, string][]) {
      for (let r = 0; r < repeat; r++) {
        for (let i = 0; i < patternStr.length; i++) {
          const ch = patternStr[i];
          if (ch === 'x' || ch === 'X' || ch === 'o') {
            const vel = ch === 'X' ? Math.min(127, baseVel + 18) : ch === 'o' ? Math.max(18, baseVel - 32) : baseVel;
            this.drum(drumName, { beat: opts.from + (r * patternStr.length + i) * step, vel });
          }
        }
      }
    }
    return this;
  }

  fx(
    name: FoleyName,
    t: number,
    opts?: { dur?: number; vel?: number; pitch?: number; pan?: number }
  ): this {
    if (!VALID_FOLEY.has(name)) {
      this.warnings.push(`Unknown foley "${name}" (silent).`);
      return this;
    }
    this.pushEvent({
      kind: 'fx',
      t,
      fx: name,
      dur: opts?.dur ?? (name === 'revswell' ? 1.1 : name === 'whoosh' ? 0.42 : 0.25),
      vel: Math.max(1, Math.min(127, Math.round(opts?.vel ?? 82))),
      pitch: opts?.pitch ?? 1,
      pan: opts?.pan ?? 0,
    });
    return this;
  }

  ticks(times: number[], opts?: { vel?: number; jitter?: number }): this {
    const baseVel = opts?.vel ?? 34;
    const jitter = opts?.jitter ?? 0.08;
    for (const t of times) {
      this.fx('tick', t, {
        vel: baseVel + seededJitter(this.rng) * 5,
        pitch: 1 + seededJitter(this.rng) * jitter,
      });
    }
    return this;
  }

  master(opts: { gainDb?: number; fadeOutSec?: number }): this {
    if (opts.gainDb !== undefined) this.masterGainDb = opts.gainDb;
    if (opts.fadeOutSec !== undefined) this.fadeOutSec = opts.fadeOutSec;
    return this;
  }

  build(totalDuration: number): CompiledScore {
    // O(n log n) chronological sorting for single-pass playback cursor
    this.events.sort((a, b) => a.t - b.t);
    return {
      bpm: this.bpmVal,
      t0: this.t0Val,
      masterGainDb: this.masterGainDb,
      fadeOutSec: this.fadeOutSec,
      programs: [...this.programs],
      events: [...this.events],
      totalDuration,
      warnings: [...this.warnings],
    };
  }
}

/**
 * Quantitative per-second loudness analysis (RMS dBFS estimate) — mirrors `export.ts --levels`.
 * -60 = silent, -30 = quiet bed, -20 = groove, -12 = hit.
 */
export function analyzeScoreLevels(score: CompiledScore): ScoreLevelBucket[] {
  const secs = Math.max(1, Math.ceil(score.totalDuration));
  const energy = new Float64Array(secs);
  const counts = new Int32Array(secs);

  for (const ev of score.events) {
    const startSec = Math.max(0, Math.min(secs - 1, Math.floor(ev.t)));
    const amp = ev.vel / 127;
    if (ev.kind === 'note') {
      const endSec = Math.max(startSec, Math.min(secs - 1, Math.floor(ev.t + ev.dur)));
      for (let s = startSec; s <= endSec; s++) {
        const decay = s === startSec ? 1.0 : Math.exp(-(s - startSec) * 0.55);
        energy[s] += (amp * 0.24 * decay) ** 2;
        counts[s] += 1;
      }
    } else if (ev.kind === 'drum') {
      const w = ev.drum === 'kick' ? 0.34 : ev.drum === 'snare' || ev.drum === 'clap' ? 0.26 : 0.14;
      energy[startSec] += (amp * w) ** 2;
      counts[startSec] += 1;
    } else {
      const w = ev.fx === 'revswell' ? 0.32 : ev.fx === 'whoosh' ? 0.22 : ev.fx === 'chime' ? 0.2 : 0.12;
      energy[startSec] += (amp * w) ** 2;
      counts[startSec] += 1;
    }
  }

  const out: ScoreLevelBucket[] = [];
  for (let s = 0; s < secs; s++) {
    const rms = Math.sqrt(Math.max(1e-6, energy[s] / 2.2));
    const db = Math.max(-60, Math.min(-2, Math.round(20 * Math.log10(rms) + (score.masterGainDb + 6) * 0.5)));
    const label: ScoreLevelBucket['label'] =
      db < -38 ? 'silent' : db < -24 ? 'bed' : db < -16 ? 'groove' : 'hit';
    out.push({ second: s, rmsDbfs: db, eventCount: counts[s], label });
  }
  return out;
}

/**
 * Write a valid Standard MIDI File (Format 0, 480 PPQ) directly from a CompiledScore.
 */
export function exportScoreToMidi(score: CompiledScore): Uint8Array {
  const PPQ = 480;
  const usPerBeat = Math.round(60_000_000 / Math.max(40, score.bpm));
  const secToTick = (sec: number) => Math.max(0, Math.round((sec * score.bpm * PPQ) / 60));

  const vlq = (value: number): number[] => {
    let v = Math.max(0, value | 0);
    const bytes = [v & 0x7f];
    while ((v >>= 7) > 0) bytes.push((v & 0x7f) | 0x80);
    return bytes.reverse();
  };

  interface RawMidi {
    tick: number;
    bytes: number[];
  }
  const raw: RawMidi[] = [
    // Set Tempo meta event
    { tick: 0, bytes: [0xff, 0x51, 0x03, (usPerBeat >> 16) & 0xff, (usPerBeat >> 8) & 0xff, usPerBeat & 0xff] },
  ];

  for (const ev of score.events) {
    if (ev.kind === 'note') {
      const tOn = secToTick(ev.t);
      const tOff = Math.max(tOn + 24, secToTick(ev.t + ev.dur));
      const ch = 0;
      raw.push({ tick: tOn, bytes: [0x90 | ch, ev.midi & 0x7f, ev.vel & 0x7f] });
      raw.push({ tick: tOff, bytes: [0x80 | ch, ev.midi & 0x7f, 0] });
    } else if (ev.kind === 'drum') {
      const tOn = secToTick(ev.t);
      const gmMap: Record<DrumName, number> = {
        kick: 36,
        snare: 38,
        clap: 39,
        sidestick: 37,
        hat: 42,
        openhat: 46,
        shaker: 70,
        woodblock: 76,
      };
      const noteNum = gmMap[ev.drum] ?? 36;
      raw.push({ tick: tOn, bytes: [0x99, noteNum, ev.vel & 0x7f] });
      raw.push({ tick: tOn + 60, bytes: [0x89, noteNum, 0] });
    }
  }

  raw.sort((a, b) => a.tick - b.tick);

  const trackData: number[] = [];
  let prevTick = 0;
  for (const m of raw) {
    const delta = Math.max(0, m.tick - prevTick);
    prevTick = m.tick;
    trackData.push(...vlq(delta), ...m.bytes);
  }
  // End of track
  trackData.push(0x00, 0xff, 0x2f, 0x00);

  const len = trackData.length;
  const header = [
    0x4d, 0x54, 0x68, 0x64, // MThd
    0x00, 0x00, 0x00, 0x06,
    0x00, 0x00, // Format 0
    0x00, 0x01, // 1 track
    (PPQ >> 8) & 0xff, PPQ & 0xff,
  ];
  const trkHeader = [
    0x4d, 0x54, 0x72, 0x6b, // MTrk
    (len >> 24) & 0xff, (len >> 16) & 0xff, (len >> 8) & 0xff, len & 0xff,
  ];

  return Uint8Array.from([...header, ...trkHeader, ...trackData]);
}
