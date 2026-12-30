/**
 * Pure procedural generators for fetchable motion-design assets:
 * - 24 Adobe/DaVinci Resolve/FFmpeg compatible 3D .cube LUTs
 * - Seamless SVG film grain / noise & geometric overlay backgrounds
 * - 8 SVG device mockups & app-frame shells
 * - 8 layered SVG hero/motion backgrounds (waves, mesh, aurora, grids)
 * - 12 SVG VFX overlays (light leaks, flares, bokeh, dust, smoke, embers)
 * - 8 SVG displacement / glitch maps
 * - Algorithmic WCAG color palette & DESIGN.md token generator
 * - SRT / WebVTT caption builder & honest voiceover pipeline recipe
 * - Copy-ready CSS/GSAP/Remotion easing export snippets
 */

export interface LutPresetSpec {
  id: string;
  name: string;
  category: string;
  description: string;
  size: number;
  transform: (r: number, g: number, b: number) => [number, number, number];
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function sCurve(v: number, strength = 0.25): number {
  const c = clamp01(v);
  const smooth = c * c * (3 - 2 * c);
  return c + (smooth - c) * strength;
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function luma(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function saturate(r: number, g: number, b: number, amount: number): [number, number, number] {
  const y = luma(r, g, b);
  return [clamp01(mix(y, r, amount)), clamp01(mix(y, g, amount)), clamp01(mix(y, b, amount))];
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHex(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  const normalized = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  return /^#[0-9a-fA-F]{3,8}$/.test(normalized) ? normalized : fallback;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = safeHex(hex, '#1d4ed8').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.slice(0, 6);
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
    }
    h /= 6;
  }
  return [h * 360, s * 100, l * 100];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  if (sn === 0) {
    const v = ln * 255;
    return [v, v, v];
  }
  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [hue2rgb(hn + 1 / 3) * 255, hue2rgb(hn) * 255, hue2rgb(hn - 1 / 3) * 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

// ── 24 Procedural 3D .cube LUT Presets ──────────────────────────────────────

export const LUT_PRESETS: LutPresetSpec[] = [
  {
    id: 'teal-orange-cinema',
    name: 'Teal & Orange Cinema',
    category: 'Cinematic',
    description: 'Clean complementary grade cooling shadows toward slate-teal while keeping skin tones warm.',
    size: 17,
    transform: (r, g, b) => {
      const y = luma(r, g, b);
      const sh = clamp01(1 - y * 1.6);
      const hi = clamp01((y - 0.35) * 1.5);
      return [
        clamp01(sCurve(r + hi * 0.08 - sh * 0.06, 0.32)),
        clamp01(sCurve(g + hi * 0.02 + sh * 0.015, 0.26)),
        clamp01(sCurve(b - hi * 0.07 + sh * 0.09, 0.3)),
      ];
    },
  },
  {
    id: 'kodak-2383-print',
    name: 'Film Print 2383 Inspired',
    category: 'Film Emulation',
    description: 'Classic print film roll-off with deep crisp blacks, gentle highlight compression, and rich midtones.',
    size: 17,
    transform: (r, g, b) => [
      clamp01(Math.pow(sCurve(r, 0.42), 0.96) * 0.97 + 0.015),
      clamp01(Math.pow(sCurve(g, 0.38), 1.0) * 0.96 + 0.015),
      clamp01(Math.pow(sCurve(b, 0.45), 1.06) * 0.94 + 0.02),
    ],
  },
  {
    id: 'bleach-bypass-product',
    name: 'Bleach Bypass Commercial',
    category: 'Product',
    description: 'Desaturated high-contrast metallic sheen built for luxury hardware and automotive spots.',
    size: 17,
    transform: (r, g, b) => {
      const [dr, dg, db] = saturate(r, g, b, 0.58);
      return [clamp01(sCurve(dr, 0.65)), clamp01(sCurve(dg, 0.65)), clamp01(sCurve(db, 0.68))];
    },
  },
  {
    id: 'nordic-clean-saas',
    name: 'Nordic Clean SaaS',
    category: 'Product',
    description: 'Neutral airy whites with subtle cool shadows for crisp software demos and studio UI captures.',
    size: 17,
    transform: (r, g, b) => {
      const y = luma(r, g, b);
      const lifted = 0.02 + y * 0.98;
      return [
        clamp01(mix(lifted, r, 0.88) * 0.98),
        clamp01(mix(lifted, g, 0.9) * 0.99),
        clamp01(mix(lifted, b, 0.94) + (1 - y) * 0.025),
      ];
    },
  },
  {
    id: 'monochrome-tri-x',
    name: 'Monochrome Silver 400',
    category: 'Black & White',
    description: 'Punchy documentary black-and-white curve with slightly lifted shadows and bright silver highlights.',
    size: 17,
    transform: (r, g, b) => {
      const c = clamp01(sCurve(0.29 * r + 0.59 * g + 0.12 * b, 0.58) * 0.96 + 0.02);
      return [c, c, c];
    },
  },
  {
    id: 'warm-editorial-daylight',
    name: 'Warm Editorial Daylight',
    category: 'Editorial',
    description: 'Subtle golden daylight warmth with softened blues for lifestyle and brand storytelling.',
    size: 17,
    transform: (r, g, b) => [
      clamp01(sCurve(r * 1.04 + 0.015, 0.22)),
      clamp01(sCurve(g * 1.01 + 0.008, 0.2)),
      clamp01(sCurve(b * 0.93 + 0.01, 0.2)),
    ],
  },
  {
    id: 'matte-fade-studio',
    name: 'Matte Fade Studio',
    category: 'Editorial',
    description: 'Lifted matte black floor and rolled highlights for modern fashion and title sequences.',
    size: 17,
    transform: (r, g, b) => {
      const lift = (v: number) => clamp01(0.055 + v * 0.89);
      return [lift(sCurve(r, 0.2)), lift(sCurve(g, 0.2)), lift(sCurve(b, 0.22))];
    },
  },
  {
    id: 'log-to-rec709-balanced',
    name: 'Balanced Log to Rec.709',
    category: 'Utility',
    description: 'Fast baseline contrast and saturation expansion from flat log footage into Rec.709 delivery.',
    size: 17,
    transform: (r, g, b) => {
      const [sr, sg, sb] = saturate(r, g, b, 1.18);
      return [clamp01(sCurve(sr, 0.5)), clamp01(sCurve(sg, 0.5)), clamp01(sCurve(sb, 0.5))];
    },
  },
  {
    id: 'golden-hour-glow',
    name: 'Golden Hour Glow',
    category: 'Cinematic',
    description: 'Amber highlight wash with soft magenta shadows simulating late-afternoon sun.',
    size: 17,
    transform: (r, g, b) => {
      const y = luma(r, g, b);
      const hi = clamp01(y * 1.25 - 0.15);
      return [
        clamp01(sCurve(r + hi * 0.11 + 0.02, 0.24)),
        clamp01(sCurve(g + hi * 0.04, 0.2)),
        clamp01(sCurve(b - hi * 0.1 + 0.02, 0.22)),
      ];
    },
  },
  {
    id: 'twilight-cobalt',
    name: 'Twilight Cobalt Night',
    category: 'Cinematic',
    description: 'Deep steel-blue night grading preserving highlight crispness for urban and tech reels.',
    size: 17,
    transform: (r, g, b) => {
      const y = luma(r, g, b);
      return [
        clamp01(sCurve(r * 0.88, 0.35)),
        clamp01(sCurve(g * 0.96 + (1 - y) * 0.02, 0.32)),
        clamp01(sCurve(b * 1.09 + (1 - y) * 0.055, 0.3)),
      ];
    },
  },
  {
    id: 'fuji-eterna-soft',
    name: 'Cinema Soft Eterna',
    category: 'Film Emulation',
    description: 'Low-saturation gentle tonal curve designed for calm documentary narratives and skin fidelity.',
    size: 17,
    transform: (r, g, b) => {
      const [sr, sg, sb] = saturate(r, g, b, 0.84);
      return [
        clamp01(0.03 + sCurve(sr, 0.18) * 0.93),
        clamp01(0.032 + sCurve(sg, 0.2) * 0.935),
        clamp01(0.035 + sCurve(sb, 0.22) * 0.93),
      ];
    },
  },
  {
    id: 'portra-pastel-skin',
    name: 'Pastel Portrait Soft',
    category: 'Portrait',
    description: 'Airy cream highlights and delicate warm midtones built for clean interview and lifestyle clips.',
    size: 17,
    transform: (r, g, b) => {
      const [sr, sg, sb] = saturate(r, g, b, 0.92);
      return [
        clamp01(Math.pow(sr, 0.94) * 0.97 + 0.025),
        clamp01(Math.pow(sg, 0.97) * 0.96 + 0.02),
        clamp01(Math.pow(sb, 1.02) * 0.95 + 0.025),
      ];
    },
  },
  {
    id: 'moody-emerald-slate',
    name: 'Moody Emerald Slate',
    category: 'Cinematic',
    description: 'Deep desaturated forest-green shadows paired with restrained stone highlights.',
    size: 17,
    transform: (r, g, b) => {
      const y = luma(r, g, b);
      const [dr, dg, db] = saturate(r, g, b, 0.78);
      return [
        clamp01(sCurve(dr - (1 - y) * 0.045, 0.4)),
        clamp01(sCurve(dg + (1 - y) * 0.03, 0.36)),
        clamp01(sCurve(db - (1 - y) * 0.01, 0.38)),
      ];
    },
  },
  {
    id: 'tungsten-clean',
    name: 'Tungsten Balance Clean',
    category: 'Utility',
    description: 'Cools overly amber indoor footage toward crisp neutral whites without crushing warmth.',
    size: 17,
    transform: (r, g, b) => [clamp01(r * 0.93), clamp01(g * 0.99), clamp01(b * 1.11)],
  },
  {
    id: 'daylight-warm-fix',
    name: 'Overcast Daylight Warm',
    category: 'Utility',
    description: 'Adds clean solar warmth to flat blue overcast exteriors and office fluorescent clips.',
    size: 17,
    transform: (r, g, b) => [clamp01(r * 1.09), clamp01(g * 1.01), clamp01(b * 0.91)],
  },
  {
    id: 'noir-high-contrast',
    name: 'Noir High Contrast B&W',
    category: 'Black & White',
    description: 'Dramatic deep-shadow monochrome look suited for bold typography promos and mystery trailers.',
    size: 17,
    transform: (r, g, b) => {
      const y = 0.25 * r + 0.62 * g + 0.13 * b;
      const c = clamp01(sCurve(sCurve(y, 0.75), 0.5));
      return [c, c, c];
    },
  },
  {
    id: 'sepia-archival',
    name: 'Archival Sepia Paper',
    category: 'Stylized',
    description: 'Warm heritage monochrome print toning tailored for historical explainers and nostalgia reels.',
    size: 17,
    transform: (r, g, b) => {
      const y = sCurve(luma(r, g, b), 0.35);
      return [clamp01(y * 1.06 + 0.03), clamp01(y * 0.95 + 0.015), clamp01(y * 0.78)];
    },
  },
  {
    id: 'cyanotype-blueprint',
    name: 'Cyanotype Blueprint',
    category: 'Stylized',
    description: 'Two-tone Prussian blue architectural grading echoing engineering blueprints and technical diagrams.',
    size: 17,
    transform: (r, g, b) => {
      const y = sCurve(luma(r, g, b), 0.42);
      return [clamp01(0.05 + y * 0.72), clamp01(0.11 + y * 0.8), clamp01(0.24 + y * 0.76)];
    },
  },
  {
    id: 'muted-sage-editorial',
    name: 'Muted Sage Editorial',
    category: 'Editorial',
    description: 'Restrained organic green-neutral tone with calm highlights for design and wellness brands.',
    size: 17,
    transform: (r, g, b) => {
      const [dr, dg, db] = saturate(r, g, b, 0.72);
      return [
        clamp01(0.03 + dr * 0.94),
        clamp01(0.04 + dg * 0.96),
        clamp01(0.035 + db * 0.92),
      ];
    },
  },
  {
    id: 'commercial-punch',
    name: 'Commercial Punch Vivid',
    category: 'Product',
    description: 'Crisp S-curve contrast and lifted mid-saturation crafted for mobile social spots and ads.',
    size: 17,
    transform: (r, g, b) => {
      const [sr, sg, sb] = saturate(r, g, b, 1.24);
      return [clamp01(sCurve(sr, 0.45)), clamp01(sCurve(sg, 0.45)), clamp01(sCurve(sb, 0.45))];
    },
  },
  {
    id: 'cobalt-graphite-dark',
    name: 'Cobalt Graphite Dark UI',
    category: 'Product',
    description: 'Deepens dark UI screencast backgrounds cleanly while holding crisp accent legibility.',
    size: 17,
    transform: (r, g, b) => {
      const y = luma(r, g, b);
      const deep = Math.pow(y, 1.08);
      return [
        clamp01(mix(deep, r, 0.96) * 0.96),
        clamp01(mix(deep, g, 0.98) * 0.98),
        clamp01(mix(deep, b, 1.02) + (1 - y) * 0.03),
      ];
    },
  },
  {
    id: 'desert-terracotta',
    name: 'Desert Terracotta Warm',
    category: 'Editorial',
    description: 'Earthy sunlit clay midtones with cooled sky blues for travel and fashion motion edits.',
    size: 17,
    transform: (r, g, b) => {
      const y = luma(r, g, b);
      return [
        clamp01(sCurve(r * 1.06 + (1 - y) * 0.03, 0.3)),
        clamp01(sCurve(g * 0.97 + 0.01, 0.28)),
        clamp01(sCurve(b * 0.89 + y * 0.04, 0.26)),
      ];
    },
  },
  {
    id: 'cross-process-vintage',
    name: 'Cross-Process Analog',
    category: 'Film Emulation',
    description: 'Experimental analog chemical shift introducing teal shadows and amber-green highlights.',
    size: 17,
    transform: (r, g, b) => [
      clamp01(sCurve(r, 0.55) * 1.02 + 0.01),
      clamp01(sCurve(g, 0.4) * 1.04 - 0.01),
      clamp01(mix(b, 0.5 + (b - 0.5) * 0.72, 0.85) + (1 - luma(r, g, b)) * 0.08),
    ],
  },
  {
    id: 'broadcast-safe-neutral',
    name: 'Broadcast Safe Neutral',
    category: 'Utility',
    description: 'Gently compresses extreme legal black/white peaks into safe 5–95% broadcast delivery range.',
    size: 17,
    transform: (r, g, b) => [
      clamp01(0.04 + r * 0.92),
      clamp01(0.04 + g * 0.92),
      clamp01(0.04 + b * 0.92),
    ],
  },
];

export function generateCubeLut(lutId: string): { filename: string; content: string } | null {
  const spec = LUT_PRESETS.find((p) => p.id === lutId);
  if (!spec) return null;

  const size = spec.size;
  const lines: string[] = [
    `# Generated by Moven Procedural LUT Engine`,
    `TITLE "${spec.name}"`,
    `LUT_3D_SIZE ${size}`,
    `DOMAIN_MIN 0.0 0.0 0.0`,
    `DOMAIN_MAX 1.0 1.0 1.0`,
  ];

  const denom = size - 1;
  for (let b = 0; b < size; b++) {
    const bn = b / denom;
    for (let g = 0; g < size; g++) {
      const gn = g / denom;
      for (let r = 0; r < size; r++) {
        const rn = r / denom;
        const [or, og, ob] = spec.transform(rn, gn, bn);
        lines.push(`${or.toFixed(6)} ${og.toFixed(6)} ${ob.toFixed(6)}`);
      }
    }
  }

  return {
    filename: `${spec.id}.cube`,
    content: lines.join('\n') + '\n',
  };
}

// ── Film Grain / Noise SVG ──────────────────────────────────────────────────

export function generateNoiseSvg(options: {
  baseFrequency?: number;
  octaves?: number;
  opacity?: number;
  seed?: number;
  size?: number;
  monochrome?: boolean;
} = {}): string {
  const freq = Math.min(Math.max(options.baseFrequency ?? 0.85, 0.05), 3.0);
  const octaves = Math.min(Math.max(Math.round(options.octaves ?? 3), 1), 6);
  const opacity = Math.min(Math.max(options.opacity ?? 0.28, 0.02), 1);
  const seed = Math.min(Math.max(Math.round(options.seed ?? 7), 1), 999);
  const size = Math.min(Math.max(Math.round(options.size ?? 512), 64), 1024);
  const mono = options.monochrome ?? true;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <filter id="moven-grain" x="0%" y="0%" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" seed="${seed}" stitchTiles="stitch" />
    ${mono ? '<feColorMatrix type="saturate" values="0" />' : ''}
  </filter>
  <rect width="100%" height="100%" filter="url(#moven-grain)" opacity="${opacity}" />
</svg>`;
}

// ── Seamless Geometric Patterns ─────────────────────────────────────────────

export type PatternSlug =
  | 'dot-grid'
  | 'blueprint-grid'
  | 'diagonal-stripes'
  | 'cross-hatch'
  | 'isometric-mesh'
  | 'scanlines';

export function generatePatternSvg(
  slug: PatternSlug,
  color = '#64748b',
  opacity = 0.22,
): string | null {
  const sc = safeHex(color, '#64748b');
  const so = Math.min(Math.max(opacity, 0.02), 1);

  switch (slug) {
    case 'dot-grid':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="2" cy="2" r="1.25" fill="${sc}" fill-opacity="${so}"/></svg>`;
    case 'blueprint-grid':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><path d="M40 0H0v40" fill="none" stroke="${sc}" stroke-opacity="${so}" stroke-width="1"/></svg>`;
    case 'diagonal-stripes':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><path d="M-4 12L12 -4M4 20L20 4" stroke="${sc}" stroke-opacity="${so}" stroke-width="1.25"/></svg>`;
    case 'cross-hatch':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><path d="M0 0L16 16M16 0L0 16" stroke="${sc}" stroke-opacity="${so}" stroke-width="0.75"/></svg>`;
    case 'isometric-mesh':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="23" viewBox="0 0 40 23"><path d="M0 11.5L20 0l20 11.5L20 23z" fill="none" stroke="${sc}" stroke-opacity="${so}" stroke-width="0.8"/></svg>`;
    case 'scanlines':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4" viewBox="0 0 4 4"><rect width="4" height="1" fill="${sc}" fill-opacity="${so}"/></svg>`;
    default:
      return null;
  }
}

// ── 8 Procedural SVG Device Mockups ─────────────────────────────────────────

export interface MockupSpec {
  slug: string;
  name: string;
  description: string;
  width: number;
  height: number;
}

export const MOCKUP_SPECS: MockupSpec[] = [
  { slug: 'iphone', name: 'Phone Frame SVG Mockup', description: 'Clean vertical smartphone bezel with dynamic cutout and safe screen viewport.', width: 420, height: 840 },
  { slug: 'macbook', name: 'Laptop Studio SVG Mockup', description: 'Minimal aluminum-style laptop frame with screen notch and deck shadow.', width: 1200, height: 760 },
  { slug: 'browser-light', name: 'Browser Window Light SVG', description: 'Crisp light-mode desktop browser chrome with URL bar and traffic dots.', width: 1280, height: 800 },
  { slug: 'browser-dark', name: 'Browser Window Dark SVG', description: 'Slate dark-mode browser shell suited for developer tools and SaaS demos.', width: 1280, height: 800 },
  { slug: 'ipad', name: 'Tablet Landscape SVG Mockup', description: 'Balanced tablet bezel ready for dashboard walkthroughs and slide compositing.', width: 1080, height: 760 },
  { slug: 'watch', name: 'Smartwatch Frame SVG Mockup', description: 'Rounded wearable casing frame for micro-interaction and fitness UI shots.', width: 380, height: 460 },
  { slug: 'window-frame', name: 'Minimal App Window SVG', description: 'Borderless macOS-style desktop application container with subtle toolbar.', width: 1120, height: 700 },
  { slug: 'terminal', name: 'CLI Terminal Window SVG', description: 'Clean monochrome monospace terminal frame ready for command-line motion clips.', width: 1040, height: 620 },
];

export function generateMockupSvg(
  device: string,
  options: { title?: string; url?: string; accent?: string; bg?: string } = {},
): string | null {
  const title = escapeXml((options.title ?? 'Moven App').slice(0, 48));
  const url = escapeXml((options.url ?? 'https://moven-assets.wasmer.app').slice(0, 64));
  const accent = safeHex(options.accent, '#1d4ed8');
  const bg = safeHex(options.bg, '#f8fafc');

  switch (device) {
    case 'iphone':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="840" viewBox="0 0 420 840">
  <rect x="10" y="10" width="400" height="820" rx="64" fill="#0f172a"/>
  <rect x="20" y="20" width="380" height="800" rx="54" fill="#1e293b"/>
  <rect x="30" y="30" width="360" height="780" rx="46" fill="${bg}"/>
  <rect x="150" y="46" width="120" height="30" rx="15" fill="#0f172a"/>
  <rect x="64" y="120" width="292" height="32" rx="8" fill="${accent}" fill-opacity="0.14"/>
  <text x="80" y="141" font-family="system-ui, sans-serif" font-size="14" font-weight="600" fill="#0f172a">${title}</text>
  <rect x="64" y="176" width="292" height="190" rx="16" fill="#e2e8f0" fill-opacity="0.65"/>
  <rect x="64" y="388" width="138" height="120" rx="14" fill="#e2e8f0" fill-opacity="0.55"/>
  <rect x="218" y="388" width="138" height="120" rx="14" fill="#e2e8f0" fill-opacity="0.55"/>
  <rect x="145" y="794" width="130" height="5" rx="2.5" fill="#94a3b8"/>
</svg>`;
    case 'macbook':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="760" viewBox="0 0 1200 760">
  <rect x="110" y="24" width="980" height="656" rx="28" fill="#0f172a"/>
  <rect x="130" y="44" width="940" height="608" rx="14" fill="${bg}"/>
  <path d="M540 44h120v20a10 10 0 0 1-10 10H550a10 10 0 0 1-10-10V44z" fill="#0f172a"/>
  <rect x="160" y="96" width="260" height="24" rx="6" fill="${accent}" fill-opacity="0.14"/>
  <text x="176" y="113" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#0f172a">${title}</text>
  <rect x="160" y="140" width="880" height="476" rx="12" fill="none" stroke="#cbd5e1" stroke-dasharray="6 6" stroke-width="1.5"/>
  <rect x="40" y="680" width="1120" height="32" rx="12" fill="#cbd5e1"/>
  <rect x="46" y="680" width="1108" height="12" fill="#e2e8f0"/>
  <rect x="515" y="680" width="170" height="12" rx="6" fill="#94a3b8"/>
  <ellipse cx="600" cy="726" rx="540" ry="12" fill="#0f172a" fill-opacity="0.12"/>
</svg>`;
    case 'browser-light':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
  <rect x="1" y="1" width="1278" height="798" rx="14" fill="${bg}" stroke="#cbd5e1" stroke-width="2"/>
  <path d="M1 15a14 14 0 0 1 14-14h1250a14 14 0 0 1 14 14v41H1V15z" fill="#f1f5f9"/>
  <line x1="1" y1="56" x2="1279" y2="56" stroke="#cbd5e1" stroke-width="1"/>
  <circle cx="28" cy="28" r="6" fill="#f87171"/>
  <circle cx="48" cy="28" r="6" fill="#fbbf24"/>
  <circle cx="68" cy="28" r="6" fill="#34d399"/>
  <rect x="140" y="14" width="1000" height="28" rx="7" fill="#ffffff" stroke="#cbd5e1"/>
  <text x="640" y="32" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" fill="#475569">${url}</text>
  <rect x="40" y="92" width="1200" height="668" rx="10" fill="none" stroke="#e2e8f0" stroke-dasharray="6 6" stroke-width="1.5"/>
</svg>`;
    case 'browser-dark':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
  <rect x="1" y="1" width="1278" height="798" rx="14" fill="#0b0f17" stroke="#1e293b" stroke-width="2"/>
  <path d="M1 15a14 14 0 0 1 14-14h1250a14 14 0 0 1 14 14v41H1V15z" fill="#111827"/>
  <line x1="1" y1="56" x2="1279" y2="56" stroke="#1f2937" stroke-width="1"/>
  <circle cx="28" cy="28" r="6" fill="#475569"/>
  <circle cx="48" cy="28" r="6" fill="#475569"/>
  <circle cx="68" cy="28" r="6" fill="#475569"/>
  <rect x="140" y="14" width="1000" height="28" rx="7" fill="#0f172a" stroke="#334155"/>
  <text x="640" y="32" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" fill="#94a3b8">${url}</text>
  <rect x="40" y="92" width="1200" height="668" rx="10" fill="none" stroke="#1e293b" stroke-dasharray="6 6" stroke-width="1.5"/>
</svg>`;
    case 'ipad':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="760" viewBox="0 0 1080 760">
  <rect x="16" y="16" width="1048" height="728" rx="44" fill="#0f172a"/>
  <rect x="44" y="44" width="992" height="672" rx="22" fill="${bg}"/>
  <circle cx="30" cy="380" r="5" fill="#334155"/>
  <rect x="76" y="76" width="928" height="608" rx="14" fill="none" stroke="#cbd5e1" stroke-dasharray="6 6" stroke-width="1.5"/>
  <text x="540" y="388" text-anchor="middle" font-family="system-ui, sans-serif" font-size="22" font-weight="600" fill="#64748b">${title}</text>
</svg>`;
    case 'watch':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="460" viewBox="0 0 380 460">
  <rect x="115" y="4" width="150" height="72" rx="20" fill="#334155"/>
  <rect x="115" y="384" width="150" height="72" rx="20" fill="#334155"/>
  <rect x="334" y="140" width="22" height="72" rx="9" fill="#475569"/>
  <rect x="334" y="236" width="14" height="54" rx="7" fill="#475569"/>
  <rect x="36" y="54" width="308" height="352" rx="78" fill="#0f172a"/>
  <rect x="56" y="74" width="268" height="312" rx="60" fill="#020617"/>
  <circle cx="190" cy="230" r="88" fill="none" stroke="${accent}" stroke-width="10" stroke-opacity="0.35"/>
  <path d="M190 142 A88 88 0 0 1 278 230" fill="none" stroke="${accent}" stroke-width="10" stroke-linecap="round"/>
  <text x="190" y="238" text-anchor="middle" font-family="system-ui, sans-serif" font-size="22" font-weight="600" fill="#f8fafc">${title.slice(0, 12)}</text>
</svg>`;
    case 'window-frame':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="700" viewBox="0 0 1120 700">
  <rect x="1" y="1" width="1118" height="698" rx="16" fill="${bg}" stroke="#e2e8f0" stroke-width="2"/>
  <path d="M1 17a16 16 0 0 1 16-16h1086a16 16 0 0 1 16 16v35H1V17z" fill="#ffffff"/>
  <line x1="1" y1="52" x2="1119" y2="52" stroke="#e2e8f0"/>
  <circle cx="26" cy="26" r="5" fill="#cbd5e1"/>
  <circle cx="44" cy="26" r="5" fill="#cbd5e1"/>
  <circle cx="62" cy="26" r="5" fill="#cbd5e1"/>
  <text x="90" y="31" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#334155">${title}</text>
  <rect x="32" y="84" width="1056" height="584" rx="10" fill="none" stroke="#cbd5e1" stroke-dasharray="5 5"/>
</svg>`;
    case 'terminal':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="620" viewBox="0 0 1040 620">
  <rect width="1040" height="620" rx="14" fill="#090d16"/>
  <rect x="1" y="1" width="1038" height="618" rx="13" fill="none" stroke="#1e293b" stroke-width="2"/>
  <rect width="1040" height="44" rx="14" fill="#111827"/>
  <circle cx="24" cy="22" r="5.5" fill="#ef4444"/>
  <circle cx="44" cy="22" r="5.5" fill="#f59e0b"/>
  <circle cx="64" cy="22" r="5.5" fill="#10b981"/>
  <text x="520" y="27" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" fill="#94a3b8">${title}</text>
  <text x="36" y="96" font-family="ui-monospace, monospace" font-size="16" fill="#38bdf8">$ curl -s "https://moven-assets.wasmer.app/api/v1/bundle"</text>
  <text x="36" y="128" font-family="ui-monospace, monospace" font-size="15" fill="#a7f3d0">→ 200 OK · 18/18 asset categories ready</text>
</svg>`;
    default:
      return null;
  }
}

// ── 8 Layered SVG Backgrounds ───────────────────────────────────────────────

export const BACKGROUND_SPECS = [
  { slug: 'wave-layers', name: 'Layered Horizon Waves (SVG)', description: 'Stacked translucent vector wave curves ideal for parallax hero reveals.' },
  { slug: 'mesh-glow', name: 'Soft Mesh Gradient Field (SVG)', description: 'Multi-point blurred radial color wash eliminating flat solid backgrounds.' },
  { slug: 'geometric-mosaic', name: 'Architectural Mosaic Grid (SVG)', description: 'Crisp low-contrast geometric block composition suited for SaaS motion cards.' },
  { slug: 'radial-spotlight', name: 'Studio Radial Spotlight (SVG)', description: 'Subtle centered vignette spotlight frame emphasizing hero products or type.' },
  { slug: 'diagonal-aurora', name: 'Diagonal Aurora Bands (SVG)', description: 'Flowing diagonal gradient ribbons crafted for launch keynotes and title backdrops.' },
  { slug: 'perspective-grid', name: '3D Perspective Horizon Grid (SVG)', description: 'Clean converging floor grid giving instant spatial depth without WebGL.' },
  { slug: 'orbital-rings', name: 'Concentric Orbital Rings (SVG)', description: 'Precision thin-stroke concentric geometry ideal for technical explainers.' },
  { slug: 'topographic-contours', name: 'Topographic Contour Map (SVG)', description: 'Organic layered elevation curves ready for editorial and map transitions.' },
];

export function generateBackgroundSvg(
  slug: string,
  options: { c1?: string; c2?: string; bg?: string; width?: number; height?: number } = {},
): string | null {
  const c1 = safeHex(options.c1, '#1d4ed8');
  const c2 = safeHex(options.c2, '#0ea5e9');
  const bg = safeHex(options.bg, '#0b0f17');
  const w = Math.min(Math.max(Math.round(options.width ?? 1920), 320), 3840);
  const h = Math.min(Math.max(Math.round(options.height ?? 1080), 240), 2160);

  switch (slug) {
    case 'wave-layers':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1920 1080" preserveAspectRatio="none">
  <rect width="1920" height="1080" fill="${bg}"/>
  <path d="M0,620 C360,500 720,760 1120,620 C1480,500 1720,640 1920,560 L1920,1080 L0,1080 Z" fill="${c1}" fill-opacity="0.22"/>
  <path d="M0,740 C420,640 820,860 1240,700 C1560,580 1780,740 1920,680 L1920,1080 L0,1080 Z" fill="${c2}" fill-opacity="0.26"/>
  <path d="M0,860 C380,800 880,960 1320,820 C1620,720 1800,850 1920,800 L1920,1080 L0,1080 Z" fill="${c1}" fill-opacity="0.34"/>
</svg>`;
    case 'mesh-glow':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1920 1080">
  <defs>
    <radialGradient id="g1" cx="22%" cy="28%" r="55%"><stop offset="0%" stop-color="${c1}" stop-opacity="0.62"/><stop offset="100%" stop-color="${bg}" stop-opacity="0"/></radialGradient>
    <radialGradient id="g2" cx="78%" cy="72%" r="52%"><stop offset="0%" stop-color="${c2}" stop-opacity="0.54"/><stop offset="100%" stop-color="${bg}" stop-opacity="0"/></radialGradient>
    <radialGradient id="g3" cx="62%" cy="18%" r="42%"><stop offset="0%" stop-color="#e2e8f0" stop-opacity="0.18"/><stop offset="100%" stop-color="${bg}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="${bg}"/>
  <rect width="1920" height="1080" fill="url(#g1)"/>
  <rect width="1920" height="1080" fill="url(#g2)"/>
  <rect width="1920" height="1080" fill="url(#g3)"/>
</svg>`;
    case 'geometric-mosaic':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1920 1080">
  <rect width="1920" height="1080" fill="${bg}"/>
  <g fill-opacity="0.14">
    <rect x="0" y="0" width="480" height="360" fill="${c1}"/>
    <rect x="480" y="360" width="480" height="360" fill="${c2}"/>
    <rect x="960" y="0" width="480" height="360" fill="${c2}" fill-opacity="0.08"/>
    <rect x="1440" y="360" width="480" height="720" fill="${c1}"/>
    <polygon points="0,1080 480,720 960,1080" fill="${c1}" fill-opacity="0.22"/>
    <circle cx="1200" cy="720" r="210" fill="${c2}" fill-opacity="0.16"/>
  </g>
</svg>`;
    case 'radial-spotlight':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1920 1080">
  <defs>
    <radialGradient id="spot" cx="50%" cy="46%" r="62%">
      <stop offset="0%" stop-color="${c1}" stop-opacity="0.38"/>
      <stop offset="52%" stop-color="${bg}" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="#020617" stop-opacity="1"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="${bg}"/>
  <rect width="1920" height="1080" fill="url(#spot)"/>
</svg>`;
    case 'diagonal-aurora':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="au" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg}"/>
      <stop offset="45%" stop-color="${c1}" stop-opacity="0.65"/>
      <stop offset="72%" stop-color="${c2}" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="${bg}"/>
    </linearGradient>
    <filter id="ab"><feGaussianBlur stdDeviation="55"/></filter>
  </defs>
  <rect width="1920" height="1080" fill="${bg}"/>
  <g filter="url(#ab)">
    <polygon points="-120,640 1200,-120 1560,120 200,980" fill="url(#au)"/>
    <polygon points="400,1180 1800,140 2040,420 760,1260" fill="${c2}" fill-opacity="0.35"/>
  </g>
</svg>`;
    case 'perspective-grid':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="fadeH" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${bg}" stop-opacity="1"/>
      <stop offset="100%" stop-color="${c1}" stop-opacity="0.22"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="1080" fill="${bg}"/>
  <rect y="520" width="1920" height="560" fill="url(#fadeH)"/>
  <g stroke="${c2}" stroke-opacity="0.32" stroke-width="1.5">
    ${Array.from({ length: 17 }, (_, i) => `<line x1="960" y1="520" x2="${(i - 8) * 320 + 960}" y2="1080"/>`).join('')}
    ${[545, 578, 622, 680, 756, 854, 980].map((y) => `<line x1="0" y1="${y}" x2="1920" y2="${y}"/>`).join('')}
  </g>
</svg>`;
    case 'orbital-rings':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1920 1080">
  <rect width="1920" height="1080" fill="${bg}"/>
  <g fill="none" stroke="${c2}" stroke-opacity="0.22">
    <circle cx="960" cy="540" r="180" stroke-width="1.5"/>
    <circle cx="960" cy="540" r="320" stroke-width="1.2"/>
    <circle cx="960" cy="540" r="460" stroke-width="1" stroke-dasharray="10 12"/>
    <circle cx="960" cy="540" r="620" stroke-width="1"/>
    <circle cx="960" cy="540" r="800" stroke-width="0.8" stroke-opacity="0.14"/>
  </g>
  <circle cx="1186" cy="314" r="6" fill="${c1}"/>
  <circle cx="640" cy="540" r="4.5" fill="${c2}"/>
</svg>`;
    case 'topographic-contours':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1920 1080">
  <rect width="1920" height="1080" fill="${bg}"/>
  <g fill="none" stroke="${c2}" stroke-opacity="0.22" stroke-width="1.6">
    ${[0, 1, 2, 3, 4, 5, 6].map((k) => {
      const rx = 200 + k * 145;
      const ry = 110 + k * 84;
      const dx = 960 + Math.sin(k * 0.9) * 90;
      const dy = 540 + Math.cos(k * 0.7) * 45;
      return `<ellipse cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" rx="${rx}" ry="${ry}" transform="rotate(${-8 + k * 2} ${dx.toFixed(1)} ${dy.toFixed(1)})"/>`;
    }).join('')}
  </g>
</svg>`;
    default:
      return null;
  }
}

// ── 12 Procedural SVG VFX Overlays (Light Leaks, Flares, Dust, Smoke) ──────

export interface OverlaySpec {
  slug: string;
  name: string;
  subcategory: 'Light leaks, flares & glows' | 'Smoke, dust & particles';
  description: string;
}

export const OVERLAY_SPECS: OverlaySpec[] = [
  { slug: 'light-leak-warm', name: 'Warm Film Light Leak (SVG)', subcategory: 'Light leaks, flares & glows', description: 'Amber/coral edge bleed overlay designed for screen/add compositing modes.' },
  { slug: 'light-leak-cool', name: 'Cool Cyan Light Leak (SVG)', subcategory: 'Light leaks, flares & glows', description: 'Subtle blue-cyan optical edge leak suited for clean tech and studio transitions.' },
  { slug: 'anamorphic-flare', name: 'Anamorphic Horizontal Flare (SVG)', subcategory: 'Light leaks, flares & glows', description: 'Wide cinema lens horizontal streak flare with soft core bloom.' },
  { slug: 'radial-glow', name: 'Soft Center Optical Glow (SVG)', subcategory: 'Light leaks, flares & glows', description: 'Balanced radial bloom disc ready to accent reveals and end-card lockups.' },
  { slug: 'prism-streak', name: 'Prism Chromatic Streak (SVG)', subcategory: 'Light leaks, flares & glows', description: 'Multi-band diagonal glass refraction streak for transitions and hero cards.' },
  { slug: 'vignette-cinema', name: 'Cinema Optical Vignette (SVG)', subcategory: 'Light leaks, flares & glows', description: 'Transparent-center feathered edge darkening plate for focus framing.' },
  { slug: 'bokeh-soft', name: 'Soft Floating Bokeh Orbs (SVG)', subcategory: 'Light leaks, flares & glows', description: 'Out-of-focus circular lens highlights ready for parallax depth overlays.' },
  { slug: 'dust-motes', name: 'Floating Studio Dust Motes (SVG)', subcategory: 'Smoke, dust & particles', description: 'Transparent plate of crisp varied-depth dust specks for screen compositing.' },
  { slug: 'smoke-plume', name: 'Layered Atmospheric Smoke (SVG)', subcategory: 'Smoke, dust & particles', description: 'Procedural fractal cloud wisp overlay suited for moody product silhouettes.' },
  { slug: 'ember-sparks', name: 'Warm Rising Ember Sparks (SVG)', subcategory: 'Smoke, dust & particles', description: 'Scattered bright glowing spark flecks drifting diagonally across frame.' },
  { slug: 'starfield-drift', name: 'Deep Minimal Starfield (SVG)', subcategory: 'Smoke, dust & particles', description: 'Clean sparse starlight dot overlay calibrated for space and AI visuals.' },
  { slug: 'crt-scanlines', name: 'Subtle CRT Raster Scanlines (SVG)', subcategory: 'Light leaks, flares & glows', description: 'Full-frame horizontal monitor line overlay for retro-tech and terminal edits.' },
];

export function generateOverlaySvg(
  slug: string,
  options: { opacity?: number; seed?: number; color?: string } = {},
): string | null {
  const op = Math.min(Math.max(options.opacity ?? 0.85, 0.05), 1);
  const seed = Math.min(Math.max(Math.round(options.seed ?? 11), 1), 999);
  const customColor = options.color ? safeHex(options.color, '#38bdf8') : null;

  const rnd = (() => {
    let s = seed * 16807;
    return () => {
      s = (s * 48271) % 2147483647;
      return (s - 1) / 2147483646;
    };
  })();

  switch (slug) {
    case 'light-leak-warm':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <radialGradient id="ll1" cx="12%" cy="18%" r="58%"><stop offset="0%" stop-color="${customColor ?? '#fb923c'}" stop-opacity="${op}"/><stop offset="45%" stop-color="#f97316" stop-opacity="${(op * 0.42).toFixed(2)}"/><stop offset="100%" stop-color="#f97316" stop-opacity="0"/></radialGradient>
    <radialGradient id="ll2" cx="88%" cy="84%" r="48%"><stop offset="0%" stop-color="#fde047" stop-opacity="${(op * 0.72).toFixed(2)}"/><stop offset="55%" stop-color="#ef4444" stop-opacity="${(op * 0.25).toFixed(2)}"/><stop offset="100%" stop-color="#ef4444" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#ll1)"/>
  <rect width="1920" height="1080" fill="url(#ll2)"/>
</svg>`;
    case 'light-leak-cool':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <radialGradient id="lc1" cx="86%" cy="20%" r="56%"><stop offset="0%" stop-color="${customColor ?? '#38bdf8'}" stop-opacity="${op}"/><stop offset="50%" stop-color="#2563eb" stop-opacity="${(op * 0.36).toFixed(2)}"/><stop offset="100%" stop-color="#2563eb" stop-opacity="0"/></radialGradient>
    <radialGradient id="lc2" cx="14%" cy="90%" r="46%"><stop offset="0%" stop-color="#a5f3fc" stop-opacity="${(op * 0.48).toFixed(2)}"/><stop offset="100%" stop-color="#0ea5e9" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#lc1)"/>
  <rect width="1920" height="1080" fill="url(#lc2)"/>
</svg>`;
    case 'anamorphic-flare':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="af" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${customColor ?? '#38bdf8'}" stop-opacity="0"/>
      <stop offset="42%" stop-color="${customColor ?? '#38bdf8'}" stop-opacity="${(op * 0.55).toFixed(2)}"/>
      <stop offset="50%" stop-color="#ffffff" stop-opacity="${op}"/>
      <stop offset="58%" stop-color="${customColor ?? '#38bdf8'}" stop-opacity="${(op * 0.55).toFixed(2)}"/>
      <stop offset="100%" stop-color="${customColor ?? '#38bdf8'}" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="ac" cx="50%" cy="50%" r="16%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="${op}"/>
      <stop offset="40%" stop-color="${customColor ?? '#60a5fa'}" stop-opacity="${(op * 0.4).toFixed(2)}"/>
      <stop offset="100%" stop-color="${customColor ?? '#60a5fa'}" stop-opacity="0"/>
    </radialGradient>
    <filter id="fb"><feGaussianBlur stdDeviation="14"/></filter>
  </defs>
  <ellipse cx="960" cy="540" rx="880" ry="18" fill="url(#af)" filter="url(#fb)"/>
  <rect x="0" y="535" width="1920" height="10" fill="url(#af)"/>
  <circle cx="960" cy="540" r="240" fill="url(#ac)"/>
</svg>`;
    case 'radial-glow':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="1280" viewBox="0 0 1280 1280">
  <defs><radialGradient id="rg" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${customColor ?? '#93c5fd'}" stop-opacity="${op}"/><stop offset="45%" stop-color="${customColor ?? '#3b82f6'}" stop-opacity="${(op * 0.35).toFixed(2)}"/><stop offset="100%" stop-color="${customColor ?? '#3b82f6'}" stop-opacity="0"/></radialGradient></defs>
  <rect width="1280" height="1280" fill="url(#rg)"/>
</svg>`;
    case 'prism-streak':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs><filter id="pb"><feGaussianBlur stdDeviation="24"/></filter></defs>
  <g filter="url(#pb)" fill-opacity="${(op * 0.55).toFixed(2)}">
    <polygon points="320,-40 520,-40 1280,1120 1060,1120" fill="#ef4444"/>
    <polygon points="440,-40 620,-40 1380,1120 1180,1120" fill="#fbbf24"/>
    <polygon points="560,-40 740,-40 1500,1120 1300,1120" fill="#34d399"/>
    <polygon points="680,-40 860,-40 1620,1120 1420,1120" fill="#38bdf8"/>
  </g>
</svg>`;
    case 'vignette-cinema':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs><radialGradient id="vig" cx="50%" cy="50%" r="72%"><stop offset="52%" stop-color="#000000" stop-opacity="0"/><stop offset="100%" stop-color="#000000" stop-opacity="${op}"/></radialGradient></defs>
  <rect width="1920" height="1080" fill="url(#vig)"/>
</svg>`;
    case 'bokeh-soft': {
      const orbs = Array.from({ length: 24 }, () => {
        const cx = (rnd() * 1920).toFixed(0);
        const cy = (rnd() * 1080).toFixed(0);
        const r = (24 + rnd() * 96).toFixed(0);
        const a = (0.06 + rnd() * 0.18 * op).toFixed(2);
        return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${customColor ?? '#fde68a'}" fill-opacity="${a}"/>`;
      }).join('');
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080"><defs><filter id="bk"><feGaussianBlur stdDeviation="10"/></filter></defs><g filter="url(#bk)">${orbs}</g></svg>`;
    }
    case 'dust-motes': {
      const specks = Array.from({ length: 140 }, () => {
        const cx = (rnd() * 1920).toFixed(1);
        const cy = (rnd() * 1080).toFixed(1);
        const r = (0.8 + rnd() * 3.4).toFixed(1);
        const a = (0.14 + rnd() * 0.72 * op).toFixed(2);
        return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${customColor ?? '#f8fafc'}" fill-opacity="${a}"/>`;
      }).join('');
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">${specks}</svg>`;
    }
    case 'smoke-plume':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <filter id="smk" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.006 0.011" numOctaves="5" seed="${seed}" result="n"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0.92  0 0 0 0 0.94  0 0 0 0 0.97  0 0 0 0.85 -0.25" in="n"/>
    </filter>
    <radialGradient id="smkMask" cx="50%" cy="60%" r="55%"><stop offset="0%" stop-color="#fff" stop-opacity="${op}"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="m"><rect width="1920" height="1080" fill="url(#smkMask)"/></mask>
  </defs>
  <rect width="1920" height="1080" filter="url(#smk)" mask="url(#m)"/>
