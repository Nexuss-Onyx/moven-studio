/**
 * 3D `.cube` LUT Parser, Trilinear Lookup, Color Grade & Chroma-Key (`WP-S2-4`)
 *
 * Performance rule: Zero pixel readback (`getImageData`) when `lutStrength <= 0`
 * and no chroma-key or per-pixel grade is active, keeping Stage 1 v2 vector
 * scenes at full SwiftShader speed!
 */

import type { MediaChromaKeySpec, MediaColorGradeSpec } from '../mv/v2/schema';

export interface ParsedCubeLut {
  title: string;
  size: number;
  domainMin: [number, number, number];
  domainMax: [number, number, number];
  /** RGB triples stored in standard Adobe .cube order: r fastest, g middle, b slowest */
  table: Float32Array;
}

const lutCache = new Map<string, ParsedCubeLut>();

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

export function parseCubeLut(cubeText: string, cacheKey?: string): ParsedCubeLut {
  if (cacheKey && lutCache.has(cacheKey)) {
    return lutCache.get(cacheKey)!;
  }

  let title = 'Untitled LUT';
  let size = 0;
  let domainMin: [number, number, number] = [0, 0, 0];
  let domainMax: [number, number, number] = [1, 1, 1];
  const values: number[] = [];

  const lines = cubeText.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    if (/^TITLE\s+/i.test(line)) {
      title = line.replace(/^TITLE\s+/i, '').replace(/^"|"$/g, '').trim() || title;
      continue;
    }
    if (/^LUT_3D_SIZE\s+/i.test(line)) {
      size = parseInt(line.split(/\s+/)[1] ?? '0', 10);
      continue;
    }
    if (/^DOMAIN_MIN\s+/i.test(line)) {
      const parts = line.split(/\s+/).slice(1).map(Number);
      if (parts.length === 3 && parts.every(Number.isFinite)) {
        domainMin = [parts[0], parts[1], parts[2]];
      }
      continue;
    }
    if (/^DOMAIN_MAX\s+/i.test(line)) {
      const parts = line.split(/\s+/).slice(1).map(Number);
      if (parts.length === 3 && parts.every(Number.isFinite)) {
        domainMax = [parts[0], parts[1], parts[2]];
      }
      continue;
    }
    if (/^(LUT_1D_SIZE|LUT_3D_INPUT_RANGE|LUT_1D_INPUT_RANGE)/i.test(line)) {
      continue;
    }

    const parts = line.split(/\s+/);
    if (parts.length >= 3) {
      const r = Number(parts[0]);
      const g = Number(parts[1]);
      const b = Number(parts[2]);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        values.push(r, g, b);
      }
    }
  }

  if (!size || (size !== 17 && size !== 33 && size !== 65 && size < 2)) {
    throw new Error(`Invalid LUT_3D_SIZE: ${size}`);
  }
  const expected = size * size * size * 3;
  if (values.length !== expected) {
    throw new Error(`Expected ${expected} RGB floats for ${size}^3 .cube LUT, got ${values.length}`);
  }

  const parsed: ParsedCubeLut = {
    title,
    size,
    domainMin,
    domainMax,
    table: new Float32Array(values),
  };

  if (cacheKey) {
    lutCache.set(cacheKey, parsed);
  }
  return parsed;
}

export function clearLutCache(): void {
  lutCache.clear();
}

export function getCachedLut(key: string): ParsedCubeLut | undefined {
  return lutCache.get(key);
}

/**
 * Sample a single normalized RGB triple through a 3D LUT using trilinear interpolation.
 */
export function sampleLut3d(
  lut: ParsedCubeLut,
  rIn: number,
  gIn: number,
  bIn: number,
): [number, number, number] {
  const n = lut.size;
  const maxIdx = n - 1;
  const table = lut.table;

  const spanR = Math.max(1e-6, lut.domainMax[0] - lut.domainMin[0]);
  const spanG = Math.max(1e-6, lut.domainMax[1] - lut.domainMin[1]);
  const spanB = Math.max(1e-6, lut.domainMax[2] - lut.domainMin[2]);

  const rn = clamp01((rIn - lut.domainMin[0]) / spanR) * maxIdx;
  const gn = clamp01((gIn - lut.domainMin[1]) / spanG) * maxIdx;
  const bn = clamp01((bIn - lut.domainMin[2]) / spanB) * maxIdx;

  const r0 = Math.floor(rn);
  const g0 = Math.floor(gn);
  const b0 = Math.floor(bn);
  const r1 = Math.min(maxIdx, r0 + 1);
  const g1 = Math.min(maxIdx, g0 + 1);
  const b1 = Math.min(maxIdx, b0 + 1);

  const dr = rn - r0;
  const dg = gn - g0;
  const db = bn - b0;

  const idx = (ri: number, gi: number, bi: number) => (bi * n * n + gi * n + ri) * 3;

  const c000 = idx(r0, g0, b0);
  const c100 = idx(r1, g0, b0);
  const c010 = idx(r0, g1, b0);
  const c110 = idx(r1, g1, b0);
  const c001 = idx(r0, g0, b1);
  const c101 = idx(r1, g0, b1);
  const c011 = idx(r0, g1, b1);
  const c111 = idx(r1, g1, b1);

  const out: [number, number, number] = [0, 0, 0];
  for (let ch = 0; ch < 3; ch++) {
    const v00 = table[c000 + ch] + (table[c100 + ch] - table[c000 + ch]) * dr;
    const v10 = table[c010 + ch] + (table[c110 + ch] - table[c010 + ch]) * dr;
    const v01 = table[c001 + ch] + (table[c101 + ch] - table[c001 + ch]) * dr;
    const v11 = table[c011 + ch] + (table[c111 + ch] - table[c011 + ch]) * dr;
    const v0 = v00 + (v10 - v00) * dg;
    const v1 = v01 + (v11 - v01) * dg;
    out[ch] = clamp01(v0 + (v1 - v0) * db);
  }
  return out;
}

