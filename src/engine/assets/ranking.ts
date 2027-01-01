/**
 * Deterministic Multi-Criteria Asset Candidate Ranking Engine (`WP-S2-3`)
 *
 * Scores candidates on a 0..100 scale using weighted factors:
 *   - Semantic keyword / tag overlap:   30 pts
 *   - Aspect ratio & orientation fit:   18 pts
 *   - Resolution floor compliance:      16 pts
 *   - License safety (CC0/MIT/PD/etc):  12 pts
 *   - Duration fit (video/audio):       10 pts
 *   - Zero-key / offline reliability:    8 pts
 *   - OkLab palette harmony:             6 pts
 *
 * Pure function — 100% deterministic tie-breaking by candidate ID.
 */

import { hexToRgb, rgbToOkLab } from '../math/color';
import type { MvV2AssetSlot } from '../mv/v2/schema';

function oklabDist(hexA: string, hexB: string): number {
  const a = rgbToOkLab(hexToRgb(hexA));
  const b = rgbToOkLab(hexToRgb(hexB));
  return Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);
}

export interface AssetCandidate {
  id: string;
  title: string;
  description?: string;
  tags?: string[];
  provider: string;
  source: 'locker' | 'local-index' | 'wasmer' | 'live' | 'procedural';
  url?: string;
  downloadUrl?: string;
  license: string;
  requiresKey?: boolean;
  width?: number;
  height?: number;
  durationSec?: number;
  hasAlpha?: boolean;
  dominantHex?: string;
  kind?: string;
  author?: string;
  mimeType?: string;
  sha256?: string;
}

export interface ScoredCandidate {
  candidate: AssetCandidate;
  score: number;
  breakdown: {
    semantic: number;
    aspect: number;
    resolution: number;
    license: number;
    duration: number;
    reliability: number;
    palette: number;
  };
  rejectedReason?: string;
}

const COMMERCIAL_SAFE_RE =
  /\b(cc0|public\s*domain|pd\b|mit|apache|bsd|ofl|sil|cc[-\s]?by(?!.*nc)(?!.*nd)|procedural|moven|unsplash|pexels|pixabay|wikimedia|poly\s*haven|free\s*for\s*commercial)\b/i;

const NON_COMMERCIAL_RE = /\b(nc|non[-\s]?commercial|editorial\s*only|unknown|all\s*rights\s*reserved)\b/i;

const HIGH_TRUST_LICENSE_RE = /\b(cc0|public\s*domain|pd\b|mit|apache|ofl|procedural|moven)\b/i;

function aspectRatioValue(aspect: string | undefined): number | null {
  switch (aspect) {
    case '16:9':
      return 16 / 9;
    case '9:16':
      return 9 / 16;
    case '1:1':
      return 1;
    case '4:5':
      return 4 / 5;
    default:
      return null;
  }
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
}

export function isCommercialSafeLicense(license: string): boolean {
  if (!license || !license.trim()) return false;
  if (NON_COMMERCIAL_RE.test(license)) return false;
  return COMMERCIAL_SAFE_RE.test(license);
}

