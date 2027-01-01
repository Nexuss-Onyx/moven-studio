import assert from 'node:assert/strict';
import test from 'node:test';
import { MotionFilm } from '../mv/dsl';
import type { AssetCreditRecord, ResolvedAssetManifest } from '../mv/v2/schema';
import { compileMv2ToMvn, deserializeMvn, serializeMvn } from './compiler';
import { MVN_VERSION } from './schema';

function makeBaseStage2Program() {
  return new MotionFilm('s2-audit-test', {
    title: 'Stage 2 Audit Test',
    author: 'Verifier',
    aspect: '16:9',
    fps: 30,
  })
    .palette({
      bg: '#F7F5F0',
      ink: '#171917',
      primary: '#1A5C45',
      accent: '#C98A2E',
    })
    .postFx({
      grainAmount: 0.025,
      vignette: 0.2,
      bloom: { enabled: true, threshold: 0.72, strength: 0.35, radius: 18 },
    })
    .camera({
      x: [
        { t: 0, v: 0 },
        { t: 8, v: 60 },
      ],
      zoom: [
        { t: 0, v: 1 },
        { t: 8, v: 1.06 },
      ],
      driftAmp: 2.5,
      driftFreq: 0.5,
    })
    .beat('b1', 'Open', 'hook', 0, 4, 'match_morph')
    .beat('b2', 'Hold', 'resolve', 4, 8, 'luminance_bloom')
    .asset({
      id: 'hero-photo',
      kind: 'image',
      query: 'forest studio desk',
      source: 'unresolved',
      required: true,
      constraints: { minWidth: 1200, minHeight: 700, commercialSafeOnly: true },
    })
    .asset({
      id: 'broll-clip',
      kind: 'video',
      query: 'product orbit',
      source: 'unresolved',
      required: true,
    })
    .actor({
      id: 'env',
      kind: 'environment',
      enterSec: 0,
      exitSec: 8,
      zDepth: -200,
      x: 960,
      y: 540,
      w: 1920,
      h: 1080,
      payload: {
        kind: 'environment',
        module: 'sky_dome',
        primaryColor: '#F7F5F0',
        secondaryColor: '#E5E0D5',
      },
    })
    .actor({
      id: 'key-light',
      kind: 'light',
      enterSec: 0,
      exitSec: 8,
      zDepth: -120,
      x: 960,
      y: 540,
      w: 1400,
      h: 900,
      payload: {
        kind: 'light',
        lightType: 'radial_glow',
        color: '#1A5C45',
        intensity: 0.45,
      },
    })
    .media('photo-actor', {
      assetSlot: 'hero-photo',
      mediaKind: 'image',
      x: 600,
      y: 540,
      w: 800,
      h: 500,
      enterSec: 0,
      exitSec: 8,
      zDepth: 0,
    })
    .media('video-actor', {
      assetSlot: 'broll-clip',
      mediaKind: 'video',
      x: 1320,
      y: 540,
      w: 640,
      h: 360,
      enterSec: 2,
      exitSec: 6,
      zDepth: 40,
    })
    .actor({
      id: 'title',
      kind: 'kinetic_text',
      enterSec: 0,
      exitSec: 8,
      zDepth: 80,
      x: 960,
      y: 180,
      w: 1000,
      h: 120,
      payload: {
        kind: 'kinetic_text',
        text: 'Deterministic Media',
        fontFamily: 'Space Grotesk',
        fontSize: 64,
        color: '#171917',
        revealMode: 'word_mask_slide',
      },
    })
    .actor({
      id: 'wave',
      kind: 'waveform',
      enterSec: 0,
      exitSec: 8,
      zDepth: 60,
      x: 960,
      y: 900,
      w: 600,
      h: 80,
      payload: {
        kind: 'waveform',
        barCount: 16,
        colors: ['#1A5C45', '#C98A2E'],
      },
    })
    .matchLink('photo-actor', 'video-actor', 3.5, 0.8, 'object_wipe')
    .foley('whoosh', 3.5, { vel: 90 })
    .foley('chime', 4.0, { vel: 85 })
    .loudness(-14)
    .build();
}

function makeGoodManifest(shaPhoto = 'a'.repeat(64)): ResolvedAssetManifest {
  return {
    version: '2.3.0',
    generatedAt: '2027-01-01T00:00:00.000Z',
    offlineReady: true,
    entries: [
      {
        slotId: 'hero-photo',
        kind: 'image',
        sha256: shaPhoto,
        mimeType: 'image/png',
        bytes: 409600,
        localUri: `/api/v1/locker/${shaPhoto}`,
        source: 'locker',
        provider: 'test-locker',
        width: 1920,
        height: 1080,
        license: {
          id: 'CC-BY-4.0',
          author: 'Test Artist',
          attributionRequired: true,
          attributionText: 'Photo by Test Artist (CC-BY-4.0)',
        },
        fetchedAt: '2027-01-01T00:00:00.000Z',
      },
      {
        slotId: 'broll-clip',
        kind: 'video',
        sha256: 'b'.repeat(64),
        mimeType: 'video/mp4',
        bytes: 1200000,
        localUri: `/api/v1/locker/${'b'.repeat(64)}`,
        source: 'locker',
        provider: 'test-locker',
        width: 1280,
        height: 720,
        durationSec: 6.0,
        fps: 30,
        license: {
          id: 'CC0-1.0',
          attributionRequired: false,
        },
        fetchedAt: '2027-01-01T00:00:00.000Z',
      },
    ],
  };
}

