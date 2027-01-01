/**
 * Pure TypeScript SVG Sanitizer & Morph-Ready Path Ingest (`WP-S2-2`)
 *
 * Works identically in Node.js (server / locker / tests) and the browser
 * with zero DOMParser dependency:
 *   - Strips <script>, unsafe <style> (@import / url() / expression), <foreignObject>,
 *     <iframe>, <object>, <embed>, on* event attributes, javascript:/data: URIs,
 *     and external href / xlink:href references.
 *   - Normalizes viewBox and extracts <path>, <rect>, <circle>, <ellipse>,
 *     <line>, <polyline>, and <polygon> into canonical SVG `d` strings ready
 *     for Stage 1 v2's `flubber` morphing and `svg-path-properties` trim paths.
 */

export interface SvgBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export interface SvgViewBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SvgIngestResult {
  sanitizedSvg: string;
  paths: string[];
  bounds: SvgBounds;
  viewBox: SvgViewBox;
  strippedCount: number;
  warnings: string[];
}

export interface SvgIngestOptions {
  /** Optional target bounding box size to center/normalize extracted morph paths into */
  targetSize?: number;
  /** Maximum byte size permitted (default 512 KB) */
  maxBytes?: number;
}

const DEFAULT_MAX_SVG_BYTES = 512 * 1024;

function parseAttrs(tagContent: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRe = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>/]+))/g;
  let m: RegExpExecArray | null;
  while ((m = attrRe.exec(tagContent)) !== null) {
    const key = m[1].toLowerCase();
    const val = m[2] ?? m[3] ?? m[4] ?? '';
    attrs[key] = val;
  }
  return attrs;
}

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function isDangerousUri(raw: string): boolean {
  const trimmed = raw.trim().replace(/[\u0000-\u0020]+/g, '').toLowerCase();
  if (trimmed.startsWith('#')) return false; // local fragment ref (#grad1) is safe
  if (
    trimmed.startsWith('javascript:') ||
    trimmed.startsWith('vbscript:') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('http:') ||
    trimmed.startsWith('https:') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('file:')
  ) {
    return true;
  }
  return false;
}

function sanitizeStyleValue(style: string): { value: string; stripped: number } {
  let stripped = 0;
  let cleaned = style;
  if (/@import/i.test(cleaned)) {
    cleaned = cleaned.replace(/@import[^;]*;?/gi, '');
    stripped++;
  }
  if (/expression\s*\(/i.test(cleaned)) {
    cleaned = cleaned.replace(/expression\s*\([^)]*\)/gi, '');
    stripped++;
  }
  // Remove external url(...) references while keeping safe local url(#id)
  cleaned = cleaned.replace(/url\s*\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (full, _q, ref) => {
    const trimmed = String(ref).trim();
    if (trimmed.startsWith('#')) return full;
    stripped++;
    return 'none';
  });
  return { value: cleaned.trim(), stripped };
}

function numAttr(attrs: Record<string, string>, key: string, fallback = 0): number {
  const raw = attrs[key];
  if (raw === undefined) return fallback;
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n : fallback;
}

function fmt(n: number): string {
  if (!Number.isFinite(n)) return '0';
  const r = Math.round(n * 1000) / 1000;
  return Object.is(r, -0) ? '0' : String(r);
}

/**
 * Convert basic SVG geometric primitives to canonical path `d` commands.
 */
