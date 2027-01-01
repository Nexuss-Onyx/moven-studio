import express, { type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { z } from 'zod';
import { formatCreditsMarkdown } from '../../src/engine/assets/credits';
import type { MvProgramV2, MvV2AssetKind } from '../../src/engine/mv/v2/schema';
import { AUDIO_PRESETS, generateSfxWav } from './audioGen';
import { getSharedAssetLocker, parseHttpRangeHeader } from './locker';
import { resolveSlotsForProgram } from './slotResolver';
import {
  BACKGROUND_SPECS,
  DISPLACEMENT_SPECS,
  LUT_PRESETS,
  MOCKUP_SPECS,
  OVERLAY_SPECS,
  buildVoiceoverPlan,
  generateBackgroundSvg,
  generateCaptions,
  generateColorPalette,
  generateCubeLut,
  generateDisplacementSvg,
  generateMockupSvg,
  generateNoiseSvg,
  generateOverlaySvg,
  generatePatternSvg,
  type PatternSlug,
} from './generators';
import { hydrateCatalog } from './hydration';
import {
  getProviderStatuses,
  resolvePolyHavenFiles,
  searchLiveProvider,
} from './liveProviders';
import { buildLlmsTxt, buildOpenApiSpec } from './openapi';
import { getSharedSearchIndex, SEED_ITEMS } from './sharedIndex';
import {
  apiError,
  apiOk,
  bundleBodySchema,
  captionsBodySchema,
  createRateLimiter,
  liveSearchSchema,
  paletteQuerySchema,
  safeFetch,
  searchParamsSchema,
  slugParamSchema,
  validateAllowlistedUrl,
} from './security';
import { CATEGORIES, type ProbeCheckResult, type ResourceItem } from './types';
import {
  fetchWasmerBundle,
  getMovenAssetsBaseUrl,
  getWasmerHealth,
  getWasmerResourceById,
  searchWasmerCatalog,
  searchWasmerLiveProvider,
  syncCatalogFromWasmer,
} from './wasmerBridge';

export type MovenAssetMood = 'cinematic' | 'clean' | 'energetic' | 'minimal' | 'editorial' | 'dark';

export interface MovenAssetBundleInput {
  prompt: string;
  mood: MovenAssetMood;
  aspectRatio: '16:9' | '9:16' | '1:1' | '4:5';
  hex: string;
  durationSec?: number;
  includeLive?: boolean;
}

const MOOD_PRESET_MAP: Record<
  MovenAssetMood,
  { bg: string; lut: string; overlay: string; disp: string; amb: string; ease: string; xfade: string }
> = {
  cinematic: {
    bg: 'diagonal-aurora',
    lut: 'teal-orange-cinema',
    overlay: 'anamorphic-flare',
    disp: 'radial-ripple',
    amb: 'wind-ambience',
    ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
    xfade: 'fadeblack',
  },
  clean: {
    bg: 'mesh-glow',
    lut: 'nordic-clean-saas',
    overlay: 'dust-motes',
    disp: 'wave-h',
    amb: 'room-tone',
    ease: 'cubic-bezier(0.16, 1, 0.3, 1)',
    xfade: 'smoothleft',
  },
  energetic: {
    bg: 'radial-spotlight',
    lut: 'commercial-punch',
    overlay: 'prism-streak',
    disp: 'rgb-split-bars',
    amb: 'city-hum',
    ease: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    xfade: 'wipedown',
  },
  minimal: {
    bg: 'perspective-grid',
    lut: 'matte-fade-studio',
    overlay: 'vignette-cinema',
    disp: 'wave-v',
    amb: 'room-tone',
    ease: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
    xfade: 'fade',
  },
  editorial: {
    bg: 'topographic-contours',
    lut: 'warm-editorial-daylight',
    overlay: 'light-leak-warm',
    disp: 'turbulence',
    amb: 'rain-ambience',
    ease: 'cubic-bezier(0.4, 0, 0.2, 1)',
    xfade: 'dissolve',
  },
  dark: {
    bg: 'orbital-rings',
    lut: 'noir-high-contrast',
    overlay: 'smoke-plume',
    disp: 'scan-glitch',
    amb: 'vinyl-crackle',
    ease: 'cubic-bezier(0.19, 1, 0.22, 1)',
    xfade: 'fadeblack',
  },
};

function resolveMoodPreset(mood: MovenAssetMood) {
  const raw = MOOD_PRESET_MAP[mood] ?? MOOD_PRESET_MAP.clean;
  return {
    bg: BACKGROUND_SPECS.some((b) => b.slug === raw.bg) ? raw.bg : (BACKGROUND_SPECS[0]?.slug ?? 'paper-grain'),
    lut: LUT_PRESETS.some((l) => l.id === raw.lut) ? raw.lut : (LUT_PRESETS[0]?.id ?? 'clean-daylight'),
    overlay: OVERLAY_SPECS.some((o) => o.slug === raw.overlay) ? raw.overlay : (OVERLAY_SPECS[0]?.slug ?? 'dust-motes'),
    disp: DISPLACEMENT_SPECS.some((d) => d.slug === raw.disp) ? raw.disp : (DISPLACEMENT_SPECS[0]?.slug ?? 'liquid-ripple'),
    amb: AUDIO_PRESETS.some((a) => a.id === raw.amb) ? raw.amb : (AUDIO_PRESETS.find((a) => a.kindGroup === 'ambience')?.id ?? 'room-tone'),
    ease: raw.ease,
    xfade: raw.xfade,
  };
}

function getBaseUrl(req: Request): string {
  const proto = req.get('x-forwarded-proto') || req.protocol || 'http';
  const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:3000';
  return `${proto}://${host}`;
}

function sendWithEtag(req: Request, res: Response, payload: unknown, cacheControl: string) {
  const body = JSON.stringify(payload);
  const etag = `"${crypto.createHash('sha1').update(body).digest('hex').slice(0, 16)}"`;
  res.setHeader('ETag', etag);
  res.setHeader('Cache-Control', cacheControl);
  if (req.headers['if-none-match'] === etag) {
    res.status(304).end();
    return;
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.send(body);
}

// Shared singleton in-memory search index hydrated with seed + live upstream/Wasmer resources
const searchIndex = getSharedSearchIndex();
let lastSyncAt: string | null = null;
let hydratedFromCache = false;
let hydrationStats: Record<string, number> = {};
let hydrationPromise: Promise<void> | null = null;

function mergeIntoIndex(baseItems: ResourceItem[], extraItems: ResourceItem[]): ResourceItem[] {
  const byId = new Map<string, ResourceItem>();
  for (const item of baseItems) {
    if (item?.id) byId.set(item.id, item);
  }
  for (const item of extraItems) {
    if (item?.id && !byId.has(item.id)) {
      byId.set(item.id, item);
    }
  }
  return Array.from(byId.values());
}

async function runHydration(forceRefresh = false): Promise<void> {
  if (hydrationPromise && !forceRefresh) return hydrationPromise;
  hydrationPromise = (async () => {
    try {
      // 1. Hydrate local upstream snapshot / zero-key APIs
      const localResult = await hydrateCatalog(forceRefresh);
      let combined = mergeIntoIndex(SEED_ITEMS, localResult.items);
      hydrationStats = { ...localResult.stats };
      hydratedFromCache = localResult.fromCache;
      lastSyncAt = localResult.updatedAt;

      // 2. Enrich live from https://moven-assets.wasmer.app if reachable
      if (forceRefresh || combined.length < 1500) {
        const remote = await syncCatalogFromWasmer(200);
        if (remote && remote.items.length > 0) {
          combined = mergeIntoIndex(combined, remote.items);
          hydrationStats = { ...hydrationStats, ...remote.stats };
          if (remote.lastSyncAt) lastSyncAt = remote.lastSyncAt;
        }
      }

      searchIndex.replaceAll(combined);
    } catch {
      // Non-fatal: seed catalog + live Wasmer proxy remain active
    } finally {
      hydrationPromise = null;
    }
  })();
  return hydrationPromise;
}

// Warm-start non-blocking background hydration
void runHydration(false);

export async function assembleMovenAssetBundle(input: MovenAssetBundleInput) {
  const moodMap = resolveMoodPreset(input.mood);
  const palette = generateColorPalette(input.hex, 'complementary');
  const all = searchIndex.all();

  const pickFirst = (predicate: (r: ResourceItem) => boolean): ResourceItem | null =>
    all.find(predicate) ?? null;

  const headlineFont = pickFirst((r) => r.category === 'typography-color' && r.kind === 'font');
  const variableFont = pickFirst(
    (r) => r.category === 'typography-color' && r.kind === 'font' && r.tags.some((t) => /variable/i.test(t)),
  );
  const brandIcon = pickFirst((r) => r.category === 'visuals' && r.kind === 'icon');
  const gradient = pickFirst((r) => r.category === 'typography-color' && r.kind === 'palette');
  const texture = pickFirst((r) => r.category === 'textures-overlays' && r.kind === 'texture');
  const glShader = pickFirst((r) => r.category === 'textures-overlays' && r.kind === 'shader');
  const hdri = pickFirst((r) => r.category === '3d-assets' && r.kind === 'hdri');
  const model = pickFirst((r) => r.category === '3d-assets' && r.kind === '3d-model');

  const liveSample = input.includeLive
    ? {
        openverseAudio: await searchLiveProvider('openverse-audio', input.prompt, 2, 1)
          .then((r) => r.items)
          .catch(() => []),
        archiveVideo: await searchLiveProvider('archive-video', 'motion', 2, 1)
          .then((r) => r.items)
          .catch(() => []),
        wikimediaCutout: await searchLiveProvider('wikimedia', 'cutout png', 2, 1)
          .then((r) => r.items)
          .catch(() => []),
      }
    : {
        openverseAudioUrl: `/api/v1/live/openverse-audio?q=${encodeURIComponent(input.prompt)}&limit=5`,
        archiveVideoUrl: `/api/v1/live/archive-video?q=${encodeURIComponent(input.prompt)}&limit=5`,
        wikimediaCutoutUrl: `/api/v1/live/wikimedia?q=${encodeURIComponent('cutout png')}&limit=5`,
        iconifyUrl: `/api/v1/live/iconify?q=${encodeURIComponent('spark')}&limit=5`,
      };

  return {
    prompt: input.prompt,
    mood: input.mood,
    aspectRatio: input.aspectRatio,
    durationSec: input.durationSec,
    upstreamOrigin: getMovenAssetsBaseUrl(),
    sound: {
      musicQuery: `/api/v1/live/openverse-audio?q=${encodeURIComponent(`${input.mood} instrumental`)}&limit=5`,
      musicBackup: `/api/v1/live/jamendo?q=${encodeURIComponent(input.mood)}&limit=5`,
      sfxWavs: {
        whoosh: '/api/v1/generators/sfx/whoosh.wav?duration=0.75',
        impact: '/api/v1/generators/sfx/impact.wav?duration=1.2',
        pop: '/api/v1/generators/sfx/pop.wav',
        click: '/api/v1/generators/sfx/click.wav',
        chime: '/api/v1/generators/sfx/chime.wav',
      },
      foleyWavs: {
        paper: '/api/v1/generators/sfx/paper-rustle.wav',
        cloth: '/api/v1/generators/sfx/cloth-swish.wav',
      },
      ambienceWav: `/api/v1/generators/sfx/${moodMap.amb}.wav?duration=5`,
      voiceoverPlan: buildVoiceoverPlan(`${input.prompt}. Built with clean motion and zero friction.`),
    },
    visuals: {
      videoBackupUrl: `/api/v1/live/archive-video?q=${encodeURIComponent(input.prompt)}&limit=5`,
      pixabayVideoUrl: `/api/v1/live/pixabay?q=${encodeURIComponent(input.prompt)}&limit=5`,
      photosUrl: `/api/v1/live/openverse-images?q=${encodeURIComponent(input.prompt)}&limit=5`,
      cutoutsUrl: `/api/v1/live/wikimedia?q=${encodeURIComponent('cutout png')}&limit=5`,
      vectorShapesUrl: `/api/v1/live/dicebear?q=${encodeURIComponent(input.mood)}`,
      sampleBrandIcon: brandIcon,
      mockups: {
        phone: `/api/v1/generators/mockup/iphone.svg?accent=${encodeURIComponent(palette.roles.primary)}`,
        laptop: `/api/v1/generators/mockup/macbook.svg?accent=${encodeURIComponent(palette.roles.primary)}`,
        browser: `/api/v1/generators/mockup/${input.mood === 'dark' ? 'browser-dark' : 'browser-light'}.svg`,
      },
      backgroundSvg: `/api/v1/generators/background/${moodMap.bg}.svg?c1=${encodeURIComponent(palette.roles.primary)}&c2=${encodeURIComponent(palette.roles.secondary)}`,
      patternSvg: '/api/v1/generators/pattern/dot-grid.svg',
    },
    typographyColor: {
      headlineFont,
      variableFont,
      palette,
      sampleGradient: gradient,
      lutCubeUrl: `/api/v1/generators/lut/${moodMap.lut}.cube`,
      lutFfmpeg: `ffmpeg -i input.mp4 -vf "lut3d=file=${moodMap.lut}.cube" -c:a copy graded.mp4`,
    },
    texturesOverlays: {
      grainSvg: '/api/v1/generators/noise.svg?freq=0.9&octaves=3&opacity=0.16',
      lightLeakOrGlowSvg: `/api/v1/generators/overlay/${moodMap.overlay}.svg`,
      dustParticlesSvg: '/api/v1/generators/overlay/dust-motes.svg',
      smokeOverlaySvg: '/api/v1/generators/overlay/smoke-plume.svg',
      displacementSvg: `/api/v1/generators/displacement/${moodMap.disp}.svg`,
      pbrTextureSample: texture,
      glTransitionShader: glShader,
    },
    assets3d: {
      hdriSample: hdri,
      hdriResolver: hdri?.metadata?.slug ? `/api/v1/3d/polyhaven/${String(hdri.metadata.slug)}/files` : null,
      modelSample: model,
      materialSearchUrl: '/api/v1/live/ambientcg?q=metal&limit=5',
    },
    motionPresets: {
      easingId: moodMap.ease,
      ffmpegXfade: moodMap.xfade,
      ffmpegTransitionCmd: `ffmpeg -i a.mp4 -i b.mp4 -filter_complex "xfade=transition=${moodMap.xfade}:duration=0.45:offset=${Math.max(1, (input.durationSec ?? 2) / 2)}" out.mp4`,
    },
    live: liveSample,
  };
}

export function getMovenAssetsCatalogSummary() {
  const providers = getProviderStatuses();
  return {
    upstreamOrigin: getMovenAssetsBaseUrl(),
    totalResources: searchIndex.size,
    categories: CATEGORIES,
    providers,
    generators: {
      luts: LUT_PRESETS.map((l) => ({
        id: l.id,
        name: l.name,
        category: l.category,
        downloadUrl: `/api/v1/generators/lut/${l.id}.cube`,
      })),
      sfx: AUDIO_PRESETS.map((a) => ({
        id: a.id,
        name: a.name,
        group: a.kindGroup,
        defaultDurationSec: a.defaultDurationSec,
        downloadUrl: `/api/v1/generators/sfx/${a.id}.wav`,
      })),
      mockups: MOCKUP_SPECS.map((m) => ({
        slug: m.slug,
        name: m.name,
        downloadUrl: `/api/v1/generators/mockup/${m.slug}.svg`,
      })),
      backgrounds: BACKGROUND_SPECS.map((b) => ({
        slug: b.slug,
        name: b.name,
        downloadUrl: `/api/v1/generators/background/${b.slug}.svg`,
      })),
      overlays: OVERLAY_SPECS.map((o) => ({
        slug: o.slug,
        name: o.name,
        downloadUrl: `/api/v1/generators/overlay/${o.slug}.svg`,
      })),
      displacements: DISPLACEMENT_SPECS.map((d) => ({
        slug: d.slug,
        name: d.name,
        downloadUrl: `/api/v1/generators/displacement/${d.slug}.svg`,
      })),
    },
    lastSyncAt,
    hydrationStats,
    hydratedFromCache,
  };
}

export function createMovenAssetsRouter(): express.Router {
  const router = express.Router();
  const limiter = createRateLimiter({ windowMs: 60_000, max: 300 });

  router.use('/api/v1', (req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Moven-Assets-Origin', getMovenAssetsBaseUrl());
    next();
  });
  router.use('/api/v1', limiter.middleware);

  router.get('/llms.txt', (req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(buildLlmsTxt(getBaseUrl(req), searchIndex.size));
  });

  router.get('/api/v1/health', async (_req, res) => {
    const providers = getProviderStatuses();
    const remote = await getWasmerHealth(false);
    apiOk(res, {
      status: 'ok',
      name: 'Moven Studio Assets',
      totalResources: Math.max(searchIndex.size, remote.totalResources),
      localResources: searchIndex.size,
      categoriesCount: CATEGORIES.length,
      zeroKeyProviders: providers.filter((p) => !p.requiresKey).length,
      configuredProviders: providers.filter((p) => p.configured).length,
      lastSyncAt: lastSyncAt ?? remote.lastSyncAt,
      hydratedFromCache,
      hydrationStats: Object.keys(hydrationStats).length > 0 ? hydrationStats : remote.hydrationStats,
      wasmerUpstream: remote,
      uptimeSec: Math.round(process.uptime()),
    });
  });

  router.get('/api/v1/openapi.json', (req, res) => {
    sendWithEtag(req, res, buildOpenApiSpec(getBaseUrl(req)), 'public, max-age=300');
  });

  router.get('/api/v1/categories', (req, res) => {
    const all = searchIndex.all();
    const data = CATEGORIES.map((cat) => {
      const matching = all.filter((item) => item.category === cat.id);
      const subCounts = new Map<string, number>();
      for (const item of matching) {
        subCounts.set(item.subcategory, (subCounts.get(item.subcategory) ?? 0) + 1);
      }
      return {
        ...cat,
        totalCount: matching.length,
        liveFetchableCount: matching.filter((m) => m.isLiveFetchable).length,
        noKeyCount: matching.filter((m) => !m.requiresKey).length,
        subcategoryCounts: Object.fromEntries(subCounts.entries()),
      };
    });
    sendWithEtag(req, res, { ok: true, data, meta: { totalResources: all.length } }, 'public, max-age=60');
  });

  router.get('/api/v1/search', async (req, res) => {
    const parsed = searchParamsSchema.safeParse(req.query);
    if (!parsed.success) {
      apiError(res, 400, 'INVALID_QUERY', 'Invalid search query parameters.', parsed.error.flatten());
      return;
    }

    const result = searchIndex.search(parsed.data);

    // If local index is still sparse or has no hits, seamlessly query live moven-assets.wasmer.app
    if ((result.items.length === 0 || searchIndex.size < 500) && req.query.localOnly !== '1') {
      const qs = new URLSearchParams();
      for (const [k, v] of Object.entries(req.query)) {
        if (typeof v === 'string') qs.set(k, v);
      }
      const remote = await searchWasmerCatalog(qs.toString());
      if (remote && remote.items.length > 0) {
        sendWithEtag(
          req,
          res,
          {
            ok: true,
            data: remote.items,
            meta: {
              ...(remote.meta ?? {}),
              source: 'wasmer-upstream',
              upstreamOrigin: getMovenAssetsBaseUrl(),
            },
          },
          'public, max-age=30',
        );
        return;
      }
    }

    sendWithEtag(
      req,
      res,
      {
        ok: true,
        data: result.items,
        meta: {
          total: result.total,
          limit: result.limit,
          offset: result.offset,
          hasMore: result.offset + result.items.length < result.total,
          tookMs: result.tookMs,
          facets: result.facets,
          source: 'local-index',
        },
      },
      'public, max-age=30',
    );
  });

  router.get('/api/v1/resources/:id', async (req, res) => {
    const idCheck = slugParamSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      apiError(res, 400, 'INVALID_ID', 'Resource identifier format is invalid.');
      return;
    }
    let item = searchIndex.getById(idCheck.data);
    if (!item) {
      item = await getWasmerResourceById(idCheck.data) ?? undefined;
    }
    if (!item) {
      apiError(res, 404, 'NOT_FOUND', `Resource "${idCheck.data}" not found.`);
      return;
    }
    sendWithEtag(req, res, { ok: true, data: item }, 'public, max-age=120');
  });

  router.get('/api/v1/providers', (_req, res) => {
    apiOk(res, getProviderStatuses());
  });

  router.get('/api/v1/live/:provider', async (req, res) => {
    const providerCheck = slugParamSchema.safeParse(req.params.provider);
    if (!providerCheck.success) {
      apiError(res, 400, 'INVALID_PROVIDER', 'Provider name is invalid.');
      return;
    }
    const parsed = liveSearchSchema.safeParse(req.query);
    if (!parsed.success) {
      apiError(res, 400, 'INVALID_QUERY', 'Query parameter "q" is required.', parsed.error.flatten());
      return;
    }
    const typeParam = typeof req.query.type === 'string' ? req.query.type : undefined;
    const prefixParam = typeof req.query.prefix === 'string' ? req.query.prefix : undefined;
    const start = performance.now();

    try {
      const result = await searchLiveProvider(
        providerCheck.data,
        parsed.data.q,
        parsed.data.limit,
        parsed.data.page,
        { type: typeParam, prefix: prefixParam },
      );
      if (result.keyRequired) {
        // Check whether live Wasmer upstream has this keyed provider configured
        const remote = await searchWasmerLiveProvider(
          providerCheck.data,
          parsed.data.q,
          parsed.data.limit,
          parsed.data.page,
          { type: typeParam, prefix: prefixParam },
        );
        if (remote && remote.items.length > 0) {
          apiOk(res, remote.items, {
            provider: providerCheck.data,
            count: remote.items.length,
            source: 'wasmer-upstream',
            latencyMs: Math.round(performance.now() - start),
          });
          return;
        }
        apiOk(
          res,
          [],
          {
            provider: providerCheck.data,
            keyRequired: true,
            envVar: result.envVar,
            message: `Set ${result.envVar} on the server to enable live ${providerCheck.data} queries.`,
            latencyMs: Math.round(performance.now() - start),
          },
          200,
        );
        return;
      }
      apiOk(res, result.items, {
        provider: providerCheck.data,
        count: result.items.length,
        cached: result.cached,
        source: 'local-upstream',
        latencyMs: Math.round(performance.now() - start),
      });
    } catch (err) {
      const remote = await searchWasmerLiveProvider(
        providerCheck.data,
        parsed.data.q,
        parsed.data.limit,
        parsed.data.page,
        { type: typeParam, prefix: prefixParam },
      );
      if (remote) {
        apiOk(res, remote.items, {
          provider: providerCheck.data,
          count: remote.items.length,
          source: 'wasmer-fallback',
          latencyMs: Math.round(performance.now() - start),
        });
        return;
      }
      apiError(
        res,
        502,
        'UPSTREAM_ERROR',
        err instanceof Error ? err.message : 'Failed to reach upstream provider.',
      );
    }
  });

  // ── Procedural Generators ──────────────────────────────────────────────────
  router.get('/api/v1/generators/luts', (_req, res) => {
    apiOk(
      res,
      LUT_PRESETS.map((l) => ({
        id: l.id,
        name: l.name,
        category: l.category,
        description: l.description,
        size: l.size,
        downloadUrl: `/api/v1/generators/lut/${l.id}.cube`,
      })),
    );
  });

  router.get('/api/v1/generators/lut/:lutId.cube', (req, res) => {
    const lutCheck = slugParamSchema.safeParse(req.params.lutId);
    if (!lutCheck.success) {
      apiError(res, 400, 'INVALID_LUT', 'Invalid LUT identifier.');
      return;
    }
    const generated = generateCubeLut(lutCheck.data);
    if (!generated) {
      apiError(res, 404, 'LUT_NOT_FOUND', `LUT "${lutCheck.data}" not found.`);
      return;
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${generated.filename}"`);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(generated.content);
  });

  router.get('/api/v1/generators/noise.svg', (req, res) => {
    const svg = generateNoiseSvg({
      baseFrequency: Number(req.query.freq ?? 0.85) || 0.85,
      octaves: Number(req.query.octaves ?? 3) || 3,
      opacity: Number(req.query.opacity ?? 0.28) || 0.28,
      seed: Number(req.query.seed ?? 7) || 7,
      size: Number(req.query.size ?? 512) || 512,
      monochrome: req.query.mono !== 'false',
    });
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(svg);
  });

  router.get('/api/v1/generators/pattern/:slug.svg', (req, res) => {
    const slugCheck = slugParamSchema.safeParse(req.params.slug);
    if (!slugCheck.success) {
      apiError(res, 400, 'INVALID_PATTERN', 'Invalid pattern slug.');
      return;
    }
    const color = typeof req.query.color === 'string' ? req.query.color : '#64748b';
    const opacity = Number(req.query.opacity ?? 0.22) || 0.22;
    const svg = generatePatternSvg(slugCheck.data as PatternSlug, color, opacity);
    if (!svg) {
      apiError(res, 404, 'PATTERN_NOT_FOUND', `Pattern "${slugCheck.data}" not found.`);
      return;
    }
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(svg);
  });

  router.get('/api/v1/generators/sfx', (_req, res) => {
    apiOk(
      res,
      AUDIO_PRESETS.map((a) => ({
        id: a.id,
        name: a.name,
        group: a.kindGroup,
        subcategory: a.subcategory,
        defaultDurationSec: a.defaultDurationSec,
        maxDurationSec: a.maxDurationSec,
        description: a.description,
        downloadUrl: `/api/v1/generators/sfx/${a.id}.wav`,
      })),
    );
  });

  router.get('/api/v1/generators/sfx/:preset.wav', (req, res) => {
    const presetCheck = slugParamSchema.safeParse(req.params.preset);
    if (!presetCheck.success) {
      apiError(res, 400, 'INVALID_AUDIO_PRESET', 'Invalid audio preset identifier.');
      return;
    }
    const durationRaw = req.query.duration !== undefined ? Number(req.query.duration) : undefined;
    const seedRaw = req.query.seed !== undefined ? Number(req.query.seed) : 42;
    const generated = generateSfxWav(
      presetCheck.data,
      durationRaw && Number.isFinite(durationRaw) ? durationRaw : undefined,
      Number.isFinite(seedRaw) ? Math.round(seedRaw) : 42,
    );
    if (!generated) {
      apiError(res, 404, 'AUDIO_NOT_FOUND', `Audio preset "${presetCheck.data}" not found.`);
      return;
    }
    res.setHeader('Content-Type', generated.contentType);
    res.setHeader('Content-Disposition', `inline; filename="${generated.filename}"`);
    res.setHeader('X-Audio-Duration-Sec', String(generated.durationSec));
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(generated.buffer);
  });

  router.get('/api/v1/generators/mockups', (_req, res) => {
    apiOk(
      res,
      MOCKUP_SPECS.map((m) => ({ ...m, downloadUrl: `/api/v1/generators/mockup/${m.slug}.svg` })),
    );
  });

  router.get('/api/v1/generators/mockup/:device.svg', (req, res) => {
    const check = slugParamSchema.safeParse(req.params.device);
    if (!check.success) {
      apiError(res, 400, 'INVALID_MOCKUP', 'Invalid mockup device slug.');
      return;
    }
    const svg = generateMockupSvg(check.data, {
      title: typeof req.query.title === 'string' ? req.query.title : undefined,
      url: typeof req.query.url === 'string' ? req.query.url : undefined,
      accent: typeof req.query.accent === 'string' ? req.query.accent : undefined,
      bg: typeof req.query.bg === 'string' ? req.query.bg : undefined,
    });
    if (!svg) {
      apiError(res, 404, 'MOCKUP_NOT_FOUND', `Mockup "${check.data}" not found.`);
      return;
    }
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(svg);
  });

  router.get('/api/v1/generators/backgrounds', (_req, res) => {
    apiOk(
      res,
      BACKGROUND_SPECS.map((b) => ({ ...b, downloadUrl: `/api/v1/generators/background/${b.slug}.svg` })),
    );
  });

  router.get('/api/v1/generators/background/:slug.svg', (req, res) => {
    const check = slugParamSchema.safeParse(req.params.slug);
    if (!check.success) {
      apiError(res, 400, 'INVALID_BACKGROUND', 'Invalid background slug.');
      return;
    }
    const svg = generateBackgroundSvg(check.data, {
      c1: typeof req.query.c1 === 'string' ? req.query.c1 : undefined,
      c2: typeof req.query.c2 === 'string' ? req.query.c2 : undefined,
      bg: typeof req.query.bg === 'string' ? req.query.bg : undefined,
      width: Number(req.query.w ?? 1920) || 1920,
      height: Number(req.query.h ?? 1080) || 1080,
    });
    if (!svg) {
      apiError(res, 404, 'BACKGROUND_NOT_FOUND', `Background "${check.data}" not found.`);
      return;
    }
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(svg);
  });

  router.get('/api/v1/generators/overlays', (_req, res) => {
    apiOk(
      res,
      OVERLAY_SPECS.map((o) => ({ ...o, downloadUrl: `/api/v1/generators/overlay/${o.slug}.svg` })),
    );
  });

  router.get('/api/v1/generators/overlay/:slug.svg', (req, res) => {
    const check = slugParamSchema.safeParse(req.params.slug);
    if (!check.success) {
      apiError(res, 400, 'INVALID_OVERLAY', 'Invalid overlay slug.');
      return;
    }
    const svg = generateOverlaySvg(check.data, {
      opacity: req.query.opacity !== undefined ? Number(req.query.opacity) : undefined,
      seed: req.query.seed !== undefined ? Number(req.query.seed) : undefined,
      color: typeof req.query.color === 'string' ? req.query.color : undefined,
    });
    if (!svg) {
      apiError(res, 404, 'OVERLAY_NOT_FOUND', `Overlay "${check.data}" not found.`);
      return;
    }
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(svg);
  });

  router.get('/api/v1/generators/displacements', (_req, res) => {
    apiOk(
      res,
      DISPLACEMENT_SPECS.map((d) => ({ ...d, downloadUrl: `/api/v1/generators/displacement/${d.slug}.svg` })),
    );
  });

  router.get('/api/v1/generators/displacement/:slug.svg', (req, res) => {
    const check = slugParamSchema.safeParse(req.params.slug);
    if (!check.success) {
      apiError(res, 400, 'INVALID_DISPLACEMENT', 'Invalid displacement slug.');
      return;
    }
    const svg = generateDisplacementSvg(check.data, Number(req.query.seed ?? 17) || 17);
    if (!svg) {
      apiError(res, 404, 'DISPLACEMENT_NOT_FOUND', `Displacement map "${check.data}" not found.`);
      return;
    }
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(svg);
  });

  router.get('/api/v1/generators/palette', (req, res) => {
    const parsed = paletteQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      apiError(res, 400, 'INVALID_PALETTE_QUERY', 'Invalid hex or mode.', parsed.error.flatten());
      return;
    }
    apiOk(res, generateColorPalette(parsed.data.hex, parsed.data.mode));
  });

  router.post('/api/v1/generators/captions', (req, res) => {
    const parsed = captionsBodySchema.safeParse(req.body);
    if (!parsed.success) {
      apiError(res, 400, 'INVALID_CAPTIONS', 'Provide valid lines[] and format (srt|vtt).', parsed.error.flatten());
      return;
    }
    const out = generateCaptions(parsed.data.lines, parsed.data.format);
    res.setHeader(
      'Content-Type',
      parsed.data.format === 'vtt' ? 'text/vtt; charset=utf-8' : 'application/x-subrip; charset=utf-8',
    );
    res.setHeader('Content-Disposition', `attachment; filename="captions.${parsed.data.format}"`);
    res.send(out);
  });

  router.get('/api/v1/generators/voiceover-plan', (req, res) => {
    const text =
      typeof req.query.text === 'string'
        ? req.query.text.slice(0, 2000)
        : 'Meet Moven Studio, your unified motion design and audio engine.';
    const wpm = req.query.wpm !== undefined ? Number(req.query.wpm) : 150;
    const voice = typeof req.query.voice === 'string' ? req.query.voice : 'af_heart';
    apiOk(res, buildVoiceoverPlan(text, { wpm: Number.isFinite(wpm) ? wpm : 150, voice }));
  });

  router.get('/api/v1/3d/polyhaven/:slug/files', async (req, res) => {
    const check = slugParamSchema.safeParse(req.params.slug);
    if (!check.success) {
      apiError(res, 400, 'INVALID_SLUG', 'Invalid Poly Haven slug.');
      return;
    }
    try {
      const resolved = await resolvePolyHavenFiles(check.data);
      apiOk(res, resolved.files, { slug: resolved.slug, cached: resolved.cached });
    } catch (err) {
      apiError(res, 502, 'UPSTREAM_ERROR', err instanceof Error ? err.message : 'Failed to resolve Poly Haven files.');
    }
  });

  router.get('/api/v1/bundle', async (req, res) => {
    const parsed = bundleBodySchema.safeParse({
      prompt: req.query.prompt ?? 'modern SaaS product launch',
      mood: req.query.mood ?? 'clean',
      aspectRatio: req.query.aspectRatio ?? '16:9',
      hex: req.query.hex ?? '1d4ed8',
      ...(req.query.durationSec !== undefined ? { durationSec: Number(req.query.durationSec) } : {}),
      includeLive: req.query.includeLive === 'true' || req.query.includeLive === '1',
    });
    if (!parsed.success) {
      apiError(res, 400, 'INVALID_BUNDLE_QUERY', 'Invalid bundle parameters.', parsed.error.flatten());
      return;
    }
    const localBundle = await assembleMovenAssetBundle(parsed.data);
    if (req.query.preferRemote === '1') {
      const remoteBundle = await fetchWasmerBundle(parsed.data);
      if (remoteBundle) {
        apiOk(res, { ...remoteBundle, upstreamOrigin: getMovenAssetsBaseUrl(), source: 'wasmer-upstream' });
        return;
      }
    }
    apiOk(res, localBundle);
  });

  router.post('/api/v1/bundle', async (req, res) => {
    const parsed = bundleBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      apiError(res, 400, 'INVALID_BUNDLE_BODY', 'Invalid bundle request body.', parsed.error.flatten());
      return;
    }
    const bundle = await assembleMovenAssetBundle(parsed.data);
    apiOk(res, bundle);
  });

  router.get('/api/v1/fetch', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const check = validateAllowlistedUrl(rawUrl);
    if (!check.valid || !check.url) {
      apiError(res, 400, 'BLOCKED_URL', check.reason ?? 'URL not permitted.');
      return;
    }
    try {
      const upstream = await safeFetch(check.url.toString(), {
        timeoutMs: 8000,
        maxBytes: 5 * 1024 * 1024,
      });
      if (!upstream.ok) {
        apiError(
          res,
          upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502,
          'UPSTREAM_ERROR',
          `Upstream returned HTTP ${upstream.status}`,
        );
        return;
      }
      const ct = upstream.contentType.split(';')[0].trim().toLowerCase();
      if (ct === 'text/html' || ct === 'application/xhtml+xml') {
        apiError(res, 415, 'UNSUPPORTED_MEDIA_TYPE', 'HTML responses are not proxied.');
        return;
      }
      res.setHeader('Content-Type', upstream.contentType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(upstream.buffer);
    } catch (err) {
      apiError(res, 502, 'PROXY_FAILED', err instanceof Error ? err.message : 'Upstream fetch failed.');
    }
  });

  router.post('/api/v1/sync', async (_req, res) => {
    const start = performance.now();
    await runHydration(true);
    const remote = await getWasmerHealth(true);
    apiOk(res, {
      totalResources: searchIndex.size,
      wasmerUpstream: remote,
      lastSyncAt,
      hydrationStats,
      tookMs: Math.round(performance.now() - start),
    });
  });

  router.post('/api/v1/verify', async (_req, res) => {
    const started = performance.now();
    const checks: Array<{
      id: string;
      category: ProbeCheckResult['category'];
      label: string;
      endpoint: string;
      run: () => Promise<{ ok: boolean; status: number; sampleCount?: number; contentType?: string; note?: string }>;
    }> = [
      {
        id: 'wasmer-upstream',
        category: 'planning',
        label: 'Live Wasmer Assets Upstream (moven-assets.wasmer.app)',
        endpoint: `${getMovenAssetsBaseUrl()}/api/v1/health`,
        run: async () => {
          const h = await getWasmerHealth(true);
          return {
            ok: h.reachable,
            status: h.reachable ? 200 : 503,
            sampleCount: h.totalResources,
            contentType: 'application/json',
            note: h.reachable ? `${h.totalResources} resources live (${h.latencyMs}ms)` : 'Unreachable (local fallback active)',
          };
        },
      },
      {
        id: 'sfx-wav-gen',
        category: 'sound',
        label: 'Procedural WAV SFX Generator',
        endpoint: '/api/v1/generators/sfx/whoosh.wav',
        run: async () => {
          const w = generateSfxWav('whoosh', 0.5, 42);
          return { ok: Boolean(w && w.buffer.length > 44), status: w ? 200 : 500, contentType: 'audio/wav', note: `${w?.buffer.length ?? 0} bytes` };
        },
      },
      {
        id: 'lut-cube-gen',
        category: 'typography-color',
        label: 'Procedural 3D .cube LUT Generator',
        endpoint: '/api/v1/generators/lut/nordic-clean-saas.cube',
        run: async () => {
          const lut = generateCubeLut('nordic-clean-saas');
          return { ok: Boolean(lut && lut.content.includes('LUT_3D_SIZE')), status: lut ? 200 : 500, contentType: 'text/plain', note: lut?.filename };
        },
      },
      {
        id: 'background-svg-gen',
        category: 'visuals',
        label: 'Procedural SVG Background Generator',
        endpoint: '/api/v1/generators/background/mesh-glow.svg',
        run: async () => {
          const svg = generateBackgroundSvg('mesh-glow');
          return { ok: Boolean(svg && svg.includes('<svg')), status: svg ? 200 : 500, contentType: 'image/svg+xml' };
        },
      },
      {
        id: 'overlay-svg-gen',
        category: 'textures-overlays',
        label: 'Procedural SVG Overlay Generator',
        endpoint: '/api/v1/generators/overlay/dust-motes.svg',
        run: async () => {
          const svg = generateOverlaySvg('dust-motes');
          return { ok: Boolean(svg && svg.includes('<svg')), status: svg ? 200 : 500, contentType: 'image/svg+xml' };
        },
      },
      {
        id: 'local-search-index',
        category: 'planning',
        label: 'Local BM25 Search Index',
        endpoint: '/api/v1/search?q=whoosh',
        run: async () => {
          const r = searchIndex.search({ q: 'whoosh', sort: 'relevance', limit: 5, offset: 0 });
          return { ok: r.total > 0, status: 200, sampleCount: r.total, contentType: 'application/json' };
        },
      },
    ];

    const results: ProbeCheckResult[] = [];
    for (const c of checks) {
      const t0 = performance.now();
      try {
        const out = await c.run();
        results.push({
          id: c.id,
          category: c.category,
          label: c.label,
          endpoint: c.endpoint,
          ok: out.ok,
          status: out.status,
          latencyMs: Math.round(performance.now() - t0),
          sampleCount: out.sampleCount,
          contentType: out.contentType,
          note: out.note,
        });
      } catch (err) {
        results.push({
          id: c.id,
          category: c.category,
          label: c.label,
          endpoint: c.endpoint,
          ok: false,
          status: 500,
          latencyMs: Math.round(performance.now() - t0),
          note: err instanceof Error ? err.message : 'Check failed',
        });
      }
    }

    apiOk(res, results, {
      passed: results.filter((r) => r.ok).length,
      total: results.length,
      tookMs: Math.round(performance.now() - started),
    });
  });

  // ── Stage 2: Content-Addressed Asset Locker & Range Streaming ──────────────
  const lockerKindSchema = z.enum([
    'image', 'video', 'svg',
    'audio_music', 'audio_sfx', 'audio_ambience', 'audio_voice',
    'font', 'lut', 'overlay', 'displacement',
  ]);
  const pinBodySchema = z.object({
    kind: lockerKindSchema,
    url: z.string().url().optional(),
    generator: z.object({
      type: z.enum(['lut', 'sfx', 'background', 'overlay', 'noise', 'displacement']),
      id: z.string().trim().min(1).max(100),
      durationSec: z.number().min(0.1).max(30).optional(),
      seed: z.number().int().optional(),
      color: z.string().max(32).optional(),
    }).optional(),
    slotId: z.string().trim().min(1).max(120).optional(),
    provider: z.string().trim().max(120).optional(),
    pinned: z.boolean().default(true),
    license: z.object({
      id: z.string().trim().min(1).max(120),
      author: z.string().max(160).optional(),
      sourceUrl: z.string().max(1024).optional(),
      attributionRequired: z.boolean().optional(),
      attributionText: z.string().max(512).optional(),
    }).optional(),
  });
  const uploadBodySchema = z.object({
    kind: lockerKindSchema,
    filename: z.string().trim().max(240).optional(),
    mimeType: z.string().trim().max(120).optional(),
    dataBase64: z.string().min(1),
    slotId: z.string().trim().max(120).optional(),
    fontFamily: z.string().trim().max(120).optional(),
    licenseId: z.string().trim().max(120).optional(),
    author: z.string().trim().max(160).optional(),
  });
  const resolveSlotsBodySchema = z.object({
    mv2: z.record(z.string(), z.unknown()),
    includeLive: z.boolean().optional().default(false),
    offlineOnly: z.boolean().optional().default(false),
    commercialSafeOnly: z.boolean().optional().default(true),
    useFileUris: z.boolean().optional().default(false),
    liveTimeoutMs: z.number().int().min(500).max(20000).optional(),
  });

  router.get('/api/v1/locker', (req, res) => {
    const locker = getSharedAssetLocker();
    const kindParsed = req.query.kind ? lockerKindSchema.safeParse(req.query.kind) : null;
    if (kindParsed && !kindParsed.success) {
      apiError(res, 400, 'INVALID_KIND', 'Invalid locker asset kind filter.');
      return;
    }
    const listing = locker.list(kindParsed?.success ? (kindParsed.data as MvV2AssetKind) : undefined);
    apiOk(res, listing.items, {
      count: listing.items.length,
      totalBytes: listing.totalBytes,
      quotaBytes: listing.quotaBytes,
      pinnedCount: listing.pinnedCount,
    });
  });

  router.post('/api/v1/locker/pin', async (req, res) => {
    const parsed = pinBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      apiError(res, 400, 'INVALID_PIN_BODY', 'Invalid locker pin request.', parsed.error.flatten());
      return;
    }
    const locker = getSharedAssetLocker();
    const { kind, url, generator, slotId, provider, pinned, license } = parsed.data;
    try {
      let record;
      if (url) {
        record = await locker.pinFromUrl({ url, kind: kind as MvV2AssetKind, provider, pinned, license });
      } else if (generator) {
        let buf: Buffer | null = null;
        let declaredMime = 'application/octet-stream';
        if (generator.type === 'lut') {
          const lut = generateCubeLut(generator.id);
          if (lut) { buf = Buffer.from(lut.content, 'utf8'); declaredMime = 'text/plain'; }
        } else if (generator.type === 'sfx') {
          const wav = generateSfxWav(generator.id, generator.durationSec, generator.seed ?? 42);
          if (wav) { buf = wav.buffer; declaredMime = 'audio/wav'; }
        } else if (generator.type === 'background') {
          const svg = generateBackgroundSvg(generator.id, { c1: generator.color });
          if (svg) { buf = Buffer.from(svg, 'utf8'); declaredMime = 'image/svg+xml'; }
        } else if (generator.type === 'overlay') {
          const svg = generateOverlaySvg(generator.id, { seed: generator.seed, color: generator.color });
          if (svg) { buf = Buffer.from(svg, 'utf8'); declaredMime = 'image/svg+xml'; }
        } else if (generator.type === 'noise') {
          const svg = generateNoiseSvg({ seed: generator.seed ?? 7 });
          buf = Buffer.from(svg, 'utf8');
          declaredMime = 'image/svg+xml';
        } else if (generator.type === 'displacement') {
          const svg = generateDisplacementSvg(generator.id, generator.seed ?? 17);
          if (svg) { buf = Buffer.from(svg, 'utf8'); declaredMime = 'image/svg+xml'; }
        }
        if (!buf) {
          apiError(res, 404, 'GENERATOR_NOT_FOUND', `Generator ${generator.type}:${generator.id} not found.`);
          return;
        }
        record = await locker.pinBuffer({
          buffer: buf,
          kind: kind as MvV2AssetKind,
          declaredMimeType: declaredMime,
          provider: `generator:${generator.type}:${generator.id}`,
          pinned,
          license: license ?? { id: 'CC0-1.0', author: 'Moven Procedural', attributionRequired: false },
        });
      } else {
        apiError(res, 400, 'MISSING_SOURCE', 'Provide either "url" or "generator" to pin an asset.');
        return;
      }
      apiOk(res, locker.toResolvedEntry(record, slotId ?? record.sha256.slice(0, 12)));
    } catch (err) {
      apiError(res, 400, 'PIN_FAILED', err instanceof Error ? err.message : 'Failed to pin asset.');
    }
  });

  router.post('/api/v1/locker/upload', express.json({ limit: '50mb' }), async (req, res) => {
    const parsed = uploadBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      apiError(res, 400, 'INVALID_UPLOAD', 'Invalid upload payload. Expected { kind, dataBase64, ... }.', parsed.error.flatten());
      return;
    }
    try {
      const cleanB64 = parsed.data.dataBase64.replace(/^data:[^;]+;base64,/, '');
      const buffer = Buffer.from(cleanB64, 'base64');
      const locker = getSharedAssetLocker();
      const record = await locker.pinBuffer({
        buffer,
        kind: parsed.data.kind as MvV2AssetKind,
        declaredMimeType: parsed.data.mimeType,
        provider: 'local-upload',
        pinned: true,
        fontFamily: parsed.data.fontFamily,
        license: {
          id: parsed.data.licenseId ?? 'user-supplied',
          author: parsed.data.author ?? 'Local User',
          attributionRequired: false,
        },
      });
      apiOk(res, locker.toResolvedEntry(record, parsed.data.slotId ?? parsed.data.filename ?? record.sha256.slice(0, 12)));
    } catch (err) {
      apiError(res, 400, 'UPLOAD_FAILED', err instanceof Error ? err.message : 'Failed to store uploaded asset.');
    }
  });

  router.get('/api/v1/locker/:sha256', (req, res) => {
    const sha = String(req.params.sha256 || '').replace(/\.[a-z0-9]+$/i, '');
    if (!/^[a-f0-9]{64}$/i.test(sha)) {
      apiError(res, 400, 'INVALID_SHA256', 'Expected a 64-character hex SHA-256 hash.');
      return;
    }
    const locker = getSharedAssetLocker();
    const found = locker.getBlobFilePath(sha);
    if (!found) {
      apiError(res, 404, 'BLOB_NOT_FOUND', `Asset "${sha}" not found in locker.`);
      return;
    }
    const { record, fullPath } = found;
    const etag = `"${record.sha256}"`;
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', record.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (req.headers['if-none-match'] === etag && !req.headers.range) {
      res.status(304).end();
      return;
    }

    const stat = fs.statSync(fullPath);
    const total = stat.size;
    const rangeResult = parseHttpRangeHeader(
      typeof req.headers.range === 'string' ? req.headers.range : undefined,
      total,
    );
    if (rangeResult === 'unsatisfiable') {
      res.setHeader('Content-Range', `bytes */${total}`);
      res.status(416).end();
      return;
    }
    if (rangeResult) {
      const { start, end } = rangeResult;
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', String(end - start + 1));
      fs.createReadStream(fullPath, { start, end }).pipe(res);
      return;
    }
    res.setHeader('Content-Length', String(total));
    fs.createReadStream(fullPath).pipe(res);
  });

  router.delete('/api/v1/locker/:sha256', (req, res) => {
    const sha = String(req.params.sha256 || '').toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(sha)) {
      apiError(res, 400, 'INVALID_SHA256', 'Expected a 64-character hex SHA-256 hash.');
      return;
    }
    const result = getSharedAssetLocker().unpin(sha, true);
    if (!result.ok) {
      apiError(res, 404, 'BLOB_NOT_FOUND', `Asset "${sha}" not found in locker.`);
      return;
    }
    apiOk(res, result);
  });

  router.post('/api/v1/locker/gc', (req, res) => {
    const targetBytes =
      req.body && typeof req.body.targetBytes === 'number' && req.body.targetBytes >= 0
        ? req.body.targetBytes
        : undefined;
    const result = getSharedAssetLocker().gc(targetBytes);
    apiOk(res, result);
  });

  router.post('/api/v1/resolve-slots', async (req, res) => {
    const parsed = resolveSlotsBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      apiError(res, 400, 'INVALID_RESOLVE_BODY', 'Invalid resolve-slots request body.', parsed.error.flatten());
      return;
    }
    try {
      const result = await resolveSlotsForProgram(parsed.data.mv2 as unknown as MvProgramV2, {
        searchIndex,
        locker: getSharedAssetLocker(),
        includeLive: parsed.data.includeLive,
        offlineOnly: parsed.data.offlineOnly,
        commercialSafeOnly: parsed.data.commercialSafeOnly,
        useFileUris: parsed.data.useFileUris,
        liveTimeoutMs: parsed.data.liveTimeoutMs,
      });
      const creditsMarkdown = formatCreditsMarkdown(
        String((parsed.data.mv2 as { meta?: { title?: string } }).meta?.title ?? 'Moven Film'),
        result.credits,
      );
      apiOk(res, { ...result, creditsMarkdown });
    } catch (err) {
      apiError(res, 500, 'RESOLVE_FAILED', err instanceof Error ? err.message : 'Slot resolution failed.');
    }
  });

  // Catch-all 404 for unknown /api/v1 routes
  router.use('/api/v1', (_req, res) => {
    apiError(res, 404, 'ENDPOINT_NOT_FOUND', 'API route does not exist. See /api/v1/openapi.json.');
  });

  return router;
}
