import assert from 'node:assert/strict';
import test from 'node:test';
import { computeChecksum } from '../mvn/hash';
import { compileMv2ToRenderPlan, MV_V2_MAGIC, MV_V2_VERSION } from '../mv/v2';
import { renderMv2PlanFrame } from './compositor';
import { getMotionBlurOffsets } from './motionBlur';

function makeRecordingCtx() {
  const ops: string[] = [];
  const noopGrad = () => ({ addColorStop: () => {} });
  const ctx: Record<string, unknown> = {
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'round',
    lineJoin: 'round',
    font: '16px sans-serif',
    textAlign: 'center',
    textBaseline: 'middle',
    shadowColor: 'transparent',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    save: () => ops.push('save'),
    restore: () => ops.push('restore'),
    translate: (x: number, y: number) => ops.push(`tr:${x.toFixed(1)},${y.toFixed(1)}`),
    rotate: (r: number) => ops.push(`rot:${r.toFixed(2)}`),
    scale: (x: number, y: number) => ops.push(`sc:${x.toFixed(2)},${y.toFixed(2)}`),
    beginPath: () => ops.push('bp'),
    closePath: () => ops.push('cp'),
    moveTo: () => {},
    lineTo: () => {},
    quadraticCurveTo: () => {},
    arc: () => ops.push('arc'),
    ellipse: () => ops.push('ell'),
    rect: () => ops.push('rect'),
    clip: () => ops.push('clip'),
    fill: () => ops.push('fill'),
    stroke: () => ops.push('stroke'),
    fillRect: () => ops.push('fr'),
    strokeRect: () => ops.push('sr'),
    fillText: (t: string) => ops.push(`txt:${t}`),
    measureText: (t: string) => ({ width: t.length * 14 }),
    createLinearGradient: noopGrad,
    createRadialGradient: noopGrad,
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, ops };
}

test('renderMv2PlanFrame produces bit-identical Canvas2D command hashes across cold seeks', () => {
  const res = compileMv2ToRenderPlan(
    {
      mv: MV_V2_MAGIC,
      version: MV_V2_VERSION,
      meta: { id: 'comp-test', title: 'Comp', subtitle: 'Test', seed: 5, aspect: '16:9', fps: 30, resolution: '1080p', stage: 'final', motionStyle: 'optimistic_daylight' },
      color: { space: 'oklab', palette: { bg: '#0E1322', primary: '#FF6B4A', accent: '#63D2FF', ink: '#FFFFFF' } },
      post: { grainAmount: 0.02, vignette: 0.16, bloom: { enabled: true, threshold: 0.7, strength: 0.25, radius: 16 }, motionBlur: { enabled: true, shutterAngle: 180, samples: 3, velocityThreshold: 400 } },
      camera: { x: [{ t: 0, v: 0 }, { t: 4, v: 50 }], driftAmp: 3 },
      beats: [{ id: 'b1', label: 'A', role: 'hook', start: 0, end: 4 }],
      actors: [
        { id: 'sky', kind: 'environment', enterSec: 0, exitSec: 4, zDepth: -200, x: 960, y: 540, w: 2200, h: 1200, payload: { kind: 'environment', module: 'sky_dome', primaryColor: '#0E1322', secondaryColor: '#253559' } },
        { id: 'rig', kind: 'rig', enterSec: 0, exitSec: 4, zDepth: 0, x: 960, y: 540, w: 220, h: 220, payload: { kind: 'rig', archetype: 'squircle_duo', bodyColor: '#63D2FF', expressions: [{ t: 0, state: 'happy' }] } },
        { id: 'txt', kind: 'kinetic_text', enterSec: 0, exitSec: 4, zDepth: 20, x: 960, y: 260, w: 800, h: 120, payload: { kind: 'kinetic_text', text: 'Live Engine', fontFamily: 'Inter', fontSize: 64, color: '#FFF', revealMode: 'word_mask_slide' } },
      ],
      matchLinks: [],
      emitters: [],
      assets: [],
      audio: { bpm: 108, t0: 0, masterGainDb: -6, fadeOutSec: 0.5, seed: 5, foleyHits: [] },
      exports: { format: 'mp4', quality: 'high', resolution: '1080p', fps: 30, includeAudio: false, sampleRate: 48000 },
    },
    { skipAudioRender: true }
  );
  assert.ok(res.ok && res.plan);

  const a = makeRecordingCtx();
  const b = makeRecordingCtx();
  renderMv2PlanFrame(a.ctx, res.plan, 1.5);
  renderMv2PlanFrame(b.ctx, res.plan, 1.5);
  assert.equal(computeChecksum(a.ops.join('|')), computeChecksum(b.ops.join('|')));
  assert.ok(a.ops.some((o) => o.startsWith('txt:Live')));
});

test('velocity-triggered motion blur returns single frame when slow and subframe offsets when fast', () => {
  assert.deepEqual(getMotionBlurOffsets(100, 30, { enabled: true, shutterAngle: 180, samples: 4, velocityThreshold: 400 }), [0]);
  const fast = getMotionBlurOffsets(1200, 30, { enabled: true, shutterAngle: 180, samples: 4, velocityThreshold: 400 });
  assert.equal(fast.length, 4);
  assert.ok(fast[0] < 0 && fast[3] > 0);
});
