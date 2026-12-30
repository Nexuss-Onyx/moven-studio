import { safeFetch } from './security';
import { TtlLruCache } from './cache';
import type { LiveAssetResult, ProviderStatus } from './types';

const liveCache = new TtlLruCache<LiveAssetResult[]>(300, 5 * 60 * 1000);

let openverseTokenCache: { token: string; expiresAt: number } | null = null;

async function getOpenverseAuthHeaders(): Promise<Record<string, string>> {
  const clientId = process.env.OPENVERSE_CLIENT_ID;
  const clientSecret = process.env.OPENVERSE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return {};

  if (openverseTokenCache && openverseTokenCache.expiresAt > Date.now() + 60_000) {
    return { Authorization: `Bearer ${openverseTokenCache.token}` };
  }

  try {
    const body = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'client_credentials',
    });
    const res = await fetch('https://api.openverse.org/v1/auth_tokens/token/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Moven/1.0 (FOSS Motion Design Resource Archive)',
      },
      body: body.toString(),
    });
    if (!res.ok) return {};
    const data = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token) return {};
    const ttlMs = (data.expires_in ?? 3600) * 1000;
    openverseTokenCache = {
      token: data.access_token,
      expiresAt: Date.now() + ttlMs,
    };
    return { Authorization: `Bearer ${data.access_token}` };
  } catch {
    return {};
  }
}

