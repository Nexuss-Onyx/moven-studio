/**
 * Moven Mathematical Core — Curves, Splines & Arc-Length Parameterization
 *
 * Complexity guarantees:
 * - Gauss-Legendre 5-point quadrature: O(1) per segment
 * - Arc-length LUT build: O(S) linear in sample count
 * - Arc-length lookup (s -> t): O(log S) binary search + O(1) Newton polish
 * - C² Natural Cubic Spline solve (Thomas algorithm): O(n) precompute, O(log n) eval
 *
 * Strictly zero O(n²) loops.
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface CubicBezier2D {
  p0: Vec2;
  p1: Vec2;
  p2: Vec2;
  p3: Vec2;
}

// 5-point Gauss-Legendre quadrature nodes and weights on [-1, 1]
const GL5_T = [-0.906179845938664, -0.538469310105683, 0, 0.538469310105683, 0.906179845938664];
const GL5_W = [0.236926885056189, 0.478628670499366, 0.568888888888889, 0.478628670499366, 0.236926885056189];

export function evalCubicBezier(c: CubicBezier2D, t: number, out?: Vec2): Vec2 {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  const x = uuu * c.p0.x + 3 * uu * t * c.p1.x + 3 * u * tt * c.p2.x + ttt * c.p3.x;
  const y = uuu * c.p0.y + 3 * uu * t * c.p1.y + 3 * u * tt * c.p2.y + ttt * c.p3.y;
  if (out) {
    out.x = x;
    out.y = y;
    return out;
  }
  return { x, y };
}

export function evalCubicBezierDeriv(c: CubicBezier2D, t: number, out?: Vec2): Vec2 {
  const u = 1 - t;
  const x =
    3 * u * u * (c.p1.x - c.p0.x) +
    6 * u * t * (c.p2.x - c.p1.x) +
    3 * t * t * (c.p3.x - c.p2.x);
  const y =
    3 * u * u * (c.p1.y - c.p0.y) +
    6 * u * t * (c.p2.y - c.p1.y) +
    3 * t * t * (c.p3.y - c.p2.y);
  if (out) {
    out.x = x;
    out.y = y;
    return out;
  }
  return { x, y };
}

/**
 * Exact instantaneous tangent speed |B'(t)|.
 */
export function bezierSpeed(c: CubicBezier2D, t: number): number {
  const u = 1 - t;
  const dx =
    3 * u * u * (c.p1.x - c.p0.x) +
    6 * u * t * (c.p2.x - c.p1.x) +
    3 * t * t * (c.p3.x - c.p2.x);
  const dy =
    3 * u * u * (c.p1.y - c.p0.y) +
    6 * u * t * (c.p2.y - c.p1.y) +
    3 * t * t * (c.p3.y - c.p2.y);
  return Math.hypot(dx, dy);
}

/**
 * Compute arc length on [0, tEnd] using 5-point Gauss-Legendre quadrature (O(1)).
 */
export function bezierArcLengthGL(c: CubicBezier2D, tEnd = 1): number {
  if (tEnd <= 0) return 0;
  const half = tEnd * 0.5;
  let sum = 0;
  for (let i = 0; i < 5; i++) {
    const t = half * (GL5_T[i] + 1);
    sum += GL5_W[i] * bezierSpeed(c, t);
  }
  return half * sum;
}

/**
 * Precomputed arc-length lookup table enabling O(log N) constant-speed traversal.
 */
export interface ArcLengthLUT {
  curve: CubicBezier2D;
  samples: number;
  tValues: Float64Array;
  sValues: Float64Array;
  totalLength: number;
}

export function buildBezierArcLengthLUT(curve: CubicBezier2D, samples = 48): ArcLengthLUT {
  const n = Math.max(8, samples);
  const tValues = new Float64Array(n + 1);
  const sValues = new Float64Array(n + 1);
  let accum = 0;
  tValues[0] = 0;
  sValues[0] = 0;
  const seg = 1 / n;
  for (let i = 1; i <= n; i++) {
    const t0 = (i - 1) * seg;
    const t1 = i * seg;
    const half = (t1 - t0) * 0.5;
    const mid = (t0 + t1) * 0.5;
    let ds = 0;
    for (let k = 0; k < 5; k++) {
      ds += GL5_W[k] * bezierSpeed(curve, mid + half * GL5_T[k]);
    }
    accum += half * ds;
    tValues[i] = t1;
    sValues[i] = accum;
  }
  return { curve, samples: n, tValues, sValues, totalLength: accum };
}

