import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MV_V2_MAGIC,
  MV_V2_VERSION,
  parseMv2,
  serializeMv2,
  upgradeMv1ToMv2,
  type MvProgramV2,
} from './index';
import type { MvProgram } from '../schema';

function makeValidMv2(): MvProgramV2 {
  return {
    mv: MV_V2_MAGIC,
    version: MV_V2_VERSION,
    meta: {
      id: 'mv2-test-film',
      title: 'Continuous Test Film',
      subtitle: 'Unit test proof',
      seed: 1337,
      aspect: '16:9',
      fps: 30,
      resolution: '1080p',
      stage: 'final',
      motionStyle: 'optimistic_daylight',
    },
    color: {
      space: 'oklab',
      palette: {
        bg: '#0E1322',
        surface: '#1C2438',
        primary: '#FF6B4A',
        accent: '#63D2FF',
        ink: '#F8FAFC',
      },
    },
    post: {
      grainAmount: 0.02,
      vignette: 0.18,
      bloom: { enabled: true, threshold: 0.72, strength: 0.3, radius: 20 },
      motionBlur: { enabled: true, shutterAngle: 180, samples: 4, velocityThreshold: 400 },
    },
    camera: {
      x: [{ t: 0, v: 0 }, { t: 8, v: 20 }],
      zoom: [{ t: 0, v: 1.0 }, { t: 8, v: 1.06 }],
      driftAmp: 4,
      driftFreq: 0.35,
    },
    beats: [
      { id: 'b1', label: 'Hook', role: 'hook', start: 0, end: 3.5, transitionStyle: 'match_morph' },
      { id: 'b2', label: 'Resolve', role: 'resolve', start: 3.5, end: 8.0, transitionStyle: 'luminance_bloom' },
    ],
    actors: [
      {
        id: 'sky',
        kind: 'environment',
        enterSec: -0.5,
        exitSec: 8.5,
        zDepth: -300,
        x: 960,
        y: 540,
        w: 2400,
        h: 1400,
        payload: { kind: 'environment', module: 'sky_dome', primaryColor: '#0E1322', secondaryColor: '#1E2942' },
      },
      {
        id: 'hero-orb',
        kind: 'squircle',
        enterSec: 0,
        exitSec: 4.2,
        zDepth: 0,
        x: 960,
        y: 540,
        w: 220,
        h: 220,
        payload: { kind: 'squircle', exponent: 4, fill: '#FF6B4A' },
      },
      {
        id: 'hero-title',
        kind: 'kinetic_text',
        enterSec: 3.2,
        exitSec: 8.0,
        parentId: 'hero-orb',
        zDepth: 10,
        x: 0,
        y: -140,
        w: 900,
        h: 180,
        payload: {
          kind: 'kinetic_text',
          text: 'Continuous Cinema',
          fontFamily: 'Inter',
          fontSize: 82,
          color: '#F8FAFC',
          revealMode: 'word_mask_slide',
        },
      },
    ],
    matchLinks: [
      {
        id: 'ml-1',
        fromActorId: 'hero-orb',
        toActorId: 'hero-title',
        atSec: 3.2,
        durationSec: 0.6,
        mode: 'velocity_handoff',
        inheritVelocity: true,
      },
    ],
    emitters: [
      {
        id: 'em-sparks',
        preset: 'sparks',
        originX: 960,
        originY: 540,
        startSec: 1.0,
        endSec: 2.0,
        count: 16,
        seed: 7,
        colors: ['#FF6B4A', '#FFD166'],
      },
    ],
    assets: [],
    audio: {
      bpm: 108,
      t0: 0,
      masterGainDb: -6,
      fadeOutSec: 1.2,
      seed: 1337,
      foleyHits: [{ id: 'f1', fx: 'pop', atSec: 1.0, vel: 88 }],
    },
    exports: {
      format: 'mp4',
      quality: 'high',
      resolution: '1080p',
      fps: 30,
      includeAudio: true,
      sampleRate: 48000,
    },
  };
}

test('MV2 valid program parses cleanly and round-trips byte-stably', () => {
  const prog = makeValidMv2();
  const s1 = serializeMv2(prog);
  const parsed = parseMv2(s1);
  assert.equal(parsed.ok, true, JSON.stringify(parsed.diagnostics));
  assert.ok(parsed.program);
  const s2 = serializeMv2(parsed.program);
  assert.equal(s1, s2, 'MV2 serialization must be byte-identical across round-trips');
});

