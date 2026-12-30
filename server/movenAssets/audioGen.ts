/**
 * Deterministic pure-TypeScript 16-bit PCM WAV synthesizer (44.1 kHz, mono).
 * Gives autonomous AI agents instant, zero-key, CC0 playable audio assets for
 * SFX, foley, and ambience with zero external dependencies or rate limits.
 */

export type AudioCategory = 'sfx' | 'foley' | 'ambience';

export interface AudioPresetSpec {
  id: string;
  name: string;
  subcategory: 'Sound effects' | 'Foley' | 'Ambience';
  kindGroup: AudioCategory;
  defaultDurationSec: number;
  maxDurationSec: number;
  description: string;
  tags: string[];
}

export const AUDIO_SAMPLE_RATE = 44100;

export const AUDIO_PRESETS: AudioPresetSpec[] = [
  // ── SFX ──────────────────────────────────────────────────────────────────
  {
    id: 'whoosh',
    name: 'Airy Motion Whoosh',
    subcategory: 'Sound effects',
    kindGroup: 'sfx',
    defaultDurationSec: 0.75,
    maxDurationSec: 4,
    description: 'Smooth swept band-limited noise whoosh for transitions, camera whips, and card entrances.',
    tags: ['sfx', 'whoosh', 'transition', 'motion', 'wav', 'procedural', 'cc0'],
  },
  {
    id: 'impact',
    name: 'Cinematic Sub Impact',
    subcategory: 'Sound effects',
    kindGroup: 'sfx',
    defaultDurationSec: 1.4,
    maxDurationSec: 4,
    description: 'Punchy low-end hit combining pitch-dropping sine thump and filtered transient burst.',
    tags: ['sfx', 'impact', 'hit', 'boom', 'cinematic', 'wav', 'cc0'],
  },
  {
    id: 'riser',
    name: 'Tension Sweep Riser',
    subcategory: 'Sound effects',
    kindGroup: 'sfx',
    defaultDurationSec: 2.5,
    maxDurationSec: 8,
    description: 'Ascending harmonic sweep with rising air texture leading into reveals or scene cuts.',
    tags: ['sfx', 'riser', 'build', 'sweep', 'tension', 'wav', 'cc0'],
  },
  {
    id: 'pop',
    name: 'Clean UI Pop',
    subcategory: 'Sound effects',
    kindGroup: 'sfx',
    defaultDurationSec: 0.14,
    maxDurationSec: 1,
    description: 'Crisp short bubble pop for badge appearances, tooltip entries, and playful micro-motion.',
    tags: ['sfx', 'pop', 'ui', 'bubble', 'micro-interaction', 'wav', 'cc0'],
  },
  {
    id: 'click',
    name: 'Tactile UI Click',
    subcategory: 'Sound effects',
    kindGroup: 'sfx',
    defaultDurationSec: 0.08,
    maxDurationSec: 0.5,
    description: 'Ultra-short damped mechanical click ideal for cursor actions and button presses in SaaS demos.',
    tags: ['sfx', 'click', 'ui', 'cursor', 'button', 'wav', 'cc0'],
  },
  {
    id: 'glitch',
    name: 'Digital Glitch Stutter',
    subcategory: 'Sound effects',
    kindGroup: 'sfx',
    defaultDurationSec: 0.6,
    maxDurationSec: 3,
    description: 'Stepped sample-and-hold digital stutter with high-frequency jitter for glitch transitions.',
    tags: ['sfx', 'glitch', 'digital', 'error', 'cyber', 'wav', 'cc0'],
  },
  {
    id: 'typing',
    name: 'Mechanical Typing Cadence',
    subcategory: 'Sound effects',
    kindGroup: 'sfx',
    defaultDurationSec: 2.2,
    maxDurationSec: 10,
    description: 'Deterministic sequence of crisp mechanical keystroke clicks for terminal and search-bar demos.',
    tags: ['sfx', 'typing', 'keyboard', 'ui', 'demo', 'wav', 'cc0'],
  },
  {
    id: 'bass-drop',
    name: 'Deep Bass Drop',
    subcategory: 'Sound effects',
    kindGroup: 'sfx',
    defaultDurationSec: 1.8,
    maxDurationSec: 5,
    description: 'Smooth exponential sub-bass drop descending from 125 Hz to 34 Hz with soft harmonic warmth.',
    tags: ['sfx', 'bass-drop', 'sub', 'drop', 'reveal', 'wav', 'cc0'],
  },
  {
    id: 'chime',
    name: 'Minimal Resolve Chime',
    subcategory: 'Sound effects',
    kindGroup: 'sfx',
    defaultDurationSec: 1.6,
    maxDurationSec: 5,
    description: 'Warm clean bell triad (A5/C#6/E6) with natural exponential decay for end cards and confirmations.',
    tags: ['sfx', 'chime', 'bell', 'end-card', 'success', 'wav', 'cc0'],
  },

  // ── Foley ────────────────────────────────────────────────────────────────
  {
    id: 'footstep-tap',
    name: 'Hard-Floor Footsteps (Foley)',
    subcategory: 'Foley',
    kindGroup: 'foley',
    defaultDurationSec: 3.0,
    maxDurationSec: 10,
    description: 'Evenly paced heel-and-toe wooden/concrete footstep foley sequence for scene realism.',
    tags: ['foley', 'footsteps', 'walk', 'steps', 'wav', 'cc0'],
  },
  {
    id: 'paper-rustle',
    name: 'Paper Page Rustle (Foley)',
    subcategory: 'Foley',
    kindGroup: 'foley',
    defaultDurationSec: 1.2,
    maxDurationSec: 5,
    description: 'High-passed crinkled paper texture with natural envelope swells for editorial and print visuals.',
    tags: ['foley', 'paper', 'rustle', 'page', 'editorial', 'wav', 'cc0'],
  },
  {
    id: 'cloth-swish',
    name: 'Cloth Fabric Swish (Foley)',
    subcategory: 'Foley',
    kindGroup: 'foley',
    defaultDurationSec: 0.9,
    maxDurationSec: 4,
    description: 'Soft dual-swipe filtered fabric movement ideal for subtle character or wipe realism.',
    tags: ['foley', 'cloth', 'fabric', 'swish', 'wav', 'cc0'],
  },
  {
    id: 'door-knock',
    name: 'Wooden Double Knock (Foley)',
    subcategory: 'Foley',
    kindGroup: 'foley',
    defaultDurationSec: 1.1,
    maxDurationSec: 4,
    description: 'Resonant low-mid wooden body knock pattern with room reflection tail.',
    tags: ['foley', 'knock', 'wood', 'door', 'wav', 'cc0'],
  },

  // ── Ambience ─────────────────────────────────────────────────────────────
  {
    id: 'room-tone',
    name: 'Clean Studio Room Tone',
    subcategory: 'Ambience',
    kindGroup: 'ambience',
    defaultDurationSec: 5.0,
    maxDurationSec: 12,
    description: 'Ultra-subtle warm low-frequency air bed for gluing dialogue cuts and preventing dead silence.',
    tags: ['ambience', 'room-tone', 'studio', 'air', 'bed', 'wav', 'cc0'],
  },
  {
    id: 'rain-ambience',
    name: 'Soft Rainfall Bed',
    subcategory: 'Ambience',
    kindGroup: 'ambience',
    defaultDurationSec: 5.0,
    maxDurationSec: 12,
    description: 'Continuous gentle rain texture with subtle micro-droplet transients for moody scenes.',
    tags: ['ambience', 'rain', 'nature', 'weather', 'loop', 'wav', 'cc0'],
  },
  {
    id: 'wind-ambience',
    name: 'High-Altitude Wind Breeze',
    subcategory: 'Ambience',
    kindGroup: 'ambience',
    defaultDurationSec: 5.0,
    maxDurationSec: 12,
    description: 'Slowly modulated resonant airflow evoking open landscapes, mountains, or exterior shots.',
    tags: ['ambience', 'wind', 'nature', 'breeze', 'atmosphere', 'wav', 'cc0'],
  },
  {
    id: 'city-hum',
    name: 'Distant Urban City Hum',
    subcategory: 'Ambience',
    kindGroup: 'ambience',
    defaultDurationSec: 5.0,
    maxDurationSec: 12,
    description: 'Warm filtered low-mid distant traffic drone providing subtle exterior metropolitan depth.',
    tags: ['ambience', 'city', 'urban', 'traffic', 'drone', 'wav', 'cc0'],
  },
  {
    id: 'vinyl-crackle',
    name: 'Warm Vinyl Analog Crackle',
    subcategory: 'Ambience',
    kindGroup: 'ambience',
    defaultDurationSec: 5.0,
    maxDurationSec: 12,
    description: 'Subtle analog hiss bed punctuated by sparse vinyl dust ticks for retro and filmic motion pieces.',
    tags: ['ambience', 'vinyl', 'crackle', 'analog', 'retro', 'film', 'wav', 'cc0'],
  },
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function encodeWavMono16(samples: Float32Array, sampleRate: number): Buffer {
  // Safe peak normalization below full scale to avoid clipping
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
  }
  const scale = peak > 0.001 ? Math.min(0.9 / peak, 1.5) : 1;

  const byteRate = sampleRate * 2;
  const dataSize = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(2, 32); // block align
  buffer.writeUInt16LE(16, 34); // bits per sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i] * scale));
    buffer.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  return buffer;
}

