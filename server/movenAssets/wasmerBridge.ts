import { TtlLruCache } from './cache';
import { safeFetch } from './security';
import type { LiveAssetResult, ResourceItem } from './types';

export const DEFAULT_MOVEN_ASSETS_URL = 'https://moven-assets.wasmer.app';

export function getMovenAssetsBaseUrl(): string {
  const configured = (process.env.MOVEN_ASSETS_URL || '').trim().replace(/\/+$/, '');
  if (!configured) return DEFAULT_MOVEN_ASSETS_URL;
  try {
    const parsed = new URL(configured);
    if (parsed.protocol === 'https:') {
      return parsed.origin;
    }
  } catch {
    // Fallback to default HTTPS origin if env var is malformed
  }
  return DEFAULT_MOVEN_ASSETS_URL;
}

export interface WasmerHealthSnapshot {
  reachable: boolean;
  baseUrl: string;
  totalResources: number;
  zeroKeyProviders: number;
  configuredProviders: number;
  lastSyncAt: string | null;
  hydrationStats: Record<string, number>;
  latencyMs: number;
  checkedAt: string;
}

export interface WasmerEnvelope<T> {
  ok: boolean;
  data?: T;
  meta?: Record<string, unknown>;
  error?: { code: string; message: string };
}

const jsonCache = new TtlLruCache<unknown>(256, 3 * 60 * 1000);