test('MV2 validator detects parent cycles, missing masks, unknown refs, and non-deterministic code', () => {
  const prog = makeValidMv2();
  prog.actors[1].parentId = 'hero-title'; // creates cycle hero-orb <-> hero-title
  prog.actors[2].maskId = 'nonexistent-mask';
  prog.matchLinks[0].toActorId = 'ghost-actor';
  (prog.actors[2].payload as { text: string }).text = 'Math.random() broke determinism';

  const res = parseMv2(prog);
  assert.equal(res.ok, false);
  const codes = new Set(res.diagnostics.map((d) => d.code));
  assert.ok(codes.has('MV2_E036'), 'expected cycle diagnostic MV2_E036');
  assert.ok(codes.has('MV2_E035'), 'expected missing mask diagnostic MV2_E035');
  assert.ok(codes.has('MV2_E051'), 'expected missing matchLink target MV2_E051');
  assert.ok(codes.has('MV2_E090'), 'expected determinism scan diagnostic MV2_E090');
});

test('upgradeMv1ToMv2 migrates legacy MV1 scene graph into continuous MV2 world', () => {
  const v1: MvProgram = {
    mv: 'MV1',
    version: '1.0.0',
    meta: {
      id: 'legacy-demo',
      title: 'Legacy Film',
      subtitle: 'V1 test',
      author: 'Studio',
      seed: 99,
      aspect: '16:9',
      fps: 30,
      resolution: '1080p',
      stage: 'rough',
    },
    style: {
      palette: {
        bg: '#0F172A',
        surface: '#1E293B',
        primary: '#38BDF8',
        accent: '#A78BFA',
        ink: '#F8FAFC',
        muted: '#94A3B8',
        highlight: '#F59E0B',
        indigo: '#6366F1',
        obsidian: '#020617',
      },
      typography: {
        displayFont: 'Inter',
        bodyFont: 'Inter',
        monoFont: 'JetBrains Mono',
      },
      motionStyle: 'editorial',
      grainAmount: 0.025,
    },
    timeline: {
      durationMode: 'content',
      scenes: [
        {
          id: 's1',
          label: 'Hook',
          role: 'hook',
          start: 0,
          end: 4.5,
          transitionIn: { kind: 'cut', durationSec: 0 },
          layers: [
            {
              id: 's1-bg',
              name: 'BG',
              kind: 'shape',
              layout: { x: 0.5, y: 0.5, w: 1, h: 1, unit: 'norm' },
              motion: [],
              shapeStyle: { shape: 'rect', fill: '#0F172A' },
            },
            {
              id: 's1-h1',
              name: 'Headline 1',
              kind: 'text',
              text: 'Motion lives here',
              layout: { x: 0.5, y: 0.5, w: 0.8, h: 0.2, unit: 'norm' },
              motion: [
                {
                  property: 'opacity',
                  keyframes: [{ t: 0, v: 0 }, { t: 0.5, v: 1, easing: 'sleekOut' }],
                },
              ],
              textStyle: {
                role: 'headline',
                fontFamily: 'Inter',
                fontSize: 72,
                color: '#F8FAFC',
              },
            },
          ],
        },
        {
          id: 's2',
          label: 'Close',
          role: 'resolve',
          start: 4.5,
          end: 9,
          transitionIn: { kind: 'crossfade', durationSec: 0.4 },
          layers: [
            {
              id: 's2-h1',
              name: 'Headline 2',
              kind: 'text',
              text: 'Built continuously',
              layout: { x: 0.5, y: 0.5, w: 0.8, h: 0.2, unit: 'norm' },
              motion: [],
              textStyle: {
                role: 'headline',
                fontFamily: 'Inter',
                fontSize: 64,
                color: '#F8FAFC',
              },
            },
          ],
        },
      ],
    },
    assets: [],
    audio: {
      voiceCues: [],
      music: { bpm: 100, startSec: 0, gain: 0.7, duckUnderVoiceDb: -8 },
      soundCues: [{ id: 'c1', type: 'type_click', at: 0.2, gain: 0.6 }],
    },
    exports: {
      format: 'mp4',
      quality: 'high',
      resolution: '1080p',
      fps: 30,
      includeAudio: true,
    },
  };

  const v2 = upgradeMv1ToMv2(v1);
  assert.equal(v2.mv, MV_V2_MAGIC);
  assert.equal(v2.color.space, 'oklab');
  assert.ok(v2.actors.some((a) => a.id === 'world-sky-dome'));
  assert.ok(!v2.actors.some((a) => a.id === 's1__s1-bg'), 'flat opaque bg rect should be dropped for sky dome');
  assert.equal(v2.matchLinks.length, 1);
  const parsed = parseMv2(serializeMv2(v2));
  assert.equal(parsed.ok, true, JSON.stringify(parsed.diagnostics));
});