function rectToPath(attrs: Record<string, string>): string | null {
  const x = numAttr(attrs, 'x', 0);
  const y = numAttr(attrs, 'y', 0);
  const w = numAttr(attrs, 'width', 0);
  const h = numAttr(attrs, 'height', 0);
  if (w <= 0 || h <= 0) return null;
  let rx = numAttr(attrs, 'rx', 0);
  let ry = numAttr(attrs, 'ry', rx);
  if (attrs.rx === undefined && attrs.ry !== undefined) rx = ry;
  rx = Math.max(0, Math.min(rx, w / 2));
  ry = Math.max(0, Math.min(ry, h / 2));
  if (rx <= 0 || ry <= 0) {
    return `M${fmt(x)} ${fmt(y)}L${fmt(x + w)} ${fmt(y)}L${fmt(x + w)} ${fmt(y + h)}L${fmt(x)} ${fmt(y + h)}Z`;
  }
  return [
    `M${fmt(x + rx)} ${fmt(y)}`,
    `L${fmt(x + w - rx)} ${fmt(y)}`,
    `A${fmt(rx)} ${fmt(ry)} 0 0 1 ${fmt(x + w)} ${fmt(y + ry)}`,
    `L${fmt(x + w)} ${fmt(y + h - ry)}`,
    `A${fmt(rx)} ${fmt(ry)} 0 0 1 ${fmt(x + w - rx)} ${fmt(y + h)}`,
    `L${fmt(x + rx)} ${fmt(y + h)}`,
    `A${fmt(rx)} ${fmt(ry)} 0 0 1 ${fmt(x)} ${fmt(y + h - ry)}`,
    `L${fmt(x)} ${fmt(y + ry)}`,
    `A${fmt(rx)} ${fmt(ry)} 0 0 1 ${fmt(x + rx)} ${fmt(y)}`,
    'Z',
  ].join('');
}

function circleToPath(attrs: Record<string, string>): string | null {
  const cx = numAttr(attrs, 'cx', 0);
  const cy = numAttr(attrs, 'cy', 0);
  const r = numAttr(attrs, 'r', 0);
  if (r <= 0) return null;
  return `M${fmt(cx - r)} ${fmt(cy)}A${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(cx + r)} ${fmt(cy)}A${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(cx - r)} ${fmt(cy)}Z`;
}

function ellipseToPath(attrs: Record<string, string>): string | null {
  const cx = numAttr(attrs, 'cx', 0);
  const cy = numAttr(attrs, 'cy', 0);
  const rx = numAttr(attrs, 'rx', 0);
  const ry = numAttr(attrs, 'ry', 0);
  if (rx <= 0 || ry <= 0) return null;
  return `M${fmt(cx - rx)} ${fmt(cy)}A${fmt(rx)} ${fmt(ry)} 0 1 0 ${fmt(cx + rx)} ${fmt(cy)}A${fmt(rx)} ${fmt(ry)} 0 1 0 ${fmt(cx - rx)} ${fmt(cy)}Z`;
}

function lineToPath(attrs: Record<string, string>): string | null {
  const x1 = numAttr(attrs, 'x1', 0);
  const y1 = numAttr(attrs, 'y1', 0);
  const x2 = numAttr(attrs, 'x2', 0);
  const y2 = numAttr(attrs, 'y2', 0);
  if (x1 === x2 && y1 === y2) return null;
  return `M${fmt(x1)} ${fmt(y1)}L${fmt(x2)} ${fmt(y2)}`;
}

function polyToPath(attrs: Record<string, string>, closed: boolean): string | null {
  const raw = attrs.points ?? '';
  const nums = raw.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi);
  if (!nums || nums.length < 4) return null;
  const parts: string[] = [];
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = parseFloat(nums[i]);
    const y = parseFloat(nums[i + 1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    parts.push(`${parts.length === 0 ? 'M' : 'L'}${fmt(x)} ${fmt(y)}`);
  }
  if (parts.length < 2) return null;
  return closed ? `${parts.join('')}Z` : parts.join('');
}

