import test from 'node:test';
import assert from 'node:assert/strict';
import { AGI_DEMOS, getAgiDemo } from './agiDemos.ts';
import {
  analyzeContinuity,
  buildGeminiTtsInputBlocks,
  countBreathCues,
  countWords,
  mapEstimatedMovementTimings,
  stripVocalTags,
} from './prosody.ts';
import { buildMasterSystemPrompt } from './skills.ts';
import { buildDefaultMastering, recommendVoice } from './voices.ts';
import {
  base64ToBytes,
  buildWaveformPeaks,
  bytesToBase64,
  decodeWavToFloat32,
  encodeFloat32ToWav,
  measureLoudness,
  stitchSegmentsSeamlessly,
} from './wav.ts';

function generateSine(freqHz: number, durationSec: number, sampleRate = 24000, amp = 0.5): Float32Array {
  const count = Math.floor(durationSec * sampleRate);
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    out[i] = Math.sin((2 * Math.PI * freqHz * i) / sampleRate) * amp;
  }
  return out;
}

test('all four AGI demos exist with distinct rhetorical methods and clean continuity', () => {
  assert.equal(AGI_DEMOS.length, 4);
  const methods = AGI_DEMOS.map((d) => d.method).sort();
  assert.deepEqual(methods, ['descriptive', 'expository', 'narrative', 'persuasive']);

  for (const demo of AGI_DEMOS) {
    const audit = analyzeContinuity(demo);
    assert.equal(audit.hasRoboticChopPatterns, false, `${demo.method} has robotic phrasing`);
    assert.ok(audit.breathCueCount >= 4, `${demo.method} should have natural breathing cues`);
    assert.ok(audit.wordCount >= 180, `${demo.method} should be a complete rich script`);
    assert.ok(audit.totalDurationSec < 140, `${demo.method} should stay tight around under 2 min`);
    assert.ok(audit.continuityScore >= 85, `${demo.method} score too low: ${audit.continuityScore}`);
  }
});

test('stripVocalTags removes TTS cues while keeping clean punctuation', () => {
  const input = '<breath> Hello there... <sigh> Wait — hold on <gasp> .';
  const clean = stripVocalTags(input);
  assert.equal(clean.includes('<breath>'), false);
  assert.equal(clean.includes('<sigh>'), false);
  assert.equal(clean, 'Hello there... Wait — hold on.');
  assert.equal(countBreathCues(input), 3);
  assert.equal(countWords(input), 6);
});

test('system prompt embeds rhetorical rules, anti-robotic laws, and content-driven extent without targets', () => {
  const prompt = buildMasterSystemPrompt('descriptive', 'documentary', 'standard_105s', 'Zephyr');
  assert.ok(prompt.includes('DESCRIPTIVE'));
  assert.ok(prompt.includes('DOCUMENTARY'));
  assert.ok(prompt.includes('<breath>'));
  assert.ok(prompt.includes('sight, sound, touch, smell, and taste'));
  assert.ok(prompt.includes('Zephyr'));
  assert.ok(prompt.includes('NEVER divide a script by rigid wall-clock timestamps'));
  assert.ok(prompt.includes('CONTENT-DRIVEN EXTENT'));
  assert.ok(!/~\d+\s*seconds/i.test(prompt));
  assert.ok(!/target spoken word count/i.test(prompt));
  assert.ok(!/under\s+\d+\s*min/i.test(prompt));
});

test('analyzeContinuity flags robotic timer chops and cliché ad wording', () => {
  const audit = analyzeContinuity({
    method: 'persuasive',
    movements: [
      {
        id: 'bad-1',
        label: 'Bad Intro',
        spokenText: '0:00-0:15 In today\'s fast-paced world, unlock the power of our revolutionary tool! Act now!',
        displayText: 'In today\'s fast-paced world, unlock the power of our revolutionary tool! Act now!',
        voiceStyle: 'Flat announcer',
        emotionalIntensity: 0.5,
        pace: 'conversational',
        intentionalPauseMs: 500,
        pauseIntent: 'thought_settle',
        craftNote: 'Bad example',
        crossfadeMs: 40,
      },
    ],
  });
  assert.equal(audit.hasRoboticChopPatterns, true);
  assert.ok(audit.warnings.length > 0);
  assert.ok(audit.continuityScore < 80);
});