</svg>`;
    case 'ember-sparks': {
      const sparks = Array.from({ length: 75 }, () => {
        const x = (rnd() * 1920).toFixed(0);
        const y = (rnd() * 1080).toFixed(0);
        const r = (1.2 + rnd() * 4.2).toFixed(1);
        const col = rnd() > 0.4 ? '#fb923c' : '#fde047';
        const a = (0.3 + rnd() * 0.7 * op).toFixed(2);
        return `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" fill-opacity="${a}"/>`;
      }).join('');
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080"><defs><filter id="em"><feGaussianBlur stdDeviation="2"/></filter></defs><g filter="url(#em)">${sparks}</g></svg>`;
    }
    case 'starfield-drift': {
      const stars = Array.from({ length: 220 }, () => {
        const x = (rnd() * 1920).toFixed(1);
        const y = (rnd() * 1080).toFixed(1);
        const r = (0.5 + Math.pow(rnd(), 2) * 2.1).toFixed(2);
        const a = (0.25 + rnd() * 0.75 * op).toFixed(2);
        return `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" fill-opacity="${a}"/>`;
      }).join('');
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">${stars}</svg>`;
    }
    case 'crt-scanlines':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs><pattern id="sl" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.5" fill="#000000" fill-opacity="${(op * 0.35).toFixed(2)}"/></pattern></defs>
  <rect width="1920" height="1080" fill="url(#sl)"/>