export function scoreAssetCandidate(
  slot: MvV2AssetSlot,
  candidate: AssetCandidate,
): ScoredCandidate {
  const c = slot.constraints;

  // Hard filters
  if (c?.commercialSafeOnly && !isCommercialSafeLicense(candidate.license)) {
    return {
      candidate,
      score: -1,
      breakdown: { semantic: 0, aspect: 0, resolution: 0, license: 0, duration: 0, reliability: 0, palette: 0 },
      rejectedReason: `License "${candidate.license}" is not commercial-safe.`,
    };
  }
  if (c?.minWidth && candidate.width !== undefined && candidate.width < c.minWidth) {
    return {
      candidate,
      score: -1,
      breakdown: { semantic: 0, aspect: 0, resolution: 0, license: 0, duration: 0, reliability: 0, palette: 0 },
      rejectedReason: `Width ${candidate.width} < required minWidth ${c.minWidth}.`,
    };
  }
  if (c?.minHeight && candidate.height !== undefined && candidate.height < c.minHeight) {
    return {
      candidate,
      score: -1,
      breakdown: { semantic: 0, aspect: 0, resolution: 0, license: 0, duration: 0, reliability: 0, palette: 0 },
      rejectedReason: `Height ${candidate.height} < required minHeight ${c.minHeight}.`,
    };
  }
  if (c?.minDurationSec && candidate.durationSec !== undefined && candidate.durationSec < c.minDurationSec) {
    return {
      candidate,
      score: -1,
      breakdown: { semantic: 0, aspect: 0, resolution: 0, license: 0, duration: 0, reliability: 0, palette: 0 },
      rejectedReason: `Duration ${candidate.durationSec.toFixed(2)}s < required minDurationSec ${c.minDurationSec}s.`,
    };
  }
  if (c?.requireAlpha && candidate.hasAlpha === false) {
    return {
      candidate,
      score: -1,
      breakdown: { semantic: 0, aspect: 0, resolution: 0, license: 0, duration: 0, reliability: 0, palette: 0 },
      rejectedReason: 'Slot requires alpha channel.',
    };
  }

  // 1. Semantic keyword/tag overlap (0..30)
  const queryTokens = tokenize(slot.query);
  const candTokens = new Set([
    ...tokenize(candidate.title),
    ...tokenize(candidate.description ?? ''),
    ...(candidate.tags ?? []).flatMap(tokenize),
    ...tokenize(candidate.provider),
  ]);
  let semantic = 0;
  if (queryTokens.length === 0) {
    semantic = 15;
  } else {
    let matches = 0;
    for (const qt of queryTokens) {
      if (candTokens.has(qt)) {
        matches += 1;
      } else {
        for (const ct of candTokens) {
          if (ct.startsWith(qt) || qt.startsWith(ct)) {
            matches += 0.65;
            break;
          }
        }
      }
    }
    semantic = Math.min(30, Math.round((matches / queryTokens.length) * 30 * 100) / 100);
  }

  // 2. Aspect ratio fit & orientation safety (0..18)
  const desiredAspect = aspectRatioValue(c?.aspect);
  let aspect = 12;
  if (desiredAspect !== null && candidate.width && candidate.height) {
    const actualAspect = candidate.width / candidate.height;
    const ratioError = Math.abs(Math.log(actualAspect / desiredAspect));
    // ratioError 0 => 18 pts, 0.7 (~2x off) => 0 pts
    aspect = Math.max(0, Math.min(18, Math.round((1 - ratioError / 0.75) * 18 * 100) / 100));
  } else if (desiredAspect === null) {
    aspect = 14;
  }

  // 3. Resolution floor compliance (0..16)
  let resolution = 9;
  if (candidate.width && candidate.height) {
    const reqW = c?.minWidth ?? 1280;
    const reqH = c?.minHeight ?? 720;
    const ratio = Math.min(candidate.width / reqW, candidate.height / reqH);
    resolution = Math.max(0, Math.min(16, Math.round(Math.min(1, ratio / 1.25) * 16 * 100) / 100));
  } else if (slot.kind === 'svg' || slot.kind === 'lut' || slot.kind === 'font') {
    resolution = 16; // vector / text / LUT are resolution-independent
  }

  // 4. License safety (0..12)
  let license = 4;
  if (HIGH_TRUST_LICENSE_RE.test(candidate.license)) {
    license = 12;
  } else if (isCommercialSafeLicense(candidate.license)) {
    license = 9;
  } else if (NON_COMMERCIAL_RE.test(candidate.license)) {
    license = 1;
  }

  // 5. Duration fit for video/audio clips (0..10)
  let duration = 7;
  if (c?.minDurationSec && candidate.durationSec !== undefined) {
    if (candidate.durationSec >= c.minDurationSec && candidate.durationSec <= c.minDurationSec * 4) {
      duration = 10;
    } else if (candidate.durationSec > c.minDurationSec * 4) {
      duration = 7.5;
    } else {
      duration = Math.max(0, (candidate.durationSec / c.minDurationSec) * 6);
    }
  } else if (candidate.durationSec === undefined) {
    duration = slot.kind.startsWith('audio_') || slot.kind === 'video' ? 5 : 10;
  }

  // 6. Zero-key & offline reliability (0..8)
  let reliability = 0;
  if (candidate.source === 'locker') reliability = 8;
  else if (candidate.source === 'procedural') reliability = 7.5;
  else if (candidate.source === 'local-index') reliability = candidate.requiresKey ? 3 : 6;
  else if (candidate.source === 'wasmer') reliability = candidate.requiresKey ? 2.5 : 5;
  else reliability = candidate.requiresKey ? 2 : 4.5;

  if (slot.preferredProviders?.length && slot.preferredProviders.includes(candidate.provider)) {
    reliability = Math.min(8, reliability + 1.25);
  }

  // 7. OkLab palette harmony (0..6)
  let palette = 3;
  if (c?.moodHex && candidate.dominantHex) {
    try {
      const dist = oklabDist(c.moodHex, candidate.dominantHex);
      // Typical perceptual distance 0..0.6
      palette = Math.max(0, Math.min(6, Math.round((1 - dist / 0.6) * 6 * 100) / 100));
    } catch {
      palette = 3;
    }
  }

  const total = Math.round((semantic + aspect + resolution + license + duration + reliability + palette) * 100) / 100;
  return {
    candidate,
    score: Math.min(100, total),
    breakdown: { semantic, aspect, resolution, license, duration, reliability, palette },
  };
}

export function rankAssetCandidates(
  slot: MvV2AssetSlot,
  candidates: AssetCandidate[],
): ScoredCandidate[] {
  return candidates
    .map((cand) => scoreAssetCandidate(slot, cand))
    .filter((s) => s.score >= 0)
    .sort((a, b) => b.score - a.score || a.candidate.id.localeCompare(b.candidate.id));
}
