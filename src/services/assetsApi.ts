/**
 * Typed frontend client for the integrated Moven Assets API (/api/v1/*).
 * Backed locally by server/movenAssets/* and synced live with https://moven-assets.wasmer.app.
 */

export type AssetMood = 'cinematic' | 'clean' | 'energetic' | 'minimal' | 'editorial' | 'dark';

export interface AssetEnvelope<T> {
  ok: boolean;
  data: T;
  meta?: Record<string, unknown>;
  error?: { code: string; message: string; details?: unknown };
}

export interface MovenAssetResource {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  kind: string;
  source: string;
  description: string;
  url: string;
  downloadUrl?: string;
  previewUrl?: string;
  license: string;
  requiresKey: boolean;
  isLiveFetchable: boolean;
  tags: string[];
  metadata?: Record<string, unknown>;
}

export interface MovenLiveAssetItem {
  id: string;
  provider: string;
  title: string;
  url: string;
  downloadUrl?: string;
  previewUrl?: string;
  license?: string;
  author?: string;
  durationSec?: number;
  metadata?: Record<string, unknown>;
}

export interface MovenAssetBundle {
  prompt: string;
  mood: AssetMood;
  aspectRatio: '16:9' | '9:16' | '1:1' | '4:5';
  durationSec: number;
  upstreamOrigin?: string;
  sound: {
    musicQuery: string;
    musicBackup: string;
    sfxWavs: {
      whoosh: string;
      impact: string;
      pop: string;
      click: string;
      chime: string;
    };
    foleyWavs: {
      paper: string;
      cloth: string;
    };
    ambienceWav: string;
    voiceoverPlan: {
      voice: string;
      wpm: number;
      estimatedDurationSec: number;
      wordCount: number;
      ssml: string;
      srt: string;
      vtt: string;
    };
  };
  visuals: {
    videoBackupUrl: string;
    pixabayVideoUrl: string;
    photosUrl: string;
    cutoutsUrl: string;
    vectorShapesUrl: string;
    sampleBrandIcon: MovenAssetResource | null;
    mockups: {
      phone: string;
      laptop: string;
      browser: string;
    };
    backgroundSvg: string;
    patternSvg: string;
  };
  typographyColor: {
    headlineFont: MovenAssetResource | null;
    variableFont: MovenAssetResource | null;
    palette: {
      baseHex: string;
      mode: string;
      roles: {
        primary: string;
        secondary: string;
        accent: string;
        background: string;
        surface: string;
        text: string;
      };
    };
    sampleGradient: MovenAssetResource | null;
    lutCubeUrl: string;
    lutFfmpeg: string;
  };
  texturesOverlays: {
    grainSvg: string;
    lightLeakOrGlowSvg: string;
    dustParticlesSvg: string;
    smokeOverlaySvg: string;
    displacementSvg: string;
    pbrTextureSample: MovenAssetResource | null;
    glTransitionShader: MovenAssetResource | null;
  };
  assets3d: {
    hdriSample: MovenAssetResource | null;
    hdriResolver: string | null;
    modelSample: MovenAssetResource | null;
    materialSearchUrl: string;
  };
  motionPresets: {
    easingId: string;
    ffmpegXfade: string;
    ffmpegTransitionCmd: string;
  };
  live: Record<string, unknown>;
}

export interface MovenAssetsHealth {
  status: string;
  name: string;
  totalResources: number;
  localResources: number;
  categoriesCount: number;
  zeroKeyProviders: number;
  configuredProviders: number;
  lastSyncAt: string | null;
  wasmerUpstream: {
    reachable: boolean;
    baseUrl: string;
    totalResources: number;
    latencyMs: number;
  };
}

export interface MovenProviderStatus {
  id: string;
  name: string;
  category: string;
  accessTier: string;
  requiresKey: boolean;
  configured: boolean;
  baseUrl: string;
  description: string;
}

async function getAssetJson<T>(url: string): Promise<{ data: T; meta?: Record<string, unknown> }> {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  const body = (await res.json()) as AssetEnvelope<T>;
  if (!res.ok || !body.ok) {
    throw new Error(body.error?.message || `Moven Assets request failed (${res.status}).`);
  }
  return { data: body.data, meta: body.meta };
}

