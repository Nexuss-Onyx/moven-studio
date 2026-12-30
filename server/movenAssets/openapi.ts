import { CATEGORIES } from './types';
import {
  BACKGROUND_SPECS,
  DISPLACEMENT_SPECS,
  LUT_PRESETS,
  MOCKUP_SPECS,
  OVERLAY_SPECS,
} from './generators';
import { AUDIO_PRESETS } from './audioGen';

export function buildOpenApiSpec(baseUrl: string) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'Moven Motion Design Resource API',
      version: '2.0.0',
      description:
        'Hardened autonomous AI agent API serving live zero-key assets, procedural WAV SFX/foley/ambience, 24 .cube LUTs, SVG mockups, layered backgrounds, VFX overlays, displacement maps, WCAG palettes, captions, 3D file resolvers, and a one-shot shot-kit bundle endpoint.',
    },
    servers: [{ url: baseUrl, description: 'Current host' }],
    paths: {
      '/api/v1/health': {
        get: { summary: 'Health check and archive statistics', responses: { '200': { description: 'OK' } } },
      },
      '/api/v1/categories': {
        get: { summary: 'List all 7 categories with subcategories and resource counts', responses: { '200': { description: 'OK' } } },
      },
      '/api/v1/bundle': {
        get: {
          summary: 'One-shot autonomous AI agent shot kit covering all 18 subcategories',
          parameters: [
            { name: 'prompt', in: 'query', schema: { type: 'string', default: 'modern SaaS product launch' } },
            { name: 'mood', in: 'query', schema: { type: 'string', enum: ['cinematic', 'clean', 'energetic', 'minimal', 'editorial', 'dark'] } },
            { name: 'aspectRatio', in: 'query', schema: { type: 'string', enum: ['16:9', '9:16', '1:1', '4:5'] } },
            { name: 'hex', in: 'query', schema: { type: 'string', default: '1d4ed8' } },
            { name: 'durationSec', in: 'query', schema: { type: 'number', default: 30 } },
            { name: 'includeLive', in: 'query', schema: { type: 'boolean', default: false } },
          ],
          responses: { '200': { description: 'Complete 18/18 asset bundle JSON' } },
        },
        post: {
          summary: 'One-shot autonomous AI agent shot kit assembler (POST JSON body)',
          responses: { '200': { description: 'Complete 18/18 asset bundle JSON' } },
        },
      },
      '/api/v1/search': {
        get: {
          summary: 'Fast inverted-index search with facets across indexed assets',
          parameters: [
            { name: 'q', in: 'query', schema: { type: 'string' } },
            { name: 'category', in: 'query', schema: { type: 'string', enum: CATEGORIES.map((c) => c.id) } },
            { name: 'subcategory', in: 'query', schema: { type: 'string' } },
            { name: 'kind', in: 'query', schema: { type: 'string' } },
            { name: 'source', in: 'query', schema: { type: 'string' } },
            { name: 'noKeyOnly', in: 'query', schema: { type: 'boolean' } },
            { name: 'liveOnly', in: 'query', schema: { type: 'boolean' } },
            { name: 'sort', in: 'query', schema: { type: 'string', enum: ['relevance', 'name', 'category', 'source'] } },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200, default: 40 } },
            { name: 'offset', in: 'query', schema: { type: 'integer', minimum: 0, default: 0 } },
          ],
          responses: { '200': { description: 'Paginated resources and facets' } },
        },
      },
      '/api/v1/resources/{id}': {
        get: {
          summary: 'Fetch full metadata and integration snippet for one resource',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'OK' }, '404': { description: 'Not found' } },
        },
      },
      '/api/v1/providers': {
        get: { summary: 'List live upstream providers and configuration status', responses: { '200': { description: 'OK' } } },
      },
      '/api/v1/live/{provider}': {
        get: {
          summary: 'Live search zero-key & key-backed upstream providers (openverse-audio, openverse-images, archive-audio, archive-video, wikimedia, iconify, dicebear, ambientcg, polyhaven, fontsource, thecolorapi, jamendo, freesound, pixabay, unsplash, pexels)',
          parameters: [
            { name: 'provider', in: 'path', required: true, schema: { type: 'string' } },
            { name: 'q', in: 'query', required: true, schema: { type: 'string' } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 12 } },
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'type', in: 'query', schema: { type: 'string' } },
            { name: 'prefix', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'Normalized live results' } },
        },
      },
      '/api/v1/3d/polyhaven/{slug}/files': {
        get: {
          summary: 'Resolve direct CDN download URLs (.hdr, .exr, .gltf, .png) for any Poly Haven slug',
          parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Resolved Poly Haven file map' } },
        },
      },
      '/api/v1/generators/sfx': {
        get: { summary: 'List all 18 procedural WAV SFX, foley, and ambience presets', responses: { '200': { description: 'OK' } } },
      },
      '/api/v1/generators/sfx/{preset}.wav': {
        get: {
          summary: 'Synthesize and stream a 44.1kHz 16-bit PCM WAV SFX, foley, or ambience clip',
          parameters: [
            { name: 'preset', in: 'path', required: true, schema: { type: 'string', enum: AUDIO_PRESETS.map((a) => a.id) } },
            { name: 'duration', in: 'query', schema: { type: 'number' } },
            { name: 'seed', in: 'query', schema: { type: 'integer', default: 42 } },
          ],
          responses: { '200': { description: 'audio/wav playable stream' } },
        },
      },
      '/api/v1/generators/luts': {
        get: { summary: 'List all 24 procedural 3D .cube LUT presets', responses: { '200': { description: 'OK' } } },
      },
      '/api/v1/generators/lut/{lutId}.cube': {
        get: {
          summary: 'Download an Adobe/Resolve/FFmpeg 17x17x17 3D .cube LUT',
          parameters: [{ name: 'lutId', in: 'path', required: true, schema: { type: 'string', enum: LUT_PRESETS.map((l) => l.id) } }],
          responses: { '200': { description: 'text/plain .cube file' } },
        },
      },
      '/api/v1/generators/mockups': {
        get: { summary: 'List all SVG device mockups', responses: { '200': { description: 'OK' } } },
      },
      '/api/v1/generators/mockup/{device}.svg': {
        get: {
          summary: 'Generate customizable vector SVG device mockup shell',
          parameters: [
            { name: 'device', in: 'path', required: true, schema: { type: 'string', enum: MOCKUP_SPECS.map((m) => m.slug) } },
            { name: 'title', in: 'query', schema: { type: 'string' } },
            { name: 'url', in: 'query', schema: { type: 'string' } },
            { name: 'accent', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'image/svg+xml device frame' } },
        },
      },
      '/api/v1/generators/backgrounds': {
        get: { summary: 'List all layered SVG motion backgrounds', responses: { '200': { description: 'OK' } } },
      },
      '/api/v1/generators/background/{slug}.svg': {
        get: {
          summary: 'Generate layered SVG hero background (waves, mesh, aurora, grids)',
          parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string', enum: BACKGROUND_SPECS.map((b) => b.slug) } }],
          responses: { '200': { description: 'image/svg+xml layered background' } },
        },
      },
      '/api/v1/generators/overlays': {
        get: { summary: 'List all VFX SVG overlays (light leaks, flares, bokeh, dust, smoke)', responses: { '200': { description: 'OK' } } },
      },
      '/api/v1/generators/overlay/{slug}.svg': {
        get: {
          summary: 'Generate transparent SVG light leak, flare, bokeh, dust, or smoke overlay',
          parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string', enum: OVERLAY_SPECS.map((o) => o.slug) } }],
          responses: { '200': { description: 'image/svg+xml VFX overlay' } },
        },
      },
      '/api/v1/generators/displacements': {
        get: { summary: 'List all SVG displacement and glitch maps', responses: { '200': { description: 'OK' } } },
      },
      '/api/v1/generators/displacement/{slug}.svg': {
        get: {
          summary: 'Generate SVG displacement map for feDisplacementMap/Three.js/FFmpeg',
          parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string', enum: DISPLACEMENT_SPECS.map((d) => d.slug) } }],
          responses: { '200': { description: 'image/svg+xml displacement map' } },
        },
      },
      '/api/v1/generators/noise.svg': {
        get: { summary: 'Generate seamless SVG film grain / paper noise overlay tile', responses: { '200': { description: 'image/svg+xml' } } },
      },
      '/api/v1/generators/pattern/{slug}.svg': {
        get: { summary: 'Generate seamless SVG geometric pattern tile', responses: { '200': { description: 'image/svg+xml' } } },
      },
      '/api/v1/generators/palette': {
        get: {
          summary: 'Generate WCAG contrast-checked 50–950 color palette, CSS variables, and DESIGN.md tokens',
          parameters: [
            { name: 'hex', in: 'query', schema: { type: 'string', default: '1d4ed8' } },
            { name: 'mode', in: 'query', schema: { type: 'string', enum: ['analogic', 'complementary', 'triadic', 'monochrome', 'split'] } },
          ],
          responses: { '200': { description: 'Palette JSON with WCAG ratios' } },
        },
      },
      '/api/v1/generators/captions': {
        post: {
          summary: 'Convert timestamped caption lines[] into valid SRT or WebVTT file',
          responses: { '200': { description: 'text/vtt or application/x-subrip' } },
        },
      },
      '/api/v1/generators/voiceover-plan': {
        get: {
          summary: 'Return SSML, timed SRT/VTT, word timings, and Kokoro/DeepFilterNet/WhisperX commands',
          parameters: [
            { name: 'text', in: 'query', schema: { type: 'string' } },
            { name: 'wpm', in: 'query', schema: { type: 'number', default: 150 } },
            { name: 'voice', in: 'query', schema: { type: 'string', default: 'af_heart' } },
          ],
          responses: { '200': { description: 'Voiceover timing & pipeline JSON' } },
        },
      },
      '/api/v1/fetch': {
        get: {
          summary: 'Allowlist-restricted HTTPS proxy for verified FOSS hosts',
          parameters: [{ name: 'url', in: 'query', required: true, schema: { type: 'string', format: 'uri' } }],
          responses: { '200': { description: 'Proxied stream' }, '400': { description: 'Blocked URL' } },
        },
      },
      '/api/v1/verify': {
        post: { summary: 'Run end-to-end live probes across all 18 subcategories and procedural engines', responses: { '200': { description: 'OK' } } },
      },
      '/api/v1/sync': {
        post: { summary: 'Re-hydrate index from all 10 live zero-key upstream sources', responses: { '200': { description: 'OK' } } },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl: string, totalCount: number): string {
  return `# Moven v2 — Autonomous Motion Design Asset API

> Searchable, fetchable archive of ${totalCount.toLocaleString()} free and open-source motion design resources across all 18 core subcategories (plus presets & planning), built for autonomous AI agents.

## One-Shot Shot Kit (Start Here)
- GET  ${baseUrl}/api/v1/bundle?prompt=product+launch&mood=cinematic&hex=1d4ed8
- POST ${baseUrl}/api/v1/bundle  {"prompt":"...","mood":"clean","aspectRatio":"16:9","includeLive":true}

## Live Zero-Key Upstream Search (11 zero-key APIs)
- Openverse Audio (music/SFX/ambience): GET ${baseUrl}/api/v1/live/openverse-audio?q=whoosh
- Internet Archive Audio (public domain): GET ${baseUrl}/api/v1/live/archive-audio?q=ambience
- Internet Archive Video (stock backup):  GET ${baseUrl}/api/v1/live/archive-video?q=motion
- Wikimedia Commons (photos/PNG cutouts): GET ${baseUrl}/api/v1/live/wikimedia?q=cutout+png
- Openverse Images:                       GET ${baseUrl}/api/v1/live/openverse-images?q=minimal
- Iconify (200k+ vector SVGs):            GET ${baseUrl}/api/v1/live/iconify?q=arrow
- DiceBear (abstract vector SVGs):        GET ${baseUrl}/api/v1/live/dicebear?q=moven
- ambientCG (2k+ CC0 PBR textures):       GET ${baseUrl}/api/v1/live/ambientcg?q=paper
- Poly Haven (HDRIs / models / textures): GET ${baseUrl}/api/v1/live/polyhaven?q=studio&type=hdris
- Poly Haven direct file resolver:        GET ${baseUrl}/api/v1/3d/polyhaven/{slug}/files
- Fontsource (3,300+ static/variable):    GET ${baseUrl}/api/v1/live/fontsource?q=roboto
- TheColorAPI (live color harmonies):     GET ${baseUrl}/api/v1/live/thecolorapi?q=1d4ed8

## Procedural Asset Generators (CC0, Instant, Zero Rate-Limit)
- 18 WAV SFX / Foley / Ambience:  GET ${baseUrl}/api/v1/generators/sfx/{whoosh|impact|riser|pop|click|glitch|typing|bass-drop|chime|footstep-tap|paper-rustle|cloth-swish|door-knock|room-tone|rain-ambience|wind-ambience|city-hum|vinyl-crackle}.wav
- 24 3D .cube LUTs:               GET ${baseUrl}/api/v1/generators/lut/{lutId}.cube  (list: /api/v1/generators/luts)
- 8 SVG Device Mockups:           GET ${baseUrl}/api/v1/generators/mockup/{iphone|macbook|browser-light|browser-dark|ipad|watch|window-frame|terminal}.svg
- 8 Layered SVG Backgrounds:      GET ${baseUrl}/api/v1/generators/background/{wave-layers|mesh-glow|geometric-mosaic|radial-spotlight|diagonal-aurora|perspective-grid|orbital-rings|topographic-contours}.svg
- 12 VFX Overlays (leaks/dust):   GET ${baseUrl}/api/v1/generators/overlay/{light-leak-warm|light-leak-cool|anamorphic-flare|radial-glow|prism-streak|vignette-cinema|bokeh-soft|dust-motes|smoke-plume|ember-sparks|starfield-drift|crt-scanlines}.svg
- 8 SVG Displacement/Glitch Maps: GET ${baseUrl}/api/v1/generators/displacement/{wave-h|wave-v|turbulence|rgb-split-bars|pixel-blocks|radial-ripple|scan-glitch|chromatic-grid}.svg
- Film Grain SVG tile:            GET ${baseUrl}/api/v1/generators/noise.svg
- Seamless Pattern SVG tile:      GET ${baseUrl}/api/v1/generators/pattern/{dot-grid|blueprint-grid|diagonal-stripes|cross-hatch|isometric-mesh|scanlines}.svg
- WCAG Color Palette & DESIGN.md: GET ${baseUrl}/api/v1/generators/palette?hex=1d4ed8&mode=complementary
- Captions (.srt / .vtt):         POST ${baseUrl}/api/v1/generators/captions
- Voiceover SSML/SRT/Kokoro plan: GET ${baseUrl}/api/v1/generators/voiceover-plan?text=...

## Discovery & Verification
- OpenAPI 3.1: GET ${baseUrl}/api/v1/openapi.json
- Search:      GET ${baseUrl}/api/v1/search?q={query}&category={id}&limit=20
- Categories:  GET ${baseUrl}/api/v1/categories
- Verify all:  POST ${baseUrl}/api/v1/verify

## Categories
${CATEGORIES.map((c) => `- ${c.id}: ${c.name} — ${c.subcategories.join(', ')}`).join('\n')}
`;
}