const GOOD_CREDITS: AssetCreditRecord[] = [
  {
    slotId: 'hero-photo',
    kind: 'image',
    sha256: 'a'.repeat(64),
    provider: 'test-locker',
    licenseId: 'CC-BY-4.0',
    author: 'Test Artist',
    attributionRequired: true,
    attributionText: 'Photo by Test Artist (CC-BY-4.0)',
  },
  {
    slotId: 'broll-clip',
    kind: 'video',
    sha256: 'b'.repeat(64),
    provider: 'test-locker',
    licenseId: 'CC0-1.0',
    attributionRequired: false,
    attributionText: 'Public Domain (CC0-1.0)',
  },
];

test('MVN2.3 passes all 16 gates, embeds asset hashes in checksum, and round-trips losslessly', () => {
  const mv2 = makeBaseStage2Program();
  const manifestA = makeGoodManifest('a'.repeat(64));
  const manifestB = makeGoodManifest('c'.repeat(64));

  const resA = compileMv2ToMvn(mv2, {
    resolvedAssets: manifestA,
    credits: GOOD_CREDITS,
    measuredLufs: -14.1,
    truePeakDbTp: -1.1,
  });
  const resB = compileMv2ToMvn(mv2, {
    resolvedAssets: manifestB,
    credits: GOOD_CREDITS,
    measuredLufs: -14.1,
    truePeakDbTp: -1.1,
  });

  assert.equal(resA.ok, true);
  assert.ok(resA.bundle);
  assert.equal(resA.bundle.version, MVN_VERSION);
  assert.equal(resA.bundle.audit.checks.length, 16);
  assert.equal(
    resA.bundle.audit.checks.every((c) => c.status === 'pass'),
    true,
    `Expected 16/16 pass, got: ${JSON.stringify(resA.bundle.audit.checks.filter((c) => c.status !== 'pass'))}`
  );
  assert.notEqual(resA.bundle.checksum, resB.bundle?.checksum, 'Swapping bound asset sha256 must change checksum');

  // Round-trip serialize/deserialize preserves resolvedAssets, credits & checksum
  const raw = serializeMvn(resA.bundle);
  const rt = deserializeMvn(raw);
  assert.equal(rt.ok, true);
  assert.ok(rt.bundle);
  assert.equal(rt.bundle.checksum, resA.bundle.checksum);
  assert.equal(rt.bundle.resolvedAssets?.entries.length, 2);
  assert.equal(rt.bundle.credits?.length, 2);
});

test('MVN2.3 auditor catches each of the 6 Stage 2 failure gates deterministically', () => {
  const mv2 = makeBaseStage2Program();
  const getCheck = (res: ReturnType<typeof compileMv2ToMvn>, id: string) =>
    res.bundle?.audit.checks.find((c) => c.id === id);

  // 11. asset-manifest-pinned (missing required slot)
  const missingManifest: ResolvedAssetManifest = {
    version: '2.3.0',
    generatedAt: '2027-01-01T00:00:00.000Z',
    offlineReady: false,
    entries: [],
  };
  assert.equal(getCheck(compileMv2ToMvn(mv2, { resolvedAssets: missingManifest }), 'asset-manifest-pinned')?.status, 'fail');

  // 12. license-attribution-complete (CC-BY without attribution text)
  const noAttrManifest = makeGoodManifest();
  noAttrManifest.entries[0].license.attributionText = '';
  assert.equal(
    getCheck(compileMv2ToMvn(mv2, { resolvedAssets: noAttrManifest, credits: [] }), 'license-attribution-complete')?.status,
    'fail'
  );

  // 13. media-resolution-floor (tiny image below minWidth/minHeight)
  const lowResManifest = makeGoodManifest();
  lowResManifest.entries[0].width = 400;
  lowResManifest.entries[0].height = 240;
  assert.equal(
    getCheck(compileMv2ToMvn(mv2, { resolvedAssets: lowResManifest, credits: GOOD_CREDITS }), 'media-resolution-floor')?.status,
    'fail'
  );

  // 14. video-fps-duration-fit (clip shorter than actor span)
  const shortVideoManifest = makeGoodManifest();
  shortVideoManifest.entries[1].durationSec = 1.5;
  assert.equal(
    getCheck(compileMv2ToMvn(mv2, { resolvedAssets: shortVideoManifest, credits: GOOD_CREDITS }), 'video-fps-duration-fit')?.status,
    'fail'
  );

  // 15. audio-lufs-headroom (clipping + way off target)
  assert.equal(
    getCheck(
      compileMv2ToMvn(mv2, {
        resolvedAssets: makeGoodManifest(),
        credits: GOOD_CREDITS,
        measuredLufs: -7.5,
        truePeakDbTp: 0.4,
      }),
      'audio-lufs-headroom'
    )?.status,
    'fail'
  );

  // 16. zero-network-at-render (external https URI leak in manifest)
  const leakManifest = makeGoodManifest();
  leakManifest.entries[0].localUri = 'https://evil.example/image.png';
  assert.equal(
    getCheck(compileMv2ToMvn(mv2, { resolvedAssets: leakManifest, credits: GOOD_CREDITS }), 'zero-network-at-render')?.status,
    'fail'
  );
});