export function applyLut3dToImageData(
  imageData: { data: Uint8ClampedArray; width: number; height: number },
  lut: ParsedCubeLut,
  strength = 1,
): void {
  const s = clamp01(strength);
  if (s <= 0.0005) return; // fast bypass
  const d = imageData.data;
  const inv255 = 1 / 255;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a === 0) continue;
    const r = d[i] * inv255;
    const g = d[i + 1] * inv255;
    const b = d[i + 2] * inv255;
    const [lr, lg, lb] = sampleLut3d(lut, r, g, b);
    d[i] = clamp255((r + (lr - r) * s) * 255);
    d[i + 1] = clamp255((g + (lg - g) * s) * 255);
    d[i + 2] = clamp255((b + (lb - b) * s) * 255);
  }
}

export function hasActiveColorGrade(grade: MediaColorGradeSpec | undefined): boolean {
  if (!grade) return false;
  return Boolean(
    (grade.exposure !== undefined && Math.abs(grade.exposure) > 0.005) ||
    (grade.contrast !== undefined && Math.abs(grade.contrast - 1) > 0.005) ||
    (grade.saturation !== undefined && Math.abs(grade.saturation - 1) > 0.005) ||
    (grade.temperature !== undefined && Math.abs(grade.temperature) > 0.005) ||
    (grade.tint !== undefined && Math.abs(grade.tint) > 0.005) ||
    (grade.highlights !== undefined && Math.abs(grade.highlights) > 0.005) ||
    (grade.shadows !== undefined && Math.abs(grade.shadows) > 0.005),
  );
}

/**
 * Apply deterministic per-clip color grade directly to ImageData pixels.
 */
export function applyColorGradeToImageData(
  imageData: { data: Uint8ClampedArray; width: number; height: number },
  grade: MediaColorGradeSpec,
): void {
  if (!hasActiveColorGrade(grade)) return;
  const expMul = Math.pow(2, grade.exposure ?? 0);
  const contrast = grade.contrast ?? 1;
  const sat = grade.saturation ?? 1;
  const temp = grade.temperature ?? 0; // + warm (red+, blue-)
  const tint = grade.tint ?? 0; // + magenta (red+, blue+, green-)
  const highlights = grade.highlights ?? 0;
  const shadows = grade.shadows ?? 0;

  const d = imageData.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    let r = (d[i] / 255) * expMul;
    let g = (d[i + 1] / 255) * expMul;
    let b = (d[i + 2] / 255) * expMul;

    // Temperature & tint
    r += temp * 0.1 + tint * 0.04;
    g -= tint * 0.06;
    b -= temp * 0.1 - tint * 0.04;

    // Highlights / shadows tone curve
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const shadowW = (1 - clamp01(lum)) * (1 - clamp01(lum));
    const highlightW = clamp01(lum) * clamp01(lum);
    const toneShift = shadows * shadowW * 0.22 + highlights * highlightW * 0.22;
    r += toneShift;
    g += toneShift;
    b += toneShift;

    // Contrast around 0.5 pivot
    r = (r - 0.5) * contrast + 0.5;
    g = (g - 0.5) * contrast + 0.5;
    b = (b - 0.5) * contrast + 0.5;

    // Saturation
    const l2 = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    r = l2 + (r - l2) * sat;
    g = l2 + (g - l2) * sat;
    b = l2 + (b - l2) * sat;

    d[i] = clamp255(r * 255);
    d[i + 1] = clamp255(g * 255);
    d[i + 2] = clamp255(b * 255);
  }
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 0,
      parseInt(clean[1] + clean[1], 16) || 0,
      parseInt(clean[2] + clean[2], 16) || 0,
    ];
  }
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function rgbToYCbCr(r: number, g: number, b: number): [number, number, number] {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return [y, cb, cr];
}

/**
 * YCbCr chroma-key removal with smooth edge feathering & green/blue spill suppression.
 */
