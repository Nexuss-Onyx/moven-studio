/**
 * Semantic Slot Resolver (`WP-S2-3`)
 *
 * Resolves abstract `MvProgramV2.assets[]` slots into a pinned, offline-ready
 * `ResolvedAssetManifest` using a deterministic cascade:
 *   1. Existing `pinnedSha256` inside AssetLocker (instant offline hit)
 *   2. Matching locker blob (by kind / provider)
 *   3. Hydrated `searchIndex` + optional `wasmerBridge` / zero-key `liveProviders`
 *      ranked via `rankAssetCandidates()` with hard commercial/res/duration filters
 *   4. Procedural deterministic generator fallback (`LUT`, `SFX/ambience/music`,
 *      `background`/`overlay`/`displacement` SVGs, stylized fallback SVG icon)
 *   5. Explicit diagnostic (warning if optional; hard error if `required: true`)
 */

import { buildCreditsFromManifest } from '../../src/engine/assets/credits';
import {
  rankAssetCandidates,
  type AssetCandidate,
} from '../../src/engine/assets/ranking';
import type {
  AssetCreditRecord,
  MvProgramV2,
  MvV2AssetSlot,
  ResolvedAssetEntry,
  ResolvedAssetManifest,
} from '../../src/engine/mv/v2/schema';
import { AUDIO_PRESETS, generateSfxWav } from './audioGen';
import {
  BACKGROUND_SPECS,
  DISPLACEMENT_SPECS,
  LUT_PRESETS,
  OVERLAY_SPECS,
  generateBackgroundSvg,
  generateCubeLut,
  generateDisplacementSvg,
  generateNoiseSvg,
  generateOverlaySvg,
} from './generators';
import { searchLiveProvider } from './liveProviders';
import { getSharedAssetLocker, type AssetLocker } from './locker';
import type { ResourceSearchIndex } from './searchEngine';
import { validateAllowlistedUrl } from './security';

export interface SlotDiagnostic {
  level: 'error' | 'warning' | 'info';
  slotId: string;
  code: string;
  message: string;
}

export interface ResolveSlotsOptions {
  searchIndex?: ResourceSearchIndex;
  locker?: AssetLocker;
  includeLive?: boolean;
  offlineOnly?: boolean;
  commercialSafeOnly?: boolean;
  useFileUris?: boolean;
  liveTimeoutMs?: number;
}

export interface ResolveSlotsResult {
  ok: boolean;
  resolvedAssets: ResolvedAssetManifest;
  updatedMv2: MvProgramV2;
  diagnostics: SlotDiagnostic[];
  credits: AssetCreditRecord[];
}