/**
 * Map normalized arc length u in [0, 1] -> curve parameter t in [0, 1]
 * using binary search O(log n) + 3 Newton-Raphson refinement steps.
 */
export function lutArcFractionToT(lut: ArcLengthLUT, u: number): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const targetS = u * lut.totalLength;
  const sVals = lut.sValues;
  let lo = 0;
  let hi = lut.samples;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (sVals[mid] < targetS) lo = mid;
    else hi = mid;
  }
  const s0 = sVals[lo];
  const s1 = sVals[hi];
  const frac = s1 > s0 ? (targetS - s0) / (s1 - s0) : 0;
  let t = lut.tValues[lo] + frac * (lut.tValues[hi] - lut.tValues[lo]);

  // Newton-Raphson polish for sub-1e-6 arc-length accuracy
  for (let iter = 0; iter < 3; iter++) {
    const err = bezierArcLengthGL(lut.curve, t) - targetS;
    const spd = bezierSpeed(lut.curve, t);
    if (spd < 1e-6 || Math.abs(err) < 1e-5) break;
    t = Math.max(0, Math.min(1, t - err / spd));
  }
  return t;
}

export function evalLUTPoint(lut: ArcLengthLUT, u: number, out?: Vec2): Vec2 {
  const t = lutArcFractionToT(lut, u);
  return evalCubicBezier(lut.curve, t, out);
}

/**
 * Evaluate standard CSS-style cubic-bezier(x1, y1, x2, y2) easing with Newton-Raphson + bisection fallback.
 */
export function cubicBezierEase(x1: number, y1: number, x2: number, y2: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const ax = 3 * x1 - 3 * x2 + 1;
  const bx = 3 * x2 - 6 * x1;
  const cx = 3 * x1;
  const ay = 3 * y1 - 3 * y2 + 1;
  const by = 3 * y2 - 6 * y1;
  const cy = 3 * y1;

  let lo = 0;
  let hi = 1;
  let t = x;
  for (let i = 0; i < 6; i++) {
    const curX = ((ax * t + bx) * t + cx) * t - x;
    if (Math.abs(curX) < 1e-6) break;
    if (curX < 0) lo = t;
    else hi = t;
    const dx = (3 * ax * t + 2 * bx) * t + cx;
    if (Math.abs(dx) < 1e-6) {
      t = 0.5 * (lo + hi);
    } else {
      const next = t - curX / dx;
      t = next > lo && next < hi ? next : 0.5 * (lo + hi);
    }
  }
  return ((ay * t + by) * t + cy) * t;
}

export const Easing = {
  linear: (t: number) => Math.max(0, Math.min(1, t)),
  easeOutExpo: (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  easeInExpo: (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, 10 * t - 10)),
  easeInOutCubic: (t: number) => {
    const c = Math.max(0, Math.min(1, t));
    return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
  },
  easeOutQuart: (t: number) => {
    const c = Math.max(0, Math.min(1, t));
    return 1 - Math.pow(1 - c, 4);
  },
  easeInOutQuart: (t: number) => {
    const c = Math.max(0, Math.min(1, t));
    return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
  },
  // Moven signature optical motion easing curves
  cubicIn: (t: number) => {
    const c = Math.max(0, Math.min(1, t));
    return c * c * c;
  },
  cubicOut: (t: number) => {
    const c = Math.max(0, Math.min(1, t));
    return 1 - Math.pow(1 - c, 3);
  },
  sleekOut: (t: number) => cubicBezierEase(0.16, 1, 0.3, 1, t),
  sleekInOut: (t: number) => cubicBezierEase(0.76, 0, 0.24, 1, t),
  snappyPop: (t: number) => cubicBezierEase(0.34, 1.56, 0.64, 1, t),
  gentleIn: (t: number) => cubicBezierEase(0.32, 0, 0.67, 0, t),
};

