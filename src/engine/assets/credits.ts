/**
 * Asset Credits & Attribution Ledger Helper (`WP-S2-3` / `WP-S2-8`)
 */

import type { AssetCreditRecord, ResolvedAssetManifest } from '../mv/v2/schema';

export function buildCreditsFromManifest(manifest: ResolvedAssetManifest | undefined): AssetCreditRecord[] {
  if (!manifest || !manifest.entries.length) return [];
  const seen = new Set<string>();
  const out: AssetCreditRecord[] = [];
  for (const entry of manifest.entries) {
    const key = `${entry.slotId}:${entry.sha256}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const authorPart = entry.license.author ? ` by ${entry.license.author}` : '';
    const licensePart = entry.license.id || 'unknown';
    const attributionText =
      entry.license.attributionText?.trim() ||
      `${entry.slotId} (${entry.kind}) — ${entry.provider}${authorPart} [${licensePart}]${entry.sourceUrl ? ` — ${entry.sourceUrl}` : ''}`;
    out.push({
      slotId: entry.slotId,
      kind: entry.kind,
      sha256: entry.sha256,
      provider: entry.provider,
      licenseId: licensePart,
      author: entry.license.author,
      sourceUrl: entry.license.sourceUrl ?? entry.sourceUrl,
      attributionRequired: Boolean(entry.license.attributionRequired),
      attributionText,
    });
  }
  return out.sort((a, b) => a.slotId.localeCompare(b.slotId) || a.sha256.localeCompare(b.sha256));
}

export function formatCreditsMarkdown(
  title: string,
  credits: AssetCreditRecord[],
  generatedAt = new Date().toISOString(),
): string {
  const lines: string[] = [
    `# Credits & Asset Attribution — ${title}`,
    '',
    `Generated: ${generatedAt}`,
    `Total pinned assets: ${credits.length}`,
    '',
    '| Slot | Kind | Provider | License | Author | Attribution | Source |',
    '|---|---|---|---|---|---|---|',
  ];
  for (const c of credits) {
    const src = c.sourceUrl ? `[link](${c.sourceUrl})` : 'local/procedural';
    lines.push(
      `| \`${c.slotId}\` | ${c.kind} | ${c.provider} | ${c.licenseId} | ${c.author ?? '—'} | ${c.attributionRequired ? 'Required' : 'Optional'} | ${src} |`,
    );
  }
  lines.push('');
  const required = credits.filter((c) => c.attributionRequired);
  if (required.length > 0) {
    lines.push('## Required Attributions', '');
    for (const r of required) {
      lines.push(`- ${r.attributionText}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}
