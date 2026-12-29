/**
 * Moven Mathematical Core — Closed-Form Analytical Damped Harmonic Oscillator
 *
 * Unlike frame-stepped Euler/Verlet springs that drift across frame rates (24 vs 120 fps)
 * and break timeline scrubbing, this exact analytical solver evaluates position x(t) and
 * instantaneous velocity v(t) = dx/dt in O(1) at any timestamp t >= 0.
 *
 * Equation of motion: m·x'' + c·x' + k·(x - target) = 0
 * Natural frequency ω0 = sqrt(k / m)
 * Damping ratio ζ = c / (2 * sqrt(k * m))
 */

export interface SpringParams {
  stiffness: number; // k > 0
  damping: number; // c >= 0
  mass?: number; // m > 0, default 1
}

export interface SpringSample {
  position: number;
  velocity: number;
}

export const SpringPresets = {
  /** Crisp responsive UI pop with controlled overshoot */
  snappy: { stiffness: 320, damping: 22, mass: 1 } satisfies SpringParams,
  /** Playful character bounce */
  bouncy: { stiffness: 260, damping: 14, mass: 1 } satisfies SpringParams,
  /** Smooth sleek settle with minimal overshoot */
  sleek: { stiffness: 210, damping: 24, mass: 1 } satisfies SpringParams,
  /** Critically damped editorial transition (zero overshoot) */
  critical: { stiffness: 240, damping: 2 * Math.sqrt(240), mass: 1 } satisfies SpringParams,
  /** Heavy cinema camera glide */
  camera: { stiffness: 95, damping: 18, mass: 1.2 } satisfies SpringParams,
  /** Ultra-fast crisp click/caret */
  micro: { stiffness: 520, damping: 32, mass: 0.8 } satisfies SpringParams,
  /** Rubber squash-and-stretch impulse */
  jelly: { stiffness: 360, damping: 11, mass: 0.9 } satisfies SpringParams,
};

/**
 * Evaluate analytical spring from initial offset x0 = from - to and initial velocity v0 at time t.
 * Returns { position, velocity } in O(1).
 */
export function evalSpring(
  t: number,
  from: number,
  to: number,
  params: SpringParams,
  initialVelocity = 0
): SpringSample {
  if (t <= 0) {
    return { position: from, velocity: initialVelocity };
  }
  const m = Math.max(1e-4, params.mass ?? 1);
  const k = Math.max(1e-4, params.stiffness);
  const c = Math.max(0, params.damping);
  const omega0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));
  const x0 = from - to;
  const v0 = initialVelocity;

  if (zeta < 1 - 1e-4) {
    // Underdamped: oscillatory decay
    const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    const decay = Math.exp(-zeta * omega0 * t);
    const cos = Math.cos(omegaD * t);
    const sin = Math.sin(omegaD * t);
    const A = x0;
    const B = (v0 + zeta * omega0 * x0) / omegaD;
    const x = decay * (A * cos + B * sin);
    const dx =
      -zeta * omega0 * x +
      decay * (-A * omegaD * sin + B * omegaD * cos);
    return { position: to + x, velocity: dx };
  }

  if (zeta <= 1 + 1e-4) {
    // Critically damped: fastest settle without overshoot
    const decay = Math.exp(-omega0 * t);
    const A = x0;
    const B = v0 + omega0 * x0;
    const x = decay * (A + B * t);
    const dx = decay * (B - omega0 * (A + B * t));
    return { position: to + x, velocity: dx };
  }

  // Overdamped: pure double exponential decay
  const root = omega0 * Math.sqrt(zeta * zeta - 1);
  const r1 = -omega0 * zeta + root;
  const r2 = -omega0 * zeta - root;
  const A = (v0 - r2 * x0) / (r1 - r2);
  const B = x0 - A;
  const e1 = Math.exp(r1 * t);
  const e2 = Math.exp(r2 * t);
  return {
    position: to + A * e1 + B * e2,
    velocity: A * r1 * e1 + B * r2 * e2,
  };
}

/**
 * Convenience normalized 0 -> 1 spring curve evaluator.
 */
export function spring01(
  t: number,
  params: SpringParams = SpringPresets.snappy,
  initialVelocity = 0
): number {
  return evalSpring(t, 0, 1, params, initialVelocity).position;
}

/**
 * Area-preserving squash-and-stretch transform derived from velocity magnitude.
 * Maintains det(S) = sx * sy = 1 so volume is visually conserved.
 */
export function squashStretchFromVelocity(
  vx: number,
  vy: number,
  sensitivity = 0.00045,
  maxStretch = 0.28
): { sx: number; sy: number; angle: number } {
  const speed = Math.hypot(vx, vy);
  if (speed < 1e-3) return { sx: 1, sy: 1, angle: 0 };
  const stretch = Math.min(maxStretch, speed * sensitivity);
  const sy = 1 + stretch;
  const sx = 1 / sy; // Exact area preservation: sx * sy === 1
  return { sx, sy, angle: Math.atan2(vy, vx) };
}

/**
 * Analytical damped impulse ripple (e.g., landing impact squash or button pop).
 */
export function impactSquash(tSinceImpact: number, amplitude = 0.24, freq = 18, decay = 7.5): { sx: number; sy: number } {
  if (tSinceImpact <= 0 || tSinceImpact > 1.5) return { sx: 1, sy: 1 };
  const s = amplitude * Math.exp(-decay * tSinceImpact) * Math.sin(freq * tSinceImpact);
  const sy = Math.max(0.55, 1 - s);
  const sx = 1 / sy;
  return { sx, sy };
}