async function fetchWasmerJson<T>(
  apiPath: string,
  options: { timeoutMs?: number; cacheTtlMs?: number; bypassCache?: boolean } = {},
): Promise<{ data: T; meta?: Record<string, unknown>; latencyMs: number } | null> {
  const baseUrl = getMovenAssetsBaseUrl();
  const fullUrl = `${baseUrl}${apiPath.startsWith('/') ? apiPath : `/${apiPath}`}`;
  const cacheKey = fullUrl;

  if (!options.bypassCache) {
    const cached = jsonCache.get(cacheKey) as { data: T; meta?: Record<string, unknown> } | undefined;
    if (cached) {
      return { ...cached, latencyMs: 0 };
    }
  }

  const started = performance.now();
  try {
    const res = await safeFetch(fullUrl, {
      timeoutMs: options.timeoutMs ?? 5500,
      maxBytes: 4 * 1024 * 1024,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const parsed = JSON.parse(res.buffer.toString('utf-8')) as WasmerEnvelope<T>;
    if (!parsed || !parsed.ok || parsed.data === undefined) return null;

    const payload = { data: parsed.data, meta: parsed.meta };
    jsonCache.set(cacheKey, payload, options.cacheTtlMs ?? 3 * 60 * 1000);
    return { ...payload, latencyMs: Math.round(performance.now() - started) };
  } catch {
    return null;
  }
}

export async function getWasmerHealth(bypassCache = false): Promise<WasmerHealthSnapshot> {
  const baseUrl = getMovenAssetsBaseUrl();
  const res = await fetchWasmerJson<{
    totalResources?: number;
    zeroKeyProviders?: number;
    configuredProviders?: number;
    lastSyncAt?: string;
    hydrationStats?: Record<string, number>;
  }>('/api/v1/health', { timeoutMs: 4500, cacheTtlMs: 60_000, bypassCache });

  if (!res) {
    return {
      reachable: false,
      baseUrl,
      totalResources: 0,
      zeroKeyProviders: 0,
      configuredProviders: 0,
      lastSyncAt: null,
      hydrationStats: {},
      latencyMs: 0,
      checkedAt: new Date().toISOString(),
    };
  }

  return {
    reachable: true,
    baseUrl,
    totalResources: Number(res.data.totalResources ?? 0),
    zeroKeyProviders: Number(res.data.zeroKeyProviders ?? 0),
    configuredProviders: Number(res.data.configuredProviders ?? 0),
    lastSyncAt: res.data.lastSyncAt ?? null,
    hydrationStats: res.data.hydrationStats ?? {},
    latencyMs: res.latencyMs,
    checkedAt: new Date().toISOString(),
  };
}

export async function searchWasmerCatalog(queryString: string): Promise<{
  items: ResourceItem[];
  meta?: Record<string, unknown>;
} | null> {
  const qs = queryString.startsWith('?') ? queryString : `?${queryString}`;
  const res = await fetchWasmerJson<ResourceItem[]>(`/api/v1/search${qs}`, {
    timeoutMs: 5000,
    cacheTtlMs: 60_000,
  });
  if (!res || !Array.isArray(res.data)) return null;
  return { items: res.data, meta: res.meta };
}

export async function getWasmerResourceById(id: string): Promise<ResourceItem | null> {
  const res = await fetchWasmerJson<ResourceItem>(`/api/v1/resources/${encodeURIComponent(id)}`, {
    timeoutMs: 4500,
    cacheTtlMs: 5 * 60 * 1000,
  });
  return res?.data ?? null;
}

export async function searchWasmerLiveProvider(
  provider: string,
  q: string,
  limit = 10,
  page = 1,
  extra: { type?: string; prefix?: string } = {},
): Promise<{ items: LiveAssetResult[]; meta?: Record<string, unknown> } | null> {
  const params = new URLSearchParams({
    q,
    limit: String(limit),
    page: String(page),
  });
  if (extra.type) params.set('type', extra.type);
  if (extra.prefix) params.set('prefix', extra.prefix);

  const res = await fetchWasmerJson<LiveAssetResult[]>(
    `/api/v1/live/${encodeURIComponent(provider)}?${params.toString()}`,
    { timeoutMs: 8000, cacheTtlMs: 2 * 60 * 1000 },
  );
  if (!res || !Array.isArray(res.data)) return null;
  return { items: res.data, meta: res.meta };
}

export async function fetchWasmerBundle(params: {
  prompt: string;
  mood: 'cinematic' | 'clean' | 'energetic' | 'minimal' | 'editorial' | 'dark';
  aspectRatio: '16:9' | '9:16' | '1:1' | '4:5';
  hex: string;
  durationSec?: number;
  includeLive?: boolean;
}): Promise<Record<string, unknown> | null> {
  const qs = new URLSearchParams({
    prompt: params.prompt,
    mood: params.mood,
    aspectRatio: params.aspectRatio,
    hex: params.hex,
    includeLive: params.includeLive ? '1' : '0',
  });
  if (params.durationSec !== undefined) qs.set('durationSec', String(params.durationSec));
  const res = await fetchWasmerJson<Record<string, unknown>>(`/api/v1/bundle?${qs.toString()}`, {
    timeoutMs: 7000,
    cacheTtlMs: 2 * 60 * 1000,
  });
  return res?.data ?? null;
}

/**
 * Pulls a representative slice of live hydrated catalog resources from moven-assets.wasmer.app
 * so our local search index immediately reflects the live deployed archive even on cold boot.
 */
export async function syncCatalogFromWasmer(limitPerCategory = 200): Promise<{
  items: ResourceItem[];
  stats: Record<string, number>;
  lastSyncAt: string | null;
} | null> {
  const health = await getWasmerHealth(true);
  if (!health.reachable) return null;

  const categories = [
    'sound',
    'visuals',
    'typography-color',
    'textures-overlays',
    '3d-assets',
    'presets-plugins',
    'planning',
  ];

  const batches = await Promise.allSettled(
    categories.map((cat) =>
      fetchWasmerJson<ResourceItem[]>(`/api/v1/search?category=${encodeURIComponent(cat)}&limit=${limitPerCategory}`, {
        timeoutMs: 7000,
        bypassCache: true,
      }),
    ),
  );

  const items: ResourceItem[] = [];
  const seen = new Set<string>();
  for (const batch of batches) {
    if (batch.status === 'fulfilled' && batch.value && Array.isArray(batch.value.data)) {
      for (const item of batch.value.data) {
        if (item?.id && !seen.has(item.id)) {
          seen.add(item.id);
          items.push(item);
        }
      }
    }
  }

  if (items.length === 0) return null;
  return {
    items,
    stats: health.hydrationStats,
    lastSyncAt: health.lastSyncAt,
  };
}