function extractPathBounds(d: string): SvgBounds | null {
  // Fast deterministic token scanner supporting M/m/L/l/H/h/V/v/C/c/S/s/Q/q/T/t/A/a/Z/z
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g);
  if (!tokens || tokens.length === 0) return null;
  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const touch = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };
  const nextNum = (): number => {
    const t = tokens[i++];
    const n = t !== undefined ? parseFloat(t) : NaN;
    return Number.isFinite(n) ? n : 0;
  };
  const isCmd = (t: string | undefined) => Boolean(t && /^[a-zA-Z]$/.test(t));

  while (i < tokens.length) {
    if (isCmd(tokens[i])) {
      cmd = tokens[i++];
    }
    if (!cmd) break;
    const rel = cmd === cmd.toLowerCase();
    const upper = cmd.toUpperCase();
    if (upper === 'Z') {
      cx = sx;
      cy = sy;
      cmd = '';
      continue;
    }
    if (upper === 'M') {
      const x = (rel ? cx : 0) + nextNum();
      const y = (rel ? cy : 0) + nextNum();
      cx = x;
      cy = y;
      sx = x;
      sy = y;
      touch(x, y);
      cmd = rel ? 'l' : 'L';
    } else if (upper === 'L') {
      const x = (rel ? cx : 0) + nextNum();
      const y = (rel ? cy : 0) + nextNum();
      cx = x;
      cy = y;
      touch(x, y);
    } else if (upper === 'H') {
      cx = (rel ? cx : 0) + nextNum();
      touch(cx, cy);
    } else if (upper === 'V') {
      cy = (rel ? cy : 0) + nextNum();
      touch(cx, cy);
    } else if (upper === 'C') {
      const x1 = (rel ? cx : 0) + nextNum();
      const y1 = (rel ? cy : 0) + nextNum();
      const x2 = (rel ? cx : 0) + nextNum();
      const y2 = (rel ? cy : 0) + nextNum();
      const x = (rel ? cx : 0) + nextNum();
      const y = (rel ? cy : 0) + nextNum();
      touch(x1, y1);
      touch(x2, y2);
      touch(x, y);
      cx = x;
      cy = y;
    } else if (upper === 'S' || upper === 'Q') {
      const x1 = (rel ? cx : 0) + nextNum();
      const y1 = (rel ? cy : 0) + nextNum();
      const x = (rel ? cx : 0) + nextNum();
      const y = (rel ? cy : 0) + nextNum();
      touch(x1, y1);
      touch(x, y);
      cx = x;
      cy = y;
    } else if (upper === 'T') {
      const x = (rel ? cx : 0) + nextNum();
      const y = (rel ? cy : 0) + nextNum();
      touch(x, y);
      cx = x;
      cy = y;
    } else if (upper === 'A') {
      const rx = Math.abs(nextNum());
      const ry = Math.abs(nextNum());
      nextNum(); // rotation
      nextNum(); // large-arc-flag
      nextNum(); // sweep-flag
      const x = (rel ? cx : 0) + nextNum();
      const y = (rel ? cy : 0) + nextNum();
      touch(cx - rx, cy - ry);
      touch(cx + rx, cy + ry);
      touch(x, y);
      cx = x;
      cy = y;
    } else {
      i++;
    }
  }

  if (!Number.isFinite(minX)) return null;
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(0, maxX - minX),
    height: Math.max(0, maxY - minY),
  };
}

