/**
 * Moven Script Format — Canonical Serializer (round-trip & diff safe)
 */

import { normalizeMvs } from './parser';
import { MVS_MAGIC, type MvsDocument } from './schema';

export function stableStringify(value: unknown): string {
  const canonicalize = (node: unknown): unknown => {
    if (Array.isArray(node)) {
      return node.map(canonicalize);
    }
    if (node !== null && typeof node === 'object') {
      const sorted: Record<string, unknown> = {};
      for (const key of Object.keys(node as Record<string, unknown>).sort()) {
        const val = (node as Record<string, unknown>)[key];
        if (val !== undefined) {
          sorted[key] = canonicalize(val);
        }
      }
      return sorted;
    }
    return node;
  };
  return JSON.stringify(canonicalize(value), null, 2);
}

/**
 * Serialize a normalized MvsDocument into canonical `.mvs` JSON text.
 * Identical logical documents always serialize to byte-identical strings.
 */
export function serializeMvs(doc: MvsDocument, opts?: { includeHeader?: boolean }): string {
  const normalized = normalizeMvs(doc);
  const body = stableStringify(normalized);
  if (opts?.includeHeader === false) return body;
  return `// ${MVS_MAGIC} | MOVEN SCRIPT v${normalized.version} | ID ${normalized.id}\n${body}\n`;
}
