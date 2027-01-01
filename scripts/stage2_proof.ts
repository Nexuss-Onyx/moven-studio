/**
 * Stage 2 Dual Flagship Real-Media Proof Script (`WP-S2-10`)
 *
 * Loads the two slot-first fixtures:
 *   1. `Instruction/Fixtures/product-media.mv`     -> `archive/stage2-proof/product-media/`
 *   2. `Instruction/Fixtures/documentary-media.mv` -> `archive/stage2-proof/documentary-media/`
 *
 * Synthesizes crisp, deterministic high-resolution local media assets (1920×1080 PNG stills,
 * 1280×720 30 fps H.264 MP4 B-roll clips, 48 kHz WAV music/ambience/voice/SFX stems, and a
 * multi-path geometric SVG mark), pins them into `AssetLocker` (100% offline, zero network),
 * resolves slots via `resolveSlotsForProgram()`, mixes multi-track 48 kHz stereo audio via
 * `mixMultiTrackAudio()` (sidechain ducking, J/L cuts, ITU-R BS.1770 LUFS mastering), compiles
 * `MVN2.3` (double-compile checksum check + `deserializeMvn` round-trip check), packs a portable
 * offline bundle via `packPortableMvnBundle()`, renders real H.264 + AAC 48 kHz stereo MP4 via
 * headless Remotion (`renderBundleToFile`), generates `contact-sheet.png` via `ffmpeg`, verifies
 * streams via `ffprobe`, and writes `proof-report.json`.
 */

import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { formatCreditsMarkdown } from '../src/engine/assets/credits';
import { decodeAudioFileToStereoPcm, mixMultiTrackAudio } from '../src/engine/audio/mixer';
import { parseMv2 } from '../src/engine/mv/v2/parser';
import { serializeMv2 } from '../src/engine/mv/v2/serialize';
import type { MvProgramV2, MvV2AssetKind } from '../src/engine/mv/v2/schema';
import { compileMv2ToMvn, deserializeMvn } from '../src/engine/mvn/compiler';
import { packPortableMvnBundle } from '../server/movenAssets/bundlePacker';
import { generateSfxWav } from '../server/movenAssets/audioGen';
import { generateCubeLut, generateOverlaySvg } from '../server/movenAssets/generators';
import { getSharedAssetLocker, type AssetLocker } from '../server/movenAssets/locker';
import { getSharedSearchIndex } from '../server/movenAssets/sharedIndex';
import { resolveSlotsForProgram } from '../server/movenAssets/slotResolver';
import { renderBundleToFile } from '../server/render/exportService';

const OUT_ROOT = path.resolve(process.cwd(), 'archive', 'stage2-proof');

function runFfmpeg(args: string[]): void {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
}

function encodeStereoWav(left: Float32Array, right: Float32Array, sampleRate = 48000): Buffer {
  const n = Math.min(left.length, right.length);
  const dataBytes = n * 4;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, left[i])) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, right[i])) * 32767), 46 + i * 4);
  }
  return buf;
}

/** Synthesize a clean 1920x1080 architectural/editorial gradient PNG plate with geometric depth. */
function makeEditorialPng(outPath: string, palette: {
  bgExprR: string;
  bgExprG: string;
  bgExprB: string;
  accentBox1: string;
  accentBox2: string;
  accentBox3: string;
}): void {
  const vf = [
    `geq=r='${palette.bgExprR}':g='${palette.bgExprG}':b='${palette.bgExprB}'`,
    `drawbox=x=180:y=160:w=560:h=720:color=${palette.accentBox1}@0.28:t=fill`,
    `drawbox=x=210:y=190:w=500:h=4:color=${palette.accentBox2}@0.75:t=fill`,
    `drawbox=x=860:y=220:w=880:h=460:color=${palette.accentBox3}@0.22:t=fill`,
    `drawbox=x=860:y=720:w=620:h=160:color=${palette.accentBox2}@0.18:t=fill`,
    `drawgrid=width=160:height=160:thickness=1:color=white@0.06`,
  ].join(',');
  runFfmpeg([
    '-f', 'lavfi',
    '-i', 'color=c=black:s=1920x1080:d=0.1',
    '-vf', vf,
    '-frames:v', '1',
    outPath,
  ]);
}

