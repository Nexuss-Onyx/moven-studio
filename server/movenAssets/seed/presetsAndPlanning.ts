import type { ResourceItem } from '../types';
import {
  BACKGROUND_SPECS,
  DISPLACEMENT_SPECS,
  LUT_PRESETS,
  MOCKUP_SPECS,
  OVERLAY_SPECS,
  formatEasingSnippets,
} from '../generators';
import { AUDIO_PRESETS } from '../audioGen';

const EASING_LIST: Array<{
  id: string;
  name: string;
  bezier: [number, number, number, number];
  family: string;
  bestFor: string;
}> = [
  { id: 'linear', name: 'Linear', bezier: [0.0, 0.0, 1.0, 1.0], family: 'Standard', bestFor: 'Constant rotation, tickers, progress bars' },
  { id: 'ease-in-sine', name: 'easeInSine', bezier: [0.12, 0.0, 0.39, 0.0], family: 'Sine', bestFor: 'Gentle exits and subtle fades' },
  { id: 'ease-out-sine', name: 'easeOutSine', bezier: [0.61, 1.0, 0.88, 1.0], family: 'Sine', bestFor: 'Soft camera glides and settling' },
  { id: 'ease-in-out-sine', name: 'easeInOutSine', bezier: [0.37, 0.0, 0.63, 1.0], family: 'Sine', bestFor: 'Ambient loops and breathing motion' },
  { id: 'ease-in-quad', name: 'easeInQuad', bezier: [0.11, 0.0, 0.5, 0.0], family: 'Quad', bestFor: 'UI collapse and quick departures' },
  { id: 'ease-out-quad', name: 'easeOutQuad', bezier: [0.5, 1.0, 0.89, 1.0], family: 'Quad', bestFor: 'Responsive hover states and cards' },
  { id: 'ease-in-out-quad', name: 'easeInOutQuad', bezier: [0.45, 0.0, 0.55, 1.0], family: 'Quad', bestFor: 'Slide swaps and layout pans' },
  { id: 'ease-in-cubic', name: 'easeInCubic', bezier: [0.32, 0.0, 0.67, 0.0], family: 'Cubic', bestFor: 'Accelerated drop-outs' },
  { id: 'ease-out-cubic', name: 'easeOutCubic', bezier: [0.33, 1.0, 0.68, 1.0], family: 'Cubic', bestFor: 'Product entrances and reveal masks' },
  { id: 'ease-in-out-cubic', name: 'easeInOutCubic', bezier: [0.65, 0.0, 0.35, 1.0], family: 'Cubic', bestFor: 'Balanced camera whip-pans' },
  { id: 'ease-in-quart', name: 'easeInQuart', bezier: [0.5, 0.0, 0.75, 0.0], family: 'Quart', bestFor: 'Snappy exits into transitions' },
  { id: 'ease-out-quart', name: 'easeOutQuart', bezier: [0.25, 1.0, 0.5, 1.0], family: 'Quart', bestFor: 'Crisp SaaS UI card arrivals' },
  { id: 'ease-in-out-quart', name: 'easeInOutQuart', bezier: [0.76, 0.0, 0.24, 1.0], family: 'Quart', bestFor: 'Bold typographic line reveals' },
  { id: 'ease-in-quint', name: 'easeInQuint', bezier: [0.64, 0.0, 0.78, 0.0], family: 'Quint', bestFor: 'High-energy swoosh exits' },
  { id: 'ease-out-quint', name: 'easeOutQuint', bezier: [0.22, 1.0, 0.36, 1.0], family: 'Quint', bestFor: 'Editorial headline settle curves' },
  { id: 'ease-in-out-quint', name: 'easeInOutQuint', bezier: [0.83, 0.0, 0.17, 1.0], family: 'Quint', bestFor: 'Dramatic hero mask wipes' },
  { id: 'ease-in-expo', name: 'easeInExpo', bezier: [0.7, 0.0, 0.84, 0.0], family: 'Expo', bestFor: 'Cut-to-beat smash exits' },
  { id: 'ease-out-expo', name: 'easeOutExpo', bezier: [0.16, 1.0, 0.3, 1.0], family: 'Expo', bestFor: 'Signature modern pro product motion' },
  { id: 'ease-in-out-expo', name: 'easeInOutExpo', bezier: [0.87, 0.0, 0.13, 1.0], family: 'Expo', bestFor: 'Cinematic split-screen pushes' },
  { id: 'ease-in-circ', name: 'easeInCirc', bezier: [0.55, 0.0, 1.0, 0.45], family: 'Circ', bestFor: 'Rapid zoom-outs' },
  { id: 'ease-out-circ', name: 'easeOutCirc', bezier: [0.0, 0.55, 0.45, 1.0], family: 'Circ', bestFor: 'Circular mask reveals' },
  { id: 'ease-in-out-circ', name: 'easeInOutCirc', bezier: [0.85, 0.0, 0.15, 1.0], family: 'Circ', bestFor: 'High-tension match cuts' },
  { id: 'ease-in-back', name: 'easeInBack', bezier: [0.36, 0.0, 0.66, -0.56], family: 'Back', bestFor: 'Anticipation wind-up before exit' },
  { id: 'ease-out-back', name: 'easeOutBack', bezier: [0.34, 1.56, 0.64, 1.0], family: 'Back', bestFor: 'Playful badge/button overshoot pop' },
  { id: 'ease-in-out-back', name: 'easeInOutBack', bezier: [0.68, -0.6, 0.32, 1.6], family: 'Back', bestFor: 'Elastic card flips and swaps' },
  { id: 'apple-emphasized', name: 'Emphasized Product Decel', bezier: [0.2, 0.0, 0.0, 1.0], family: 'Product', bestFor: 'Keynote hardware reveals and sheet slides' },
  { id: 'material-standard', name: 'Material 3 Standard', bezier: [0.2, 0.0, 0.0, 1.0], family: 'Product', bestFor: 'Consistent UI motion choreography' },
  { id: 'snappy-spring-approx', name: 'Snappy Spring (Cubic)', bezier: [0.22, 1.18, 0.36, 1.0], family: 'Product', bestFor: 'Tactile button/modal arrivals without bounce loops' },
  { id: 'gentle-drift', name: 'Gentle Studio Drift', bezier: [0.25, 0.46, 0.45, 0.94], family: 'Product', bestFor: 'Subtle parallax and slow Ken Burns zooms' },
  { id: 'swift-cut', name: 'Swift Whip Cut', bezier: [0.77, 0.0, 0.175, 1.0], family: 'Product', bestFor: 'Clean kinetic text replacements' },
];

