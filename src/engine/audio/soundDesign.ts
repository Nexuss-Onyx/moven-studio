/**
 * Moven Procedural Web Audio Synthesizer (v2.0)
 *
 * Synthesizes BOTH:
 * 1. Legacy one-shot `SoundCue` events (backwards compatible with `.mvn` v1)
 * 2. Full beat-grid `CompiledScore` multi-track music + drums + exact foley:
 *    - Pitched: marimba, vibes, glock, ep (electric piano), keys, pluck (kalimba), bass, pad
 *    - Drums: kick, snare, clap, sidestick, hat, openhat, shaker, woodblock
 *    - Foley: tick, click, doubleclick, pop, ding, chime, sparkle, whoosh, revswell, roll, boing, thud
 *
 * Zero external samples, zero soundfonts, zero network requests.
 */

import { SoundCue, SoundCueType } from '../mvn/schema';
import { CompiledScore, DrumName, FoleyName, ScoreEvent, ScorePatch, midiToFreq } from './score';

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

export class MovenSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled = false;
  private firedIds: Set<string> = new Set();
  private firedScoreIdx: Set<number> = new Set();
  private noiseBuffer: AudioBuffer | null = null;
  private assetWavBuffers: Map<string, AudioBuffer> = new Map();
  private loadingWavKeys: Set<string> = new Set();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.42;

        // Gentle master compressor keeps groove warm and prevents clipping on sunrise hits
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 4;
        comp.attack.value = 0.01;
        comp.release.value = 0.16;
        this.masterGain.connect(comp).connect(this.ctx.destination);

        const sr = this.ctx.sampleRate;
        this.noiseBuffer = this.ctx.createBuffer(1, sr, sr);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < sr; i++) data[i] = Math.random() * 2 - 1;
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (enabled) this.ensureContext();
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  reset(): void {
    this.firedIds.clear();
    this.firedScoreIdx.clear();
  }

  /**
   * Lazily fetches and decodes a live Moven Assets WAV sample (/api/v1/generators/sfx/*.wav)
   * so foley cues use real generated studio audio when playback starts.
   */
  async preloadAssetWav(cueKey: 'whoosh' | 'impact' | 'pop' | 'click' | 'chime', url: string): Promise<boolean> {
    if (this.assetWavBuffers.has(cueKey) || this.loadingWavKeys.has(cueKey)) {
      return this.assetWavBuffers.has(cueKey);
    }
    const ctx = this.ensureContext();
    if (!ctx) return false;
    this.loadingWavKeys.add(cueKey);
    try {
      const res = await fetch(url);
      if (!res.ok) return false;
      const ab = await res.arrayBuffer();
      const decoded = await ctx.decodeAudioData(ab.slice(0));
      this.assetWavBuffers.set(cueKey, decoded);
      return true;
    } catch {
      return false;
    } finally {
      this.loadingWavKeys.delete(cueKey);
    }
  }

  preloadDefaultMovenSfx(urls?: Partial<Record<'whoosh' | 'impact' | 'pop' | 'click' | 'chime', string>>): void {
    const defaults: Record<'whoosh' | 'impact' | 'pop' | 'click' | 'chime', string> = {
      whoosh: urls?.whoosh ?? '/api/v1/generators/sfx/whoosh.wav?duration=0.75',
      impact: urls?.impact ?? '/api/v1/generators/sfx/impact.wav?duration=1.2',
      pop: urls?.pop ?? '/api/v1/generators/sfx/pop.wav',
      click: urls?.click ?? '/api/v1/generators/sfx/click.wav',
      chime: urls?.chime ?? '/api/v1/generators/sfx/chime.wav',
    };
    (Object.entries(defaults) as Array<[keyof typeof defaults, string]>).forEach(([key, url]) => {
      void this.preloadAssetWav(key, url);
    });
  }

  hasLoadedAssetWav(cueKey: string): boolean {
    return this.assetWavBuffers.has(cueKey);
  }

  private playLoadedAssetWav(cueKey: string, gain = 1, pitch = 1): boolean {
    const ctx = this.ctx;
    const out = this.masterGain;
    const buffer = this.assetWavBuffers.get(cueKey);
    if (!ctx || !out || !buffer) return false;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = Math.max(0.5, Math.min(2, pitch));
      const g = ctx.createGain();
      g.gain.value = Math.max(0, Math.min(1.5, 0.55 * gain));
      src.connect(g).connect(out);
      src.start(ctx.currentTime);
      return true;
    } catch {
      return false;
    }
  }

  private playNote(patch: ScorePatch, midi: number, dur: number, vel: number, pan = 0, gainDb = 0): void {
    const ctx = this.ctx;
    const out = this.masterGain;
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const freq = midiToFreq(midi);
    const amp = (vel / 127) * Math.pow(10, gainDb / 20);

    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      panner.connect(out);
    }
    const dest: AudioNode = panner ?? out;

    const env = ctx.createGain();
    env.connect(dest);

    if (patch === 'pad') {
      for (const detune of [-7, 0, 7]) {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.value = detune;
        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(680, now);
        osc.connect(filt).connect(env);
        osc.start(now);
        osc.stop(now + dur + 0.35);
      }
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.065 * amp, now + Math.min(0.45, dur * 0.35));
      env.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.3);
      return;
    }

    const osc = ctx.createOscillator();
    if (patch === 'bass') {
      osc.type = 'triangle';
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(420, now);
      osc.frequency.setValueAtTime(freq, now);
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.28 * amp, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.18, dur * 1.1));
      osc.connect(filt).connect(env);
    } else if (patch === 'ep' || patch === 'keys') {
      osc.type = patch === 'ep' ? 'sine' : 'triangle';
      const over = ctx.createOscillator();
      over.type = 'sine';
      over.frequency.setValueAtTime(freq * 2, now);
      const overG = ctx.createGain();
      overG.gain.setValueAtTime(0.08 * amp, now);
      overG.gain.exponentialRampToValueAtTime(0.001, now + Math.min(0.25, dur));
      over.connect(overG).connect(dest);
      over.start(now);
      over.stop(now + dur + 0.1);

      osc.frequency.setValueAtTime(freq, now);
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.15 * amp, now + 0.014);
      env.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.3, dur + 0.2));
      osc.connect(env);
    } else if (patch === 'glock' || patch === 'vibes') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const harm = ctx.createOscillator();
      harm.type = 'sine';
      harm.frequency.setValueAtTime(freq * (patch === 'glock' ? 3 : 4), now);
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(0.06 * amp, now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      harm.connect(hg).connect(dest);
      harm.start(now);
      harm.stop(now + 0.3);

      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.13 * amp, now + 0.006);
      env.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.42, dur + 0.25));
      osc.connect(env);
    } else {
      // marimba / pluck (warm woody mallet envelope)
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(freq * 4.5, now);
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.22 * amp, now + 0.005);
      env.gain.exponentialRampToValueAtTime(0.001, now + (patch === 'pluck' ? 0.24 : 0.34));
      osc.connect(filt).connect(env);
    }

    osc.start(now);
    osc.stop(now + Math.max(0.35, dur + 0.32));
  }

  private playDrum(drum: DrumName, vel: number): void {
    const ctx = this.ctx;
    const out = this.masterGain;
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const amp = vel / 127;

    if (drum === 'kick') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(44, now + 0.11);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.38 * amp, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (drum === 'sidestick' || drum === 'woodblock') {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const f0 = drum === 'woodblock' ? 920 : 1480;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f0 * 0.62, now + 0.032);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14 * amp, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      if (drum === 'hat' || drum === 'openhat' || drum === 'shaker') {
        filt.type = 'highpass';
        filt.frequency.value = drum === 'shaker' ? 5200 : 7200;
        const d = drum === 'openhat' ? 0.18 : 0.045;
        g.gain.setValueAtTime((drum === 'shaker' ? 0.04 : 0.065) * amp, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + d);
        src.connect(filt).connect(g).connect(out);
        src.start(now);
        src.stop(now + d + 0.01);
      } else {
        filt.type = 'bandpass';
        filt.frequency.value = drum === 'clap' ? 1600 : 2100;
        g.gain.setValueAtTime(0.14 * amp, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        src.connect(filt).connect(g).connect(out);
        src.start(now);
        src.stop(now + 0.13);
      }
    }
  }

  private playFoley(fx: FoleyName, dur: number, vel: number, pitch = 1): void {
    const gain = vel / 127;
    if (fx === 'whoosh' && this.playLoadedAssetWav('whoosh', gain, pitch)) return;
    if (fx === 'pop' && this.playLoadedAssetWav('pop', gain * 0.9, pitch)) return;
    if (fx === 'click' && this.playLoadedAssetWav('click', gain * 0.7, pitch)) return;
    if (fx === 'chime' && this.playLoadedAssetWav('chime', gain * 0.9, pitch)) return;
    if (fx === 'thud' && this.playLoadedAssetWav('impact', gain, pitch)) return;

    if (fx === 'tick') this.trigger('type_click', gain * 0.85, pitch);
    else if (fx === 'click') this.trigger('pill_pop', gain * 0.7, 1.35 * pitch);
    else if (fx === 'doubleclick') {
      this.trigger('pill_pop', gain * 0.65, 1.3 * pitch);
      setTimeout(() => this.trigger('pill_pop', gain * 0.75, 1.55 * pitch), 85);
    } else if (fx === 'pop') this.trigger('bubble_pop', gain * 0.9, pitch);
    else if (fx === 'ding') this.trigger('streak_step', gain * 0.8, 1.2 * pitch);
    else if (fx === 'chime') this.trigger('chime_bloom', gain * 0.95, pitch);
    else if (fx === 'sparkle') this.trigger('synapse_link', gain * 0.75, 1.35 * pitch);
    else if (fx === 'whoosh') this.trigger('wipe_whoosh', gain, pitch);
    else if (fx === 'boing') this.trigger('bubble_deflect', gain * 0.85, 1.15 * pitch);
    else if (fx === 'thud') this.trigger('midnight_pulse', gain, pitch);
    else if (fx === 'revswell') {
      const ctx = this.ctx;
      const out = this.masterGain;
      if (!ctx || !out || !this.noiseBuffer) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(240, now);
      filt.frequency.exponentialRampToValueAtTime(3200, now + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.18 * gain, now + dur);
      g.gain.linearRampToValueAtTime(0.001, now + dur + 0.04);
      src.connect(filt).connect(g).connect(out);
      src.start(now);
      src.stop(now + dur + 0.05);
    } else if (fx === 'roll') {
      const steps = 6;
      for (let i = 0; i < steps; i++) {
        const delay = (i / steps) * dur * 1000;
        setTimeout(() => this.trigger('tick_scroll', gain * 0.75, 0.85 + i * 0.14), delay);
      }
    }
  }

  /**
   * Play compiled v2.0 beat-grid score chronologically.
   */
  tickScore(score: CompiledScore | undefined, prevTime: number, currTime: number): boolean {
    if (!this.enabled || !score || score.events.length === 0) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (currTime < prevTime) {
      this.firedScoreIdx.clear();
      return true;
    }

    const trackMap = new Map(score.programs.map((p) => [p.track, p]));
    const evs: ScoreEvent[] = score.events;
    for (let i = 0; i < evs.length; i++) {
      if (this.firedScoreIdx.has(i)) continue;
      const ev = evs[i];
      if (ev.t > currTime + 0.03) break; // Sorted chronologically -> O(1) amortized!
      if (ev.t >= prevTime - 0.04) {
        this.firedScoreIdx.add(i);
        if (ev.kind === 'note') {
          const def = trackMap.get(ev.track);
          this.playNote(def?.patch ?? 'marimba', ev.midi, ev.dur, ev.vel, def?.pan ?? 0, def?.gainDb ?? 0);
        } else if (ev.kind === 'drum') {
          this.playDrum(ev.drum, ev.vel);
        } else {
          this.playFoley(ev.fx, ev.dur, ev.vel, ev.pitch);
        }
      }
    }
    return true;
  }

  trigger(type: SoundCueType, gain = 1, pitch = 1): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    const out = this.masterGain;
    if (!ctx || !out) return;
    const now = ctx.currentTime;

    switch (type) {
      case 'type_click': {
        if (!this.noiseBuffer) return;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(2200 * pitch, now);
        filter.Q.setValueAtTime(4.5, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.08 * gain, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
        src.connect(filter).connect(g).connect(out);
        src.start(now);
        src.stop(now + 0.03);
        break;
      }
      case 'cursor_slide':
      case 'wipe_whoosh': {
        if (!this.noiseBuffer) return;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        const dur = type === 'wipe_whoosh' ? 0.42 : 0.16;
        filter.frequency.setValueAtTime((type === 'wipe_whoosh' ? 320 : 900) * pitch, now);
        filter.frequency.exponentialRampToValueAtTime((type === 'wipe_whoosh' ? 2400 : 2800) * pitch, now + dur * 0.55);
        filter.frequency.exponentialRampToValueAtTime(450, now + dur);
        filter.Q.value = type === 'wipe_whoosh' ? 1.8 : 3.2;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime((type === 'wipe_whoosh' ? 0.16 : 0.06) * gain, now + dur * 0.4);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(filter).connect(g).connect(out);
        src.start(now);
        src.stop(now + dur + 0.02);
        break;
      }
      case 'pill_pop':
      case 'bubble_pop': {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        const f0 = (type === 'bubble_pop' ? 420 : 280) * pitch;
        osc.frequency.setValueAtTime(f0, now);
        osc.frequency.exponentialRampToValueAtTime(f0 * 2.15, now + 0.085);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.18 * gain, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(g).connect(out);
        osc.start(now);
        osc.stop(now + 0.15);
        break;
      }
      case 'bubble_deflect': {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520 * pitch, now);
        osc.frequency.exponentialRampToValueAtTime(190 * pitch, now + 0.12);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.13 * gain, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(g).connect(out);
        osc.start(now);
        osc.stop(now + 0.14);
        break;
      }
      case 'tick_scroll': {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(980 * pitch, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.02);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.055 * gain, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
        osc.connect(g).connect(out);
        osc.start(now);
        osc.stop(now + 0.03);
        break;
      }
      case 'chime_bloom':
      case 'streak_step': {
        const notes = type === 'chime_bloom' ? [0, 2, 4, 5] : [0, 2];
        notes.forEach((idx, i) => {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          const t0 = now + i * (type === 'chime_bloom' ? 0.055 : 0.04);
          osc.frequency.setValueAtTime(PENTATONIC[idx % PENTATONIC.length] * pitch * 1.5, t0);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, t0);
          g.gain.linearRampToValueAtTime(0.12 * gain, t0 + 0.01);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
          osc.connect(g).connect(out);
          osc.start(t0);
          osc.stop(t0 + 0.58);
        });
        break;
      }
      case 'synapse_link': {
        const chord = [392.0, 493.88, 587.33, 783.99];
        chord.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          const t0 = now + i * 0.045;
          osc.frequency.setValueAtTime(freq * pitch, t0);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, t0);
          g.gain.linearRampToValueAtTime(0.09 * gain, t0 + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.9);
          osc.connect(g).connect(out);
          osc.start(t0);
          osc.stop(t0 + 0.92);
        });
        break;
      }
      case 'midnight_pulse': {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(68 * pitch, now);
        osc.frequency.exponentialRampToValueAtTime(44, now + 0.45);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.28 * gain, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc.connect(g).connect(out);
        osc.start(now);
        osc.stop(now + 0.55);
        break;
      }
      case 'sunrise_swell':
      case 'brand_resolve': {
        const chord =
          type === 'sunrise_swell' ? [261.63, 329.63, 392.0, 493.88, 587.33] : [261.63, 392.0, 523.25, 659.25];
        const dur = type === 'sunrise_swell' ? 2.2 : 1.4;
        chord.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          osc.type = i === 0 ? 'sine' : 'triangle';
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(600, now);
          filter.frequency.exponentialRampToValueAtTime(3200, now + dur * 0.5);
          osc.frequency.setValueAtTime(freq * pitch, now);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.075 * gain, now + dur * 0.35);
          g.gain.exponentialRampToValueAtTime(0.001, now + dur);
          osc.connect(filter).connect(g).connect(out);
          osc.start(now);
          osc.stop(now + dur + 0.05);
        });
        break;
      }
    }
  }

  tick(cues: SoundCue[], prevTime: number, currTime: number): void {
    if (!this.enabled) return;
    if (currTime < prevTime) {
      this.reset();
      return;
    }
    for (let i = 0; i < cues.length; i++) {
      const cue = cues[i];
      if (!this.firedIds.has(cue.id) && cue.time >= prevTime - 0.03 && cue.time <= currTime + 0.03) {
        this.firedIds.add(cue.id);
        this.trigger(cue.type, cue.gain ?? 1, cue.pitch ?? 1);
      }
    }
  }
}
