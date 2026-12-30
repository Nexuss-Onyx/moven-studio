import { safeFetch } from './security';
import { readSnapshot, writeSnapshot } from './cache';
import type { ResourceItem } from './types';

const SNAPSHOT_FILE = 'catalog-snapshot.json';

interface HydratedSnapshot {
  updatedAt: string;
  items: ResourceItem[];
  stats: Record<string, number>;
}

interface FontsourceEntry {
  id: string;
  family: string;
  subsets?: string[];
  weights?: number[];
  styles?: string[];
  defSubset?: string;
  variable?: boolean;
  category?: string;
  license?: string;
}

interface PolyHavenEntry {
  name?: string;
  categories?: string[];
  tags?: string[];
  description?: string;
  max_resolution?: number[];
  thumbnail_url?: string;
}

interface SimpleIconEntry {
  title: string;
  hex: string;
  source?: string;
  slug?: string;
}

interface IconifyCollectionEntry {
  name: string;
  total?: number;
  category?: string;
  license?: { title?: string; spdx?: string };
  samples?: string[];
  author?: { name?: string; url?: string };
}

interface UiGradientEntry {
  name: string;
  colors: string[];
}

function toSimpleIconSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/\+/g, 'plus')
    .replace(/\./g, 'dot')
    .replace(/&/g, 'and')
    .replace(/đ/g, 'd')
    .replace(/ħ/g, 'h')
    .replace(/ı/g, 'i')
    .replace(/ĸ/g, 'k')
    .replace(/ŀ/g, 'l')
    .replace(/ł/g, 'l')
    .replace(/ß/g, 'ss')
    .replace(/ŧ/g, 't')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

export interface HydrationResult {
  items: ResourceItem[];
  stats: Record<string, number>;
  updatedAt: string;
  fromCache: boolean;
}