/** Synthesize a smooth 1920x1080 30 fps H.264 MP4 B-roll clip with clamped cinematic motion gradients. */
function makeBrollMp4(outPath: string, durationSec: number, mode: 'product' | 'ocean'): void {
  const vf =
    mode === 'product'
      ? "geq=r='clip(14+18*sin(X/420+T*0.7)+14*(1-Y/H),0,255)':g='clip(34+36*pow(1-Y/H,1.1)+22*cos(X/380-T*0.5),0,255)':b='clip(36+32*pow(1-Y/H,1.0)+18*sin((X+Y)/520+T*0.4),0,255)',drawbox=x='mod(t*260,2400)-380':y=0:w=280:h=1080:color=#2DD4BF@0.09:t=fill,drawbox=x=180:y='520+sin(t*1.1)*24':w=1560:h=2:color=#FDE68A@0.32:t=fill"
      : "geq=r='clip(14+38*pow(1-Y/H,2.0)+12*sin(X/480+T*0.35),0,255)':g='clip(24+46*pow(1-Y/H,1.5)+14*cos(X/420-T*0.3),0,255)':b='clip(44+58*pow(1-Y/H,1.0)+16*sin(Y/340-T*0.25),0,255)',drawbox=x=0:y='790+sin(t*0.7)*8':w=1920:h=2:color=#FEF3C7@0.26:t=fill,drawbox=x=0:y='855+cos(t*0.6)*10':w=1920:h=2:color=#38BDF8@0.20:t=fill";
  runFfmpeg([
    '-f', 'lavfi',
    '-i', `color=c=black:s=1920x1080:d=${durationSec}:r=30`,
    '-vf', vf,
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', '20',
    '-pix_fmt', 'yuv420p',
    '-an',
    outPath,
  ]);
}

/** Synthesize a rich warm stereo ambient music pad WAV (48 kHz). */
function makeMusicWav(durationSec: number, rootHz: number, chordRatios: number[]): Buffer {
  const sr = 48000;
  const n = Math.ceil(durationSec * sr);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const swell = 0.72 + 0.28 * Math.sin(2 * Math.PI * 0.22 * t);
    let sL = 0;
    let sR = 0;
    for (let k = 0; k < chordRatios.length; k++) {
      const f = rootHz * chordRatios[k];
      const detune = (k - 1.5) * 0.35;
      const wL = Math.sin(2 * Math.PI * (f + detune) * t) + 0.22 * Math.sin(2 * Math.PI * f * 2 * t);
      const wR = Math.sin(2 * Math.PI * (f - detune) * t + 0.4) + 0.22 * Math.sin(2 * Math.PI * f * 2 * t + 0.2);
      sL += wL / chordRatios.length;
      sR += wR / chordRatios.length;
    }
    // Gentle rhythmic pulse
    const pulse = 0.8 + 0.2 * Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * 1.46 * t), 2);
    left[i] = sL * 0.28 * swell * pulse;
    right[i] = sR * 0.28 * swell * pulse;
  }
  return encodeStereoWav(left, right, sr);
}

/** Synthesize a clean speech-like formant narration stem with clear active/pause cadence for ducking proof. */
function makeVoiceCadenceWav(durationSec: number): Buffer {
  const sr = 48000;
  const n = Math.ceil(durationSec * sr);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const segments: Array<[number, number, number]> = [
    [0.0, 1.35, 132],
    [1.6, 3.05, 126],
    [3.85, 5.3, 138],
    [5.55, 7.1, 122],
  ];
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    let val = 0;
    for (const [s, e, baseF] of segments) {
      if (t >= s && t <= e) {
        const local = t - s;
        const segDur = e - s;
        const env = Math.sin(Math.min(1, local / 0.08) * Math.PI * 0.5) *
          Math.sin(Math.min(1, (segDur - local) / 0.1) * Math.PI * 0.5);
        const syllabic = 0.55 + 0.45 * Math.sin(2 * Math.PI * 4.2 * local);
        const f0 = baseF * (1 + 0.04 * Math.sin(2 * Math.PI * 1.3 * local));
        const glottal =
          0.5 * Math.sin(2 * Math.PI * f0 * local) +
          0.32 * Math.sin(2 * Math.PI * f0 * 2 * local) +
          0.2 * Math.sin(2 * Math.PI * f0 * 3 * local) +
          0.12 * Math.sin(2 * Math.PI * f0 * 5 * local);
        val += glottal * env * syllabic * 0.34;
      }
    }
    left[i] = val;
    right[i] = val;
  }
  return encodeStereoWav(left, right, sr);
}