</svg>`;
    default:
      return null;
  }
}

// ── 8 Procedural SVG Displacement / Glitch Maps ─────────────────────────────

export const DISPLACEMENT_SPECS = [
  { slug: 'wave-h', name: 'Horizontal Wave Displacement Map (SVG)', description: 'Smooth horizontal sine bands for liquid wipe and distortion passes.' },
  { slug: 'wave-v', name: 'Vertical Wave Displacement Map (SVG)', description: 'Vertical sinusoidal UV map for shimmering reflection and water ripples.' },
  { slug: 'turbulence', name: 'Fractal Turbulence Map (SVG)', description: 'Organic noise-field map suited for heat-haze and SVG feDisplacementMap filters.' },
  { slug: 'rgb-split-bars', name: 'RGB Glitch Tear Bars (SVG)', description: 'Hard-edge stepped displacement bars for VHS/digital logo glitch cuts.' },
  { slug: 'pixel-blocks', name: 'Datamosh Block Map (SVG)', description: 'Stepped rectangular block intensity grid for pixel-shift transitions.' },
  { slug: 'radial-ripple', name: 'Concentric Shockwave Ripple (SVG)', description: 'Radial ring luminance map for impact shockwave distortion pulses.' },
  { slug: 'scan-glitch', name: 'Scanline Sync Tear (SVG)', description: 'Random-width horizontal sync bands evoking CRT tracking interference.' },
  { slug: 'chromatic-grid', name: 'Chromatic Glass Grid (SVG)', description: 'Repeating beveled lens cells creating subtle fluted-glass refraction.' },
];

export function generateDisplacementSvg(slug: string, seed = 17): string | null {
  const safeSeed = Math.min(Math.max(Math.round(seed), 1), 999);
  const rnd = (() => {
    let s = safeSeed * 48271;
    return () => {
      s = (s * 48271) % 2147483647;
      return (s - 1) / 2147483646;
    };
  })();

  switch (slug) {
    case 'wave-h':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs><linearGradient id="wh" x1="0" y1="0" x2="0" y2="1">${[0, 12.5, 25, 37.5, 50, 62.5, 75, 87.5, 100].map((p, i) => `<stop offset="${p}%" stop-color="${i % 2 === 0 ? '#181818' : '#e8e8e8'}"/>`).join('')}</linearGradient></defs>
  <rect width="512" height="512" fill="url(#wh)"/>
</svg>`;
    case 'wave-v':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs><linearGradient id="wv" x1="0" y1="0" x2="1" y2="0">${[0, 12.5, 25, 37.5, 50, 62.5, 75, 87.5, 100].map((p, i) => `<stop offset="${p}%" stop-color="${i % 2 === 0 ? '#181818' : '#e8e8e8'}"/>`).join('')}</linearGradient></defs>
  <rect width="512" height="512" fill="url(#wv)"/>
