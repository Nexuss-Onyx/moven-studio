import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { base64ToBytes, decodeWavToFloat32, encodeFloat32ToWav } from '../src/engine/voice/wav.ts';

const outDir = path.resolve('.cache/agi_vo');
fs.mkdirSync(outDir, { recursive: true });

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

export const MOVEMENTS = [
  {
    id: 'm1',
    slotStart: 0.75,
    slotMaxEnd: 7.45,
    text: 'For seventy years, intelligence was a question. <breath> Now, quietly, it has begun to answer.',
    style:
      'Calm, resonant documentary baritone. Warm, contemplative, unhurried opening with soft intimacy and quiet awe. Slight natural pause after question.',
  },
  {
    id: 'm2',
    slotStart: 8.4,
    slotMaxEnd: 17.0,
    text: 'It moved beyond guessing the next word. <breath> Systems pause to think — branching, verifying, and self-correcting before they speak.',
    style:
      'Calm, resonant documentary baritone. Measured clarity, gentle momentum on branching, verifying, and self-correcting. Natural warm studio mic presence.',
  },
  {
    id: 'm3',
    slotStart: 17.85,
    slotMaxEnd: 26.4,
    text: 'Vision, logic, language, sound, and code weave into one mind — planning and building across hours, not seconds.',
    style:
      'Calm, resonant documentary baritone. Smooth lyrical flow listing the five senses, brightening warmly on one mind and resting softly on hours, not seconds.',
  },
  {
    id: 'm4',
    slotStart: 27.35,
    slotMaxEnd: 37.35,
    text: 'In mathematics, formal proofs take shape. <breath> In biology, molecular worlds unfold. And climate models trace every storm with startling clarity.',
    style:
      'Calm, resonant documentary baritone. Quiet wonder and documentary authority, giving each scientific discipline its own gentle breath.',
  },
  {
    id: 'm5',
    slotStart: 38.4,
    slotMaxEnd: 46.3,
    text: "We aren't at the finish line yet. <breath> Open-world wisdom still needs patience, care, and human judgment.",
    style:
      'Calm, resonant documentary baritone. Honest, humble, grounded warmth — reassuring and deeply human.',
  },
  {
    id: 'm6',
    slotStart: 47.2,
    slotMaxEnd: 52.85,
    text: 'Because intelligence was never meant to replace us. <breath> It widens what we reach.',
    style:
      'Calm, resonant documentary baritone. Uplifting, warm, optimistic swell carried with restrained grace.',
  },
  {
    id: 'm7',
    slotStart: 54.05,
    slotMaxEnd: 57.8,
    text: 'Welcome to the quiet dawn.',
    style:
      'Calm, resonant documentary baritone. Soft, affectionate closing cadence lingering gently into silence.',
  },
];

async function trimSilence(samples: Float32Array, sr: number, thresh = 0.008): Promise<Float32Array> {
  let start = 0;
  let end = samples.length - 1;
  while (start < end && Math.abs(samples[start]) < thresh) start++;
  while (end > start && Math.abs(samples[end]) < thresh) end--;
  const padStart = Math.max(0, start - Math.round(sr * 0.04));
  const padEnd = Math.min(samples.length, end + Math.round(sr * 0.14));
  return samples.slice(padStart, padEnd);
}

async function main() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY not found in environment');
  }

  const manifest: Array<{
    id: string;
    file: string;
    slotStart: number;
    durationSec: number;
    sampleRate: number;
    text: string;
  }> = [];

  for (const m of MOVEMENTS) {
    const outFile = path.join(outDir, `${m.id}.wav`);
    if (fs.existsSync(outFile)) {
      const existing = fs.readFileSync(outFile);
      const decoded = decodeWavToFloat32(new Uint8Array(existing), 24000);
      const dur = decoded.samples.length / decoded.sampleRate;
      console.log(`Cached ${m.id}: ${dur.toFixed(3)}s`);
      manifest.push({
        id: m.id,
        file: outFile,
        slotStart: m.slotStart,
        durationSec: Number(dur.toFixed(3)),
        sampleRate: decoded.sampleRate,
        text: m.text.replace(/<[^>]+>/g, '').replace(/\s{2,}/g, ' ').trim(),
      });
      continue;
    }

    console.log(`Synthesizing ${m.id}...`);
    let interaction;
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        interaction = await audioAi.interactions.create({
          model: 'gemini-3.8-flash-tts',
          input: [
            {
              type: 'text',
              text: m.text,
              annotations: [{ type: 'speech_metadata', style: m.style }],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [{ language: 'en-US', voice: 'Charon' }],
          },
          store: false,
        });
        break;
      } catch (err) {
        const status = (err as { status?: number })?.status;
        if (status === 429 && attempt < 4) {
          console.log(`  Rate limit (429), waiting 28s before retry ${attempt + 1}...`);
          await new Promise((r) => setTimeout(r, 28000));
          continue;
        }
        throw err;
      }
    }

    const audio = interaction?.output_audio;
    if (!audio?.data) {
      throw new Error(`No audio returned for ${m.id}`);
    }
    const decoded = decodeWavToFloat32(base64ToBytes(audio.data), 24000);
    const trimmed = await trimSilence(decoded.samples, decoded.sampleRate);
    const dur = trimmed.length / decoded.sampleRate;
    fs.writeFileSync(outFile, encodeFloat32ToWav([trimmed], decoded.sampleRate));
    console.log(`  -> ${m.id}: ${dur.toFixed(3)}s (slot ${(m.slotMaxEnd - m.slotStart).toFixed(2)}s)`);
    manifest.push({
      id: m.id,
      file: outFile,
      slotStart: m.slotStart,
      durationSec: Number(dur.toFixed(3)),
      sampleRate: decoded.sampleRate,
      text: m.text.replace(/<[^>]+>/g, '').replace(/\s{2,}/g, ' ').trim(),
    });
  }

  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('Done! Saved manifest to .cache/agi_vo/manifest.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