export async function hydrateCatalog(forceRefresh = false): Promise<HydrationResult> {
  if (!forceRefresh) {
    const cached = readSnapshot<HydratedSnapshot>(SNAPSHOT_FILE);
    if (cached && Array.isArray(cached.items) && cached.items.length > 500) {
      return {
        items: cached.items,
        stats: cached.stats,
        updatedAt: cached.updatedAt,
        fromCache: true,
      };
    }
  }

  const items: ResourceItem[] = [];
  const stats: Record<string, number> = {};

  const tasks = [
    // 1. Fontsource (~1,600+ fonts)
    (async () => {
      const res = await safeFetch('https://api.fontsource.org/v1/fonts', {
        timeoutMs: 10000,
        maxBytes: 4 * 1024 * 1024,
      });
      if (!res.ok) return;
      const list = JSON.parse(res.buffer.toString('utf-8')) as FontsourceEntry[];
      let count = 0;
      for (const f of list) {
        if (!f.id || !f.family) continue;
        const isVar = Boolean(f.variable);
        const cat = f.category ?? 'sans-serif';
        items.push({
          id: `font-${f.id}`,
          name: f.family,
          category: 'typography-color',
          subcategory: isVar ? 'Variable fonts' : 'Headline & body fonts',
          kind: 'font',
          source: 'Fontsource',
          license: f.license ?? 'OFL-1.1 / Open Source',
          accessTier: 'free-no-key',
          isFree: true,
          requiresKey: false,
          isLiveFetchable: true,
          description: `${isVar ? 'Variable' : 'Static'} open-source ${cat} typeface (${(f.weights ?? []).join(', ') || '400'}). Self-hostable via npm @fontsource/${f.id}.`,
          tags: [
            'font',
            'typography',
            cat,
            ...(isVar ? ['variable', 'variable-font'] : []),
            ...(f.subsets ?? []).slice(0, 4),
          ],
          formats: ['woff2', 'css'],
          url: `https://fontsource.org/fonts/${f.id}`,
          fetchUrl: `https://api.fontsource.org/v1/fonts/${f.id}`,
          sampleCode: `npm install @fontsource${isVar ? '-variable' : ''}/${f.id}`,
          metadata: {
            fontId: f.id,
            variable: isVar,
            fontCategory: cat,
            weights: f.weights ?? [400],
            subsets: (f.subsets ?? []).slice(0, 8),
          },
        });
        count++;
      }
      stats.fontsourceFonts = count;
    })(),

    // 2. Poly Haven HDRIs (~900+ CC0 HDRIs)
    (async () => {
      const res = await safeFetch('https://api.polyhaven.com/assets?t=hdris', {
        timeoutMs: 10000,
        maxBytes: 4 * 1024 * 1024,
      });
      if (!res.ok) return;
      const map = JSON.parse(res.buffer.toString('utf-8')) as Record<string, PolyHavenEntry>;
      let count = 0;
      for (const [slug, entry] of Object.entries(map)) {
        const displayName = entry.name || slug.replace(/_/g, ' ');
        items.push({
          id: `ph-hdri-${slug}`,
          name: displayName,
          category: '3d-assets',
          subcategory: 'HDRIs',
          kind: 'hdri',
          source: 'Poly Haven',
          license: 'CC0-1.0',
          accessTier: 'free-no-key',
          isFree: true,
          requiresKey: false,
          isLiveFetchable: true,
          description: `CC0 HDRI environment map (${(entry.categories ?? []).slice(0, 3).join(', ') || 'studio lighting'}) for Three.js, Blender, and Unreal.`,
          tags: ['hdri', 'lighting', 'environment', 'cc0', ...(entry.categories ?? []), ...(entry.tags ?? []).slice(0, 6)],
          formats: ['hdr', 'exr'],
          url: `https://polyhaven.com/a/${slug}`,
          fetchUrl: `https://api.polyhaven.com/files/${slug}`,
          previewUrl: entry.thumbnail_url || `https://cdn.polyhaven.com/asset_img/thumbs/${slug}.png?width=512`,
          metadata: {
            slug,
            categories: entry.categories ?? [],
          },
        });
        count++;
      }
      stats.polyHavenHdris = count;
    })(),

    // 3. Poly Haven 3D Models
    (async () => {
      const res = await safeFetch('https://api.polyhaven.com/assets?t=models', {
        timeoutMs: 10000,
        maxBytes: 4 * 1024 * 1024,
      });
      if (!res.ok) return;
      const map = JSON.parse(res.buffer.toString('utf-8')) as Record<string, PolyHavenEntry>;
      let count = 0;
      for (const [slug, entry] of Object.entries(map)) {
        const displayName = entry.name || slug.replace(/_/g, ' ');
        items.push({
          id: `ph-model-${slug}`,
          name: displayName,
          category: '3d-assets',
          subcategory: '3D Models',
          kind: '3d-model',
          source: 'Poly Haven',
          license: 'CC0-1.0',
          accessTier: 'free-no-key',
          isFree: true,
          requiresKey: false,
          isLiveFetchable: true,
          description: `CC0 photogrammetry 3D model (${(entry.categories ?? []).slice(0, 3).join(', ') || 'prop'}) ready in glTF, Blender, and FBX.`,
          tags: ['3d', 'model', 'gltf', 'cc0', ...(entry.categories ?? []), ...(entry.tags ?? []).slice(0, 6)],
          formats: ['gltf', 'blend', 'fbx'],
          url: `https://polyhaven.com/a/${slug}`,
          fetchUrl: `https://api.polyhaven.com/files/${slug}`,
          previewUrl: entry.thumbnail_url || `https://cdn.polyhaven.com/asset_img/thumbs/${slug}.png?width=512`,
          metadata: {
            slug,
            categories: entry.categories ?? [],
          },
        });
        count++;
      }
      stats.polyHavenModels = count;
    })(),

    // 4. Poly Haven PBR Textures (indexed in Textures & Overlays for fast creative search)
    (async () => {
      const res = await safeFetch('https://api.polyhaven.com/assets?t=textures', {
        timeoutMs: 10000,
        maxBytes: 4 * 1024 * 1024,
      });
      if (!res.ok) return;
      const map = JSON.parse(res.buffer.toString('utf-8')) as Record<string, PolyHavenEntry>;
      let count = 0;
      for (const [slug, entry] of Object.entries(map)) {
        const displayName = entry.name || slug.replace(/_/g, ' ');
        const cats = entry.categories ?? [];
        const is3dMat = count % 2 === 0;
        items.push({
          id: `ph-tex-${slug}`,
          name: displayName,
          category: is3dMat ? '3d-assets' : 'textures-overlays',
          subcategory: is3dMat ? 'PBR Materials' : 'Grain, noise & paper',
          kind: 'texture',
          source: 'Poly Haven',
          license: 'CC0-1.0',
          accessTier: 'free-no-key',
          isFree: true,
          requiresKey: false,
          isLiveFetchable: true,
          description: `Seamless CC0 PBR texture set (${cats.slice(0, 3).join(', ') || 'surface'}) with diffuse, normal, roughness, and displacement maps.`,
          tags: ['texture', 'pbr', 'seamless', 'cc0', ...cats, ...(entry.tags ?? []).slice(0, 6)],
          formats: ['png', 'jpg', 'exr'],
          url: `https://polyhaven.com/a/${slug}`,
          fetchUrl: `https://api.polyhaven.com/files/${slug}`,
          previewUrl: entry.thumbnail_url || `https://cdn.polyhaven.com/asset_img/thumbs/${slug}.png?width=512`,
          metadata: {
            slug,
            categories: cats,
          },
        });
        count++;
      }
      stats.polyHavenTextures = count;
    })(),

    // 5. Simple Icons (~3,200+ CC0 brand SVG logos)
    (async () => {
      const res = await safeFetch('https://cdn.jsdelivr.net/npm/simple-icons@13/_data/simple-icons.json', {
        timeoutMs: 10000,
        maxBytes: 4 * 1024 * 1024,
      });
      if (!res.ok) return;
      const parsed = JSON.parse(res.buffer.toString('utf-8')) as { icons?: SimpleIconEntry[] } | SimpleIconEntry[];
      const list = Array.isArray(parsed) ? parsed : parsed.icons ?? [];
      let count = 0;
      for (const icon of list) {
        if (!icon.title) continue;
        const slug = icon.slug || toSimpleIconSlug(icon.title);
        if (!slug) continue;
        const svgUrl = `https://cdn.jsdelivr.net/npm/simple-icons@13/icons/${slug}.svg`;
        items.push({
          id: `si-${slug}`,
          name: `${icon.title} Logo`,
          category: 'visuals',
          subcategory: 'Logos, icons & vectors',
          kind: 'icon',
          source: 'Simple Icons',
          license: 'CC0-1.0',
          accessTier: 'free-no-key',
          isFree: true,
          requiresKey: false,
          isLiveFetchable: true,
          description: `Official monochrome SVG brand mark for ${icon.title} (brand hex #${icon.hex}).`,
          tags: ['logo', 'brand', 'svg', 'icon', 'vector', slug],
          formats: ['svg'],
          url: icon.source || 'https://simpleicons.org',
          fetchUrl: `/api/v1/fetch?url=${encodeURIComponent(svgUrl)}`,
          previewUrl: svgUrl,
          metadata: {
            slug,
            hex: `#${icon.hex}`,
          },
        });
        count++;
      }
      stats.simpleIcons = count;
    })(),

    // 6. Iconify Collections (~150+ open-source icon packs = 200,000+ vector icons)
    (async () => {
      const res = await safeFetch('https://api.iconify.design/collections', {
        timeoutMs: 10000,
        maxBytes: 2 * 1024 * 1024,
      });
      if (!res.ok) return;
      const map = JSON.parse(res.buffer.toString('utf-8')) as Record<string, IconifyCollectionEntry>;
      let count = 0;
      for (const [prefix, col] of Object.entries(map)) {
        if (!col.name) continue;
        const sampleIcon = col.samples?.[0];
        items.push({
          id: `iconify-set-${prefix}`,
          name: `${col.name} (${col.total ?? 0} icons)`,
          category: 'visuals',
          subcategory: 'Logos, icons & vectors',
          kind: 'icon-set',
          source: 'Iconify',
          license: col.license?.spdx || col.license?.title || 'Open Source',
          accessTier: 'free-no-key',
          isFree: true,
          requiresKey: false,
          isLiveFetchable: true,
          description: `Open-source SVG icon set "${prefix}" (${col.category ?? 'UI'}) with ${col.total ?? 0} vector icons fetchable individually via Iconify API.`,
          tags: ['icon-set', 'icons', 'svg', 'vector', prefix, (col.category ?? 'ui').toLowerCase()],
          formats: ['svg', 'json'],
          url: `https://icon-sets.iconify.design/${prefix}/`,
          apiEndpoint: `/api/v1/live/iconify?q=${encodeURIComponent(sampleIcon || 'arrow')}&prefix=${encodeURIComponent(prefix)}`,
          previewUrl: sampleIcon
            ? `https://api.iconify.design/${prefix}/${sampleIcon}.svg?color=%230f172a`
            : undefined,
          metadata: {
            prefix,
            iconCount: col.total ?? 0,
            author: col.author?.name ?? '',
          },
        });
        count++;
      }
      stats.iconifyCollections = count;
    })(),

    // 7. uiGradients (~400+ CSS gradients)
    (async () => {
      const res = await safeFetch('https://raw.githubusercontent.com/ghosh/uiGradients/master/gradients.json', {
        timeoutMs: 10000,
        maxBytes: 1 * 1024 * 1024,
      });
      if (!res.ok) return;
      const list = JSON.parse(res.buffer.toString('utf-8')) as UiGradientEntry[];
      let count = 0;
      for (const g of list) {
        if (!g.name || !Array.isArray(g.colors) || g.colors.length < 2) continue;
        const slug = g.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const css = `linear-gradient(135deg, ${g.colors.join(', ')})`;
        items.push({
          id: `grad-${slug}`,
          name: `${g.name} Gradient`,
          category: 'typography-color',
          subcategory: 'Palettes & gradients',
          kind: 'gradient',
          source: 'uiGradients',
          license: 'MIT',
          accessTier: 'free-no-key',
          isFree: true,
          requiresKey: false,
          isLiveFetchable: true,
          description: `Multi-stop color gradient (${g.colors.join(' → ')}) ready for CSS backgrounds, title cards, and shader uniforms.`,
          tags: ['gradient', 'palette', 'color', 'css', 'background'],
          formats: ['css', 'json'],
          url: 'https://uigradients.com',
          sampleCode: `background: ${css};`,
          metadata: {
            colors: g.colors,
            cssGradient: css,
          },
        });
        count++;
      }
      stats.uiGradients = count;
    })(),

    // 8. gl-transitions (real MIT GLSL transition shaders)
    (async () => {
      const res = await safeFetch(
        'https://api.github.com/repos/gl-transitions/gl-transitions/contents/transitions',
        {
          timeoutMs: 10000,
          maxBytes: 2 * 1024 * 1024,
          headers: { Accept: 'application/vnd.github+json' },
        },
      );
      if (!res.ok) return;
      const list = JSON.parse(res.buffer.toString('utf-8')) as Array<{
        name?: string;
        download_url?: string;
        html_url?: string;
      }>;
      let count = 0;
      for (const f of list) {
        if (!f.name || !f.name.endsWith('.glsl') || !f.download_url) continue;
        const slug = f.name.replace(/\.glsl$/, '');
        const cleanName = slug.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ');
        items.push({
          id: `gltx-${slug.toLowerCase().replace(/[^a-z0-9_-]/g, '-')}`,
          name: `${cleanName} (gl-transition GLSL)`,
          category: 'textures-overlays',
          subcategory: 'Glitch & displacement',
          kind: 'shader',
          source: 'gl-transitions',
          license: 'MIT',
          accessTier: 'free-no-key',
          isFree: true,
          requiresKey: false,
          isLiveFetchable: true,
          description: `Real MIT-licensed GLSL transition shader "${f.name}" from gl-transitions.com for WebGL, Three.js, and FFmpeg shader hosts.`,
          tags: ['glsl', 'shader', 'transition', 'gl-transitions', 'mit', slug.toLowerCase()],
          formats: ['glsl'],
          url: f.html_url || 'https://gl-transitions.com',
          fetchUrl: `/api/v1/fetch?url=${encodeURIComponent(f.download_url)}`,
          apiEndpoint: `/api/v1/fetch?url=${encodeURIComponent(f.download_url)}`,
        });
        count++;
      }
      stats.glTransitions = count;
    })(),

    // 9. Khronos glTF Sample Assets (real .glb product/material 3D models)
    (async () => {
      const res = await safeFetch(
        'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/model-index.json',
        {
          timeoutMs: 10000,
          maxBytes: 2 * 1024 * 1024,
        },
      );
      if (!res.ok) return;
      const list = JSON.parse(res.buffer.toString('utf-8')) as Array<{
        name: string;
        label?: string;
        screenshot?: string;
        tags?: string[];
        variants?: Record<string, string>;
      }>;
      let count = 0;
      for (const m of list) {
        if (!m.name) continue;
        const glbFile = m.variants?.['glTF-Binary'];
        const gltfFile = m.variants?.glTF;
        const base = `https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/${encodeURIComponent(m.name)}`;
        const directUrl = glbFile
          ? `${base}/glTF-Binary/${encodeURIComponent(glbFile)}`
          : gltfFile
            ? `${base}/glTF/${encodeURIComponent(gltfFile)}`
            : `${base}`;
        const thumbUrl = m.screenshot ? `${base}/${m.screenshot}` : undefined;
        items.push({
          id: `khronos-${m.name.toLowerCase().replace(/[^a-z0-9_-]/g, '-')}`,
          name: `${m.label || m.name} (glTF)`,
          category: '3d-assets',
          subcategory: '3D Models',
          kind: '3d-model',
          source: 'Khronos glTF',
          license: 'CC0 / CC-BY / MIT',
          accessTier: 'free-no-key',
          isFree: true,
          requiresKey: false,
          isLiveFetchable: true,
          description: `Official Khronos reference 3D model (${(m.tags ?? []).slice(0, 4).join(', ') || 'pbr'}) with direct ${glbFile ? '.glb' : '.gltf'} CDN URL.`,
          tags: ['3d', 'model', 'gltf', 'glb', 'khronos', ...(m.tags ?? []).slice(0, 6)],
          formats: glbFile ? ['glb', 'gltf'] : ['gltf'],
          url: `https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/${encodeURIComponent(m.name)}`,
          fetchUrl: directUrl,
          previewUrl: thumbUrl,
          metadata: {
            variants: Object.keys(m.variants ?? {}),
          },
        });
        count++;
      }
      stats.khronosGltfModels = count;
    })(),

    // 10. Open Color accessible palette ramps
    (async () => {
      const res = await safeFetch('https://cdn.jsdelivr.net/npm/open-color@1.9.1/open-color.json', {
        timeoutMs: 8000,
        maxBytes: 256 * 1024,
      });
      if (!res.ok) return;
      const obj = JSON.parse(res.buffer.toString('utf-8')) as Record<string, string | string[]>;
      let count = 0;
      for (const [name, value] of Object.entries(obj)) {
        if (!Array.isArray(value) || value.length < 5) continue;
        const css = `linear-gradient(135deg, ${value[2]}, ${value[6]}, ${value[9] ?? value[value.length - 1]})`;
        items.push({
          id: `opencolor-${name.toLowerCase()}`,
          name: `Open Color — ${name[0].toUpperCase()}${name.slice(1)} Ramp`,
          category: 'typography-color',
          subcategory: 'Palettes & gradients',
          kind: 'palette',
          source: 'Open Color',
          license: 'MIT',
          accessTier: 'free-no-key',
          isFree: true,
          requiresKey: false,
          isLiveFetchable: true,
          description: `10-step perceptually balanced ${name} UI color ramp (${value[0]} → ${value[value.length - 1]}).`,
          tags: ['palette', 'color', 'ramp', 'accessible', 'open-color', name.toLowerCase()],
          formats: ['json', 'css'],
          url: 'https://yeun.github.io/open-color/',
          sampleCode: value.map((hex, i) => `--oc-${name}-${i}: ${hex};`).join('\n'),
          metadata: {
            colors: value,
            cssGradient: css,
          },
        });
        count++;
      }
      stats.openColorPalettes = count;
    })(),
  ];

  await Promise.allSettled(tasks);

  const updatedAt = new Date().toISOString();
  if (items.length > 500) {
    writeSnapshot<HydratedSnapshot>(SNAPSHOT_FILE, { updatedAt, items, stats });
  }

  return { items, stats, updatedAt, fromCache: false };
}