</svg>`;
    case 'turbulence':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <filter id="tb"><feTurbulence type="turbulence" baseFrequency="0.025" numOctaves="3" seed="${safeSeed}" stitchTiles="stitch"/></filter>
  <rect width="512" height="512" filter="url(#tb)"/>
</svg>`;
    case 'rgb-split-bars': {
      const bars = Array.from({ length: 28 }, (_, i) => {
        const y = i * 19;
        const h = 4 + Math.floor(rnd() * 14);
        const col = i % 3 === 0 ? '#ff0044' : i % 3 === 1 ? '#00ffcc' : '#808080';
        return `<rect x="0" y="${y}" width="512" height="${h}" fill="${col}"/>`;
      }).join('');
      return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="#808080"/>${bars}</svg>`;
    }
    case 'pixel-blocks': {
      const cells: string[] = [];
      for (let y = 0; y < 512; y += 64) {
        for (let x = 0; x < 512; x += 64) {
          const g = Math.floor(rnd() * 255);
          const hex = rgbToHex(g, g, g);
          cells.push(`<rect x="${x}" y="${y}" width="64" height="64" fill="${hex}"/>`);
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">${cells.join('')}</svg>`;
    }
    case 'radial-ripple':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs><radialGradient id="rr" cx="50%" cy="50%" r="50%">${[0, 14, 28, 42, 56, 70, 84, 100].map((p, i) => `<stop offset="${p}%" stop-color="${i % 2 === 0 ? '#ffffff' : '#101010'}"/>`).join('')}</radialGradient></defs>
  <rect width="512" height="512" fill="url(#rr)"/>