export function applyChromaKeyToImageData(
  imageData: { data: Uint8ClampedArray; width: number; height: number },
  spec: MediaChromaKeySpec,
): void {
  const [kr, kg, kb] = hexToRgbTuple(spec.colorHex || '#00FF00');
  const [, kcb, kcr] = rgbToYCbCr(kr, kg, kb);
  const sim = Math.max(0.01, spec.similarity ?? 0.35) * 120;
  const smooth = Math.max(0.01, spec.smoothness ?? 0.18) * 90;
  const spill = clamp01(spec.spill ?? 0.35);
  const isGreenKey = kg >= kr && kg >= kb;

  const d = imageData.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const [, cb, cr] = rgbToYCbCr(r, g, b);
    const dist = Math.hypot(cb - kcb, cr - kcr);

    if (dist < sim) {
      d[i + 3] = 0;
    } else if (dist < sim + smooth) {
      const alphaFactor = (dist - sim) / smooth;
      d[i + 3] = Math.round(d[i + 3] * clamp01(alphaFactor));
      // Spill suppression on translucent edge pixels
      if (spill > 0) {
        if (isGreenKey && g > (r + b) * 0.5) {
          d[i + 1] = Math.round(g - (g - (r + b) * 0.5) * spill);
        } else if (!isGreenKey && b > (r + g) * 0.5) {
          d[i + 2] = Math.round(b - (b - (r + g) * 0.5) * spill);
        }
      }
    } else if (spill > 0) {
      // Subtle despill on foreground subject edges
      if (isGreenKey && g > Math.max(r, b)) {
        const excess = g - Math.max(r, b);
        d[i + 1] = Math.round(g - excess * spill * 0.45);
      }
    }
  }
}

/**
 * Convert a `MediaColorGradeSpec` into an equivalent CSS filter string so
 * `<OffthreadVideo>` layers match Canvas2D graded images identically.
 */
export function gradeToCssFilter(grade: MediaColorGradeSpec | undefined, blurPx = 0): string {
  const parts: string[] = [];
  if (grade) {
    if (grade.exposure !== undefined && Math.abs(grade.exposure) > 0.005) {
      parts.push(`brightness(${Math.max(0.2, Math.pow(2, grade.exposure)).toFixed(3)})`);
    }
    if (grade.contrast !== undefined && Math.abs(grade.contrast - 1) > 0.005) {
      parts.push(`contrast(${Math.max(0.2, grade.contrast).toFixed(3)})`);
    }
    if (grade.saturation !== undefined && Math.abs(grade.saturation - 1) > 0.005) {
      parts.push(`saturate(${Math.max(0, grade.saturation).toFixed(3)})`);
    }
    if (grade.temperature !== undefined && Math.abs(grade.temperature) > 0.02) {
      if (grade.temperature > 0) {
        parts.push(`sepia(${(grade.temperature * 0.35).toFixed(3)})`);
      } else {
        parts.push(`hue-rotate(${(grade.temperature * 20).toFixed(1)}deg)`);
      }
    }
  }
  if (blurPx > 0.2) {
    parts.push(`blur(${blurPx.toFixed(1)}px)`);
  }
  return parts.length > 0 ? parts.join(' ') : 'none';
}

/**
 * Convenience helper to apply LUT + color grade + chroma-key on a Canvas2D context.
 * Skips getImageData completely when no pixel pass is requested!
 */
export function applyPixelPassesToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: {
    lut?: ParsedCubeLut | null;
    lutStrength?: number;
    grade?: MediaColorGradeSpec;
    chromaKey?: MediaChromaKeySpec;
  },
): boolean {
  const needsLut = Boolean(opts.lut && (opts.lutStrength ?? 0) > 0.001);
  const needsGrade = hasActiveColorGrade(opts.grade);
  const needsKey = Boolean(opts.chromaKey);
  if (!needsLut && !needsGrade && !needsKey) return false;
  if (width <= 0 || height <= 0) return false;

  const img = ctx.getImageData(0, 0, Math.round(width), Math.round(height));
  if (needsKey && opts.chromaKey) applyChromaKeyToImageData(img, opts.chromaKey);
  if (needsGrade && opts.grade) applyColorGradeToImageData(img, opts.grade);
  if (needsLut && opts.lut) applyLut3dToImageData(img, opts.lut, opts.lutStrength ?? 1);
  ctx.putImageData(img, 0, 0);
  return true;
}

/**
 * Extract 5 representative RGB hex swatches from a parsed 3D LUT (for UI previews).
 */
export function extractLutSwatches(lut: ParsedCubeLut): string[] {
  const probes: Array<[number, number, number]> = [
    [0.1, 0.12, 0.18],
    [0.32, 0.42, 0.36],
    [0.52, 0.5, 0.48],
    [0.78, 0.56, 0.42],
    [0.92, 0.88, 0.8],
  ];
  return probes.map(([r, g, b]) => {
    const [lr, lg, lb] = sampleLut3d(lut, r, g, b);
    const toHex = (v: number) => Math.round(clamp01(v) * 255).toString(16).padStart(2, '0');
    return `#${toHex(lr)}${toHex(lg)}${toHex(lb)}`;
  });
}