const XFADE_TRANSITIONS = [
  'fade', 'wipeleft', 'wiperight', 'wipeup', 'wipedown',
  'slideleft', 'slideright', 'slideup', 'slidedown',
  'circlecrop', 'rectcrop', 'distance', 'fadeblack', 'fadewhite',
  'radial', 'smoothleft', 'smoothright', 'smoothup', 'smoothdown',
  'circleopen', 'circleclose', 'vertopen', 'vertclose',
  'horzopen', 'horzclose', 'dissolve', 'pixelize',
  'diagtl', 'diagtr', 'diagbl', 'diagbr',
  'hlslice', 'hrslice', 'vuslice', 'vdslice',
  'hblur', 'fadegrays', 'wipetl', 'wipetr', 'wipebl', 'wipebr',
  'squeezeh', 'squeezev', 'zoomin', 'fadefast', 'fadeslow',
  'hlwind', 'hrwind', 'vuwind', 'vdwind', 'coverleft', 'coverright',
  'coverup', 'coverdown', 'revealleft', 'revealright', 'revealup', 'revealdown',
];

const SHADER_PRESETS: Array<{ id: string; name: string; desc: string; tags: string[]; code: string }> = [
  {
    id: 'shader-chromatic-aberration',
    name: 'Chromatic Aberration Pulse',
    desc: 'Radial RGB channel separation shader for impact beats and sleek tech reveals.',
    tags: ['glitch', 'chromatic', 'rgb', 'glsl', 'impact'],
    code: `uniform sampler2D uTexture;\nuniform float uStrength;\nvarying vec2 vUv;\nvoid main() {\n  vec2 dir = vUv - 0.5;\n  float r = texture2D(uTexture, vUv + dir * uStrength).r;\n  float g = texture2D(uTexture, vUv).g;\n  float b = texture2D(uTexture, vUv - dir * uStrength).b;\n  gl_FragColor = vec4(r, g, b, 1.0);\n}`,
  },
  {
    id: 'shader-film-grain',
    name: 'Procedural Analog Film Grain',
    desc: 'Zero-texture animated luminance noise pass replicating 16mm/35mm celluloid stock.',
    tags: ['grain', 'noise', 'film', 'glsl', 'overlay'],
    code: `uniform sampler2D uTexture;\nuniform float uTime;\nuniform float uAmount;\nvarying vec2 vUv;\nfloat rand(vec2 co) { return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453); }\nvoid main() {\n  vec4 col = texture2D(uTexture, vUv);\n  float n = (rand(vUv * 800.0 + fract(uTime)) - 0.5) * uAmount;\n  gl_FragColor = vec4(col.rgb + n, col.a);\n}`,
  },
  {
    id: 'shader-directional-wipe',
    name: 'Eased Directional Wipe',
    desc: 'Soft-feathered angle wipe transition compatible with gl-transitions hosts.',
    tags: ['transition', 'wipe', 'glsl', 'gl-transitions'],
    code: `vec4 transition(vec2 uv) {\n  float p = smoothstep(0.0, 1.0, progress);\n  float edge = uv.x + uv.y * 0.2;\n  float mask = smoothstep(p * 1.2 - 0.08, p * 1.2, edge);\n  return mix(getToColor(uv), getFromColor(uv), mask);\n}`,
  },
  {
    id: 'shader-displacement-wave',
    name: 'Wave Displacement Glitch',
    desc: 'Horizontal sine-wave UV tear ideal for logo glitches and kinetic transitions.',
    tags: ['displacement', 'glitch', 'wave', 'glsl'],
    code: `uniform sampler2D uTexture;\nuniform float uTime;\nuniform float uAmp;\nvarying vec2 vUv;\nvoid main() {\n  float shift = sin(vUv.y * 42.0 + uTime * 8.0) * uAmp;\n  gl_FragColor = texture2D(uTexture, vec2(vUv.x + shift, vUv.y));\n}`,
  },
  {
    id: 'shader-vignette-halftone',
    name: 'Optical Vignette Falloff',
    desc: 'Physically inspired corner darkening pass drawing viewer attention to centered product UI.',
    tags: ['vignette', 'optical', 'glow', 'glsl'],
    code: `uniform sampler2D uTexture;\nuniform float uRadius;\nuniform float uSoftness;\nvarying vec2 vUv;\nvoid main() {\n  vec4 col = texture2D(uTexture, vUv);\n  float d = distance(vUv, vec2(0.5));\n  float vig = smoothstep(uRadius, uRadius - uSoftness, d);\n  gl_FragColor = vec4(col.rgb * mix(0.65, 1.0, vig), col.a);\n}`,
  },
];