function transformPathToTarget(d: string, vb: SvgViewBox, targetSize: number): string {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g);
  if (!tokens || tokens.length === 0) return d;
  const maxDim = Math.max(vb.width, vb.height, 1e-4);
  const scale = targetSize / maxDim;
  const cxVb = vb.x + vb.width / 2;
  const cyVb = vb.y + vb.height / 2;

  const tx = (x: number) => (x - cxVb) * scale;
  const ty = (y: number) => (y - cyVb) * scale;

  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  const out: string[] = [];

  const nextNum = () => {
    const n = parseFloat(tokens[i++] ?? '0');
    return Number.isFinite(n) ? n : 0;
  };
  const isCmd = (t: string | undefined) => Boolean(t && /^[a-zA-Z]$/.test(t));

  while (i < tokens.length) {
    if (isCmd(tokens[i])) cmd = tokens[i++];
    if (!cmd) break;
    const rel = cmd === cmd.toLowerCase();
    const upper = cmd.toUpperCase();
    if (upper === 'Z') {
      cx = sx;
      cy = sy;
      out.push('Z');
      cmd = '';
      continue;
    }
    if (upper === 'M') {
      cx = (rel ? cx : 0) + nextNum();
      cy = (rel ? cy : 0) + nextNum();
      sx = cx;
      sy = cy;
      out.push(`M${fmt(tx(cx))} ${fmt(ty(cy))}`);
      cmd = rel ? 'l' : 'L';
    } else if (upper === 'L') {
      cx = (rel ? cx : 0) + nextNum();
      cy = (rel ? cy : 0) + nextNum();
      out.push(`L${fmt(tx(cx))} ${fmt(ty(cy))}`);
    } else if (upper === 'H') {
      cx = (rel ? cx : 0) + nextNum();
      out.push(`L${fmt(tx(cx))} ${fmt(ty(cy))}`);
    } else if (upper === 'V') {
      cy = (rel ? cy : 0) + nextNum();
      out.push(`L${fmt(tx(cx))} ${fmt(ty(cy))}`);
    } else if (upper === 'C') {
      const x1 = (rel ? cx : 0) + nextNum();
      const y1 = (rel ? cy : 0) + nextNum();
      const x2 = (rel ? cx : 0) + nextNum();
      const y2 = (rel ? cy : 0) + nextNum();
      cx = (rel ? cx : 0) + nextNum();
      cy = (rel ? cy : 0) + nextNum();
      out.push(`C${fmt(tx(x1))} ${fmt(ty(y1))} ${fmt(tx(x2))} ${fmt(ty(y2))} ${fmt(tx(cx))} ${fmt(ty(cy))}`);
    } else if (upper === 'S') {
      const x2 = (rel ? cx : 0) + nextNum();
      const y2 = (rel ? cy : 0) + nextNum();
      cx = (rel ? cx : 0) + nextNum();
      cy = (rel ? cy : 0) + nextNum();
      out.push(`S${fmt(tx(x2))} ${fmt(ty(y2))} ${fmt(tx(cx))} ${fmt(ty(cy))}`);
    } else if (upper === 'Q') {
      const x1 = (rel ? cx : 0) + nextNum();
      const y1 = (rel ? cy : 0) + nextNum();
      cx = (rel ? cx : 0) + nextNum();
      cy = (rel ? cy : 0) + nextNum();
      out.push(`Q${fmt(tx(x1))} ${fmt(ty(y1))} ${fmt(tx(cx))} ${fmt(ty(cy))}`);
    } else if (upper === 'T') {
      cx = (rel ? cx : 0) + nextNum();
      cy = (rel ? cy : 0) + nextNum();
      out.push(`T${fmt(tx(cx))} ${fmt(ty(cy))}`);
    } else if (upper === 'A') {
      const rx = Math.abs(nextNum()) * scale;
      const ry = Math.abs(nextNum()) * scale;
      const rot = nextNum();
      const laf = nextNum() ? 1 : 0;
      const sf = nextNum() ? 1 : 0;
      cx = (rel ? cx : 0) + nextNum();
      cy = (rel ? cy : 0) + nextNum();
      out.push(`A${fmt(rx)} ${fmt(ry)} ${fmt(rot)} ${laf} ${sf} ${fmt(tx(cx))} ${fmt(ty(cy))}`);
    } else {
      i++;
    }
  }
  return out.join('');
}

const FORBIDDEN_ELEMENTS_RE =
  /<\s*(script|foreignobject|iframe|object|embed|applet|link|meta|audio|video|image)\b[\s\S]*?(?:<\s*\/\s*\1\s*>|\/\s*>)/gi;

const FORBIDDEN_OPEN_ONLY_RE =
  /<\s*(script|foreignobject|iframe|object|embed|applet|link|meta|audio|video|image)\b[^>]*>/gi;

const SAFE_ELEMENTS = new Set([
  'svg',
  'g',
  'defs',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'lineargradient',
  'radialgradient',
  'stop',
  'clippath',
  'mask',
  'filter',
  'fegaussianblur',
  'feturbulence',
  'fedisplacementmap',
  'fecolormatrix',
  'feblend',
  'fecomposite',
  'feflood',
  'feoffset',
  'femerge',
  'femergenode',
  'pattern',
  'title',
  'desc',
  'text',
  'tspan',
]);

