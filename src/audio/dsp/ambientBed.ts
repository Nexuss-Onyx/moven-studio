import type { AmbientBedId } from '../../engine/voice/types.ts';

export interface AmbientBedHandle {
  output: GainNode;
  setLevel: (level: number) => void;
  setDuckMultiplier: (mult: number) => void;
  dispose: () => void;
}

/**
 * Generates subtle, tasteful, royalty-free procedural acoustic beds entirely inside Web Audio:
 * - pure_voice: silence
 * - studio_room_tone: ultra-gentle warm pink-filtered studio air
 * - cinema_pad: warm detuned harmonic fifth chord (D2/A2/D3/F#3) low-passed for documentary warmth
 * - warm_vinyl: analog tape floor + soft sparse velvet crackle
 */
export function createAmbientBed(
  context: BaseAudioContext,
  bed: AmbientBedId,
  initialLevel: number,
  durationSec?: number,
): AmbientBedHandle {
  const output = context.createGain();
  const baseGain = context.createGain();
  const duckGain = context.createGain();

  baseGain.gain.value = Math.max(0, Math.min(0.45, initialLevel));
  duckGain.gain.value = 1;
  baseGain.connect(duckGain);
  duckGain.connect(output);

  const stoppers: Array<() => void> = [];

  if (bed === 'pure_voice') {
    return {
      output,
      setLevel: () => {},
      setDuckMultiplier: () => {},
      dispose: () => {
        try {
          output.disconnect();
        } catch {
          // ignore
        }
      },
    };
  }

  const endTime = durationSec ? context.currentTime + durationSec + 0.5 : undefined;

  if (bed === 'studio_room_tone' || bed === 'warm_vinyl') {
    const bufferSec = 4;
    const sampleRate = context.sampleRate;
    const length = Math.floor(sampleRate * bufferSec);
    const noiseBuffer = context.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = noiseBuffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let seed = 1337 + ch * 977;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 0xffffffff;
      };
      for (let i = 0; i < length; i++) {
        const white = rand() * 2 - 1;
        // Paul Kellet pink noise approximation
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        let sample = (b0 + b1 + b2 + white * 0.1848) * 0.04;

        if (bed === 'warm_vinyl' && rand() > 0.99965) {
          sample += (rand() * 2 - 1) * 0.085;
        }
        data[i] = sample;
      }
    }

    const src = context.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;

    const lpf = context.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = bed === 'warm_vinyl' ? 2400 : 620;
    lpf.Q.value = 0.7;

    const hpf = context.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.value = 65;

    src.connect(hpf);
    hpf.connect(lpf);
    lpf.connect(baseGain);
    src.start(context.currentTime);
    if (endTime) src.stop(endTime);
    stoppers.push(() => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
    });

    // For warm vinyl add a very soft warm harmonic bed underneath
    if (bed === 'warm_vinyl') {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 73.42; // D2
      const oscGain = context.createGain();
      oscGain.gain.value = 0.06;
      osc.connect(oscGain);
      oscGain.connect(baseGain);
      osc.start(context.currentTime);
      if (endTime) osc.stop(endTime);
      stoppers.push(() => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore
        }
      });
    }
  } else if (bed === 'cinema_pad') {
    const freqs = [73.42, 110.0, 146.83, 185.0]; // Warm Dmaj open voicing
    const padFilter = context.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 420;
    padFilter.Q.value = 0.6;

    const padMaster = context.createGain();
    padMaster.gain.value = 0.14;

    // Gentle LFO breathing across the pad filter cutoff
    const lfo = context.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.085;
    const lfoDepth = context.createGain();
    lfoDepth.gain.value = 110;
    lfo.connect(lfoDepth);
    lfoDepth.connect(padFilter.frequency);
    lfo.start(context.currentTime);
    if (endTime) lfo.stop(endTime);
    stoppers.push(() => {
      try {
        lfo.stop();
        lfo.disconnect();
      } catch {
        // ignore
      }
    });

    freqs.forEach((f, idx) => {
      const osc = context.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1.5) * 4.5;
      const g = context.createGain();
      g.gain.value = idx === 0 ? 0.42 : 0.24;
      osc.connect(g);
      g.connect(padFilter);
      osc.start(context.currentTime);
      if (endTime) osc.stop(endTime);
      stoppers.push(() => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore
        }
      });
    });

    padFilter.connect(padMaster);
    padMaster.connect(baseGain);
  }

  return {
    output,
    setLevel: (level: number) => {
      const safe = Math.max(0, Math.min(0.45, level));
      baseGain.gain.setTargetAtTime(safe, context.currentTime, 0.05);
    },
    setDuckMultiplier: (mult: number) => {
      const safe = Math.max(0.15, Math.min(1, mult));
      duckGain.gain.setTargetAtTime(safe, context.currentTime, 0.06);
    },
    dispose: () => {
      stoppers.forEach((fn) => fn());
      try {
        output.disconnect();
        baseGain.disconnect();
        duckGain.disconnect();
      } catch {
        // ignore
      }
    },
  };
}