</svg>`;
    case 'scan-glitch': {
      const strips = Array.from({ length: 36 }, () => {
        const y = Math.floor(rnd() * 512);
        const h = 1 + Math.floor(rnd() * 8);
        const v = Math.floor(rnd() * 255);
        return `<rect x="0" y="${y}" width="512" height="${h}" fill="${rgbToHex(v, v, v)}"/>`;
      }).join('');
      return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="#808080"/>${strips}</svg>`;
    }
    case 'chromatic-grid':
      return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="cg" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#111111"/><stop offset="50%" stop-color="#eeeeee"/><stop offset="100%" stop-color="#111111"/></linearGradient>
    <pattern id="flute" width="32" height="512" patternUnits="userSpaceOnUse"><rect width="32" height="512" fill="url(#cg)"/></pattern>
  </defs>
  <rect width="512" height="512" fill="url(#flute)"/>
</svg>`;
    default:
      return null;
  }
}

// ── Algorithmic WCAG Color Palette Generator ────────────────────────────────

export type PaletteMode = 'analogic' | 'complementary' | 'triadic' | 'monochrome' | 'split';

function buildScale(h: number, s: number): Record<string, string> {
  const stops: Array<[string, number, number]> = [
    ['50', s * 0.65, 97],
    ['100', s * 0.72, 93],
    ['200', s * 0.78, 86],
    ['300', s * 0.85, 76],
    ['400', s * 0.92, 64],
    ['500', s, 50],
    ['600', Math.min(100, s * 1.04), 41],
    ['700', Math.min(100, s * 1.08), 33],
    ['800', Math.min(100, s * 1.04), 24],
    ['900', s * 0.92, 16],
    ['950', s * 0.86, 10],
  ];
  const scale: Record<string, string> = {};
  for (const [k, sat, light] of stops) {
    const [r, g, b] = hslToRgb(h, sat, light);
    scale[k] = rgbToHex(r, g, b);
  }
  return scale;
}

export function generateColorPalette(rawHex = '1d4ed8', mode: PaletteMode = 'complementary') {
  const baseHex = safeHex(rawHex, '#1d4ed8');
  const [r, g, b] = hexToRgb(baseHex);
  const [h, s] = rgbToHsl(r, g, b);

  const offsets: Record<PaletteMode, [number, number]> = {
    complementary: [180, 32],
    analogic: [30, -30],
    triadic: [120, 240],
    monochrome: [0, 0],
    split: [150, 210],
  };
  const [secOff, accOff] = offsets[mode] ?? offsets.complementary;

  const secondaryHex = rgbToHex(...hslToRgb(h + secOff, Math.max(25, s * 0.75), 44));
  const accentHex = rgbToHex(...hslToRgb(h + accOff, Math.max(45, s), 52));

  const primaryScale = buildScale(h, Math.max(20, s));
  const secondaryScale = buildScale(h + secOff, Math.max(18, s * 0.72));
  const neutralScale = buildScale(h, 11);

  const onPrimaryWhite = contrastRatio(baseHex, '#ffffff');
  const onPrimaryInk = contrastRatio(baseHex, '#0f172a');
  const bestTextOnPrimary = onPrimaryWhite >= onPrimaryInk ? '#ffffff' : '#0f172a';
  const bestRatio = Math.max(onPrimaryWhite, onPrimaryInk);

  const cssVariables = `:root {\n  --color-primary: ${baseHex};\n  --color-secondary: ${secondaryHex};\n  --color-accent: ${accentHex};\n  --color-canvas: ${neutralScale['50']};\n  --color-surface: #ffffff;\n  --color-border: ${neutralScale['200']};\n  --color-ink: ${neutralScale['900']};\n  --color-ink-muted: ${neutralScale['600']};\n}`;

  return {
    baseHex,
    mode,
    roles: {
      primary: baseHex,
      secondary: secondaryHex,
      accent: accentHex,
      canvas: neutralScale['50'],
      surface: '#ffffff',
      border: neutralScale['200'],
      ink: neutralScale['900'],
      inkMuted: neutralScale['600'],
    },
    contrast: {
      onPrimaryRecommended: bestTextOnPrimary,
      onPrimaryRatio: bestRatio,
      wcagAA: bestRatio >= 4.5,
      wcagAAA: bestRatio >= 7.0,
      whiteOnPrimary: onPrimaryWhite,
      inkOnPrimary: onPrimaryInk,
    },
    gradients: {
      linear: `linear-gradient(135deg, ${baseHex}, ${secondaryHex})`,
      accentGlow: `linear-gradient(135deg, ${baseHex}, ${accentHex})`,
    },
    scales: {
      primary: primaryScale,
      secondary: secondaryScale,
      neutral: neutralScale,
    },
    cssVariables,
    designMdSnippet: `## Palette\n- primary: "${baseHex}"\n- secondary: "${secondaryHex}"\n- accent: "${accentHex}"\n- canvas: "${neutralScale['50']}"\n- ink: "${neutralScale['900']}"\n- gradient: "linear-gradient(135deg, ${baseHex}, ${secondaryHex})"`,
  };
}

