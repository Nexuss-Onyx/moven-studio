import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { isIP } from 'node:net';

/**
 * Strict host allowlist for outbound proxy fetches (/api/v1/fetch and live providers).
 * Only verified public, free, open motion-design APIs and CDNs are permitted.
 */
export const ALLOWED_FETCH_HOSTS = new Set<string>([
  'api.openverse.org',
  'api.fontsource.org',
  'cdn.fontsource.org',
  'api.polyhaven.com',
  'dl.polyhaven.org',
  'cdn.polyhaven.com',
  'api.iconify.design',
  'cdn.jsdelivr.net',
  'ambientcg.com',
  'acg-media.struffelproductions.com',
  'raw.githubusercontent.com',
  'api.jamendo.com',
  'freesound.org',
  'api.pexels.com',
  'pixabay.com',
  'api.unsplash.com',
  'archive.org',
  'commons.wikimedia.org',
  'upload.wikimedia.org',
  'api.dicebear.com',
  'api.github.com',
  'www.thecolorapi.com',
  'moven-assets.wasmer.app',
]);

const PRIVATE_HOSTNAME_RE =
  /^(localhost|.*\.localhost|.*\.local|.*\.internal|metadata\.google\.internal)$/i;

export function isPrivateOrLoopbackIp(host: string): boolean {
  const clean = host.replace(/^\[|\]$/g, '');
  const version = isIP(clean);
  if (version === 4) {
    const parts = clean.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (version === 6) {
    const lower = clean.toLowerCase();
    if (lower === '::1' || lower === '::' || lower.startsWith('fc') || lower.startsWith('fd')) {
      return true;
    }
    if (lower.startsWith('fe80') || lower.startsWith('::ffff:127.') || lower.startsWith('::ffff:10.')) {
      return true;
    }
    if (lower.startsWith('::ffff:169.254.') || lower.startsWith('::ffff:192.168.')) {
      return true;
    }
    return false;
  }
  return false;
}

export interface UrlValidationResult {
  valid: boolean;
  url?: URL;
  reason?: string;
}

export function validateAllowlistedUrl(rawUrl: string): UrlValidationResult {
  if (!rawUrl || typeof rawUrl !== 'string' || rawUrl.length > 2048) {
    return { valid: false, reason: 'URL must be a non-empty string under 2048 characters.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { valid: false, reason: 'Malformed URL.' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Only HTTPS URLs are permitted.' };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'Embedded credentials in URLs are not permitted.' };
  }
  const hostname = parsed.hostname.toLowerCase();
  if (PRIVATE_HOSTNAME_RE.test(hostname) || isPrivateOrLoopbackIp(hostname)) {
    return { valid: false, reason: 'Private, loopback, and link-local addresses are blocked.' };
  }
  if (!ALLOWED_FETCH_HOSTS.has(hostname)) {
    return {
      valid: false,
      reason: `Host "${hostname}" is not in the verified motion-design allowlist.`,
    };
  }
  return { valid: true, url: parsed };
}

export async function safeFetch(
  rawUrl: string,
  options: {
    timeoutMs?: number;
    maxBytes?: number;
    headers?: Record<string, string>;
  } = {},
): Promise<{
  ok: boolean;
  status: number;
  contentType: string;
  buffer: Buffer;
  finalUrl: string;
}> {
  const timeoutMs = options.timeoutMs ?? 8000;
  const maxBytes = options.maxBytes ?? 5 * 1024 * 1024;
  let currentUrl = rawUrl;

  for (let hops = 0; hops < 4; hops++) {
    const check = validateAllowlistedUrl(currentUrl);
    if (!check.valid || !check.url) {
      throw new Error(check.reason ?? 'Blocked URL');
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response: globalThis.Response;
    try {
      response = await fetch(check.url.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Moven/1.0 (FOSS Motion Design Resource Archive)',
          ...options.headers,
        },
      });
    } finally {
      clearTimeout(timer);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        throw new Error('Upstream redirect missing location header.');
      }
      currentUrl = new URL(location, check.url).toString();
      continue;
    }

    const contentLength = Number(response.headers.get('content-length') ?? 0);
    if (contentLength > maxBytes) {
      throw new Error(`Response exceeds ${Math.round(maxBytes / 1024 / 1024)} MB safety cap.`);
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    if (response.body) {
      const reader = response.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > maxBytes) {
            await reader.cancel();
            throw new Error(`Streamed response exceeds ${Math.round(maxBytes / 1024 / 1024)} MB safety cap.`);
          }
          chunks.push(value);
        }
      }
    }

    return {
      ok: response.ok,
      status: response.status,
      contentType: response.headers.get('content-type') ?? 'application/octet-stream',
      buffer: Buffer.concat(chunks),
      finalUrl: check.url.toString(),
    };
  }

  throw new Error('Too many redirects from upstream provider.');
}

