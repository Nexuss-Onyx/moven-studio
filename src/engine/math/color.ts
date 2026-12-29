/**
 * Moven Mathematical Core — Perceptually Uniform OkLab / OkLCH Color Engine
 *
 * Standard sRGB blending turns vibrant transitions (e.g. Emerald -> Amber -> Indigo)
 * muddy and dark mid-way. Interpolating in OkLCH keeps luminance, saturation, and hue
 * optimistic and ultra-sleek in O(1) per color sample.
 */

export interface RGB {
  r: number; // 0..1
  g: number; // 0..1
  b: number; // 0..1
  a: number; // 0..1
}

export interface OkLab {
  L: number;
  a: number;
  b: number;
  alpha: number;
}

export interface OkLCH {
  L: number; // 0..1 lightness
  C: number; // chroma
  h: number; // radians [0, 2π)
  alpha: number;
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  const clamped = Math.max(0, Math.min(1, c));
  return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}

export function hexToRgb(hex: string): RGB {
  const trimmed = hex.trim();
  const rgbMatch = trimmed.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if (rgbMatch) {
    return {
      r: Math.max(0, Math.min(255, parseFloat(rgbMatch[1]))) / 255,
      g: Math.max(0, Math.min(255, parseFloat(rgbMatch[2]))) / 255,
      b: Math.max(0, Math.min(255, parseFloat(rgbMatch[3]))) / 255,
      a: rgbMatch[4] !== undefined ? Math.max(0, Math.min(1, parseFloat(rgbMatch[4]))) : 1,
    };
  }
  const clean = trimmed.replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16) / 255;
    const g = parseInt(clean[1] + clean[1], 16) / 255;
    const b = parseInt(clean[2] + clean[2], 16) / 255;
    return { r, g, b, a: 1 };
  }
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const a = clean.length === 8 ? parseInt(clean.slice(6, 8), 16) / 255 : 1;
  return { r, g, b, a };
}

export function rgbToCss(rgb: RGB, alphaOverride?: number): string {
  const r = Math.round(Math.max(0, Math.min(1, rgb.r)) * 255);
  const g = Math.round(Math.max(0, Math.min(1, rgb.g)) * 255);
  const b = Math.round(Math.max(0, Math.min(1, rgb.b)) * 255);
  const a = alphaOverride !== undefined ? alphaOverride : rgb.a;
  if (a >= 0.999) return `rgb(${r}, ${g}, ${b})`;
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}

export function rgbToOkLab(rgb: RGB): OkLab {
  const r = srgbToLinear(rgb.r);
  const g = srgbToLinear(rgb.g);
  const b = srgbToLinear(rgb.b);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  return {
    L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
    alpha: rgb.a,
  };
}

export function okLabToRgb(lab: OkLab): RGB {
  const l_ = lab.L + 0.3963377774 * lab.a + 0.2158037573 * lab.b;
  const m_ = lab.L - 0.1055613458 * lab.a - 0.0638541728 * lab.b;
  const s_ = lab.L - 0.0894841775 * lab.a - 1.291485548 * lab.b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const rLin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  return {
    r: linearToSrgb(rLin),
    g: linearToSrgb(gLin),
    b: linearToSrgb(bLin),
    a: lab.alpha,
  };
}

export function okLabToOkLch(lab: OkLab): OkLCH {
  const C = Math.hypot(lab.a, lab.b);
  let h = Math.atan2(lab.b, lab.a);
  if (h < 0) h += Math.PI * 2;
  return { L: lab.L, C, h, alpha: lab.alpha };
}

export function okLchToOkLab(lch: OkLCH): OkLab {
  return {
    L: lch.L,
    a: lch.C * Math.cos(lch.h),
    b: lch.C * Math.sin(lch.h),
    alpha: lch.alpha,
  };
}

/**
 * Shortest-arc hue interpolation in OkLCH space.
 */
export function mixHexOkLch(hexA: string, hexB: string, t: number): string {
  const ct = t <= 0 ? 0 : t >= 1 ? 1 : t;
  if (ct === 0) return hexA;
  if (ct === 1) return hexB;
  const a = okLabToOkLch(rgbToOkLab(hexToRgb(hexA)));
  const b = okLabToOkLch(rgbToOkLab(hexToRgb(hexB)));

  const L = a.L + (b.L - a.L) * ct;
  const C = a.C + (b.C - a.C) * ct;
  const alpha = a.alpha + (b.alpha - a.alpha) * ct;

  // Handle achromatic colors safely
  let h = a.h;
  if (a.C < 1e-4) h = b.h;
  else if (b.C < 1e-4) h = a.h;
  else {
    let dh = b.h - a.h;
    if (dh > Math.PI) dh -= Math.PI * 2;
    else if (dh < -Math.PI) dh += Math.PI * 2;
    h = a.h + dh * ct;
  }

  return rgbToCss(okLabToRgb(okLchToOkLab({ L, C, h, alpha })));
}

/**
 * Linear OkLab interpolation (no hue swirl around neutral grays).
 */
export function mixHexOkLab(hexA: string, hexB: string, t: number): string {
  const ct = t <= 0 ? 0 : t >= 1 ? 1 : t;
  if (ct === 0) return hexA;
  if (ct === 1) return hexB;
  const a = rgbToOkLab(hexToRgb(hexA));
  const b = rgbToOkLab(hexToRgb(hexB));
  return rgbToCss(
    okLabToRgb({
      L: a.L + (b.L - a.L) * ct,
      a: a.a + (b.a - a.a) * ct,
      b: a.b + (b.b - a.b) * ct,
      alpha: a.alpha + (b.alpha - a.alpha) * ct,
    })
  );
}

/**
 * Sample a multi-stop color ramp in OkLCH space in O(log S) / O(S_small).
 */
export function samplePaletteRamp(stops: string[], t: number): string {
  if (stops.length === 0) return '#000000';
  if (stops.length === 1) return stops[0];
  const ct = Math.max(0, Math.min(1, t));
  const scaled = ct * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(scaled));
  return mixHexOkLab(stops[idx], stops[idx + 1], scaled - idx);
}

export function withAlpha(hex: string, alpha: number): string {
  return rgbToCss(hexToRgb(hex), Math.max(0, Math.min(1, alpha)));
}