test('buildGeminiTtsInputBlocks keeps expressive cues for flash-tts and strips for lite-tts', () => {
  const demo = getAgiDemo('narrative');
  const expressive = buildGeminiTtsInputBlocks(demo.movements, true);
  const lite = buildGeminiTtsInputBlocks(demo.movements, false);

  assert.equal(expressive.length, demo.movements.length);
  assert.ok(expressive[0].text.includes('<breath>'));
  assert.equal(lite[0].text.includes('<breath>'), false);
  assert.equal(expressive[0].annotations[0].type, 'speech_metadata');
});

test('WAV encode -> base64 -> decode round-trips PCM faithfully', () => {
  const sampleRate = 24000;
  const orig = generateSine(440, 0.25, sampleRate, 0.4);
  const encoded = encodeFloat32ToWav([orig], sampleRate);
  assert.equal(encoded[0], 0x52); // 'R'
  assert.equal(encoded[1], 0x49); // 'I'
  assert.equal(encoded[8], 0x57); // 'W'

  const b64 = bytesToBase64(encoded);
  const restored = base64ToBytes(b64);
  const decoded = decodeWavToFloat32(restored);
  assert.equal(decoded.sampleRate, sampleRate);
  assert.equal(decoded.samples.length, orig.length);

  let maxDiff = 0;
  for (let i = 0; i < orig.length; i++) {
    maxDiff = Math.max(maxDiff, Math.abs(decoded.samples[i] - orig[i]));
  }
  assert.ok(maxDiff < 0.001, `Max quantization error too large: ${maxDiff}`);
});

test('stitchSegmentsSeamlessly joins clips with purposeful silence and no boundary jumps', () => {
  const sr = 24000;
  const a = generateSine(220, 0.3, sr, 0.5);
  const b = generateSine(330, 0.3, sr, 0.5);
  const result = stitchSegmentsSeamlessly(
    [
      { samples: a, trailingSilenceMs: 400, crossfadeMs: 40 },
      { samples: b, trailingSilenceMs: 200, crossfadeMs: 40 },
    ],
    sr,
  );
  assert.equal(result.boundaries.length, 2);
  assert.ok(result.samples.length > a.length + b.length);
  // Check silence region near end of first clip's pause
  const silentIdx = Math.floor((result.boundaries[0].pauseStartSec + 0.15) * sr);
  assert.ok(Math.abs(result.samples[silentIdx]) < 0.001);
});

test('measureLoudness and waveform peak extraction produce sensible broadcast numbers', () => {
  const sr = 24000;
  const sig = generateSine(440, 1.0, sr, 0.5);
  const metrics = measureLoudness(sig, sr, 1);
  assert.ok(Math.abs(metrics.peakDb - -6.0) < 0.2);
  assert.ok(Math.abs(metrics.rmsDb - -9.0) < 0.3);
  assert.ok(metrics.estimatedLufs > -12 && metrics.estimatedLufs < -7);
  assert.equal(metrics.durationSec, 1.0);

  const peaks = buildWaveformPeaks(sig, 50);
  assert.equal(peaks.length, 50);
  assert.ok(peaks.every((p) => p > 0.4 && p <= 0.51));
});

test('movement timings map proportionally onto actual rendered audio duration', () => {
  const demo = getAgiDemo('expository');
  const timings = mapEstimatedMovementTimings(demo.movements, 90);
  assert.equal(timings.length, demo.movements.length);
  assert.equal(timings[0].startSec, 0);
  assert.equal(timings[timings.length - 1].endSec, 90);
  for (let i = 1; i < timings.length; i++) {
    assert.ok(timings[i].startSec >= timings[i - 1].startSec);
  }
});

test('voice recommendation and default mastering presets resolve validly', () => {
  const voice = recommendVoice('persuasive', 'product_ad');
  assert.ok(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'].includes(voice));
  const preset = buildDefaultMastering('descriptive', 'documentary', 'Zephyr');
  assert.equal(preset.space, 'documentary_stage');
  assert.equal(preset.bypassDsp, false);
});
