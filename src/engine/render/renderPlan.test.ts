import test from 'node:test';
import assert from 'node:assert/strict';
import { GOLDEN_MVS_FIXTURES } from '../mvs';
import { buildMvFromMvs, evaluateRenderPlanFrame } from '../mv';
import { compileMvToMvn } from '../mvn';
import { hashEvaluatedFrame, hashPixelBytes } from './hashFrame';
import { fitWrappedText, renderEvaluatedPlanFrame } from './renderPlan';

/** Lightweight mock 2D canvas context for headless Node render-path verification. */
function createMockCtx() {
  const calls: string[] = [];
  const noop = () => {};
  const grad = { addColorStop: noop };
  const ctx = {
    save: () => calls.push('save'),
    restore: () => calls.push('restore'),
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    arcTo: noop,
    ellipse: noop,
    rect: noop,
    clip: noop,
    fill: noop,
    stroke: noop,
    fillRect: () => calls.push('fillRect'),
    strokeRect: noop,
    clearRect: noop,
    translate: noop,
    scale: noop,
    rotate: noop,
    setTransform: noop,
    fillText: (txt: string) => calls.push(`text:${txt}`),
    measureText: (txt: string) => ({ width: txt.length * 14 }),
    createRadialGradient: () => grad,
    createLinearGradient: () => grad,
    drawImage: noop,
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    font: '16px sans-serif',
    textAlign: 'left',
    textBaseline: 'top',
    filter: 'none',
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

test('frame evaluation hash is deterministic across repeated calls and timestamps clamp safely', () => {
  const mv = buildMvFromMvs(GOLDEN_MVS_FIXTURES.documentary);
  const { bundle } = compileMvToMvn(mv);
  assert.ok(bundle?.renderPlan);
  const plan = bundle.renderPlan;

  const hZeroA = hashEvaluatedFrame(evaluateRenderPlanFrame(plan, 0));
  const hZeroB = hashEvaluatedFrame(evaluateRenderPlanFrame(plan, 0));
  const hNeg = hashEvaluatedFrame(evaluateRenderPlanFrame(plan, -99));
  assert.equal(hZeroA, hZeroB);
  assert.equal(hZeroA, hNeg);

  const mid = plan.duration * 0.5;
  assert.equal(
    hashEvaluatedFrame(evaluateRenderPlanFrame(plan, mid)),
    hashEvaluatedFrame(evaluateRenderPlanFrame(plan, mid))
  );

  // Pixel hash helper determinism
  const buf = new Uint8ClampedArray([10, 20, 30, 255, 40, 50, 60, 255]);
  assert.equal(hashPixelBytes(buf), hashPixelBytes(buf));
});

test('missing/unresolved asset slot renders fallback cleanly without crashing and surfaces warning', () => {
  const mv = buildMvFromMvs(GOLDEN_MVS_FIXTURES.product);
  const { bundle } = compileMvToMvn(mv);
  assert.ok(bundle?.renderPlan);

  const state = evaluateRenderPlanFrame(bundle.renderPlan, 0);
  assert.ok(state.warnings.length > 0, 'unresolved asset slot must emit warning');

  const { ctx, calls } = createMockCtx();
  assert.doesNotThrow(() => {
    renderEvaluatedPlanFrame(ctx, bundle.renderPlan!, state);
  });
  assert.ok(calls.some((c) => c.startsWith('text:SLOT')), 'visible fallback slot label must be rendered');
});

test('fitWrappedText preserves all words without meaning-breaking truncation', () => {
  const { ctx } = createMockCtx();
  const sentence = 'Every shoreline keeps two clocks quietly marking light and tide across the basalt shelf.';
  const fitted = fitWrappedText(ctx, sentence, 420, 36, 600, '"DM Sans", sans-serif', 3);
  const rejoined = fitted.lines.join(' ');
  assert.equal(rejoined, sentence);
  assert.ok(fitted.fontSize <= 36);
});