export function getProviderStatuses(): ProviderStatus[] {
  return [
    {
      id: 'openverse-audio',
      name: 'Openverse Audio',
      category: 'sound',
      accessTier: 'free-no-key',
      requiresKey: false,
      configured: true,
      baseUrl: 'https://api.openverse.org/v1/audio/',
      description: 'Zero-key search for CC0/CC-BY music, SFX, foley, and ambience with direct audio URLs.',
    },
    {
      id: 'openverse-images',
      name: 'Openverse Images',
      category: 'visuals',
      accessTier: 'free-no-key',
      requiresKey: false,
      configured: true,
      baseUrl: 'https://api.openverse.org/v1/images/',
      description: 'Zero-key search across millions of Creative Commons photos and illustrations.',
    },
    {
      id: 'iconify',
      name: 'Iconify Icons',
      category: 'visuals',
      accessTier: 'free-no-key',
      requiresKey: false,
      configured: true,
      baseUrl: 'https://api.iconify.design/search',
      description: 'Live search across 200,000+ open-source vector SVG icons with instant fetch URLs.',
    },
    {
      id: 'fontsource',
      name: 'Fontsource Fonts',
      category: 'typography-color',
      accessTier: 'free-no-key',
      requiresKey: false,
      configured: true,
      baseUrl: 'https://api.fontsource.org/v1/fonts',
      description: 'Open-source static and variable font directory with metadata and CDN subsets.',
    },
    {
      id: 'ambientcg',
      name: 'ambientCG PBR',
      category: 'textures-overlays',
      accessTier: 'free-no-key',
      requiresKey: false,
      configured: true,
      baseUrl: 'https://ambientcg.com/api/v2/full_json',
      description: 'Public-domain CC0 PBR textures, paper grain, surfaces, and decals with ZIP downloads.',
    },
    {
      id: 'polyhaven',
      name: 'Poly Haven 3D',
      category: '3d-assets',
      accessTier: 'free-no-key',
      requiresKey: false,
      configured: true,
      baseUrl: 'https://api.polyhaven.com/assets',
      description: 'CC0 studio HDRIs, photogrammetry 3D models, and seamless PBR textures.',
    },
    {
      id: 'archive-audio',
      name: 'Internet Archive Audio',
      category: 'sound',
      accessTier: 'free-no-key',
      requiresKey: false,
      configured: true,
      baseUrl: 'https://archive.org/advancedsearch.php',
      description: 'Zero-key public-domain music, ambience, foley, field recordings, and sound effects.',
    },
    {
      id: 'archive-video',
      name: 'Internet Archive Video',
      category: 'visuals',
      accessTier: 'free-no-key',
      requiresKey: false,
      configured: true,
      baseUrl: 'https://archive.org/advancedsearch.php',
      description: 'Zero-key public-domain archival stock footage and motion clips (backup to Pixabay/Pexels).',
    },
    {
      id: 'wikimedia',
      name: 'Wikimedia Commons',
      category: 'visuals',
      accessTier: 'free-no-key',
      requiresKey: false,
      configured: true,
      baseUrl: 'https://commons.wikimedia.org/w/api.php',
      description: 'Zero-key CC0/CC-BY high-res photos, transparent PNG cutouts, vector diagrams, and video.',
    },
    {
      id: 'dicebear',
      name: 'DiceBear Vector Shapes',
      category: 'visuals',
      accessTier: 'free-no-key',
      requiresKey: false,
      configured: true,
      baseUrl: 'https://api.dicebear.com/9.x/shapes/svg',
      description: 'Instant deterministic SVG abstract geometric shapes, icons, and avatar placeholders.',
    },
    {
      id: 'thecolorapi',
      name: 'TheColorAPI Schemes',
      category: 'typography-color',
      accessTier: 'free-no-key',
      requiresKey: false,
      configured: true,
      baseUrl: 'https://www.thecolorapi.com/scheme',
      description: 'Zero-key live color harmony scheme generator returning hex, RGB, HSL, and names.',
    },
    {
      id: 'jamendo',
      name: 'Jamendo Music',
      category: 'sound',
      accessTier: 'free-key-required',
      requiresKey: true,
      keyEnvVar: 'JAMENDO_CLIENT_ID',
      configured: Boolean(process.env.JAMENDO_CLIENT_ID),
      baseUrl: 'https://api.jamendo.com/v3.0/tracks/',
      description: 'Optional free-key music API for mood/tempo-tagged instrumental background tracks.',
    },
    {
      id: 'freesound',
      name: 'Freesound SFX',
      category: 'sound',
      accessTier: 'free-key-required',
      requiresKey: true,
      keyEnvVar: 'FREESOUND_API_KEY',
      configured: Boolean(process.env.FREESOUND_API_KEY),
      baseUrl: 'https://freesound.org/apiv2/search/text/',
      description: 'Optional free-key SFX archive for whooshes, clicks, risers, foley, and ambience.',
    },
    {
      id: 'pexels',
      name: 'Pexels Video & Photo',
      category: 'visuals',
      accessTier: 'free-key-required',
      requiresKey: true,
      keyEnvVar: 'PEXELS_API_KEY',
      configured: Boolean(process.env.PEXELS_API_KEY),
      baseUrl: 'https://api.pexels.com/videos/search',
      description: 'Optional free-key stock video footage and photography connector.',
    },
    {
      id: 'pixabay',
      name: 'Pixabay Video & Vector',
      category: 'visuals',
      accessTier: 'free-key-required',
      requiresKey: true,
      keyEnvVar: 'PIXABAY_API_KEY',
      configured: Boolean(process.env.PIXABAY_API_KEY),
      baseUrl: 'https://pixabay.com/api/videos/',
      description: 'Optional free-key stock videos, green-screen clips, photos, and vectors.',
    },
    {
      id: 'unsplash',
      name: 'Unsplash Photos',
      category: 'visuals',
      accessTier: 'free-key-required',
      requiresKey: true,
      keyEnvVar: 'UNSPLASH_ACCESS_KEY',
      configured: Boolean(process.env.UNSPLASH_ACCESS_KEY),
      baseUrl: 'https://api.unsplash.com/search/photos',
      description: 'Optional free-key editorial and product photography connector.',
    },
  ];
}