/** Synthesize filtered airy room/wind ambience WAV. */
function makeAmbienceWav(durationSec: number, seed: number): Buffer {
  const sr = 48000;
  const n = Math.ceil(durationSec * sr);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  let s = seed | 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) / 0xffffffff) * 2 - 1;
  };
  let lpL = 0;
  let lpR = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const breeze = 0.65 + 0.35 * Math.sin(2 * Math.PI * 0.18 * t);
    lpL = lpL * 0.96 + rand() * 0.04;
    lpR = lpR * 0.96 + rand() * 0.04;
    left[i] = lpL * 0.28 * breeze;
    right[i] = lpR * 0.28 * breeze;
  }
  return encodeStereoWav(left, right, sr);
}

const LUMEN_MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <polygon points="60,8 108,36 108,84 60,112 12,84 12,36" fill="#0F2622" stroke="#2DD4BF" stroke-width="5"/>
  <polygon points="60,26 88,42 88,74 60,90 32,74 32,42" fill="#2DD4BF" fill-opacity="0.22" stroke="#FDE68A" stroke-width="3"/>
  <circle cx="60" cy="58" r="14" fill="#F59E0B"/>
</svg>`;

async function pinBufferSlot(
  locker: AssetLocker,
  slotId: string,
  kind: MvV2AssetKind,
  buffer: Buffer,
  mimeType: string,
  provider: string,
  author: string,
): Promise<string> {
  const rec = await locker.pinBuffer({
    buffer,
    kind,
    declaredMimeType: mimeType,
    provider,
    pinned: true,
    license: {
      id: 'CC0-1.0',
      author,
      attributionRequired: true,
      attributionText: `${slotId} synthesized locally by ${author} (CC0-1.0)`,
    },
  });
  return rec.sha256;
}

function ffprobeSummary(mp4Path: string): {
  durationSec: number;
  bytes: number;
  streams: Array<{ type: string; codec: string; width?: number; height?: number; sampleRate?: string; channels?: number }>;
} {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', mp4Path],
    { encoding: 'utf8' },
  );
  const parsed = JSON.parse(out) as {
    format?: { duration?: string; size?: string };
    streams?: Array<{ codec_type?: string; codec_name?: string; width?: number; height?: number; sample_rate?: string; channels?: number }>;
  };
  return {
    durationSec: Number(parsed.format?.duration ?? 0),
    bytes: Number(parsed.format?.size ?? 0),
    streams: (parsed.streams ?? []).map((s) => ({
      type: s.codec_type ?? 'unknown',
      codec: s.codec_name ?? 'unknown',
      ...(s.width ? { width: s.width } : {}),
      ...(s.height ? { height: s.height } : {}),
      ...(s.sample_rate ? { sampleRate: s.sample_rate } : {}),
      ...(s.channels ? { channels: s.channels } : {}),
    })),
  };
}

function assignPinnedSha(mv2: MvProgramV2, slotId: string, sha256: string): void {
  const slot = mv2.assets.find((a) => a.id === slotId);
  if (!slot) throw new Error(`Missing slot ${slotId} in fixture ${mv2.meta.id}`);
  slot.pinnedSha256 = sha256;
  slot.source = 'local';
}

async function runProof(
  name: 'product-media' | 'documentary-media',
  fixturePath: string,
  pinAssets: (mv2: MvProgramV2, locker: AssetLocker, tmpDir: string) => Promise<void>,
  tileSpec: string,
) {
  const outDir = path.join(OUT_ROOT, name);
  fs.mkdirSync(outDir, { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `moven-s2-${name}-`));
  const locker = getSharedAssetLocker();

  console.log(`\n=== Stage 2 Proof: ${name} ===`);
  try {
    const rawText = fs.readFileSync(fixturePath, 'utf8');
    const parsed = parseMv2(rawText);
    if (!parsed.ok || !parsed.program) {
      throw new Error(`Failed to parse ${fixturePath}: ${JSON.stringify(parsed.diagnostics)}`);
    }
    const mv2 = parsed.program;

    // 1. Synthesize & pin all real media assets into AssetLocker
    await pinAssets(mv2, locker, tmpDir);

    // 2. Resolve slots strictly offline (zero external network calls)
    const resolved = await resolveSlotsForProgram(mv2, {
      searchIndex: getSharedSearchIndex(),
      locker,
      offlineOnly: true,
      includeLive: false,
      commercialSafeOnly: true,
      useFileUris: true,
    });
    if (!resolved.ok) {
      throw new Error(`Slot resolution failed for ${name}: ${JSON.stringify(resolved.diagnostics)}`);
    }

    const durationSec = Math.max(...resolved.updatedMv2.beats.map((b) => b.end), 3);

    // 3. Mix multi-track 48 kHz stereo audio stems + LUFS mastering + 60 Hz envelopes
    const pcmLookup: Record<string, ReturnType<typeof decodeAudioFileToStereoPcm>> = {};
    for (const stem of resolved.updatedMv2.audio.stems ?? []) {
      if (pcmLookup[stem.assetSlot]) continue;
      const entry = resolved.resolvedAssets.entries.find((e) => e.slotId === stem.assetSlot);
      if (!entry) continue;
      const found = locker.getBlobFilePath(entry.sha256);
      if (found?.fullPath) {
        pcmLookup[stem.assetSlot] = decodeAudioFileToStereoPcm(found.fullPath, 48000);
      }
    }
    const mixed = mixMultiTrackAudio(resolved.updatedMv2.audio, durationSec, pcmLookup, {
      sampleRate: 48000,
      includeProceduralScore: name === 'product-media',
      exportStems: true,
    });
    const masterWavPath = path.join(outDir, 'master.wav');
    fs.writeFileSync(masterWavPath, mixed.wavBytes);

    // 4. Compile MVN2.3 twice for deterministic checksum parity + deserialize round-trip
    const compileOpts = {
      audioSampleRate: 48000 as const,
      resolvedAssets: resolved.resolvedAssets,
      credits: resolved.credits,
      audioEnvelopesOverride: mixed.envelopes,
      measuredLufs: mixed.measuredLufs,
      truePeakDbTp: mixed.truePeakDbTp,
    };
    const c1 = compileMv2ToMvn(resolved.updatedMv2, compileOpts);
    const c2 = compileMv2ToMvn(resolved.updatedMv2, compileOpts);
    if (!c1.ok || !c1.bundle || !c2.ok || !c2.bundle) {
      throw new Error(`MVN2.3 compile failed for ${name}: ${JSON.stringify(c1.diagnostics)}`);
    }
    const bundle = c1.bundle;
    const doubleCompileMatch = bundle.checksum === c2.bundle.checksum;

    // 5. Pack portable offline bundle (writes film.mvn, resolved-manifest.json, credits.json, credits.md, blobs/)
    const packed = packPortableMvnBundle(bundle, outDir, locker);
    fs.writeFileSync(path.join(outDir, 'film.mv'), serializeMv2(resolved.updatedMv2), 'utf8');
    const creditsMdPath = path.join(outDir, 'credits.md');
    fs.writeFileSync(creditsMdPath, formatCreditsMarkdown(resolved.updatedMv2.meta.title, resolved.credits), 'utf8');

    // Verify lossless deserialize round-trip checksum
    const roundTrip = deserializeMvn(fs.readFileSync(packed.mvnPath, 'utf8'));
    const roundTripMatch = roundTrip.ok && roundTrip.bundle?.checksum === bundle.checksum;

    // 6. Render real H.264 + AAC 48 kHz stereo MP4 via headless Remotion (loopback offline asset server)
    const fps = 15;
    const totalFrames = Math.round(durationSec * fps);
    const mp4Path = path.join(outDir, 'film.mp4');
    console.log(`Rendering ${name}: ${totalFrames} frames @ 854x480 (${fps} fps) + 48 kHz AAC...`);
    let lastPct = -1;
    const renderRes = await renderBundleToFile(
      bundle,
      {
        format: 'mp4',
        quality: 'high',
        resolution: '480p',
        width: 854,
        height: 480,
        fps,
        durationSec,
        totalFrames,
        concurrency: 2,
      },
      mp4Path,
      (st, pct) => {
        if (pct !== lastPct && (pct % 25 === 0 || pct === 99)) {
          lastPct = pct;
          console.log(`  [${st} ${pct}%]`);
        }
      },
    );

    // 7. Generate visual contact-sheet.png (8 evenly spaced frames across full film)
    const contactSheetPath = path.join(outDir, 'contact-sheet.png');
    const stepSec = Math.max(0.5, durationSec / 8);
    runFfmpeg([
      '-i', mp4Path,
      '-vf', `fps=1/${stepSec.toFixed(3)},scale=426:240,tile=${tileSpec}`,
      '-frames:v', '1',
      contactSheetPath,
    ]);

    const probe = ffprobeSummary(mp4Path);
    const passedChecks = bundle.audit.checks.filter((c) => c.status === 'pass').length;
    const totalChecks = bundle.audit.checks.length;

    const proofReport = {
      name,
      mvnVersion: bundle.version,
      mvnChecksum: bundle.checksum,
      doubleCompileMatch,
      roundTripMatch,
      zeroNetworkOfflineExport: resolved.resolvedAssets.offlineReady && packed.missingBlobs.length === 0,
      durationSec,
      fps,
      totalFrames,
      auditScore: bundle.audit.score,
      auditPassed: bundle.audit.passed,
      auditGatesPassed: `${passedChecks}/${totalChecks}`,
      auditChecks: bundle.audit.checks,
      mediaAuditMetrics: bundle.mediaAuditMetrics,
      audio: {
        measuredLufs: mixed.measuredLufs,
        targetLufs: mixed.targetLufs,
        truePeakDbTp: mixed.truePeakDbTp,
        appliedGainDb: mixed.appliedGainDb,
        masterWavSha256: crypto.createHash('sha256').update(mixed.wavBytes).digest('hex'),
        masterWavBytes: mixed.wavBytes.length,
        exportedStems: mixed.stemBuffers ? Object.keys(mixed.stemBuffers) : [],
      },
      portableBundle: {
        blobCount: packed.blobCount,
        missingBlobs: packed.missingBlobs,
        totalBytes: packed.totalBytes,
      },
      mp4: {
        bytes: renderRes.fileBytes,
        sha256: renderRes.outputSha256,
        ffprobe: probe,
      },
    };

    fs.writeFileSync(path.join(outDir, 'proof-report.json'), JSON.stringify(proofReport, null, 2), 'utf8');
    console.log(
      `Done ${name}: gates=${passedChecks}/${totalChecks} (${bundle.audit.score}/100), ` +
        `LUFS=${mixed.measuredLufs} (target ${mixed.targetLufs}), peak=${mixed.truePeakDbTp} dBTP, ` +
        `doubleCompile=${doubleCompileMatch}, roundTrip=${roundTripMatch}, ` +
        `mp4Bytes=${renderRes.fileBytes}, streams=${JSON.stringify(probe.streams)}`,
    );
    return proofReport;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function main() {
  fs.mkdirSync(OUT_ROOT, { recursive: true });
  const onlyArg = process.argv.find((a) => a.startsWith('--only='))?.split('=')[1];
  const reports: Record<string, unknown> = {};

  if (!onlyArg || onlyArg === 'product-media') {
    reports.productMedia = await runProof(
      'product-media',
      path.resolve('Instruction/Fixtures/product-media.mv'),
      async (mv2, locker, tmpDir) => {
        const heroPng = path.join(tmpDir, 'hero-workspace.png');
        makeEditorialPng(heroPng, {
          bgExprR: '14+24*(X/W)+18*(1-Y/H)',
          bgExprG: '34+52*(1-Y/H)+24*(X/W)',
          bgExprB: '36+40*(X/W)+20*(1-Y/H)',
          accentBox1: '#0F2E28',
          accentBox2: '#2DD4BF',
          accentBox3: '#F59E0B',
        });
        assignPinnedSha(
          mv2,
          'hero-photo',
          await pinBufferSlot(locker, 'hero-photo', 'image', fs.readFileSync(heroPng), 'image/png', 'stage2-synth:ffmpeg', 'Moven Studio Synth'),
        );

        const brollMp4 = path.join(tmpDir, 'product-broll.mp4');
        makeBrollMp4(brollMp4, 6.0, 'product');
        assignPinnedSha(
          mv2,
          'hero-broll',
          await pinBufferSlot(locker, 'hero-broll', 'video', fs.readFileSync(brollMp4), 'video/mp4', 'stage2-synth:ffmpeg', 'Moven Studio Synth'),
        );

        assignPinnedSha(
          mv2,
          'brand-mark',
          await pinBufferSlot(locker, 'brand-mark', 'svg', Buffer.from(LUMEN_MARK_SVG, 'utf8'), 'image/svg+xml', 'stage2-synth:svg', 'Moven Studio Synth'),
        );

        const lut = generateCubeLut('nordic-clean-saas');
        if (!lut) throw new Error('Missing nordic-clean-saas LUT preset');
        assignPinnedSha(
          mv2,
          'grade-lut',
          await pinBufferSlot(locker, 'grade-lut', 'lut', Buffer.from(lut.content, 'utf8'), 'text/plain', 'generator:lut:nordic-clean-saas', 'Moven Procedural'),
        );

        const flare = generateOverlaySvg('anamorphic-flare', { color: '#FDE68A', opacity: 0.45 });
        if (flare) {
          assignPinnedSha(
            mv2,
            'optical-flare',
            await pinBufferSlot(locker, 'optical-flare', 'overlay', Buffer.from(flare, 'utf8'), 'image/svg+xml', 'generator:overlay:anamorphic-flare', 'Moven Procedural'),
          );
        }

        assignPinnedSha(
          mv2,
          'stem-music',
          await pinBufferSlot(locker, 'stem-music', 'audio_music', makeMusicWav(12.2, 220, [1, 1.25, 1.5, 1.875]), 'audio/wav', 'stage2-synth:music', 'Moven Audio Synth'),
        );
        assignPinnedSha(
          mv2,
          'stem-ambience',
          await pinBufferSlot(locker, 'stem-ambience', 'audio_ambience', makeAmbienceWav(12.2, 101), 'audio/wav', 'stage2-synth:ambience', 'Moven Audio Synth'),
        );
        const sfx = generateSfxWav('whoosh', 0.75, 42);
        if (sfx) {
          assignPinnedSha(
            mv2,
            'stem-sfx-hit',
            await pinBufferSlot(locker, 'stem-sfx-hit', 'audio_sfx', sfx.buffer, 'audio/wav', 'generator:sfx:whoosh', 'Moven Procedural'),
          );
        }
      },
      '4x2',
    );
  }

  if (!onlyArg || onlyArg === 'documentary-media') {
    reports.documentaryMedia = await runProof(
      'documentary-media',
      path.resolve('Instruction/Fixtures/documentary-media.mv'),
      async (mv2, locker, tmpDir) => {
        const obsPng = path.join(tmpDir, 'observatory.png');
        makeEditorialPng(obsPng, {
          bgExprR: '22+68*(1-Y/H)+24*sin(X/300)',
          bgExprG: '34+48*(1-Y/H)+18*(X/W)',
          bgExprB: '54+60*(X/W)+20*(1-Y/H)',
          accentBox1: '#1E293B',
          accentBox2: '#F59E0B',
          accentBox3: '#38BDF8',
        });
        assignPinnedSha(
          mv2,
          'still-observatory',
          await pinBufferSlot(locker, 'still-observatory', 'image', fs.readFileSync(obsPng), 'image/png', 'stage2-synth:ffmpeg', 'Moven Studio Synth'),
        );

        const lensPng = path.join(tmpDir, 'lens.png');
        makeEditorialPng(lensPng, {
          bgExprR: 'clip(18+24*(0.5+0.5*cos((X-W/2)/380)),0,255)',
          bgExprG: 'clip(38+54*(1-Y/H),0,255)',
          bgExprB: 'clip(66+68*(0.5+0.5*sin(Y/320)),0,255)',
          accentBox1: '#0C4A6E',
          accentBox2: '#38BDF8',
          accentBox3: '#FEF3C7',
        });
        assignPinnedSha(
          mv2,
          'grid-lens',
          await pinBufferSlot(locker, 'grid-lens', 'image', fs.readFileSync(lensPng), 'image/png', 'stage2-synth:ffmpeg', 'Moven Studio Synth'),
        );

        const tidePng = path.join(tmpDir, 'tide.png');
        makeEditorialPng(tidePng, {
          bgExprR: 'clip(14+26*(1-Y/H),0,255)',
          bgExprG: 'clip(28+44*(1-Y/H)+12*(0.5+0.5*sin(X/320)),0,255)',
          bgExprB: 'clip(58+78*(1-Y/H),0,255)',
          accentBox1: '#172554',
          accentBox2: '#60A5FA',
          accentBox3: '#F59E0B',
        });
        assignPinnedSha(
          mv2,
          'grid-tide',
          await pinBufferSlot(locker, 'grid-tide', 'image', fs.readFileSync(tidePng), 'image/png', 'stage2-synth:ffmpeg', 'Moven Studio Synth'),
        );

        const oceanMp4 = path.join(tmpDir, 'ocean-broll.mp4');
        makeBrollMp4(oceanMp4, 6.0, 'ocean');
        assignPinnedSha(
          mv2,
          'broll-ocean',
          await pinBufferSlot(locker, 'broll-ocean', 'video', fs.readFileSync(oceanMp4), 'video/mp4', 'stage2-synth:ffmpeg', 'Moven Studio Synth'),
        );

        const lut = generateCubeLut('warm-editorial-daylight');
        if (!lut) throw new Error('Missing warm-editorial-daylight LUT preset');
        assignPinnedSha(
          mv2,
          'doc-lut',
          await pinBufferSlot(locker, 'doc-lut', 'lut', Buffer.from(lut.content, 'utf8'), 'text/plain', 'generator:lut:warm-editorial-daylight', 'Moven Procedural'),
        );

        const grain = generateOverlaySvg('dust-motes', { color: '#FEF3C7', opacity: 0.35 });
        if (grain) {
          assignPinnedSha(
            mv2,
            'doc-grain',
            await pinBufferSlot(locker, 'doc-grain', 'overlay', Buffer.from(grain, 'utf8'), 'image/svg+xml', 'generator:overlay:dust-motes', 'Moven Procedural'),
          );
        }

        assignPinnedSha(
          mv2,
          'stem-voice',
          await pinBufferSlot(locker, 'stem-voice', 'audio_voice', makeVoiceCadenceWav(7.5), 'audio/wav', 'stage2-synth:voice', 'Moven Audio Synth'),
        );
        assignPinnedSha(
          mv2,
          'stem-doc-music',
          await pinBufferSlot(locker, 'stem-doc-music', 'audio_music', makeMusicWav(12.2, 196, [1, 1.2, 1.5, 1.8]), 'audio/wav', 'stage2-synth:music', 'Moven Audio Synth'),
        );
        assignPinnedSha(
          mv2,
          'stem-doc-amb',
          await pinBufferSlot(locker, 'stem-doc-amb', 'audio_ambience', makeAmbienceWav(12.2, 409), 'audio/wav', 'stage2-synth:ambience', 'Moven Audio Synth'),
        );
      },
      '4x2',
    );
  }

  console.log('\n=== STAGE 2 PROOFS COMPLETE ===');
  for (const [k, v] of Object.entries(reports)) {
    const r = v as { auditGatesPassed: string; auditScore: number; doubleCompileMatch: boolean; roundTripMatch: boolean; zeroNetworkOfflineExport: boolean; audio: { measuredLufs: number; truePeakDbTp: number }; mp4: { bytes: number } };
    console.log(
      `  ${k}: gates=${r.auditGatesPassed} score=${r.auditScore} LUFS=${r.audio.measuredLufs} peak=${r.audio.truePeakDbTp} doubleCompile=${r.doubleCompileMatch} roundTrip=${r.roundTripMatch} offline=${r.zeroNetworkOfflineExport} mp4=${r.mp4.bytes}B`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
