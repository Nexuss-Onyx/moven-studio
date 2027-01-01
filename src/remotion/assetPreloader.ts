/**
 * Remotion Offline Asset Preloader (`WP-S2-5`)
 *
 * Preloads images, sanitized SVGs, 3D `.cube` LUTs, and custom `@font-face`
 * webfonts behind Remotion's `delayRender()` / `continueRender()` barrier so
 * frame 0 never paints with blank images, fallback system fonts, or unparsed LUTs.
 */

import { parseCubeLut } from '../engine/render/lut';
import type { MediaAssetCache } from '../engine/render/drawMedia';
import type { ResolvedAssetManifest } from '../engine/mv/v2/schema';

const globalCaches = new Map<string, MediaAssetCache>();

export function getOrCreateMediaCache(checksum: string): MediaAssetCache {
  let c = globalCaches.get(checksum);
  if (!c) {
    c = {
      images: new Map(),
      luts: new Map(),
      svgs: new Map(),
    };
    globalCaches.set(checksum, c);
  }
  return c;
}

function loadImageElement(src: string, timeoutMs = 12000): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => {
      reject(new Error(`Image preload timeout (${timeoutMs}ms): ${src}`));
    }, timeoutMs);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      reject(new Error(`Failed to decode image asset: ${src}`));
    };
    img.src = src;
  });
}

export interface PreloadResult {
  cache: MediaAssetCache;
  loadedCount: number;
  warnings: string[];
}

export async function preloadManifestAssets(
  checksum: string,
  manifest: ResolvedAssetManifest | undefined,
  timeoutMs = 12000,
): Promise<PreloadResult> {
  const cache = getOrCreateMediaCache(checksum);
  const warnings: string[] = [];
  if (!manifest || !manifest.entries.length) {
    return { cache, loadedCount: 0, warnings };
  }

  let loadedCount = 0;

  await Promise.all(
    manifest.entries.map(async (entry) => {
      try {
        if (entry.kind === 'lut') {
          if (cache.luts.has(entry.sha256)) {
            loadedCount++;
            return;
          }
          const cubeText: string =
            typeof entry.inlineText === 'string'
              ? entry.inlineText
              : await fetch(entry.localUri).then((r) => {
                  if (!r.ok) throw new Error(`HTTP ${r.status}`);
                  return r.text();
                });
          const parsed = parseCubeLut(cubeText, entry.sha256);
          cache.luts.set(entry.sha256, parsed);
          loadedCount++;
          return;
        }

        if (entry.kind === 'font' && entry.fontFamily && typeof FontFace !== 'undefined') {
          const face = new FontFace(entry.fontFamily, `url("${entry.localUri}")`);
          const loaded = await face.load();
          document.fonts.add(loaded);
          loadedCount++;
          return;
        }

        if (entry.kind === 'svg' || entry.kind === 'overlay' || entry.kind === 'displacement') {
          if (entry.sanitizedSvg) {
            cache.svgs.set(entry.sha256, {
              sanitizedSvg: entry.sanitizedSvg,
              paths: entry.svgPaths ?? [],
            });
            if (!cache.images.has(entry.sha256)) {
              const dataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(entry.sanitizedSvg)}`;
              const img = await loadImageElement(dataUri, timeoutMs);
              cache.images.set(entry.sha256, img);
            }
            loadedCount++;
            return;
          }
        }

        if (entry.kind === 'image' || entry.kind === 'overlay' || entry.kind === 'displacement') {
          if (cache.images.has(entry.sha256)) {
            loadedCount++;
            return;
          }
          const src =
            entry.mimeType === 'image/svg+xml' && entry.sanitizedSvg
              ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(entry.sanitizedSvg)}`
              : entry.localUri;
          const img = await loadImageElement(src, timeoutMs);
          cache.images.set(entry.sha256, img);
          loadedCount++;
          return;
        }

        loadedCount++;
      } catch (err) {
        warnings.push(`Preload skipped for slot "${entry.slotId}": ${err instanceof Error ? err.message : String(err)}`);
      }
    }),
  );

  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((r) => setTimeout(r, 3000)),
      ]);
    } catch {
      // Ignore font readiness timeout
    }
  }

  return { cache, loadedCount, warnings };
}