export async function searchLiveProvider(
  provider: string,
  q: string,
  limit = 12,
  page = 1,
  extra: { type?: string; prefix?: string } = {},
): Promise<{ items: LiveAssetResult[]; cached: boolean; keyRequired?: boolean; envVar?: string }> {
  const safeLimit = Math.min(Math.max(limit, 1), 40);
  const safePage = Math.min(Math.max(page, 1), 50);
  const cacheKey = `${provider}|${q.toLowerCase()}|${safeLimit}|${safePage}|${extra.type ?? ''}|${extra.prefix ?? ''}`;

  const hit = liveCache.get(cacheKey);
  if (hit) {
    return { items: hit, cached: true };
  }

  let items: LiveAssetResult[] = [];

  switch (provider) {
    case 'openverse-audio': {
      const url = `https://api.openverse.org/v1/audio/?q=${encodeURIComponent(q)}&page_size=${safeLimit}&page=${safePage}`;
      const authHeaders = await getOpenverseAuthHeaders();
      const res = await safeFetch(url, { headers: authHeaders });
      if (!res.ok) throw new Error(`Openverse Audio returned HTTP ${res.status}`);
      const json = JSON.parse(res.buffer.toString('utf-8')) as { results?: Array<Record<string, unknown>> };
      items = (json.results ?? []).map((r) => ({
        id: String(r.id ?? ''),
        title: String(r.title ?? 'Untitled Audio'),
        provider: 'openverse-audio',
        category: 'sound',
        kind: 'audio',
        license: String(r.license ? `CC-${String(r.license).toUpperCase()}` : 'CC'),
        creator: r.creator ? String(r.creator) : undefined,
        url: String(r.foreign_landing_url ?? r.url ?? ''),
        downloadUrl: r.url ? String(r.url) : undefined,
        previewUrl: r.url ? String(r.url) : undefined,
        thumbnailUrl: r.thumbnail ? String(r.thumbnail) : undefined,
        durationSec: typeof r.duration === 'number' ? Math.round(r.duration / 100) / 10 : undefined,
        formats: r.filetype ? [String(r.filetype)] : ['mp3'],
        tags: Array.isArray(r.tags)
          ? r.tags.slice(0, 6).map((t) => String((t as { name?: string }).name ?? t))
          : [],
      }));
      break;
    }

    case 'openverse-images': {
      const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=${safeLimit}&page=${safePage}`;
      const authHeaders = await getOpenverseAuthHeaders();
      const res = await safeFetch(url, { headers: authHeaders });
      if (!res.ok) throw new Error(`Openverse Images returned HTTP ${res.status}`);
      const json = JSON.parse(res.buffer.toString('utf-8')) as { results?: Array<Record<string, unknown>> };
      items = (json.results ?? []).map((r) => ({
        id: String(r.id ?? ''),
        title: String(r.title ?? 'Untitled Image'),
        provider: 'openverse-images',
        category: 'visuals',
        kind: 'image',
        license: String(r.license ? `CC-${String(r.license).toUpperCase()}` : 'CC'),
        creator: r.creator ? String(r.creator) : undefined,
        url: String(r.foreign_landing_url ?? r.url ?? ''),
        downloadUrl: r.url ? String(r.url) : undefined,
        previewUrl: r.thumbnail ? String(r.thumbnail) : r.url ? String(r.url) : undefined,
        thumbnailUrl: r.thumbnail ? String(r.thumbnail) : undefined,
        width: typeof r.width === 'number' ? r.width : undefined,
        height: typeof r.height === 'number' ? r.height : undefined,
        formats: r.filetype ? [String(r.filetype)] : ['jpg'],
      }));
      break;
    }

    case 'iconify': {
      const prefixParam = extra.prefix ? `&prefix=${encodeURIComponent(extra.prefix)}` : '';
      const url = `https://api.iconify.design/search?query=${encodeURIComponent(q)}&limit=${safeLimit}${prefixParam}`;
      const res = await safeFetch(url);
      if (!res.ok) throw new Error(`Iconify returned HTTP ${res.status}`);
      const json = JSON.parse(res.buffer.toString('utf-8')) as { icons?: string[] };
      items = (json.icons ?? []).slice(0, safeLimit).map((fullName) => {
        const [prefix, name] = fullName.split(':');
        const svgUrl = `https://api.iconify.design/${prefix}/${name}.svg`;
        return {
          id: fullName,
          title: fullName,
          provider: 'iconify',
          category: 'visuals',
          kind: 'icon',
          license: 'Open Source (MIT/Apache/CC)',
          url: `https://icon-sets.iconify.design/${prefix}/${name}/`,
          downloadUrl: svgUrl,
          previewUrl: svgUrl,
          thumbnailUrl: svgUrl,
          formats: ['svg'],
          tags: [prefix, name],
        };
      });
      break;
    }

    case 'ambientcg': {
      const url = `https://ambientcg.com/api/v2/full_json?q=${encodeURIComponent(q)}&limit=${safeLimit}&offset=${(safePage - 1) * safeLimit}&include=imageData,downloadData`;
      const res = await safeFetch(url, { timeoutMs: 10000, maxBytes: 4 * 1024 * 1024 });
      if (!res.ok) throw new Error(`ambientCG returned HTTP ${res.status}`);
      const json = JSON.parse(res.buffer.toString('utf-8')) as {
        foundAssets?: Array<{
          assetId: string;
          displayName?: string;
          dataType?: string;
          tags?: string[];
          previewImage?: Record<string, string>;
          downloadFolders?: {
            default?: {
              downloadFiletypeCategories?: {
                zip?: {
                  downloads?: Array<{ fullDownloadPath?: string; attribute?: string }>;
                };
              };
            };
          };
        }>;
      };
      items = (json.foundAssets ?? []).map((a) => {
        const thumb =
          a.previewImage?.['512-PNG'] ||
          a.previewImage?.['256-PNG'] ||
          a.previewImage?.['512-JPG-FFFFFF'] ||
          Object.values(a.previewImage ?? {})[0];
        const zipList = a.downloadFolders?.default?.downloadFiletypeCategories?.zip?.downloads ?? [];
        const dl = zipList.find((z) => z.attribute?.includes('1K')) ?? zipList[0];
        return {
          id: a.assetId,
          title: a.displayName || a.assetId,
          provider: 'ambientcg',
          category: 'textures-overlays',
          kind: 'texture',
          license: 'CC0-1.0',
          url: `https://ambientcg.com/view?id=${encodeURIComponent(a.assetId)}`,
          downloadUrl: dl?.fullDownloadPath,
          previewUrl: thumb,
          thumbnailUrl: thumb,
          formats: ['png', 'jpg', 'zip'],
          tags: (a.tags ?? []).slice(0, 6),
        };
      });
      break;
    }

    case 'polyhaven': {
      const assetType =
        extra.type === 'models' || extra.type === 'textures' ? extra.type : 'hdris';
      const url = `https://api.polyhaven.com/assets?t=${assetType}`;
      const res = await safeFetch(url, { timeoutMs: 10000, maxBytes: 4 * 1024 * 1024 });
      if (!res.ok) throw new Error(`Poly Haven returned HTTP ${res.status}`);
      const map = JSON.parse(res.buffer.toString('utf-8')) as Record<
        string,
        { name?: string; categories?: string[]; tags?: string[]; thumbnail_url?: string }
      >;
      const qLower = q.toLowerCase();
      const matched = Object.entries(map).filter(([slug, e]) => {
        const blob = `${slug} ${e.name ?? ''} ${(e.categories ?? []).join(' ')} ${(e.tags ?? []).join(' ')}`.toLowerCase();
        return qLower === '*' || blob.includes(qLower);
      });
      items = matched.slice(0, safeLimit).map(([slug, e]) => ({
        id: slug,
        title: e.name || slug.replace(/_/g, ' '),
        provider: 'polyhaven',
        category: '3d-assets',
        kind: assetType === 'hdris' ? 'hdri' : assetType === 'models' ? '3d-model' : 'texture',
        license: 'CC0-1.0',
        url: `https://polyhaven.com/a/${slug}`,
        downloadUrl: `https://api.polyhaven.com/files/${slug}`,
        previewUrl: e.thumbnail_url || `https://cdn.polyhaven.com/asset_img/thumbs/${slug}.png?width=512`,
        thumbnailUrl: e.thumbnail_url || `https://cdn.polyhaven.com/asset_img/thumbs/${slug}.png?width=512`,
        formats: assetType === 'hdris' ? ['hdr', 'exr'] : assetType === 'models' ? ['gltf', 'blend'] : ['png', 'jpg'],
        tags: (e.categories ?? []).slice(0, 5),
      }));
      break;
    }

    case 'fontsource': {
      const url = 'https://api.fontsource.org/v1/fonts';
      const res = await safeFetch(url, { timeoutMs: 10000, maxBytes: 4 * 1024 * 1024 });
      if (!res.ok) throw new Error(`Fontsource returned HTTP ${res.status}`);
      const list = JSON.parse(res.buffer.toString('utf-8')) as Array<{
        id: string;
        family: string;
        category?: string;
        variable?: boolean;
        weights?: number[];
        license?: string;
      }>;
      const qLower = q.toLowerCase();
      items = list
        .filter((f) => `${f.id} ${f.family} ${f.category ?? ''}`.toLowerCase().includes(qLower))
        .slice(0, safeLimit)
        .map((f) => ({
          id: f.id,
          title: f.family,
          provider: 'fontsource',
          category: 'typography-color',
          kind: 'font',
          license: f.license ?? 'OFL-1.1',
          url: `https://fontsource.org/fonts/${f.id}`,
          downloadUrl: `https://api.fontsource.org/v1/fonts/${f.id}`,
          formats: ['woff2', 'css'],
          tags: [f.category ?? 'sans-serif', f.variable ? 'variable' : 'static'],
        }));
      break;
    }

    case 'jamendo': {
      const clientId = process.env.JAMENDO_CLIENT_ID;
      if (!clientId) return { items: [], cached: false, keyRequired: true, envVar: 'JAMENDO_CLIENT_ID' };
      const url = `https://api.jamendo.com/v3.0/tracks/?client_id=${encodeURIComponent(clientId)}&format=json&limit=${safeLimit}&search=${encodeURIComponent(q)}`;
      const res = await safeFetch(url);
      if (!res.ok) throw new Error(`Jamendo returned HTTP ${res.status}`);
      const json = JSON.parse(res.buffer.toString('utf-8')) as { results?: Array<Record<string, unknown>> };
      items = (json.results ?? []).map((r) => ({
        id: String(r.id ?? ''),
        title: String(r.name ?? 'Untitled Track'),
        provider: 'jamendo',
        category: 'sound',
        kind: 'audio',
        license: 'Creative Commons',
        creator: r.artist_name ? String(r.artist_name) : undefined,
        url: String(r.shareurl ?? ''),
        downloadUrl: r.audiodownload ? String(r.audiodownload) : undefined,
        previewUrl: r.audio ? String(r.audio) : undefined,
        thumbnailUrl: r.image ? String(r.image) : undefined,
        durationSec: typeof r.duration === 'number' ? r.duration : undefined,
        formats: ['mp3'],
      }));
      break;
    }

    case 'freesound': {
      const key = process.env.FREESOUND_API_KEY;
      if (!key) return { items: [], cached: false, keyRequired: true, envVar: 'FREESOUND_API_KEY' };
      const url = `https://freesound.org/apiv2/search/text/?query=${encodeURIComponent(q)}&page_size=${safeLimit}&fields=id,name,username,license,duration,previews,url,tags`;
      const res = await safeFetch(url, { headers: { Authorization: `Token ${key}` } });
      if (!res.ok) throw new Error(`Freesound returned HTTP ${res.status}`);
      const json = JSON.parse(res.buffer.toString('utf-8')) as { results?: Array<Record<string, unknown>> };
      items = (json.results ?? []).map((r) => {
        const previews = r.previews as Record<string, string> | undefined;
        return {
          id: String(r.id ?? ''),
          title: String(r.name ?? 'Sound Effect'),
          provider: 'freesound',
          category: 'sound',
          kind: 'audio',
          license: String(r.license ?? 'CC'),
          creator: r.username ? String(r.username) : undefined,
          url: String(r.url ?? ''),
          previewUrl: previews?.['preview-hq-mp3'] || previews?.['preview-lq-mp3'],
          downloadUrl: previews?.['preview-hq-mp3'],
          durationSec: typeof r.duration === 'number' ? Math.round(r.duration * 10) / 10 : undefined,
          formats: ['mp3', 'wav'],
        };
      });
      break;
    }

    case 'pexels': {
      const key = process.env.PEXELS_API_KEY;
      if (!key) return { items: [], cached: false, keyRequired: true, envVar: 'PEXELS_API_KEY' };
      const url = `https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}&per_page=${safeLimit}&page=${safePage}`;
      const res = await safeFetch(url, { headers: { Authorization: key } });
      if (!res.ok) throw new Error(`Pexels returned HTTP ${res.status}`);
      const json = JSON.parse(res.buffer.toString('utf-8')) as { videos?: Array<Record<string, unknown>> };
      items = (json.videos ?? []).map((v) => {
        const files = (v.video_files as Array<{ link: string; width: number; height: number }>) ?? [];
        const best = files[0];
        return {
          id: String(v.id ?? ''),
          title: `Pexels Clip #${v.id}`,
          provider: 'pexels',
          category: 'visuals',
          kind: 'image',
          license: 'Pexels Free License',
          url: String(v.url ?? ''),
          downloadUrl: best?.link,
          previewUrl: v.image ? String(v.image) : undefined,
          thumbnailUrl: v.image ? String(v.image) : undefined,
          durationSec: typeof v.duration === 'number' ? v.duration : undefined,
          width: best?.width,
          height: best?.height,
          formats: ['mp4'],
        };
      });
      break;
    }

    case 'pixabay': {
      const key = process.env.PIXABAY_API_KEY;
      if (!key) return { items: [], cached: false, keyRequired: true, envVar: 'PIXABAY_API_KEY' };
      const url = `https://pixabay.com/api/videos/?key=${encodeURIComponent(key)}&q=${encodeURIComponent(q)}&per_page=${Math.max(3, safeLimit)}&page=${safePage}`;
      const res = await safeFetch(url);
      if (!res.ok) throw new Error(`Pixabay returned HTTP ${res.status}`);
      const json = JSON.parse(res.buffer.toString('utf-8')) as { hits?: Array<Record<string, unknown>> };
      items = (json.hits ?? []).map((h) => {
        const videos = h.videos as Record<string, { url?: string }> | undefined;
        return {
          id: String(h.id ?? ''),
          title: String(h.tags ?? `Pixabay #${h.id}`),
          provider: 'pixabay',
          category: 'visuals',
          kind: 'image',
          license: 'Pixabay Content License',
          url: String(h.pageURL ?? ''),
          downloadUrl: videos?.medium?.url || videos?.small?.url,
          durationSec: typeof h.duration === 'number' ? h.duration : undefined,
          formats: ['mp4'],
        };
      });
      break;
    }

    case 'unsplash': {
      const key = process.env.UNSPLASH_ACCESS_KEY;
      if (!key) return { items: [], cached: false, keyRequired: true, envVar: 'UNSPLASH_ACCESS_KEY' };
      const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}&per_page=${safeLimit}&page=${safePage}`;
      const res = await safeFetch(url, { headers: { Authorization: `Client-ID ${key}` } });
      if (!res.ok) throw new Error(`Unsplash returned HTTP ${res.status}`);
      const json = JSON.parse(res.buffer.toString('utf-8')) as { results?: Array<Record<string, unknown>> };
      items = (json.results ?? []).map((u) => {
        const urls = u.urls as Record<string, string> | undefined;
        const links = u.links as Record<string, string> | undefined;
        return {
          id: String(u.id ?? ''),
          title: String(u.alt_description || u.description || 'Unsplash Photo'),
          provider: 'unsplash',
          category: 'visuals',
          kind: 'image',
          license: 'Unsplash License',
          url: links?.html || '',
          downloadUrl: urls?.full || urls?.regular,
          previewUrl: urls?.small || urls?.thumb,
          thumbnailUrl: urls?.thumb,
          width: typeof u.width === 'number' ? u.width : undefined,
          height: typeof u.height === 'number' ? u.height : undefined,
          formats: ['jpg'],
        };
      });
      break;
    }

    case 'archive-audio': {
      const term = q.trim() || 'ambience';
      const queryExpr = `mediatype:audio AND (${term}) AND -subject:audiobook AND -title:audiobook`;
      const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(queryExpr)}&fl[]=identifier,title,creator,licenseurl,subject,downloads&sort[]=downloads+desc&rows=${safeLimit}&page=${safePage}&output=json`;
      const res = await safeFetch(url, { timeoutMs: 10000 });
      if (!res.ok) throw new Error(`Internet Archive Audio returned HTTP ${res.status}`);
      const json = JSON.parse(res.buffer.toString('utf-8')) as {
        response?: { docs?: Array<Record<string, unknown>> };
      };
      items = (json.response?.docs ?? []).map((doc) => {
        const id = String(doc.identifier ?? '');
        const creator = Array.isArray(doc.creator)
          ? String(doc.creator[0] ?? '')
          : doc.creator
            ? String(doc.creator)
            : undefined;
        return {
          id,
          title: String(doc.title ?? id),
          provider: 'archive-audio',
          category: 'sound',
          kind: 'audio',
          license: doc.licenseurl ? String(doc.licenseurl) : 'Public Domain / Archive.org',
          creator,
          url: `https://archive.org/details/${encodeURIComponent(id)}`,
          downloadUrl: `https://archive.org/download/${encodeURIComponent(id)}`,
          previewUrl: `https://archive.org/embed/${encodeURIComponent(id)}`,
          formats: ['mp3', 'ogg', 'flac'],
          tags: Array.isArray(doc.subject)
            ? doc.subject.slice(0, 6).map((s) => String(s))
            : doc.subject
              ? [String(doc.subject)]
              : ['audio', 'archive'],
        };
      });
      break;
    }

    case 'archive-video': {
      const term = q.trim() || 'motion';
      const queryExpr = `mediatype:movies AND (${term})`;
      const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(queryExpr)}&fl[]=identifier,title,creator,licenseurl,subject,downloads&sort[]=downloads+desc&rows=${safeLimit}&page=${safePage}&output=json`;
      const res = await safeFetch(url, { timeoutMs: 10000 });
      if (!res.ok) throw new Error(`Internet Archive Video returned HTTP ${res.status}`);
      const json = JSON.parse(res.buffer.toString('utf-8')) as {
        response?: { docs?: Array<Record<string, unknown>> };
      };
      items = (json.response?.docs ?? []).map((doc) => {
        const id = String(doc.identifier ?? '');
        const creator = Array.isArray(doc.creator)
          ? String(doc.creator[0] ?? '')
          : doc.creator
            ? String(doc.creator)
            : undefined;
        return {
          id,
          title: String(doc.title ?? id),
          provider: 'archive-video',
          category: 'visuals',
          kind: 'video',
          license: doc.licenseurl ? String(doc.licenseurl) : 'Public Domain / Archive.org',
          creator,
          url: `https://archive.org/details/${encodeURIComponent(id)}`,
          downloadUrl: `https://archive.org/download/${encodeURIComponent(id)}`,
          thumbnailUrl: `https://archive.org/services/img/${encodeURIComponent(id)}`,
          previewUrl: `https://archive.org/services/img/${encodeURIComponent(id)}`,
          formats: ['mp4', 'webm'],
          tags: Array.isArray(doc.subject)
            ? doc.subject.slice(0, 6).map((s) => String(s))
            : ['video', 'stock', 'archive'],
        };
      });
      break;
    }

    case 'wikimedia': {
      const offset = (safePage - 1) * safeLimit;
      const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(q)}&gsrlimit=${safeLimit}&gsroffset=${offset}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=640&format=json`;
      const res = await safeFetch(url, { timeoutMs: 10000 });
      if (!res.ok) throw new Error(`Wikimedia Commons returned HTTP ${res.status}`);
      const json = JSON.parse(res.buffer.toString('utf-8')) as {
        error?: { code?: string; info?: string };
        query?: {
          pages?: Record<
            string,
            {
              pageid?: number;
              title?: string;
              imageinfo?: Array<{
                url?: string;
                thumburl?: string;
                descriptionurl?: string;
                width?: number;
                height?: number;
                mime?: string;
                extmetadata?: {
                  LicenseShortName?: { value?: string };
                  Artist?: { value?: string };
                };
              }>;
            }
          >;
        };
      };
      if (json.error) {
        // Hardened autonomous fallback: use Openverse Images when Wikimedia CirrusSearch is busy
        const fallback = await searchLiveProvider('openverse-images', q, safeLimit, safePage);
        items = fallback.items.map((it) => ({
          ...it,
          tags: [...(it.tags ?? []), 'fallback:openverse-images'],
        }));
        break;
      }
      const pages = Object.values(json.query?.pages ?? {});
      items = pages
        .map((p) => {
          const info = p.imageinfo?.[0];
          if (!info?.url) return null;
          const mime = info.mime ?? 'image/png';
          const cleanTitle = String(p.title ?? 'Wikimedia Asset').replace(/^File:/, '');
          const ext = mime.split('/')[1]?.replace('svg+xml', 'svg') || 'png';
          const kind = mime.startsWith('video/')
            ? ('video' as const)
            : mime.startsWith('audio/')
              ? ('audio' as const)
              : ('image' as const);
          return {
            id: String(p.pageid ?? cleanTitle),
            title: cleanTitle,
            provider: 'wikimedia',
            category: kind === 'audio' ? ('sound' as const) : ('visuals' as const),
            kind,
            license: info.extmetadata?.LicenseShortName?.value || 'CC / Wikimedia Commons',
            creator: info.extmetadata?.Artist?.value
              ? info.extmetadata.Artist.value.replace(/<[^>]*>/g, '').slice(0, 80)
              : undefined,
            url: info.descriptionurl || info.url,
            downloadUrl: info.url,
            previewUrl: info.thumburl || info.url,
            thumbnailUrl: info.thumburl || info.url,
            width: info.width,
            height: info.height,
            formats: [ext],
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null) as LiveAssetResult[];
      break;
    }

    case 'dicebear': {
      const styles = ['shapes', 'glass', 'rings', 'icons', 'identicon', 'initials'];
      const seedBase = q.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'moven';
      const count = Math.min(safeLimit, 12);
      items = Array.from({ length: count }, (_, idx) => {
        const style = styles[idx % styles.length];
        const seed = `${seedBase}-${idx + 1}`;
        const svgUrl = `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(seed)}`;
        return {
          id: `${style}-${seed}`,
          title: `DiceBear ${style} · ${seed}`,
          provider: 'dicebear',
          category: 'visuals',
          kind: 'icon',
          license: 'CC0-1.0 / MIT',
          url: svgUrl,
          downloadUrl: svgUrl,
          previewUrl: svgUrl,
          thumbnailUrl: svgUrl,
          formats: ['svg'],
          tags: ['svg', 'vector', 'abstract', 'shape', style],
        };
      });
      break;
    }

    case 'thecolorapi': {
      const cleaned = q.trim().replace(/[^0-9a-fA-F]/g, '').slice(0, 6);
      const hex = cleaned.length === 6 ? cleaned : '1d4ed8';
      const mode = extra.type || 'analogic';
      const safeMode = ['monochrome', 'monochrome-dark', 'monochrome-light', 'analogic', 'complement', 'analogic-complement', 'triad', 'quad'].includes(mode)
        ? mode
        : 'analogic';
      const url = `https://www.thecolorapi.com/scheme?hex=${hex}&mode=${safeMode}&count=${Math.min(Math.max(safeLimit, 3), 8)}`;
      const res = await safeFetch(url, { timeoutMs: 8000 });
      if (!res.ok) throw new Error(`TheColorAPI returned HTTP ${res.status}`);
      const json = JSON.parse(res.buffer.toString('utf-8')) as {
        colors?: Array<{
          hex?: { value?: string; clean?: string };
          name?: { value?: string };
          rgb?: { value?: string };
          hsl?: { value?: string };
          image?: { named?: string; bare?: string };
        }>;
      };
      items = (json.colors ?? []).map((c, idx) => {
        const val = c.hex?.value || '#1d4ed8';
        return {
          id: `color-${c.hex?.clean || idx}`,
          title: `${c.name?.value || val} (${val})`,
          provider: 'thecolorapi',
          category: 'typography-color',
          kind: 'palette',
          license: 'Public Free API',
          url: `https://www.thecolorapi.com/id?hex=${encodeURIComponent(c.hex?.clean || hex)}`,
          downloadUrl: c.image?.bare,
          previewUrl: c.image?.named || c.image?.bare,
          thumbnailUrl: c.image?.bare,
          formats: ['json', 'svg', 'png'],
          tags: [safeMode, val.toLowerCase()],
          metadata: {
            hex: val,
            rgb: c.rgb?.value ?? '',
            hsl: c.hsl?.value ?? '',
          },
        };
      });
      break;
    }

    default:
      throw new Error(`Unknown live provider "${provider}".`);
  }

  liveCache.set(cacheKey, items);
  return { items, cached: false };
}

const polyFilesCache = new TtlLruCache<Record<string, unknown>>(120, 15 * 60 * 1000);

export async function resolvePolyHavenFiles(
  slug: string,
): Promise<{ slug: string; cached: boolean; files: Record<string, unknown> }> {
  const safeSlug = slug.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeSlug) throw new Error('Invalid Poly Haven asset slug.');
  const cached = polyFilesCache.get(safeSlug);
  if (cached) return { slug: safeSlug, cached: true, files: cached };

  const res = await safeFetch(`https://api.polyhaven.com/files/${encodeURIComponent(safeSlug)}`, {
    timeoutMs: 10000,
    maxBytes: 2 * 1024 * 1024,
  });
  if (!res.ok) throw new Error(`Poly Haven files returned HTTP ${res.status} for "${safeSlug}".`);
  const files = JSON.parse(res.buffer.toString('utf-8')) as Record<string, unknown>;
  polyFilesCache.set(safeSlug, files);
  return { slug: safeSlug, cached: false, files };
}