test('Stage 2 MV2 media edits, widened asset kinds, media_grid, and audio stems validate and round-trip', async () => {
  const { MotionFilm } = await import('../dsl');
  const validSha = 'a'.repeat(64);
  const film = new MotionFilm('stage2-contract', {
    title: 'Stage 2 Contract Test',
    subtitle: 'Schema validation proof',
    aspect: '16:9',
    fps: 30,
  })
    .beat('b1', 'Intro', 'hook', 0, 4.0, 'match_morph')
    .beat('b2', 'Grid', 'proof', 4.0, 9.0, 'object_wipe')
    .asset({
      id: 'hero-img',
      kind: 'image',
      query: 'minimal studio desk daylight',
      source: 'unresolved',
      required: true,
      constraints: { aspect: '16:9', minWidth: 1280, minHeight: 720, commercialSafeOnly: true },
    })
    .asset({ id: 'film-lut', kind: 'lut', query: 'warm-editorial', source: 'unresolved' })
    .asset({ id: 'brand-svg', kind: 'svg', query: 'compass icon', source: 'unresolved' })
    .asset({ id: 'room-amb', kind: 'audio_ambience', query: 'quiet studio room', source: 'unresolved' })
    .asset({ id: 'vo-main', kind: 'audio_voice', query: 'narration', source: 'unresolved' })
    .pinAsset('hero-img', validSha, `/api/v1/locker/${validSha}`)
    .lut('film-lut', 0.65)
    .mockup('phone-hero', {
      device: 'phone',
      assetSlot: 'hero-img',
      mediaKind: 'image',
      enterSec: 0,
      exitSec: 4.2,
      edit: {
        fit: 'cover',
        crop: { x: 0.05, y: 0.05, w: 0.9, h: 0.9 },
        focalPoint: { x: 0.5, y: 0.42 },
        kenBurns: { fromZoom: 1.0, toZoom: 1.12, fromX: 0.5, fromY: 0.45, toX: 0.52, toY: 0.4 },
        lutAssetSlot: 'film-lut',
        lutStrength: 0.7,
        grade: { exposure: 0.1, contrast: 1.06, saturation: 1.04 },
      },
    })
    .iconActor('logo-svg', {
      assetSlot: 'brand-svg',
      enterSec: 0.4,
      exitSec: 4.0,
      size: 160,
    })
    .mediaGrid('bento', {
      layout: '2-up',
      enterSec: 4.0,
      exitSec: 9.0,
      cells: [
        { id: 'c1', assetSlot: 'hero-img', mediaKind: 'image', label: 'Left' },
        { id: 'c2', assetSlot: 'hero-img', mediaKind: 'image', label: 'Right', wipeDelaySec: 0.2 },
      ],
    })
    .audioStem({
      id: 'stem-amb',
      role: 'ambience',
      assetSlot: 'room-amb',
      startSec: 0,
      endSec: 9.0,
      gainDb: -16,
      pan: 0,
      loop: true,
      fadeInSec: 0.4,
      fadeOutSec: 1.0,
      jCutLeadSec: 0.2,
      duckUnderVoice: true,
    })
    .audioStem({
      id: 'stem-vo',
      role: 'voice',
      assetSlot: 'vo-main',
      startSec: 0.5,
      endSec: 7.5,
      gainDb: 0,
      pan: 0,
    })
    .loudness(-14, true)
    .build();

  const serialized1 = serializeMv2(film);
  const parsed = parseMv2(serialized1);
  assert.equal(parsed.ok, true, JSON.stringify(parsed.diagnostics));
  assert.equal(serializeMv2(parsed.program!), serialized1);

  // Reject out-of-range edits and bad stems
  const bad = structuredClone(film);
  const mediaActor = bad.actors.find((a) => a.id === 'phone-hero')!;
  if (mediaActor.payload.kind === 'media' && mediaActor.payload.edit) {
    mediaActor.payload.edit.trimInSec = 5;
    mediaActor.payload.edit.trimOutSec = 2;
    mediaActor.payload.edit.playbackRate = 9.0;
    mediaActor.payload.edit.crop = { x: 0.8, y: 0, w: 0.5, h: 1 };
    mediaActor.payload.edit.lutStrength = 1.5;
  }
  bad.assets[0].pinnedSha256 = 'not-a-sha';
  bad.audio.stems![0].pan = 2.5;
  const badRes = parseMv2(bad);
  assert.equal(badRes.ok, false);
  const codes = new Set(badRes.diagnostics.map((d) => d.code));
  assert.ok(codes.has('MV2_E072'), 'trimOut <= trimIn');
  assert.ok(codes.has('MV2_E073'), 'playbackRate out of bounds');
  assert.ok(codes.has('MV2_E078'), 'crop out of [0..1]');
  assert.ok(codes.has('MV2_E074'), 'lutStrength out of [0..1]');
  assert.ok(codes.has('MV2_E093'), 'invalid sha256');
  assert.ok(codes.has('MV2_E106'), 'pan out of [-1..1]');
});