const PATTERN_SLUGS = [
  { slug: 'dot-grid', name: 'Dot Grid Pattern', desc: 'Clean repeating SVG dot matrix background for product demos and technical slides.' },
  { slug: 'blueprint-grid', name: 'Blueprint Grid Pattern', desc: 'Fine 40px architectural grid overlay for CAD, SaaS, and motion spec backdrops.' },
  { slug: 'diagonal-stripes', name: 'Diagonal Stripes Pattern', desc: 'Subtle crisp 45-degree repeating hatch lines.' },
  { slug: 'cross-hatch', name: 'Cross Hatch Pattern', desc: 'Tight drafting cross-hatch SVG overlay.' },
  { slug: 'isometric-mesh', name: 'Isometric Mesh Pattern', desc: 'Balanced isometric diamond grid for 3D and spatial explainer backgrounds.' },
  { slug: 'scanlines', name: 'CRT Scanlines Pattern', desc: 'Subtle horizontal raster scanline overlay for retro-tech transitions.' },
];

const NOISE_VARIANTS = [
  { id: 'noise-fine-35mm', name: '35mm Fine Film Grain (SVG)', freq: 0.9, octaves: 3, opacity: 0.16, desc: 'Subtle monochromatic fractal noise SVG tile mimicking clean 35mm cinema stock.' },
  { id: 'noise-coarse-16mm', name: '16mm Organic Grain (SVG)', freq: 0.55, octaves: 4, opacity: 0.28, desc: 'Heavier vintage film grain overlay tile ready to blend with soft-light or overlay.' },
  { id: 'noise-paper-fiber', name: 'Editorial Paper Texture (SVG)', freq: 0.28, octaves: 5, opacity: 0.22, desc: 'Low-frequency mottled paper grain tile for stationery, editorial, and print looks.' },
  { id: 'noise-micro-matte', name: 'Matte UI Anti-Banding Noise (SVG)', freq: 1.4, octaves: 2, opacity: 0.08, desc: 'Ultra-fine dither tile that eliminates 8-bit gradient banding on dark motion backdrops.' },
];