function pickBestPreset<T extends { id?: string; slug?: string; name: string }>(
  list: T[],
  query: string,
): T | null {
  if (!list.length) return null;
  const tokens = query.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length >= 2);
  let best = list[0];
  let bestScore = -1;
  for (const item of list) {
    const key = `${item.id ?? item.slug ?? ''} ${item.name}`.toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (key.includes(tok)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return best;
}

async function synthesizeProceduralSlot(
  slot: MvV2AssetSlot,
  locker: AssetLocker,
  useFileUris: boolean,
): Promise<{ entry: ResolvedAssetEntry; note: string } | null> {
  const seed = Math.abs(
    slot.id.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 42),
  ) % 10000;

  if (slot.kind === 'lut') {
    const preset = pickBestPreset(LUT_PRESETS, slot.query);
    if (!preset) return null;
    const generated = generateCubeLut(preset.id);
    if (!generated) return null;
    const buf = Buffer.from(generated.content, 'utf8');
    const rec = await locker.pinBuffer({
      buffer: buf,
      kind: 'lut',
      declaredMimeType: 'text/plain',
      provider: `generator:lut:${preset.id}`,
      pinned: true,
      license: { id: 'CC0-1.0', author: 'Moven Procedural', attributionRequired: false },
    });
    const entry = locker.toResolvedEntry(rec, slot.id, useFileUris);
    entry.inlineText = generated.content;
    return { entry, note: `Generated procedural 3D LUT "${preset.id}".` };
  }

  if (
    slot.kind === 'audio_sfx' ||
    slot.kind === 'audio_ambience' ||
    slot.kind === 'audio_music' ||
    slot.kind === 'audio_voice'
  ) {
    const groupFilter =
      slot.kind === 'audio_ambience'
        ? AUDIO_PRESETS.filter((p) => p.kindGroup === 'ambience')
        : AUDIO_PRESETS;
    const preset = pickBestPreset(groupFilter.length ? groupFilter : AUDIO_PRESETS, slot.query);
    if (!preset) return null;
    const targetDur = Math.max(
      slot.constraints?.minDurationSec ?? preset.defaultDurationSec,
      slot.kind === 'audio_ambience' || slot.kind === 'audio_music' ? 4.0 : preset.defaultDurationSec,
    );
    const wav = generateSfxWav(preset.id, Math.min(targetDur, preset.maxDurationSec), seed);
    if (!wav) return null;
    const rec = await locker.pinBuffer({
      buffer: wav.buffer,
      kind: slot.kind,
      declaredMimeType: 'audio/wav',
      provider: `generator:sfx:${preset.id}`,
      pinned: true,
      license: { id: 'CC0-1.0', author: 'Moven Procedural DSP', attributionRequired: false },
    });
    return {
      entry: locker.toResolvedEntry(rec, slot.id, useFileUris),
      note: `Generated procedural WAV "${preset.id}" (${wav.durationSec}s).`,
    };
  }

  if (slot.kind === 'overlay') {
    const isNoise = /grain|noise|film|paper/i.test(slot.query);
    const svg = isNoise
      ? generateNoiseSvg({ baseFrequency: 0.85, octaves: 3, opacity: 0.2, seed, size: 512, monochrome: true })
      : generateOverlaySvg(pickBestPreset(OVERLAY_SPECS, slot.query)?.slug ?? 'dust-motes', {
          opacity: 0.35,
          seed,
          color: slot.fallbackAccent ?? slot.constraints?.moodHex ?? '#ffd166',
        });
    if (!svg) return null;
    const rec = await locker.pinBuffer({
      buffer: Buffer.from(svg, 'utf8'),
      kind: 'overlay',
      declaredMimeType: 'image/svg+xml',
      provider: isNoise ? 'generator:noise' : 'generator:overlay',
      pinned: true,
      license: { id: 'CC0-1.0', author: 'Moven Procedural', attributionRequired: false },
    });
    return {
      entry: locker.toResolvedEntry(rec, slot.id, useFileUris),
      note: 'Generated procedural optical overlay SVG.',
    };
  }

  if (slot.kind === 'displacement') {
    const preset = pickBestPreset(DISPLACEMENT_SPECS, slot.query);
    const svg = generateDisplacementSvg(preset?.slug ?? 'wave-h', seed);
    if (!svg) return null;
    const rec = await locker.pinBuffer({
      buffer: Buffer.from(svg, 'utf8'),
      kind: 'displacement',
      declaredMimeType: 'image/svg+xml',
      provider: `generator:displacement:${preset?.slug ?? 'wave-h'}`,
      pinned: true,
      license: { id: 'CC0-1.0', author: 'Moven Procedural', attributionRequired: false },
    });
    return {
      entry: locker.toResolvedEntry(rec, slot.id, useFileUris),
      note: `Generated procedural displacement map "${preset?.slug ?? 'wave-h'}".`,
    };
  }

  if (slot.kind === 'image') {
    const preset = pickBestPreset(BACKGROUND_SPECS, slot.query);
    const svg = generateBackgroundSvg(preset?.slug ?? 'mesh-glow', {
      c1: slot.fallbackColor ?? slot.constraints?.moodHex ?? '#1b4332',
      c2: slot.fallbackAccent ?? '#d8f3dc',
      bg: '#0f172a',
      width: Math.max(1280, slot.constraints?.minWidth ?? 1920),
      height: Math.max(720, slot.constraints?.minHeight ?? 1080),
    });
    if (!svg) return null;
    const rec = await locker.pinBuffer({
      buffer: Buffer.from(svg, 'utf8'),
      kind: 'image',
      declaredMimeType: 'image/svg+xml',
      provider: `generator:background:${preset?.slug ?? 'mesh-glow'}`,
      pinned: true,
      license: { id: 'CC0-1.0', author: 'Moven Procedural', attributionRequired: false },
    });
    return {
      entry: locker.toResolvedEntry(rec, slot.id, useFileUris),
      note: `Generated procedural backdrop "${preset?.slug ?? 'mesh-glow'}".`,
    };
  }

  if (slot.kind === 'svg') {
    const c1 = slot.fallbackColor ?? slot.constraints?.moodHex ?? '#1B4332';
    const c2 = slot.fallbackAccent ?? '#F59E0B';
    const svg = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">`,
      `<defs><linearGradient id="g-${slot.id.replace(/[^a-z0-9_-]/gi, '')}" x1="0" y1="0" x2="1" y2="1">`,
      `<stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/>`,
      `</linearGradient></defs>`,
      `<rect x="28" y="28" width="144" height="144" rx="40" fill="url(#g-${slot.id.replace(/[^a-z0-9_-]/gi, '')})"/>`,
      `<path d="M100 54 L114 86 L146 100 L114 114 L100 146 L86 114 L54 100 L86 86 Z" fill="#FFFDF9"/>`,
      `</svg>`,
    ].join('');
    const rec = await locker.pinBuffer({
      buffer: Buffer.from(svg, 'utf8'),
      kind: 'svg',
      declaredMimeType: 'image/svg+xml',
      provider: 'generator:svg-mark',
      pinned: true,
      license: { id: 'CC0-1.0', author: 'Moven Procedural', attributionRequired: false },
    });
    return {
      entry: locker.toResolvedEntry(rec, slot.id, useFileUris),
      note: 'Generated procedural morph-ready vector mark SVG.',
    };
  }

  return null;
}

