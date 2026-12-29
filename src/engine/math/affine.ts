/**
 * Moven Mathematical Core — 2D Affine Transform Matrix Stack (3x2)
 * Flat Float64Array layout: [a, b, c, d, tx, ty]
 */

export type Mat2D = Float64Array;

export function createIdentityMat(): Mat2D {
  const m = new Float64Array(6);
  m[0] = 1;
  m[3] = 1;
  return m;
}

export function setTransformTRS(
  out: Mat2D,
  tx: number,
  ty: number,
  rot: number,
  sx: number,
  sy: number
): Mat2D {
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  out[0] = cos * sx;
  out[1] = sin * sx;
  out[2] = -sin * sy;
  out[3] = cos * sy;
  out[4] = tx;
  out[5] = ty;
  return out;
}

export function multiplyMat(parent: Mat2D, local: Mat2D, out: Mat2D): Mat2D {
  const a0 = parent[0], b0 = parent[1], c0 = parent[2], d0 = parent[3], e0 = parent[4], f0 = parent[5];
  const a1 = local[0], b1 = local[1], c1 = local[2], d1 = local[3], e1 = local[4], f1 = local[5];
  out[0] = a0 * a1 + c0 * b1;
  out[1] = b0 * a1 + d0 * b1;
  out[2] = a0 * c1 + c0 * d1;
  out[3] = b0 * c1 + d0 * d1;
  out[4] = a0 * e1 + c0 * f1 + e0;
  out[5] = b0 * e1 + d0 * f1 + f0;
  return out;
}

export function transformPoint(m: Mat2D, x: number, y: number): { x: number; y: number } {
  return {
    x: m[0] * x + m[2] * y + m[4],
    y: m[1] * x + m[3] * y + m[5],
  };
}