const TSPARTICLES_PRESETS = [
  {
    id: 'preset-particles-dust',
    name: 'Floating Studio Dust Motes',
    desc: 'Minimal drifting ambient dust particles tuned for luxury hardware showcases.',
    code: JSON.stringify(
      {
        fpsLimit: 60,
        particles: {
          number: { value: 45 },
          color: { value: '#e2e8f0' },
          opacity: { value: { min: 0.08, max: 0.35 } },
          size: { value: { min: 1, max: 2.5 } },
          move: { enable: true, speed: 0.35, direction: 'top', random: true, outModes: 'out' },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'preset-particles-network',
    name: 'SaaS Node Network Field',
    desc: 'Clean geometric linked-node backdrop replacing stock plexus templates.',
    code: JSON.stringify(
      {
        fpsLimit: 60,
        particles: {
          number: { value: 55 },
          color: { value: '#94a3b8' },
          links: { enable: true, distance: 130, color: '#cbd5e1', opacity: 0.25, width: 1 },
          size: { value: 2 },
          move: { enable: true, speed: 0.6 },
        },
      },
      null,
      2,
    ),
  },
  {
    id: 'preset-particles-launch-confetti',
    name: 'Launch Moment Minimal Confetti',
    desc: 'Controlled short burst confetti config for product milestones and feature announcements.',
    code: JSON.stringify(
      {
        particles: {
          number: { value: 0 },
          shape: { type: ['square', 'circle'] },
          color: { value: ['#0f172a', '#2563eb', '#16a34a', '#d97706'] },
          size: { value: { min: 3, max: 6 } },
          move: { enable: true, speed: 12, gravity: { enable: true, acceleration: 18 }, outModes: 'destroy' },
        },
      },
      null,
      2,
    ),
  },
];

const FOUNTAIN_TEMPLATES: Array<{ id: string; name: string; desc: string; duration: string; content: string }> = [
  {
    id: 'script-product-launch-30s',
    name: 'Product Launch Spot (30s Fountain)',
    duration: '30s',
    desc: 'Tight 3-act commercial script with synchronized VO, SFX, and visual motion cues.',
    content: `Title: Product Launch Spot — 30 Seconds
Format: 16:9 / 60fps
Audio: 118 BPM minimal electronic pulse

FADE IN:

INT. CLEAN STUDIO VOID - CONTINUOUS

[00:00 - 00:04] HOOK
Soft dust motes drift across matte charcoal backdrop.
SFX: Sub-bass swell + crisp glass tick.

NARRATOR (V.O.)
Most workflows waste half your day switching tabs.

[00:04 - 00:14] SOLUTION REVEAL
Camera glides out from UI cursor click (easeOutExpo, 650ms). Full product dashboard snaps into place with crisp tabular rows.
SFX: Clean UI pop + airy whoosh.

NARRATOR (V.O.)
Meet one calm workspace built to keep every signal in view.

[00:14 - 00:24] PROOF MONTAGE
Three rapid 3-second beats synced to bar transitions (xfade: smoothleft, 0.28s).
SUPER: 3.4x faster review cycles.

[00:24 - 00:30] END CARD
Wordmark locks center. Single CTA button eases up 16px.
SFX: Soft resonant chime. Hold 1.5s.

FADE OUT.`,
  },
  {
    id: 'script-feature-reveal-15s',
    name: 'Feature Reveal Short (15s Fountain)',
    duration: '15s',
    desc: 'Punchy vertical or horizontal micro-spot crafted for social feeds and release notes.',
    content: `Title: Feature Reveal — 15 Seconds
Format: 9:16 or 1:1 / 60fps

[00:00 - 00:03] PROBLEM
SUPER: "Still exporting assets one by one?"
Tight macro crop on cluttered file list. SFX: Dry click.

[00:03 - 00:10] DEMO
Instant batch action triggers. Progress sweeps cleanly left-to-right.
NARRATOR (V.O.)
Batch fetch, verify, and ship directly from one endpoint.

[00:10 - 00:15] LOCKUP
Clean logo + URL on neutral ground. Hold 2 seconds.
SFX: Warm hit + short tail.`,
  },
  {
    id: 'script-saas-demo-60s',
    name: 'SaaS Product Walkthrough (60s Fountain)',
    duration: '60s',
    desc: 'Structured 60-second B2B demo script pairing problem framing, UI choreography, and outcome proof.',
    content: `Title: SaaS Walkthrough — 60 Seconds
Format: 16:9 / 30fps or 60fps

[00:00 - 00:08] CONTEXT
Open on calm editorial title card over subtle grid texture.
NARRATOR (V.O.)
When engineering teams scale, fragmented tooling slows every release.

[00:08 - 00:25] WORKFLOW ONE — SEARCH & DISCOVERY
Live browser screen capture framed in minimalist bezel.
Query typed at natural cadence; results update under 20ms.

[00:25 - 00:42] WORKFLOW TWO — AUTOMATION
Split-screen showing REST JSON response left and rendered output right.

[00:42 - 00:54] OUTCOME & RELIABILITY
Three crisp typographic metric slides with tabular numerals.

[00:54 - 01:00] CALL TO ACTION
Final brand lockup and clean domain URL.`,
  },
];

const DESIGN_MD_TEMPLATES: Array<{ id: string; name: string; desc: string; content: string }> = [
  {
    id: 'design-md-swiss-editorial',
    name: 'DESIGN.md — Swiss Editorial',
    desc: 'High-contrast light editorial motion brand spec readable by AI video and UI agents.',
    content: `# DESIGN.md — Swiss Editorial

## Palette
- canvas: "#FFFFFF"
- surface: "#F4F5F7"
- border: "#E2E6EC"
- ink: "#0F172A"
- ink_muted: "#475569"
- accent: "#1D4ED8"

## Typography
- display: "Plus Jakarta Sans", weight 700, tracking -0.025em
- body: "Public Sans", weight 400, line-height 1.55
- mono: "JetBrains Mono", tabular-nums

## Motion System
- primary_ease: cubic-bezier(0.16, 1, 0.3, 1)
- exit_ease: cubic-bezier(0.7, 0, 0.84, 0)
- reveal_duration_ms: 520
- transition_duration_ms: 280
- stagger_step_ms: 45

## Framing & Safe Zones
- aspect_ratios: ["16:9", "9:16", "1:1"]
- title_safe_margin_pct: 8
- stroke_weight_px: 1`,
  },
  {
    id: 'design-md-studio-slate',
    name: 'DESIGN.md — Studio Slate Dark',
    desc: 'Precision dark slate motion system with restrained cobalt accent and optical weight compensation.',
    content: `# DESIGN.md — Studio Slate Dark

## Palette
- canvas: "#0B0F17"
- surface: "#121826"
- border: "#232C3F"
- ink: "#F1F5F9"
- ink_muted: "#94A3B8"
- accent: "#3B82F6"

## Typography
- display: "Plus Jakarta Sans", weight 600, tracking 0.01em
- body: "DM Sans", weight 400, line-height 1.6
- mono: "JetBrains Mono", tabular-nums

## Motion System
- primary_ease: cubic-bezier(0.22, 1, 0.36, 1)
- camera_drift_ease: cubic-bezier(0.25, 0.46, 0.45, 0.94)
- cut_style: crisp match-cut synced to 120 BPM bars
- film_grain_opacity: 0.06`,
  },
  {
    id: 'design-md-precision-industrial',
    name: 'DESIGN.md — Precision Industrial',
    desc: 'Crisp hardware launch brand tokens featuring high contrast, tight mono specs, and damped settling.',
    content: `# DESIGN.md — Precision Industrial

## Palette
- canvas: "#F8F9FA"
- surface: "#ECEFF2"
- border: "#CFD6DE"
- ink: "#111317"
- ink_muted: "#525B66"
- accent: "#D97706"

## Typography
- display: "Barlow Condensed", weight 600
- body: "Manrope", weight 400
- mono: "IBM Plex Mono", tabular-nums

## Motion System
- primary_ease: cubic-bezier(0.2, 0, 0, 1)
- micro_feedback_ms: 140
- transition_pref: "xfade:smoothleft"`,
  },
];

const STORYBOARD_SCHEMA: ResourceItem = {
  id: 'template-storyboard-schema',
  name: 'Storyboard & Animatic JSON Schema',
  category: 'planning',
  subcategory: 'Storyboard & animatic',
  kind: 'template',
  source: 'Moven Spec',
  license: 'CC0-1.0',
  accessTier: 'free-no-key',
  isFree: true,
  requiresKey: false,
  isLiveFetchable: true,
  description: 'Structured shot-list JSON schema mapping timestamps, camera moves, easing curves, audio cues, and transitions.',
  tags: ['storyboard', 'animatic', 'shot-list', 'json', 'schema', 'agent'],
  formats: ['json'],
  url: 'https://wonderunit.com/storyboarder/',
  sampleCode: JSON.stringify(
    {
      project: 'Product Launch 30s',
      fps: 60,
      aspectRatio: '16:9',
      shots: [
        {
          id: 'S01',
          startSec: 0,
          durationSec: 4,
          visual: 'Macro product silhouette with subtle dust motes',
          camera: 'slow push-in (1.0 -> 1.06)',
          ease: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
          transitionOut: 'smoothleft',
          sfx: 'sub-bass-swell',
          vo: 'Most workflows waste half your day switching tabs.',
        },
      ],
    },
    null,
    2,
  ),
};

export function buildPresetsAndPlanningItems(): ResourceItem[] {
  const items: ResourceItem[] = [];

  // 3D LUTs (generated on demand via /api/v1/generators/lut/:id.cube)
  for (const lut of LUT_PRESETS) {
    items.push({
      id: `lut-${lut.id}`,
      name: `${lut.name} (.cube LUT)`,
      category: 'typography-color',
      subcategory: 'LUTs',
      kind: 'lut',
      source: 'Moven LUT Engine',
      license: 'CC0-1.0',
      accessTier: 'free-no-key',
      isFree: true,
      requiresKey: false,
      isLiveFetchable: true,
      description: lut.description,
      tags: ['lut', 'cube', 'color-grading', lut.category.toLowerCase(), 'ffmpeg', 'resolve', 'cc0'],
      formats: ['cube'],
      url: `/api/v1/generators/lut/${lut.id}.cube`,
      fetchUrl: `/api/v1/generators/lut/${lut.id}.cube`,
      apiEndpoint: `/api/v1/generators/lut/${lut.id}.cube`,
      sampleCode: `ffmpeg -i input.mp4 -vf "lut3d=file=${lut.id}.cube" -c:a copy graded.mp4`,
      metadata: {
        lutSize: `${lut.size}x${lut.size}x${lut.size}`,
        lookCategory: lut.category,
      },
    });
  }

  // Procedural SVG Noise / Grain overlays
  for (const n of NOISE_VARIANTS) {
    const query = `freq=${n.freq}&octaves=${n.octaves}&opacity=${n.opacity}`;
    items.push({
      id: n.id,
      name: n.name,
      category: 'textures-overlays',
      subcategory: 'Grain, noise & paper',
      kind: 'overlay',
      source: 'Moven Procedural',
      license: 'CC0-1.0',
      accessTier: 'free-no-key',
      isFree: true,
      requiresKey: false,
      isLiveFetchable: true,
      description: n.desc,
      tags: ['grain', 'noise', 'svg', 'overlay', 'procedural', 'cc0'],
      formats: ['svg'],
      url: `/api/v1/generators/noise.svg?${query}`,
      fetchUrl: `/api/v1/generators/noise.svg?${query}`,
      previewUrl: `/api/v1/generators/noise.svg?${query}`,
      apiEndpoint: `/api/v1/generators/noise.svg?${query}`,
      metadata: { frequency: n.freq, octaves: n.octaves, opacity: n.opacity },
    });
  }

  // Procedural SVG Background Patterns
  for (const p of PATTERN_SLUGS) {
    items.push({
      id: `pattern-${p.slug}`,
      name: p.name,
      category: 'visuals',
      subcategory: 'Backgrounds',
      kind: 'overlay',
      source: 'Moven Procedural',
      license: 'CC0-1.0',
      accessTier: 'free-no-key',
      isFree: true,
      requiresKey: false,
      isLiveFetchable: true,
      description: p.desc,
      tags: ['background', 'pattern', 'svg', 'seamless', 'cc0'],
      formats: ['svg', 'css'],
      url: `/api/v1/generators/pattern/${p.slug}.svg`,
      fetchUrl: `/api/v1/generators/pattern/${p.slug}.svg`,
      previewUrl: `/api/v1/generators/pattern/${p.slug}.svg`,
      apiEndpoint: `/api/v1/generators/pattern/${p.slug}.svg`,
    });
  }

  // GLSL Shader snippets
  for (const s of SHADER_PRESETS) {
    items.push({
      id: s.id,
      name: s.name,
      category: 'textures-overlays',
      subcategory: 'Glitch & displacement',
      kind: 'shader',
      source: 'Moven GLSL',
      license: 'MIT',
      accessTier: 'free-no-key',
      isFree: true,
      requiresKey: false,
      isLiveFetchable: true,
      description: s.desc,
      tags: s.tags,
      formats: ['glsl'],
      url: 'https://lygia.xyz',
      sampleCode: s.code,
    });
  }

  // Easings
  for (const e of EASING_LIST) {
    const snippets = formatEasingSnippets(e.name, e.bezier);
    items.push({
      id: `easing-${e.id}`,
      name: e.name,
      category: 'presets-plugins',
      subcategory: 'Easing',
      kind: 'easing',
      source: 'easings.net',
      license: 'MIT',
      accessTier: 'free-no-key',
      isFree: true,
      requiresKey: false,
      isLiveFetchable: true,
      description: `${e.family} timing curve — ${e.bestFor}.`,
      tags: ['easing', 'bezier', e.family.toLowerCase(), 'animation', 'css', 'gsap', 'remotion'],
      formats: ['css', 'js', 'json'],
      url: 'https://easings.net',
      sampleCode: `${snippets.css}\n\n${snippets.remotion}\n\n${snippets.gsap}`,
      metadata: {
        bezier: e.bezier,
        cssValue: `cubic-bezier(${e.bezier.join(', ')})`,
        family: e.family,
      },
    });
  }

  // FFmpeg xfade transitions
  for (const tx of XFADE_TRANSITIONS) {
    items.push({
      id: `xfade-${tx}`,
      name: `xfade: ${tx}`,
      category: 'presets-plugins',
      subcategory: 'Transitions & templates',
      kind: 'transition',
      source: 'FFmpeg xfade',
      license: 'LGPL / MIT',
      accessTier: 'free-no-key',
      isFree: true,
      requiresKey: false,
      isLiveFetchable: true,
      description: `Built-in FFmpeg xfade transition "${tx}" for automated clip sequencing and programmatic video pipelines.`,
      tags: ['ffmpeg', 'xfade', 'transition', tx, 'video', 'cli'],
      formats: ['cli'],
      url: 'https://trac.ffmpeg.org/wiki/Xfade',
      sampleCode: `ffmpeg -i a.mp4 -i b.mp4 -filter_complex "xfade=transition=${tx}:duration=0.45:offset=2.5" out.mp4`,
    });
  }

  // tsParticles presets
  for (const pt of TSPARTICLES_PRESETS) {
    items.push({
      id: pt.id,
      name: pt.name,
      category: 'presets-plugins',
      subcategory: 'Particles',
      kind: 'preset',
      source: 'tsParticles',
      license: 'MIT',
      accessTier: 'free-no-key',
      isFree: true,
      requiresKey: false,
      isLiveFetchable: true,
      description: pt.desc,
      tags: ['particles', 'tsparticles', 'preset', 'json', 'overlay'],
      formats: ['json'],
      url: 'https://particles.js.org',
      sampleCode: pt.code,
    });
  }

  // Fountain Script Templates
  for (const sc of FOUNTAIN_TEMPLATES) {
    items.push({
      id: sc.id,
      name: sc.name,
      category: 'planning',
      subcategory: 'Brief & script',
      kind: 'template',
      source: 'Moven Templates',
      license: 'CC0-1.0',
      accessTier: 'free-no-key',
      isFree: true,
      requiresKey: false,
      isLiveFetchable: true,
      description: sc.desc,
      tags: ['script', 'fountain', 'template', 'voiceover', 'planning', sc.duration],
      formats: ['fountain', 'txt'],
      url: 'https://fountain.io/syntax/',
      sampleCode: sc.content,
      metadata: { duration: sc.duration },
    });
  }

  // DESIGN.md Brand Templates
  for (const dm of DESIGN_MD_TEMPLATES) {
    items.push({
      id: dm.id,
      name: dm.name,
      category: 'planning',
      subcategory: 'Brand guidelines',
      kind: 'template',
      source: 'Moven Templates',
      license: 'CC0-1.0',
      accessTier: 'free-no-key',
      isFree: true,
      requiresKey: false,
      isLiveFetchable: true,
      description: dm.desc,
      tags: ['design-md', 'brand', 'tokens', 'guidelines', 'agent', 'planning'],
      formats: ['md'],
      url: 'https://github.com',
      sampleCode: dm.content,
    });
  }

  // ── Procedural WAV SFX, Foley & Ambience (18 playable zero-key CC0 assets) ──
  for (const a of AUDIO_PRESETS) {
    items.push({
      id: `wav-${a.id}`,
      name: `${a.name} (WAV)`,
      category: 'sound',
      subcategory: a.subcategory,
      kind: 'audio',
      source: 'Moven Audio Engine',
      license: 'CC0-1.0',
      accessTier: 'free-no-key',
      isFree: true,
      requiresKey: false,
      isLiveFetchable: true,
      description: `${a.description} Default ${a.defaultDurationSec}s 44.1kHz 16-bit PCM WAV synthesized on demand.`,
      tags: a.tags,
      formats: ['wav'],
      url: `/api/v1/generators/sfx/${a.id}.wav`,
      fetchUrl: `/api/v1/generators/sfx/${a.id}.wav`,
      apiEndpoint: `/api/v1/generators/sfx/${a.id}.wav?duration=${a.defaultDurationSec}`,
      sampleCode: `curl -sL "https://moven-assets.wasmer.app/api/v1/generators/sfx/${a.id}.wav?duration=${a.defaultDurationSec}" -o ${a.id}.wav`,
      metadata: {
        audioGroup: a.kindGroup,
        defaultDurationSec: a.defaultDurationSec,
        maxDurationSec: a.maxDurationSec,
      },
    });
  }

  // ── Voiceover Timing, SSML, SRT/VTT & Kokoro Pipeline Endpoint ─────────────
  items.push({
    id: 'gen-voiceover-plan',
    name: 'Voiceover Timing, SSML & SRT/VTT Recipe',
    category: 'sound',
    subcategory: 'Voiceover',
    kind: 'api',
    source: 'Moven Audio Engine',
    license: 'CC0-1.0',
    accessTier: 'free-no-key',
    isFree: true,
    requiresKey: false,
    isLiveFetchable: true,
    description: 'Zero-key narration helper returning word-level timestamps, SSML, valid SRT/VTT subtitles, and copy-ready Kokoro 82M CPU + DeepFilterNet + WhisperX commands.',
    tags: ['voiceover', 'tts', 'srt', 'vtt', 'ssml', 'captions', 'kokoro', 'agent'],
    formats: ['json', 'srt', 'vtt', 'xml'],
    url: '/api/v1/generators/voiceover-plan?text=Meet+Moven',
    fetchUrl: '/api/v1/generators/voiceover-plan?text=Meet+Moven',
    apiEndpoint: '/api/v1/generators/voiceover-plan?text=Meet+Moven&wpm=150',
  });

  // ── Algorithmic WCAG Color Palette Endpoint ────────────────────────────────
  items.push({
    id: 'gen-wcag-palette',
    name: 'WCAG Contrast Color Palette Generator',
    category: 'typography-color',
    subcategory: 'Palettes & gradients',
    kind: 'palette',
    source: 'Moven Color Engine',
    license: 'CC0-1.0',
    accessTier: 'free-no-key',
    isFree: true,
    requiresKey: false,
    isLiveFetchable: true,
    description: 'Generates primary/secondary/accent/neutral 50–950 scales, exact WCAG contrast ratios, CSS variables, gradients, and DESIGN.md blocks from any hex.',
    tags: ['palette', 'wcag', 'contrast', 'color', 'tokens', 'design-md', 'css'],
    formats: ['json', 'css', 'md'],
    url: '/api/v1/generators/palette?hex=1d4ed8&mode=complementary',
    fetchUrl: '/api/v1/generators/palette?hex=1d4ed8&mode=complementary',
    apiEndpoint: '/api/v1/generators/palette?hex=1d4ed8&mode=complementary',
  });

  // ── 8 Procedural SVG Device Mockups ────────────────────────────────────────
  for (const m of MOCKUP_SPECS) {
    items.push({
      id: `mockup-${m.slug}`,
      name: m.name,
      category: 'visuals',
      subcategory: 'App screens & mockups',
      kind: 'mockup',
      source: 'Moven Procedural',
      license: 'CC0-1.0',
      accessTier: 'free-no-key',
      isFree: true,
      requiresKey: false,
      isLiveFetchable: true,
      description: `${m.description} (${m.width}×${m.height}px vector shell, supports ?title=&url=&accent=).`,
      tags: ['mockup', 'device', 'frame', 'svg', 'app-screen', m.slug, 'cc0'],
      formats: ['svg'],
      url: `/api/v1/generators/mockup/${m.slug}.svg`,
      fetchUrl: `/api/v1/generators/mockup/${m.slug}.svg`,
      previewUrl: `/api/v1/generators/mockup/${m.slug}.svg`,
      apiEndpoint: `/api/v1/generators/mockup/${m.slug}.svg?title=Moven`,
      metadata: { width: m.width, height: m.height },
    });
  }

  // ── 8 Layered SVG Backgrounds ──────────────────────────────────────────────
  for (const bg of BACKGROUND_SPECS) {
    items.push({
      id: `bg-${bg.slug}`,
      name: bg.name,
      category: 'visuals',
      subcategory: 'Backgrounds',
      kind: 'overlay',
      source: 'Moven Procedural',
      license: 'CC0-1.0',
      accessTier: 'free-no-key',
      isFree: true,
      requiresKey: false,
      isLiveFetchable: true,
      description: `${bg.description} Customizable via ?c1=&c2=&bg=&w=&h=.`,
      tags: ['background', 'hero', 'svg', 'layered', 'motion', bg.slug, 'cc0'],
      formats: ['svg'],
      url: `/api/v1/generators/background/${bg.slug}.svg`,
      fetchUrl: `/api/v1/generators/background/${bg.slug}.svg`,
      previewUrl: `/api/v1/generators/background/${bg.slug}.svg`,
      apiEndpoint: `/api/v1/generators/background/${bg.slug}.svg`,
    });
  }

  // ── 12 Procedural SVG VFX Overlays (Light Leaks, Flares, Bokeh, Dust, Smoke)
  for (const ov of OVERLAY_SPECS) {
    items.push({
      id: `overlay-${ov.slug}`,
      name: ov.name,
      category: 'textures-overlays',
      subcategory: ov.subcategory,
      kind: 'overlay',
      source: 'Moven Procedural',
      license: 'CC0-1.0',
      accessTier: 'free-no-key',
      isFree: true,
      requiresKey: false,
      isLiveFetchable: true,
      description: `${ov.description} Ready for screen/add compositing (supports ?opacity=&seed=&color=).`,
      tags: ['overlay', 'vfx', 'svg', 'transparent', ov.slug, 'cc0'],
      formats: ['svg'],
      url: `/api/v1/generators/overlay/${ov.slug}.svg`,
      fetchUrl: `/api/v1/generators/overlay/${ov.slug}.svg`,
      previewUrl: `/api/v1/generators/overlay/${ov.slug}.svg`,
      apiEndpoint: `/api/v1/generators/overlay/${ov.slug}.svg`,
    });
  }

  // ── 8 Procedural SVG Displacement & Glitch Maps ──────────────────────────────
  for (const dm of DISPLACEMENT_SPECS) {
    items.push({
      id: `disp-${dm.slug}`,
      name: dm.name,
      category: 'textures-overlays',
      subcategory: 'Glitch & displacement',
      kind: 'overlay',
      source: 'Moven Procedural',
      license: 'CC0-1.0',
      accessTier: 'free-no-key',
      isFree: true,
      requiresKey: false,
      isLiveFetchable: true,
      description: `${dm.description} Compatible with SVG feDisplacementMap, Three.js, and FFmpeg displace.`,
      tags: ['displacement', 'glitch', 'map', 'svg', 'distortion', dm.slug, 'cc0'],
      formats: ['svg'],
      url: `/api/v1/generators/displacement/${dm.slug}.svg`,
      fetchUrl: `/api/v1/generators/displacement/${dm.slug}.svg`,
      previewUrl: `/api/v1/generators/displacement/${dm.slug}.svg`,
      apiEndpoint: `/api/v1/generators/displacement/${dm.slug}.svg`,
    });
  }

  items.push(STORYBOARD_SCHEMA);

  return items;
}