function mapSlotKindToLiveProvider(kind: MvV2AssetSlot['kind']): string | null {
  switch (kind) {
    case 'image':
      return 'openverse-images';
    case 'video':
      return 'archive-video';
    case 'svg':
      return 'iconify';
    case 'audio_music':
    case 'audio_ambience':
    case 'audio_sfx':
      return 'openverse-audio';
    default:
      return null;
  }
}

export async function resolveSlotsForProgram(
  program: MvProgramV2,
  options: ResolveSlotsOptions = {},
): Promise<ResolveSlotsResult> {
  const locker = options.locker ?? getSharedAssetLocker();
  const useFileUris = Boolean(options.useFileUris);
  const offlineOnly = Boolean(options.offlineOnly);
  const includeLive = !offlineOnly && Boolean(options.includeLive);
  const timeoutMs = options.liveTimeoutMs ?? 6000;

  const updatedMv2: MvProgramV2 = structuredClone(program);
  const entries: ResolvedAssetEntry[] = [];
  const diagnostics: SlotDiagnostic[] = [];
  let hasRequiredFailure = false;

  for (const slot of updatedMv2.assets) {
    const effectiveSlot: MvV2AssetSlot = options.commercialSafeOnly
      ? {
          ...slot,
          constraints: { ...slot.constraints, commercialSafeOnly: true },
        }
      : slot;

    // 1. Existing pinnedSha256 in locker (instant offline hit)
    if (effectiveSlot.pinnedSha256) {
      const existing = locker.getRecord(effectiveSlot.pinnedSha256);
      if (existing) {
        const entry = locker.toResolvedEntry(existing, effectiveSlot.id, useFileUris);
        entries.push(entry);
        slot.source = 'local';
        slot.resolvedRef = entry.localUri;
        diagnostics.push({
          level: 'info',
          slotId: slot.id,
          code: 'SLOT_PINNED_HIT',
          message: `Bound pinned SHA-256 ${existing.sha256.slice(0, 12)} from locker.`,
        });
        continue;
      }
      diagnostics.push({
        level: 'warning',
        slotId: slot.id,
        code: 'SLOT_PIN_MISSING',
        message: `Pinned SHA-256 ${effectiveSlot.pinnedSha256.slice(0, 12)} not found locally; resolving fallback.`,
      });
    }

    // 2. Try ranked searchIndex + optional live providers
    let resolvedEntry: ResolvedAssetEntry | null = null;
    if (!offlineOnly) {
      const candidates: AssetCandidate[] = [];

      if (options.searchIndex) {
        const localHits = options.searchIndex.search({
          q: effectiveSlot.query,
          limit: 12,
          offset: 0,
          sort: 'relevance',
          freeOnly: true,
        });
        for (const item of localHits.items) {
          if (!item.fetchUrl && !item.url) continue;
          candidates.push({
            id: item.id,
            title: item.name,
            description: item.description,
            tags: item.tags,
            provider: item.source,
            source: 'local-index',
            url: item.url,
            downloadUrl: item.fetchUrl,
            license: item.license,
            requiresKey: item.requiresKey,
            kind: item.kind,
          });
        }
      }

      if (includeLive) {
        const provider = mapSlotKindToLiveProvider(effectiveSlot.kind);
        if (provider) {
          try {
            const live = await Promise.race([
              searchLiveProvider(provider, effectiveSlot.query, 6, 1),
              new Promise<never>((_, rej) =>
                setTimeout(() => rej(new Error('Live provider timeout')), timeoutMs),
              ),
            ]);
            for (const item of live.items) {
              candidates.push({
                id: item.id,
                title: item.title,
                tags: item.tags,
                provider: item.provider,
                source: 'live',
                url: item.url,
                downloadUrl: item.downloadUrl ?? item.previewUrl,
                license: item.license,
                requiresKey: false,
                width: item.width,
                height: item.height,
                durationSec: item.durationSec,
                author: item.creator,
              });
            }
          } catch {
            // Fall through cleanly to local/procedural cascade
          }
        }
      }

      const ranked = rankAssetCandidates(effectiveSlot, candidates);
      for (const scored of ranked.slice(0, 3)) {
        const dlUrl = scored.candidate.downloadUrl;
        if (!dlUrl) continue;
        const urlCheck = validateAllowlistedUrl(dlUrl);
        if (!urlCheck.valid) continue;
        try {
          const rec = await locker.pinFromUrl({
            url: dlUrl,
            kind: effectiveSlot.kind,
            provider: scored.candidate.provider,
            timeoutMs,
            license: {
              id: scored.candidate.license || 'unknown',
              author: scored.candidate.author,
              sourceUrl: scored.candidate.url ?? dlUrl,
              attributionRequired: /\bcc[-\s]?by\b/i.test(scored.candidate.license || ''),
            },
          });
          resolvedEntry = locker.toResolvedEntry(rec, effectiveSlot.id, useFileUris);
          diagnostics.push({
            level: 'info',
            slotId: slot.id,
            code: 'SLOT_LIVE_PINNED',
            message: `Pinned "${scored.candidate.title}" (${scored.candidate.provider}, score ${scored.score}).`,
          });
          break;
        } catch {
          // Try next ranked candidate
        }
      }
    }

    if (resolvedEntry) {
      entries.push(resolvedEntry);
      slot.source = 'local';
      slot.pinnedSha256 = resolvedEntry.sha256;
      slot.resolvedRef = resolvedEntry.localUri;
      continue;
    }

    // 3. Deterministic procedural generator fallback
    try {
      const procedural = await synthesizeProceduralSlot(effectiveSlot, locker, useFileUris);
      if (procedural) {
        entries.push(procedural.entry);
        slot.source = 'procedural';
        slot.pinnedSha256 = procedural.entry.sha256;
        slot.resolvedRef = procedural.entry.localUri;
        diagnostics.push({
          level: effectiveSlot.required ? 'warning' : 'info',
          slotId: slot.id,
          code: 'SLOT_PROCEDURAL_FALLBACK',
          message: procedural.note,
        });
        continue;
      }
    } catch (err) {
      diagnostics.push({
        level: 'warning',
        slotId: slot.id,
        code: 'SLOT_PROCEDURAL_ERROR',
        message: `Procedural fallback error: ${err instanceof Error ? err.message : String(err)}`,
      });
    }

    // 4. Unresolved — explicit diagnostic
    if (effectiveSlot.required) {
      hasRequiredFailure = true;
      diagnostics.push({
        level: 'error',
        slotId: slot.id,
        code: 'SLOT_REQUIRED_UNRESOLVED',
        message: `Required slot "${slot.id}" (${slot.kind}: "${slot.query}") could not be resolved.`,
      });
    } else {
      diagnostics.push({
        level: 'warning',
        slotId: slot.id,
        code: 'SLOT_OPTIONAL_FALLBACK',
        message: `Optional slot "${slot.id}" (${slot.kind}) unresolved; stylized fallback will render.`,
      });
    }
  }

  entries.sort((a, b) => a.slotId.localeCompare(b.slotId));

  const resolvedAssets: ResolvedAssetManifest = {
    version: '2.3.0',
    entries,
    generatedAt: new Date().toISOString(),
    offlineReady: !hasRequiredFailure,
  };
  const credits = buildCreditsFromManifest(resolvedAssets);

  return {
    ok: !hasRequiredFailure,
    resolvedAssets,
    updatedMv2,
    diagnostics,
    credits,
  };
}