export function sanitizeSvgMarkup(rawSvg: string, maxBytes = DEFAULT_MAX_SVG_BYTES): {
  svg: string;
  strippedCount: number;
  warnings: string[];
} {
  const warnings: string[] = [];
  if (typeof rawSvg !== 'string' || !rawSvg.trim()) {
    throw new Error('SVG input is empty.');
  }
  if (Buffer.byteLength(rawSvg, 'utf8') > maxBytes) {
    throw new Error(`SVG exceeds ${Math.round(maxBytes / 1024)} KB safety ceiling.`);
  }

  let strippedCount = 0;
  let cleaned = rawSvg
    // Strip XML processing instructions, DOCTYPE/ENTITY (XXE), and HTML comments
    .replace(/<\?[\s\S]*?\?>/g, () => {
      strippedCount++;
      return '';
    })
    .replace(/<!DOCTYPE[\s\S]*?>/gi, () => {
      strippedCount++;
      return '';
    })
    .replace(/<!ENTITY[\s\S]*?>/gi, () => {
      strippedCount++;
      return '';
    })
    .replace(/<!--[\s\S]*?-->/g, '');

  // Strip dangerous elements completely
  cleaned = cleaned.replace(FORBIDDEN_ELEMENTS_RE, () => {
    strippedCount++;
    return '';
  });
  cleaned = cleaned.replace(FORBIDDEN_OPEN_ONLY_RE, () => {
    strippedCount++;
    return '';
  });

  // Sanitize <style> blocks
  cleaned = cleaned.replace(/<\s*style\b[^>]*>([\s\S]*?)<\s*\/\s*style\s*>/gi, (_m, css: string) => {
    const res = sanitizeStyleValue(css);
    strippedCount += res.stripped;
    if (!res.value) return '';
    return `<style>${res.value}</style>`;
  });

  // Rebuild every remaining tag stripping unsafe tags, on* handlers, and dangerous URIs
  cleaned = cleaned.replace(/<(\/?)([a-zA-Z_:][a-zA-Z0-9_.:-]*)([\s\S]*?)(\/?)>/g, (full, slash, rawTag, rawAttrs, selfClose) => {
    const tag = String(rawTag).toLowerCase();
    if (!SAFE_ELEMENTS.has(tag)) {
      strippedCount++;
      return '';
    }
    if (slash === '/') {
      return `</${rawTag}>`;
    }
    const attrs = parseAttrs(String(rawAttrs));
    const safeAttrs: string[] = [];
    for (const [k, v] of Object.entries(attrs)) {
      // Drop all event handlers
      if (k.startsWith('on')) {
        strippedCount++;
        continue;
      }
      // Drop external or dangerous URIs on href/xlink:href/src/formaction
      if (k === 'href' || k === 'xlink:href' || k === 'src' || k === 'formaction') {
        if (isDangerousUri(v)) {
          strippedCount++;
          continue;
        }
      }
      // Sanitize inline style attributes
      if (k === 'style') {
        const res = sanitizeStyleValue(v);
        strippedCount += res.stripped;
        if (!res.value) continue;
        safeAttrs.push(`style="${escapeXmlAttr(res.value)}"`);
        continue;
      }
      // Sanitize url(...) inside fill/stroke/clip-path/mask/filter attributes
      if (
        (k === 'fill' || k === 'stroke' || k === 'clip-path' || k === 'mask' || k === 'filter') &&
        /url\s*\(/i.test(v)
      ) {
        const res = sanitizeStyleValue(v);
        strippedCount += res.stripped;
        safeAttrs.push(`${k}="${escapeXmlAttr(res.value)}"`);
        continue;
      }
      // Reject javascript:/data: in any attribute value just in case
      if (/^\s*(javascript|vbscript|data):/i.test(v)) {
        strippedCount++;
        continue;
      }
      safeAttrs.push(`${k}="${escapeXmlAttr(v)}"`);
    }
    if (tag === 'svg' && !('xmlns' in attrs)) {
      safeAttrs.unshift('xmlns="http://www.w3.org/2000/svg"');
    }
    const attrStr = safeAttrs.length > 0 ? ` ${safeAttrs.join(' ')}` : '';
    return `<${rawTag}${attrStr}${selfClose ? '/>' : '>'}`;
  });

  if (strippedCount > 0) {
    warnings.push(`Sanitized ${strippedCount} unsafe SVG construct(s).`);
  }

  // Ensure root <svg> exists
  if (!/<\s*svg\b/i.test(cleaned)) {
    throw new Error('Input does not contain a valid <svg> root element.');
  }

  return { svg: cleaned.trim(), strippedCount, warnings };
}

function parseViewBoxFromSvg(svg: string): SvgViewBox {
  const svgOpenMatch = svg.match(/<\s*svg\b([^>]*)>/i);
  const attrs = svgOpenMatch ? parseAttrs(svgOpenMatch[1]) : {};
  if (attrs.viewbox) {
    const parts = attrs.viewbox.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts.every((n) => Number.isFinite(n)) && parts[2] > 0 && parts[3] > 0) {
      return { x: parts[0], y: parts[1], width: parts[2], height: parts[3] };
    }
  }
  const w = numAttr(attrs, 'width', 0);
  const h = numAttr(attrs, 'height', 0);
  if (w > 0 && h > 0) {
    return { x: 0, y: 0, width: w, height: h };
  }
  return { x: 0, y: 0, width: 100, height: 100 };
}