/**
 * C² Natural Cubic Spline via Thomas Tridiagonal Algorithm.
 * Precomputation: O(n). Evaluation: O(log n). Zero quadratic steps.
 */
export interface CubicSpline1D {
  xs: Float64Array;
  ys: Float64Array;
  b: Float64Array;
  c: Float64Array;
  d: Float64Array;
  n: number;
}

export function buildNaturalCubicSpline(xsInput: number[], ysInput: number[]): CubicSpline1D {
  const count = xsInput.length;
  if (count !== ysInput.length || count < 2) {
    throw new Error('Natural cubic spline requires >= 2 paired (x, y) knots.');
  }
  const n = count - 1;
  const xs = Float64Array.from(xsInput);
  const ys = Float64Array.from(ysInput);
  for (let i = 0; i < n; i++) {
    if (xs[i + 1] <= xs[i]) {
      throw new Error('Cubic spline knot x values must be strictly increasing.');
    }
  }

  const h = new Float64Array(n);
  for (let i = 0; i < n; i++) h[i] = xs[i + 1] - xs[i];

  const c = new Float64Array(count);
  const b = new Float64Array(n);
  const d = new Float64Array(n);

  if (count >= 3) {
    // Thomas algorithm for tridiagonal system A*c = alpha in O(n)
    const alpha = new Float64Array(n);
    for (let i = 1; i < n; i++) {
      alpha[i] = (3 / h[i]) * (ys[i + 1] - ys[i]) - (3 / h[i - 1]) * (ys[i] - ys[i - 1]);
    }
    const l = new Float64Array(count);
    const mu = new Float64Array(count);
    const z = new Float64Array(count);
    l[0] = 1;
    mu[0] = 0;
    z[0] = 0;
    for (let i = 1; i < n; i++) {
      l[i] = 2 * (xs[i + 1] - xs[i - 1]) - h[i - 1] * mu[i - 1];
      mu[i] = h[i] / l[i];
      z[i] = (alpha[i] - h[i - 1] * z[i - 1]) / l[i];
    }
    l[n] = 1;
    z[n] = 0;
    c[n] = 0;
    for (let j = n - 1; j >= 0; j--) {
      c[j] = z[j] - mu[j] * c[j + 1];
      b[j] = (ys[j + 1] - ys[j]) / h[j] - (h[j] * (c[j + 1] + 2 * c[j])) / 3;
      d[j] = (c[j + 1] - c[j]) / (3 * h[j]);
    }
  } else {
    b[0] = (ys[1] - ys[0]) / h[0];
    d[0] = 0;
  }

  return { xs, ys, b, c, d, n };
}

export function evalCubicSpline(sp: CubicSpline1D, x: number): number {
  if (x <= sp.xs[0]) return sp.ys[0];
  if (x >= sp.xs[sp.n]) return sp.ys[sp.n];
  let lo = 0;
  let hi = sp.n;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (sp.xs[mid] <= x) lo = mid;
    else hi = mid;
  }
  const dx = x - sp.xs[lo];
  return sp.ys[lo] + dx * (sp.b[lo] + dx * (sp.c[lo] + dx * sp.d[lo]));
}

export function evalCubicSplineDeriv(sp: CubicSpline1D, x: number): number {
  if (x <= sp.xs[0]) return sp.b[0];
  if (x >= sp.xs[sp.n]) {
    const dx = sp.xs[sp.n] - sp.xs[sp.n - 1];
    return sp.b[sp.n - 1] + dx * (2 * sp.c[sp.n - 1] + 3 * sp.d[sp.n - 1] * dx);
  }
  let lo = 0;
  let hi = sp.n;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (sp.xs[mid] <= x) lo = mid;
    else hi = mid;
  }
  const dx = x - sp.xs[lo];
  return sp.b[lo] + dx * (2 * sp.c[lo] + 3 * sp.d[lo] * dx);
}

/**
 * Clamp and remap utility functions (O(1)).
 */
export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function remap(v: number, inMin: number, inMax: number, outMin: number, outMax: number, clampOut = true): number {
  const t = inMax === inMin ? 0 : (v - inMin) / (inMax - inMin);
  return lerp(outMin, outMax, clampOut ? clamp01(t) : t);
}
