import assert from 'node:assert/strict';
import test from 'node:test';
import {
  evaluateCounter,
  evaluateCursor,
  evaluateKineticText,
  evaluateRig,
  evaluateWaveform,
} from './index';

test('typewriter with backspace edit deletes and retypes deterministically on cold seek', () => {
  const payload = {
    kind: 'kinetic_text' as const,
    text: 'Ship slides',
    fontFamily: 'Inter',
    fontSize: 64,
    color: '#fff',
    revealMode: 'typewriter' as const,
    revealStartSec: 0,
    charsPerSec: 20,
    showCaret: true,
    edits: [{ atSec: 0.9, deleteCount: 6, insert: 'cinema', charsPerSec: 20 }],
  };
  const before = evaluateKineticText(payload, 0.7);
  assert.equal(before.displayText, 'Ship slides');
  const after = evaluateKineticText(payload, 2.0);
  assert.equal(after.displayText, 'Ship cinema');
});

test('word_mask_slide and char_stagger_spring produce staggered unit timelines', () => {
  const res = evaluateKineticText(
    {
      kind: 'kinetic_text',
      text: 'One continuous world',
      fontFamily: 'Inter',
      fontSize: 72,
      color: '#fff',
      revealMode: 'word_mask_slide',
      revealStartSec: 0,
      revealDurationSec: 1.0,
    },
    0.25
  );
  assert.equal(res.units.length, 3);
  assert.ok(res.units[0].opacity > res.units[2].opacity);
});

test('cursor emits click ripples and press compression during click window', () => {
  const ev = evaluateCursor(
    {
      kind: 'cursor',
      style: 'pointer',
      color: '#FF6B4A',
      clicks: [{ atSec: 1.0, radiusPx: 50 }],
    },
    1.08
  );
  assert.ok(ev.pressScale < 0.95);
  assert.equal(ev.ripples.length, 1);
  assert.ok(ev.ripples[0].radiusPx > 12);
});

test('counter formats clock time hh_mm_pm and mm_ss cleanly', () => {
  const clock = evaluateCounter(
    {
      kind: 'counter',
      from: 23 * 60 + 58,
      to: 24 * 60,
      format: 'hh_mm_pm',
      fontFamily: 'Inter',
      fontSize: 80,
      color: '#fff',
    },
    0
  );
  assert.equal(clock.formatted, '11:58 PM');

  const mmss = evaluateCounter(
    {
      kind: 'counter',
      from: 65,
      to: 65,
      format: 'mm_ss',
      fontFamily: 'Inter',
      fontSize: 80,
      color: '#fff',
    },
    0
  );
  assert.equal(mmss.formatted, '01:05');
});

test('rig switches expressions and evaluates finite IK arm chains', () => {
  const ev = evaluateRig(
    {
      kind: 'rig',
      archetype: 'squircle_duo',
      bodyColor: '#63D2FF',
      expressions: [
        { t: 0, state: 'neutral' },
        { t: 1.5, state: 'waving' },
      ],
      rightHandTarget: [
        { t: 1.0, v: { x: 100, y: 20 } },
        { t: 2.0, v: { x: 130, y: -40 } },
      ],
    },
    1.8,
    180,
    180
  );
  assert.equal(ev.expression, 'waving');
  assert.ok(ev.hasHands);
  assert.ok(Number.isFinite(ev.rightArm.elbowX) && Number.isFinite(ev.rightArm.wristY));
});

test('waveform morphs visible bar count and radial ticks cleanly', () => {
  const wf = evaluateWaveform(
    {
      kind: 'waveform',
      barCount: 24,
      visibleCountTrack: [
        { t: 0, v: 3 },
        { t: 2, v: 24 },
      ],
      dialMorphTrack: [
        { t: 0, v: 0 },
        { t: 2, v: 1 },
      ],
      colors: ['#FF6B4A', '#63D2FF'],
      mode: 'radial_dial',
    },
    1.0,
    { rms: 0.6, low: 0.5, mid: 0.6, high: 0.4 },
    400
  );
  assert.ok(wf.visibleCount > 8 && wf.visibleCount < 20);
  assert.equal(wf.ticks.length, 24);
});