export function ingestSvgToMv2Paths(rawSvg: string, options: SvgIngestOptions = {}): SvgIngestResult {
  const { svg: sanitizedSvg, strippedCount, warnings } = sanitizeSvgMarkup(
    rawSvg,
    options.maxBytes ?? DEFAULT_MAX_SVG_BYTES,
  );
  const viewBox = parseViewBoxFromSvg(sanitizedSvg);

  // Extract geometric shapes into canonical path `d` strings
  const rawPaths: string[] = [];
  const shapeRe = /<\s*(path|rect|circle|ellipse|line|polyline|polygon)\b([^>]*?)\/?\s*>/gi;
  let m: RegExpExecArray | null;
  while ((m = shapeRe.exec(sanitizedSvg)) !== null) {
    const tag = m[1].toLowerCase();
    const attrs = parseAttrs(m[2]);
    let d: string | null = null;
    if (tag === 'path' && attrs.d && attrs.d.trim()) {
      d = attrs.d.trim();
    } else if (tag === 'rect') {
      d = rectToPath(attrs);
    } else if (tag === 'circle') {
      d = circleToPath(attrs);
    } else if (tag === 'ellipse') {
      d = ellipseToPath(attrs);
    } else if (tag === 'line') {
      d = lineToPath(attrs);
    } else if (tag === 'polyline') {
      d = polyToPath(attrs, false);
    } else if (tag === 'polygon') {
      d = polyToPath(attrs, true);
    }
    if (d && d.length > 0 && !/\bNaN\b/.test(d)) {
      rawPaths.push(d);
    }
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of rawPaths) {
    const b = extractPathBounds(p);
    if (!b) continue;
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }

  const effectiveViewBox: SvgViewBox =
    viewBox.width > 0 && viewBox.height > 0
      ? viewBox
      : Number.isFinite(minX)
        ? {
            x: minX,
            y: minY,
            width: Math.max(1, maxX - minX),
            height: Math.max(1, maxY - minY),
          }
        : { x: 0, y: 0, width: 100, height: 100 };

  const bounds: SvgBounds = Number.isFinite(minX)
    ? {
        minX,
        minY,
        maxX,
        maxY,
        width: Math.max(0, maxX - minX),
        height: Math.max(0, maxY - minY),
      }
    : {
        minX: effectiveViewBox.x,
        minY: effectiveViewBox.y,
        maxX: effectiveViewBox.x + effectiveViewBox.width,
        maxY: effectiveViewBox.y + effectiveViewBox.height,
        width: effectiveViewBox.width,
        height: effectiveViewBox.height,
      };

  const paths = options.targetSize
    ? rawPaths.map((p) => transformPathToTarget(p, effectiveViewBox, options.targetSize!))
    : rawPaths;

  // Ensure root <svg> carries a normalized viewBox attribute
  let finalSvg = sanitizedSvg;
  if (!/\bviewBox=/i.test(finalSvg.slice(0, 260))) {
    finalSvg = finalSvg.replace(
      /<\s*svg\b/i,
      `<svg viewBox="${fmt(effectiveViewBox.x)} ${fmt(effectiveViewBox.y)} ${fmt(effectiveViewBox.width)} ${fmt(effectiveViewBox.height)}"`,
    );
  }

  return {
    sanitizedSvg: finalSvg,
    paths,
    bounds,
    viewBox: effectiveViewBox,
    strippedCount,
    warnings,
  };
}