export const categoryEnum = z.enum([
  'sound',
  'visuals',
  'typography-color',
  'textures-overlays',
  '3d-assets',
  'presets-plugins',
  'planning',
]);

export const kindEnum = z.enum([
  'tool',
  'api',
  'model',
  'font',
  'icon',
  'icon-set',
  'hdri',
  '3d-model',
  'texture',
  'gradient',
  'lut',
  'easing',
  'transition',
  'shader',
  'preset',
  'template',
  'overlay',
  'audio',
  'video',
  'image',
  'palette',
  'mockup',
]);

export const searchParamsSchema = z.object({
  q: z.string().trim().max(160).optional(),
  category: categoryEnum.optional(),
  subcategory: z.string().trim().max(80).optional(),
  kind: kindEnum.optional(),
  source: z.string().trim().max(80).optional(),
  license: z.string().trim().max(80).optional(),
  freeOnly: z
    .enum(['true', 'false', '1', '0'])
    .optional()
    .transform((v) => v === 'true' || v === '1'),
  noKeyOnly: z
    .enum(['true', 'false', '1', '0'])
    .optional()
    .transform((v) => v === 'true' || v === '1'),
  liveOnly: z
    .enum(['true', 'false', '1', '0'])
    .optional()
    .transform((v) => v === 'true' || v === '1'),
  tag: z.string().trim().max(60).optional(),
  sort: z.enum(['relevance', 'name', 'category', 'source']).default('relevance'),
  limit: z.coerce.number().int().min(1).max(200).default(40),
  offset: z.coerce.number().int().min(0).max(20000).default(0),
});

export const liveSearchSchema = z.object({
  q: z.string().trim().min(1).max(120),
  limit: z.coerce.number().int().min(1).max(40).default(12),
  page: z.coerce.number().int().min(1).max(50).default(1),
});

export const slugParamSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[a-zA-Z0-9._-]+$/, 'Invalid identifier format.');

export const paletteQuerySchema = z.object({
  hex: z
    .string()
    .trim()
    .regex(/^#?[0-9a-fA-F]{6}$/, 'Provide a 6-digit hex color.')
    .default('1d4ed8'),
  mode: z
    .enum(['analogic', 'complementary', 'triadic', 'monochrome', 'split'])
    .default('complementary'),
});

export const captionsBodySchema = z.object({
  format: z.enum(['srt', 'vtt']).default('srt'),
  lines: z
    .array(
      z.object({
        startSec: z.number().min(0).max(36000),
        endSec: z.number().min(0.05).max(36000),
        text: z.string().trim().min(1).max(400),
      }),
    )
    .min(1)
    .max(500),
});

export const bundleBodySchema = z.object({
  prompt: z.string().trim().min(1).max(240).default('modern SaaS product launch'),
  mood: z.enum(['cinematic', 'clean', 'energetic', 'minimal', 'editorial', 'dark']).default('clean'),
  aspectRatio: z.enum(['16:9', '9:16', '1:1', '4:5']).default('16:9'),
  hex: z
    .string()
    .trim()
    .regex(/^#?[0-9a-fA-F]{6}$/)
    .default('1d4ed8'),
  durationSec: z.number().min(5).max(300).default(30),
  includeLive: z.boolean().default(false),
});

export interface RateLimiterState {
  count: number;
  resetAt: number;
}

export function createRateLimiter(options: { windowMs: number; max: number }) {
  const buckets = new Map<string, RateLimiterState>();

  const check = (key: string, now = Date.now()) => {
    if (buckets.size > 5000) {
      for (const [k, state] of buckets) {
        if (state.resetAt <= now) buckets.delete(k);
      }
    }
    let state = buckets.get(key);
    if (!state || state.resetAt <= now) {
      state = { count: 0, resetAt: now + options.windowMs };
      buckets.set(key, state);
    }
    state.count += 1;
    const remaining = Math.max(0, options.max - state.count);
    const allowed = state.count <= options.max;
    return { allowed, remaining, resetAt: state.resetAt, limit: options.max };
  };

  const middleware = (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const result = check(ip);
    res.setHeader('X-RateLimit-Limit', String(result.limit));
    res.setHeader('X-RateLimit-Remaining', String(result.remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(result.resetAt / 1000)));
    if (!result.allowed) {
      res.status(429).json({
        ok: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please slow down and retry shortly.',
        },
      });
      return;
    }
    next();
  };

  return { check, middleware };
}

export function apiOk<T>(res: Response, data: T, meta?: Record<string, unknown>, status = 200) {
  res.status(status).json({ ok: true, data, ...(meta ? { meta } : {}) });
}

export function apiError(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown,
) {
  res.status(status).json({
    ok: false,
    error: { code, message, ...(details !== undefined ? { details } : {}) },
  });
}
