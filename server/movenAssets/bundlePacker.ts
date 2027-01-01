/**
 * Node-only portable `.mvn` bundle packer (`packPortableMvnBundle`).
 * Copies a compiled `MVN2.3` bundle, all referenced content-addressed locker blobs,
 * `resolved-manifest.json`, `credits.json`, and `credits.md` into a self-contained directory
 * so headless rendering runs with zero network access.
 */

import fs from 'node:fs';
import path from 'node:path';
import { buildCreditsFromManifest, formatCreditsMarkdown } from '../../src/engine/assets/credits';
import { serializeMvn } from '../../src/engine/mvn/compiler';
import type { CompiledMvnFile } from '../../src/engine/mvn/schema';
import type { ResolvedAssetManifest } from '../../src/engine/mv/v2/schema';
import { getSharedAssetLocker, type AssetLocker } from './locker';

export interface PackPortableBundleResult {
  outDir: string;
  mvnPath: string;
  manifestPath: string;
  creditsJsonPath: string;
  creditsMdPath: string;
  blobCount: number;
  totalBytes: number;
  missingBlobs: string[];
}

export function packPortableMvnBundle(
  bundle: CompiledMvnFile,
  outDir: string,
  locker: AssetLocker = getSharedAssetLocker()
): PackPortableBundleResult {
  fs.mkdirSync(outDir, { recursive: true });
  const blobsDir = path.join(outDir, 'blobs');
  fs.mkdirSync(blobsDir, { recursive: true });

  const manifest: ResolvedAssetManifest = bundle.resolvedAssets ?? {
    version: '2.3.0',
    entries: [],
    generatedAt: new Date().toISOString(),
    offlineReady: true,
  };

  let blobCount = 0;
  let totalBytes = 0;
  const missingBlobs: string[] = [];

  for (const entry of manifest.entries) {
    if (entry.source !== 'locker') continue;
    const found = locker.getBlobFilePath(entry.sha256);
    if (!found || !fs.existsSync(found.fullPath)) {
      missingBlobs.push(`${entry.slotId}:${entry.sha256}`);
      continue;
    }
    const srcPath = found.fullPath;
    const ext = path.extname(srcPath) || '.bin';
    const dest = path.join(blobsDir, `${entry.sha256}${ext}`);
    if (!fs.existsSync(dest)) {
      fs.copyFileSync(srcPath, dest);
    }
    blobCount++;
    totalBytes += fs.statSync(dest).size;
  }

  const credits = bundle.credits ?? buildCreditsFromManifest(manifest);
  const creditsMd = formatCreditsMarkdown(bundle.program.title, credits);

  const mvnPath = path.join(outDir, 'film.mvn');
  const manifestPath = path.join(outDir, 'resolved-manifest.json');
  const creditsJsonPath = path.join(outDir, 'credits.json');
  const creditsMdPath = path.join(outDir, 'credits.md');

  fs.writeFileSync(mvnPath, serializeMvn(bundle), 'utf8');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  fs.writeFileSync(creditsJsonPath, JSON.stringify(credits, null, 2), 'utf8');
  fs.writeFileSync(creditsMdPath, creditsMd, 'utf8');

  totalBytes +=
    fs.statSync(mvnPath).size +
    fs.statSync(manifestPath).size +
    fs.statSync(creditsJsonPath).size +
    fs.statSync(creditsMdPath).size;

  return {
    outDir,
    mvnPath,
    manifestPath,
    creditsJsonPath,
    creditsMdPath,
    blobCount,
    totalBytes,
    missingBlobs,
  };
}