async function postAssetJson<T>(
  url: string,
  payload: unknown,
): Promise<{ data: T; meta?: Record<string, unknown> }> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = (await res.json()) as AssetEnvelope<T>;
  if (!res.ok || !body.ok) {
    throw new Error(body.error?.message || `Moven Assets request failed (${res.status}).`);
  }
  return { data: body.data, meta: body.meta };
}

export async function getAssetsHealthApi(): Promise<MovenAssetsHealth> {
  const { data } = await getAssetJson<MovenAssetsHealth>('/api/v1/health');
  return data;
}

export async function getAssetProvidersApi(): Promise<MovenProviderStatus[]> {
  const { data } = await getAssetJson<MovenProviderStatus[]>('/api/v1/providers');
  return data;
}

export async function getAssetCategoriesApi(): Promise<Array<Record<string, unknown>>> {
  const { data } = await getAssetJson<Array<Record<string, unknown>>>('/api/v1/categories');
  return data;
}

export async function searchAssetsApi(params: {
  q?: string;
  category?: string;
  kind?: string;
  noKeyOnly?: boolean;
  liveOnly?: boolean;
  limit?: number;
  offset?: number;
}): Promise<{ items: MovenAssetResource[]; meta?: Record<string, unknown> }> {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.category) qs.set('category', params.category);
  if (params.kind) qs.set('kind', params.kind);
  if (params.noKeyOnly) qs.set('noKeyOnly', '1');
  if (params.liveOnly) qs.set('liveOnly', '1');
  if (params.limit !== undefined) qs.set('limit', String(params.limit));
  if (params.offset !== undefined) qs.set('offset', String(params.offset));
  const { data, meta } = await getAssetJson<MovenAssetResource[]>(`/api/v1/search?${qs.toString()}`);
  return { items: data, meta };
}

export async function getAssetByIdApi(id: string): Promise<MovenAssetResource> {
  const { data } = await getAssetJson<MovenAssetResource>(`/api/v1/resources/${encodeURIComponent(id)}`);
  return data;
}

export async function searchLiveAssetProviderApi(
  provider: string,
  q: string,
  limit = 10,
  page = 1,
  extra: { type?: string; prefix?: string } = {},
): Promise<{ items: MovenLiveAssetItem[]; meta?: Record<string, unknown> }> {
  const qs = new URLSearchParams({ q, limit: String(limit), page: String(page) });
  if (extra.type) qs.set('type', extra.type);
  if (extra.prefix) qs.set('prefix', extra.prefix);
  const { data, meta } = await getAssetJson<MovenLiveAssetItem[]>(
    `/api/v1/live/${encodeURIComponent(provider)}?${qs.toString()}`,
  );
  return { items: data, meta };
}

export async function assembleShotKitBundleApi(params: {
  prompt: string;
  mood: AssetMood;
  aspectRatio: '16:9' | '9:16' | '1:1' | '4:5';
  hex: string;
  durationSec: number;
  includeLive?: boolean;
}): Promise<MovenAssetBundle> {
  const { data } = await postAssetJson<MovenAssetBundle>('/api/v1/bundle', params);
  return data;
}

export async function generateCaptionsApi(
  lines: Array<{ startSec: number; endSec: number; text: string }>,
  format: 'srt' | 'vtt' = 'vtt',
): Promise<string> {
  const res = await fetch('/api/v1/generators/captions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lines, format }),
  });
  if (!res.ok) {
    throw new Error(`Caption generation failed (${res.status}).`);
  }
  return res.text();
}

export async function resolvePolyHavenFilesApi(slug: string): Promise<Record<string, unknown>> {
  const { data } = await getAssetJson<Record<string, unknown>>(
    `/api/v1/3d/polyhaven/${encodeURIComponent(slug)}/files`,
  );
  return data;
}

export async function syncAssetsApi(): Promise<Record<string, unknown>> {
  const { data } = await postAssetJson<Record<string, unknown>>('/api/v1/sync', {});
  return data;
}

export function buildSafeProxyUrl(targetHttpsUrl: string): string {
  return `/api/v1/fetch?url=${encodeURIComponent(targetHttpsUrl)}`;
}

// ── Stage 2: Asset Locker & Slot Resolver clients ──────────────────────────

import type {
  AssetCreditRecord,
  MvProgramV2,
  MvV2AssetKind,
  ResolvedAssetEntry,
  ResolvedAssetManifest,
} from '../engine/mv/v2/schema';