// ── SRT / WebVTT Captions & Voiceover Pipeline Recipe ───────────────────────

function formatTimestamp(sec: number, sep: ',' | '.'): string {
  const safe = Math.max(0, sec);
  const hh = Math.floor(safe / 3600);
  const mm = Math.floor((safe % 3600) / 60);
  const ss = Math.floor(safe % 60);
  const ms = Math.round((safe - Math.floor(safe)) * 1000);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}${sep}${String(ms).padStart(3, '0')}`;
}

export function generateCaptions(
  lines: Array<{ startSec: number; endSec: number; text: string }>,
  format: 'srt' | 'vtt' = 'srt',
): string {
  if (format === 'vtt') {
    const body = lines
      .map(
        (l, idx) =>
          `${idx + 1}\n${formatTimestamp(l.startSec, '.')} --> ${formatTimestamp(Math.max(l.endSec, l.startSec + 0.1), '.')}\n${l.text.trim()}`,
      )
      .join('\n\n');
    return `WEBVTT\n\n${body}\n`;
  }
  return (
    lines
      .map(
        (l, idx) =>
          `${idx + 1}\n${formatTimestamp(l.startSec, ',')} --> ${formatTimestamp(Math.max(l.endSec, l.startSec + 0.1), ',')}\n${l.text.trim()}`,
      )
      .join('\n\n') + '\n'
  );
}

export function buildVoiceoverPlan(text: string, options: { wpm?: number; voice?: string } = {}) {
  const cleanText = text.trim() || 'Meet Moven, your free motion design asset API.';
  const wpm = Math.min(Math.max(options.wpm ?? 150, 90), 220);
  const voice = (options.voice ?? 'af_heart').replace(/[^a-zA-Z0-9_-]/g, '');
  const words = cleanText.split(/\s+/).filter(Boolean);
  const secPerWord = 60 / wpm;

  const wordTimings = words.map((word, idx) => ({
    word,
    startSec: Math.round(idx * secPerWord * 100) / 100,
    endSec: Math.round((idx + 1) * secPerWord * 100) / 100,
  }));

  // Group into readable subtitle cues (~7 words each)
  const cues: Array<{ startSec: number; endSec: number; text: string }> = [];
  for (let i = 0; i < wordTimings.length; i += 7) {
    const chunk = wordTimings.slice(i, i + 7);
    cues.push({
      startSec: chunk[0].startSec,
      endSec: chunk[chunk.length - 1].endSec,
      text: chunk.map((c) => c.word).join(' '),
    });
  }

  return {
    voice,
    wpm,
    estimatedDurationSec: Math.round(words.length * secPerWord * 100) / 100,
    wordCount: words.length,
    note: 'Honest CPU-free timing + SSML + local open-weight neural TTS commands (Kokoro 82M Apache-2.0).',
    ssml: `<speak><prosody rate="${Math.round((wpm / 150) * 100)}%">${escapeXml(cleanText)}</prosody></speak>`,
    srt: generateCaptions(cues, 'srt'),
    vtt: generateCaptions(cues, 'vtt'),
    wordTimings,
    pipeline: {
      synthesizeKokoro: `python -c "from kokoro import KPipeline; import soundfile as sf; p=KPipeline(lang_code='a'); out=[a for _,_,a in p(${JSON.stringify(cleanText)}, voice='${voice}')]; sf.write('vo.wav', out[0], 24000)"`,
      denoiseDeepFilter: `deepFilter vo.wav -o ./clean`,
      alignWhisperX: `whisperx ./clean/vo.wav --model small --align_model WAV2VEC2_ASR_LARGE_LV60K_960H --output_format json`,
    },
  };
}

// ── Easing Snippets ─────────────────────────────────────────────────────────

export function formatEasingSnippets(name: string, bezier: [number, number, number, number]) {
  const css = `cubic-bezier(${bezier.join(', ')})`;
  return {
    css: `transition: transform 600ms ${css};`,
    tailwind: `ease-[cubic-bezier(${bezier.join(',')})]`,
    gsap: `// ${name}\nCustomEase.create("${name}", "M0,0 C${bezier[0]},${bezier[1]} ${bezier[2]},${bezier[3]} 1,1");`,
    remotion: `import { Easing } from 'remotion';\nconst curve = Easing.bezier(${bezier.join(', ')});`,
  };
}