export function generateSfxWav(
  presetId: string,
  durationOverride?: number,
  seed = 42,
): { filename: string; contentType: string; durationSec: number; buffer: Buffer } | null {
  const spec = AUDIO_PRESETS.find((p) => p.id === presetId);
  if (!spec) return null;

  const duration = Math.min(
    Math.max(Number.isFinite(durationOverride) ? Number(durationOverride) : spec.defaultDurationSec, 0.05),
    spec.maxDurationSec,
  );
  const totalSamples = Math.max(256, Math.round(duration * AUDIO_SAMPLE_RATE));
  const out = new Float32Array(totalSamples);
  const sr = AUDIO_SAMPLE_RATE;
  const rand = mulberry32(seed);
  const white = () => rand() * 2 - 1;

  // Simple one-pole state variables
  let lp = 0;
  let hp = 0;
  let prevX = 0;
  let pink0 = 0;
  let pink1 = 0;
  let pink2 = 0;
  let phase = 0;

  const nextPink = () => {
    const w = white();
    pink0 = 0.997 * pink0 + w * 0.029;
    pink1 = 0.985 * pink1 + w * 0.032;
    pink2 = 0.950 * pink2 + w * 0.048;
    return (pink0 + pink1 + pink2 + w * 0.12) * 1.8;
  };

  switch (spec.id) {
    case 'whoosh': {
      for (let i = 0; i < totalSamples; i++) {
        const u = i / totalSamples;
        const env = Math.pow(Math.sin(Math.PI * u), 1.7);
        const cutoff = 0.02 + Math.pow(Math.sin(Math.PI * u), 1.4) * 0.34;
        const x = white();
        lp += cutoff * (x - lp);
        hp = x - lp;
        const airy = lp * 0.72 + hp * 0.14;
        out[i] = airy * env * 1.3;
      }
      break;
    }

    case 'impact': {
      for (let i = 0; i < totalSamples; i++) {
        const t = i / sr;
        const freq = 42 + 165 * Math.exp(-t * 14);
        phase += (2 * Math.PI * freq) / sr;
        const sub = Math.sin(phase) * Math.exp(-t * 3.1);
        const transientEnv = Math.exp(-t * 28);
        lp += 0.22 * (white() - lp);
        const punch = lp * transientEnv * 0.85;
        out[i] = Math.tanh((sub * 0.95 + punch) * 1.4);
      }
      break;
    }

    case 'riser': {
      for (let i = 0; i < totalSamples; i++) {
        const u = i / totalSamples;
        const env = Math.pow(u, 2.2) * (1 - Math.max(0, (u - 0.96) / 0.04));
        const freq = 110 * Math.pow(12, u);
        phase += (2 * Math.PI * freq) / sr;
        const tone = (Math.sin(phase) + 0.35 * Math.sin(phase * 1.5)) * 0.45;
        const cutoff = 0.03 + u * 0.48;
        lp += cutoff * (white() - lp);
        out[i] = (tone + lp * 0.65) * env;
      }
      break;
    }

    case 'pop': {
      for (let i = 0; i < totalSamples; i++) {
        const t = i / sr;
        const freq = 260 + 680 * Math.exp(-t * 36);
        phase += (2 * Math.PI * freq) / sr;
        const env = Math.min(1, t / 0.004) * Math.exp(-t * 34);
        out[i] = Math.sin(phase) * env;
      }
      break;
    }

    case 'click': {
      for (let i = 0; i < totalSamples; i++) {
        const t = i / sr;
        const env = Math.exp(-t * 190);
        const body = Math.sin(2 * Math.PI * 1850 * t) * 0.55;
        const snap = white() * Math.exp(-t * 420) * 0.8;
        out[i] = (body + snap) * env;
      }
      break;
    }

    case 'glitch': {
      let holdVal = 0;
      let holdCount = 0;
      for (let i = 0; i < totalSamples; i++) {
        const u = i / totalSamples;
        if (holdCount <= 0) {
          holdCount = Math.floor(4 + rand() * 58);
          const gate = rand() > 0.25 ? 1 : 0;
          holdVal = gate * (white() * 0.65 + (rand() > 0.5 ? 0.5 : -0.5));
        }
        holdCount--;
        const env = Math.sin(Math.PI * u) > 0.08 ? 1 : 0.2;
        out[i] = holdVal * env * 0.85;
      }
      break;
    }

    case 'typing': {
      // Build pseudo-random human cadence of key strikes
      const strikes: Array<{ at: number; pitch: number; gain: number }> = [];
      let cursor = 0.05;
      while (cursor < duration - 0.06) {
        strikes.push({
          at: cursor,
          pitch: 1400 + rand() * 1400,
          gain: 0.55 + rand() * 0.45,
        });
        cursor += 0.075 + rand() * 0.14;
      }
      for (const s of strikes) {
        const startIdx = Math.floor(s.at * sr);
        const len = Math.floor(0.032 * sr);
        for (let k = 0; k < len && startIdx + k < totalSamples; k++) {
          const t = k / sr;
          const thud = Math.sin(2 * Math.PI * 240 * t) * Math.exp(-t * 140) * 0.5;
          const clack = (Math.sin(2 * Math.PI * s.pitch * t) * 0.45 + white() * 0.65) * Math.exp(-t * 280);
          out[startIdx + k] += (thud + clack) * s.gain;
        }
      }
      break;
    }

    case 'bass-drop': {
      for (let i = 0; i < totalSamples; i++) {
        const t = i / sr;
        const u = i / totalSamples;
        const freq = 34 + 92 * Math.exp(-t * 2.7);
        phase += (2 * Math.PI * freq) / sr;
        const env = Math.min(1, t / 0.012) * Math.pow(1 - u, 1.35);
        out[i] = Math.tanh(Math.sin(phase) * 1.55) * env;
      }
      break;
    }

    case 'chime': {
      const notes = [880, 1108.73, 1318.51]; // A5, C#6, E6
      for (let i = 0; i < totalSamples; i++) {
        const t = i / sr;
        let sample = 0;
        for (let n = 0; n < notes.length; n++) {
          const offsetT = t - n * 0.04;
          if (offsetT < 0) continue;
          const env = Math.min(1, offsetT / 0.006) * Math.exp(-offsetT * (2.6 + n * 0.4));
          sample += (Math.sin(2 * Math.PI * notes[n] * offsetT) + 0.18 * Math.sin(4 * Math.PI * notes[n] * offsetT)) * env;
        }
        out[i] = sample * 0.42;
      }
      break;
    }

    case 'footstep-tap': {
      const stepInterval = 0.52;
      for (let st = 0.08; st < duration - 0.1; st += stepInterval) {
        const startIdx = Math.floor(st * sr);
        const len = Math.floor(0.14 * sr);
        const fBase = 110 + rand() * 35;
        for (let k = 0; k < len && startIdx + k < totalSamples; k++) {
          const t = k / sr;
          const heel = Math.sin(2 * Math.PI * fBase * t) * Math.exp(-t * 48);
          const grit = white() * Math.exp(-t * 95) * 0.45;
          // subtle toe tap 90ms after heel
          const tToe = t - 0.08;
          const toe = tToe > 0 ? Math.sin(2 * Math.PI * (fBase * 1.35) * tToe) * Math.exp(-tToe * 70) * 0.42 : 0;
          out[startIdx + k] += heel * 0.8 + grit + toe;
        }
      }
      break;
    }

    case 'paper-rustle': {
      for (let i = 0; i < totalSamples; i++) {
        const u = i / totalSamples;
        const burst = 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(u * Math.PI * 5.2 + Math.sin(u * 19))), 1.5);
        const x = white();
        const high = x - prevX;
        prevX = x;
        const crinkle = rand() > 0.992 ? white() * 2.2 : 0;
        const fade = Math.sin(Math.PI * u);
        out[i] = (high * 0.42 + crinkle * 0.35) * burst * fade;
      }
      break;
    }

    case 'cloth-swish': {
      for (let i = 0; i < totalSamples; i++) {
        const u = i / totalSamples;
        const env = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.9)), 2) * 0.9 +
          Math.pow(Math.sin(Math.PI * Math.max(0, (u - 0.45) * 1.8)), 2) * 0.65;
        const x = nextPink();
        lp += 0.14 * (x - lp);
        out[i] = lp * env;
      }
      break;
    }

    case 'door-knock': {
      const knocks = [0.06, 0.28, 0.56];
      for (const kt of knocks) {
        const startIdx = Math.floor(kt * sr);
        const len = Math.floor(0.22 * sr);
        for (let k = 0; k < len && startIdx + k < totalSamples; k++) {
          const t = k / sr;
          const res =
            Math.sin(2 * Math.PI * 168 * t) * Math.exp(-t * 32) +
            Math.sin(2 * Math.PI * 295 * t) * Math.exp(-t * 45) * 0.45 +
            white() * Math.exp(-t * 160) * 0.3;
          out[startIdx + k] += res * 0.72;
        }
      }
      break;
    }

    case 'room-tone': {
      for (let i = 0; i < totalSamples; i++) {
        const u = i / totalSamples;
        const edge = Math.min(1, u * 20, (1 - u) * 20);
        const x = nextPink();
        lp += 0.045 * (x - lp);
        out[i] = (lp * 0.8 + Math.sin((2 * Math.PI * 58 * i) / sr) * 0.05) * edge;
      }
      break;
    }

    case 'rain-ambience': {
      for (let i = 0; i < totalSamples; i++) {
        const u = i / totalSamples;
        const edge = Math.min(1, u * 18, (1 - u) * 18);
        const x = nextPink();
        lp += 0.26 * (x - lp);
        const droplet = rand() > 0.9992 ? (rand() * 2 - 1) * 1.4 : 0;
        out[i] = (lp * 0.85 + droplet) * edge;
      }
      break;
    }

    case 'wind-ambience': {
      for (let i = 0; i < totalSamples; i++) {
        const u = i / totalSamples;
        const t = i / sr;
        const edge = Math.min(1, u * 15, (1 - u) * 15);
        const gust = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.2 + Math.sin(t * 0.43)));
        const cutoff = 0.015 + gust * 0.075;
        lp += cutoff * (white() - lp);
        out[i] = lp * (0.6 + gust * 0.8) * edge;
      }
      break;
    }

    case 'city-hum': {
      for (let i = 0; i < totalSamples; i++) {
        const u = i / totalSamples;
        const t = i / sr;
        const edge = Math.min(1, u * 15, (1 - u) * 15);
        const x = nextPink();
        lp += 0.06 * (x - lp);
        const traffic = 0.78 + 0.22 * Math.sin(t * 0.85);
        const hum = Math.sin(2 * Math.PI * 72 * t) * 0.08 + Math.sin(2 * Math.PI * 110 * t) * 0.04;
        out[i] = (lp * 1.05 * traffic + hum) * edge;
      }
      break;
    }

    case 'vinyl-crackle': {
      for (let i = 0; i < totalSamples; i++) {
        const u = i / totalSamples;
        const edge = Math.min(1, u * 20, (1 - u) * 20);
        const hiss = nextPink() * 0.14;
        const popSpike = rand() > 0.9985 ? white() * (0.45 + rand() * 0.7) : 0;
        lp += 0.35 * (popSpike - lp);
        out[i] = (hiss + lp * 0.9) * edge;
      }
      break;
    }
  }

  return {
    filename: `${spec.id}.wav`,
    contentType: 'audio/wav',
    durationSec: Math.round(duration * 100) / 100,
    buffer: encodeWavMono16(out, sr),
  };
}