export interface LockerBlobRecord {
  sha256: string;
  kind: MvV2AssetKind;
  mimeType: string;
  bytes: number;
  ext: string;
  provider: string;
  sourceUrl?: string;
  width?: number;
  height?: number;
  durationSec?: number;
  fps?: number;
  hasAlpha?: boolean;
  hasAudio?: boolean;
  codec?: string;
  sampleRate?: number;
  channels?: number;
  fontFamily?: string;
  sanitizedSvg?: string;
  svgPaths?: string[];
  pinned: boolean;
  license: {
    id: string;
    author?: string;
    sourceUrl?: string;
    attributionRequired: boolean;
    attributionText?: string;
  };
  fetchedAt: string;
  lastUsedAt: string;
}

export interface LockerListResult {
  items: LockerBlobRecord[];
  totalBytes: number;
  quotaBytes: number;
  pinnedCount: number;
}

export interface ResolveSlotsResponse {
  manifest: ResolvedAssetManifest;
  credits: AssetCreditRecord[];
  creditsMarkdown: string;
  diagnostics: Array<{ level: 'error' | 'warning' | 'info'; code: string; slotId: string; message: string }>;
  stats: {
    totalSlots: number;
    pinnedHits: number;
    searchHits: number;
    liveHits: number;
    proceduralHits: number;
    unresolvedErrors: number;
  };
}

export async function listLockerBlobsApi(kind?: MvV2AssetKind): Promise<LockerListResult> {
  const qs = kind ? `?kind=${encodeURIComponent(kind)}` : '';
  const { data, meta } = await getAssetJson<LockerBlobRecord[]>(`/api/v1/locker${qs}`);
  return {
    items: data,
    totalBytes: Number(meta?.totalBytes ?? 0),
    quotaBytes: Number(meta?.quotaBytes ?? 0),
    pinnedCount: Number(meta?.pinnedCount ?? 0),
  };
}

export async function pinLockerAssetApi(payload: {
  kind: MvV2AssetKind;
  url?: string;
  generator?: {
    type: 'lut' | 'sfx' | 'background' | 'overlay' | 'noise' | 'displacement';
    id: string;
    durationSec?: number;
    seed?: number;
    color?: string;
  };
  slotId?: string;
  provider?: string;
  pinned?: boolean;
  license?: {
    id: string;
    author?: string;
    sourceUrl?: string;
    attributionRequired?: boolean;
    attributionText?: string;
  };
}): Promise<ResolvedAssetEntry> {
  const { data } = await postAssetJson<ResolvedAssetEntry>('/api/v1/locker/pin', payload);
  return data;
}

export async function uploadLockerFileApi(payload: {
  kind: MvV2AssetKind;
  filename?: string;
  mimeType?: string;
  dataBase64: string;
  slotId?: string;
  fontFamily?: string;
  licenseId?: string;
  author?: string;
}): Promise<ResolvedAssetEntry> {
  const { data } = await postAssetJson<ResolvedAssetEntry>('/api/v1/locker/upload', payload);
  return data;
}

export async function deleteLockerBlobApi(sha256: string): Promise<{ ok: boolean }> {
  const res = await fetch(`/api/v1/locker/${encodeURIComponent(sha256)}`, {
    method: 'DELETE',
    headers: { Accept: 'application/json' },
  });
  const body = (await res.json()) as AssetEnvelope<{ ok: boolean }>;
  if (!res.ok || !body.ok) {
    throw new Error(body.error?.message || `Failed to delete blob (${res.status}).`);
  }
  return body.data;
}

export async function gcLockerBlobsApi(targetBytes?: number): Promise<{
  evictedCount: number;
  freedBytes: number;
  remainingBytes: number;
}> {
  const { data } = await postAssetJson<{
    evictedCount: number;
    freedBytes: number;
    remainingBytes: number;
  }>('/api/v1/locker/gc', targetBytes !== undefined ? { targetBytes } : {});
  return data;
}

export async function resolveSlotsApi(params: {
  mv2: MvProgramV2;
  includeLive?: boolean;
  offlineOnly?: boolean;
  commercialSafeOnly?: boolean;
}): Promise<ResolveSlotsResponse> {
  const { data } = await postAssetJson<ResolveSlotsResponse>('/api/v1/resolve-slots', params);
  return data;
}

