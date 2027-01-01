import assert from 'node:assert/strict';
import test from 'node:test';
import { auditMv2Plan } from '../../mvn/auditor';
import { compileMv2ToMvn, deserializeMvn, serializeMvn } from '../../mvn/compiler';
import { MovenScoreBuilder } from '../../audio/score';
import {
  compileMv2ToRenderPlan,
  evaluateRenderPlanV2Frame,
  hashEvaluatedFrameV2,
  MV_V2_MAGIC,
  MV_V2_VERSION,
  type MvProgramV2,
} from './index';

function buildContinuousFixture(): MvProgramV2 {
  const sb = new MovenScoreBuilder().seed(11).tempo(108);
  sb.program('pad', 'pad', { gainDb: -4 });
  sb.chord('pad', ['D4', 'F#4', 'A4', 'C#5'], { beat: 0, beats: 12, vel: 72 });
  sb.drum('kick', { beat: 0, vel: 88 });
  const score = sb.build(9.0);

  return {
    mv: MV_V2_MAGIC,
    version: MV_V2_VERSION,
    meta: {
      id: 'compile-v2-fixture',
      title: 'Compile Test',
      subtitle: 'Anti-slideshow checks',
      seed: 11,
      aspect: '16:9',
      fps: 30,
      resolution: '1080p',
      stage: 'final',
      motionStyle: 'optimistic_daylight',
    },
    color: {
      space: 'oklab',
      palette: { bg: '#0E1322', surface: '#1E2942', primary: '#FF6B4A', accent: '#63D2FF', ink: '#F8FAFC' },
    },
    post: {
      grainAmount: 0.025,
      vignette: 0.18,
      bloom: { enabled: true, threshold: 0.72, strength: 0.3, radius: 18 },
      motionBlur: { enabled: true, shutterAngle: 180, samples: 4, velocityThreshold: 400 },
    },
    camera: {
      x: [{ t: 0, v: -60 }, { t: 9, v: 60 }],
      zoom: [{ t: 0, v: 1.0 }, { t: 5, v: 1.08 }, { t: 9, v: 1.02 }],
      driftAmp: 5,
      driftFreq: 0.32,
    },
    beats: [
      { id: 'b1', label: 'Hook', role: 'hook', start: 0, end: 3.0, transitionStyle: 'match_morph' },
      { id: 'b2', label: 'Build', role: 'build', start: 3.0, end: 5.5, transitionStyle: 'iris_portal' },
      { id: 'b3', label: 'Resolve', role: 'resolve', start: 5.5, end: 9.0, transitionStyle: 'luminance_bloom' },
    ],
    actors: [
      {
        id: 'sky',
        kind: 'environment',
        enterSec: -0.5,
        exitSec: 9.5,
        zDepth: -320,
        x: 960,
        y: 540,
        w: 2400,
        h: 1400,
        payload: { kind: 'environment', module: 'sky_dome', primaryColor: '#0E1322', secondaryColor: '#253559' },
      },
      {
        id: 'glow',
        kind: 'light',
        enterSec: 0,
        exitSec: 9.0,
        zDepth: -120,
        x: 960,
        y: 540,
        w: 900,
        h: 900,
        payload: { kind: 'light', lightType: 'radial_glow', color: '#FF6B4A', intensity: 0.45 },
      },
      {
        id: 'mascot',
        kind: 'rig',
        enterSec: 0,
        exitSec: 9.0,
        zDepth: 0,
        x: 960,
        y: 540,
        w: 220,
        h: 220,
        secondary: { squashStretch: 0.22 },
        motion: [{ property: 'x', spline: 'natural_cubic', keyframes: [{ t: 0, v: 620 }, { t: 4.5, v: 960 }, { t: 9, v: 1180 }] }],
        payload: {
          kind: 'rig',
          archetype: 'squircle_duo',
          bodyColor: '#63D2FF',
          expressions: [{ t: 0, state: 'neutral' }, { t: 4, state: 'happy' }],
        },
      },
      {
        id: 'title',
        kind: 'kinetic_text',
        enterSec: 0,
        exitSec: 9.0,
        parentId: 'mascot',
        zDepth: 60,
        x: 0,
        y: -170,
        w: 840,
        h: 120,
        payload: {
          kind: 'kinetic_text',
          text: 'Continuous World',
          fontFamily: 'Inter',
          fontSize: 72,
          color: '#F8FAFC',
          revealMode: 'word_mask_slide',
        },
      },
      {
        id: 'sparks',
        kind: 'particles',
        enterSec: 2.0,
        exitSec: 7.0,
        zDepth: 110,
        x: 960,
        y: 540,
        w: 600,
        h: 600,
        payload: { kind: 'particles', emitterId: 'em1' },
      },
    ],
    matchLinks: [
      { id: 'ml-1', fromActorId: 'mascot', toActorId: 'title', atSec: 2.8, durationSec: 0.6, mode: 'velocity_handoff', inheritVelocity: true },
    ],
    emitters: [
      { id: 'em1', preset: 'sparks', originX: 960, originY: 540, startSec: 2.0, endSec: 3.0, count: 16, seed: 5, colors: ['#FF6B4A', '#FFD166'] },
    ],
    assets: [],
    audio: { bpm: 108, t0: 0, masterGainDb: -6, fadeOutSec: 1.0, seed: 11, score, foleyHits: [{ id: 'h1', fx: 'pop', atSec: 2.0, vel: 84 }] },
    exports: { format: 'mp4', quality: 'high', resolution: '1080p', fps: 30, includeAudio: true, sampleRate: 48000 },
  };
}

test('compileMv2ToRenderPlan produces deterministic cold-vs-sequential frame hashes', () => {
  const prog = buildContinuousFixture();
  const c1 = compileMv2ToRenderPlan(prog, { audioSampleRate: 12000 });
  const c2 = compileMv2ToRenderPlan(prog, { audioSampleRate: 12000 });
  assert.ok(c1.ok && c1.plan && c2.ok && c2.plan);

  const cold = hashEvaluatedFrameV2(evaluateRenderPlanV2Frame(c1.plan, 4.2));
  for (let t = 0; t <= 4.2; t += 0.3) evaluateRenderPlanV2Frame(c2.plan, t);
  const seq = hashEvaluatedFrameV2(evaluateRenderPlanV2Frame(c2.plan, 4.2));
  assert.equal(cold, seq);
});

test('MVN2.3 compile + 16-gate motion & media audit + serialize round-trip', () => {
  const prog = buildContinuousFixture();
  const res = compileMv2ToMvn(prog, { audioSampleRate: 12000 });
  assert.ok(res.ok && res.bundle);
  assert.equal(res.bundle.engineId, 'moven-render-plan-v2');
  assert.equal(res.bundle.audit.checks.length, 16);
  assert.equal(res.bundle.audit.passed, true, JSON.stringify(res.bundle.audit.checks));

  const { report } = auditMv2Plan(res.bundle.renderPlanV2!, evaluateRenderPlanV2Frame);
  assert.ok(report.score >= 85, `expected high anti-slideshow score, got ${report.score}`);

  const rt = deserializeMvn(serializeMvn(res.bundle));
  assert.ok(rt.ok && rt.bundle?.renderPlanV2);
  assert.equal(rt.bundle.checksum, res.bundle.checksum);
});
