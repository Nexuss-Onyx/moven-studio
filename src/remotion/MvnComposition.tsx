import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AbsoluteFill,
  OffthreadVideo,
  continueRender,
  delayRender,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { evaluateRenderPlanV2Frame } from '../engine/mv/v2/compileMv2';
import type { EvaluatedActorState, MediaActorPayload, ResolvedAssetEntry } from '../engine/mv/v2/schema';
import {
  computeMockupAperture,
  evaluateVideoSourceTimeSec,
  type MediaAssetCache,
} from '../engine/render/drawMedia';
import { gradeToCssFilter } from '../engine/render/lut';
import { MovenRenderer } from '../engine/render/renderer';
import { getOrCreateMediaCache, preloadManifestAssets } from './assetPreloader';
import type { MvnCompositionProps } from './types';

function resolveClipUrl(entry: ResolvedAssetEntry): string {
  // In headless export, localUri may be file:// or loopback HTTP; in browser preview it is /api/v1/locker/<sha>
  return entry.localUri;
}

/**
 * Single Source of Truth Remotion Composition (`WP-S2-5`).
 *
 * Hybrid sandwich compositing stack:
 *   1. Background Canvas2D world layer (zDepth < videoZ)
 *   2. Frame-accurate Remotion `<OffthreadVideo>` plates synced to trim/speed/loop/freeze/grade/mockup
 *   3. Foreground Canvas2D vector/rig/kinetic/post-FX layer (zDepth >= videoZ)
 *
 * When a film has no active video actors, renders in a single ultra-fast Canvas2D pass.
 */
export function MvnComposition({ bundle, showSafeZones = false }: MvnCompositionProps) {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderer = useMemo(() => new MovenRenderer(), []);
  const [mediaReady, setMediaReady] = useState(false);
  const mediaCacheRef = useRef<MediaAssetCache | null>(null);

  const manifest = bundle.renderPlanV2?.resolvedAssets;
  const manifestKey = useMemo(
    () => `${bundle.checksum}:${manifest?.entries.map((e) => e.sha256).join(',') ?? ''}`,
    [bundle.checksum, manifest],
  );

  // Preload images, sanitized SVGs, 3D .cube LUTs, and webfonts behind delayRender()
  useEffect(() => {
    let cancelled = false;
    mediaCacheRef.current = getOrCreateMediaCache(bundle.checksum);
    if (!manifest || manifest.entries.length === 0) {
      setMediaReady(true);
      return;
    }
    const handle = delayRender(`moven-preload-${bundle.checksum.slice(0, 8)}`);
    preloadManifestAssets(bundle.checksum, manifest, 12000)
      .then((res) => {
        if (!cancelled) {
          mediaCacheRef.current = res.cache;
          setMediaReady(true);
        }
      })
      .finally(() => {
        continueRender(handle);
      });
    return () => {
      cancelled = true;
    };
  }, [manifestKey, bundle.checksum, manifest]);

  const timeSec = frame / Math.max(1, fps);

  // Locate active video actors for frame-locked <OffthreadVideo> mounting
  const activeVideoLayers = useMemo(() => {
    const planV2 = bundle.renderPlanV2;
    if (!planV2 || !manifest) return [] as Array<{ state: EvaluatedActorState; entry: ResolvedAssetEntry }>;
    const evalFrame = evaluateRenderPlanV2Frame(planV2, timeSec);
    const out: Array<{ state: EvaluatedActorState; entry: ResolvedAssetEntry }> = [];
    for (const st of evalFrame.actors) {
      if (st.actor.payload.kind !== 'media' || st.actor.payload.mediaKind !== 'video') continue;
      const payload = st.actor.payload as MediaActorPayload;
      const entry = manifest.entries.find((e) => e.slotId === payload.assetSlot);
      if (!entry) continue;
      out.push({ state: st, entry });
    }
    return out;
  }, [bundle.renderPlanV2, manifest, timeSec]);

  const hasVideo = activeVideoLayers.length > 0;
  const videoZThreshold = hasVideo
    ? Math.max(...activeVideoLayers.map((v) => v.state.actor.zDepth)) + 0.01
    : 0;

  // Render Canvas2D pass(es)
  useEffect(() => {
    if (!mediaReady) return;
    const bgCanvas = bgCanvasRef.current;
    if (!bgCanvas) return;
    if (bgCanvas.width !== width) bgCanvas.width = width;
    if (bgCanvas.height !== height) bgCanvas.height = height;
    const bgCtx = bgCanvas.getContext('2d');
    if (!bgCtx) return;

    renderer.renderFrame(bundle, timeSec, bgCtx, width, height, {
      showSafeZones: hasVideo ? false : showSafeZones,
      mediaCache: mediaCacheRef.current ?? undefined,
      layerPass: hasVideo ? 'bg' : 'all',
      videoZThreshold,
    });

    if (hasVideo) {
      const fgCanvas = fgCanvasRef.current;
      if (fgCanvas) {
        if (fgCanvas.width !== width) fgCanvas.width = width;
        if (fgCanvas.height !== height) fgCanvas.height = height;
        const fgCtx = fgCanvas.getContext('2d');
        if (fgCtx) {
          renderer.renderFrame(bundle, timeSec, fgCtx, width, height, {
            showSafeZones,
            mediaCache: mediaCacheRef.current ?? undefined,
            layerPass: 'fg',
            videoZThreshold,
          });
        }
      }
    }
  }, [bundle, timeSec, width, height, showSafeZones, renderer, mediaReady, hasVideo, videoZThreshold]);

  const planV2 = bundle.renderPlanV2;
  const stageScale = planV2 ? Math.min(width / planV2.stageWidth, height / planV2.stageHeight) : 1;
  const offsetX = planV2 ? (width - planV2.stageWidth * stageScale) / 2 : 0;
  const offsetY = planV2 ? (height - planV2.stageHeight * stageScale) / 2 : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: planV2?.color.palette.bg ?? '#0D0F0E' }}>
      <canvas
        ref={bgCanvasRef}
        width={width}
        height={height}
        data-testid="mvn-stage-canvas"
        data-frame={frame}
        data-time={timeSec.toFixed(3)}
        data-checksum={bundle.checksum}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      />

      {hasVideo &&
        activeVideoLayers.map(({ state, entry }) => {
          const payload = state.actor.payload as MediaActorPayload;
          const edit = payload.edit;
          const mockup = edit?.mockup;
          const aperture = mockup ? computeMockupAperture(mockup.kind, state.w, state.h) : null;
          const boxW = (aperture ? aperture.aw : state.w) * state.scaleX * state.screenScale * stageScale;
          const boxH = (aperture ? aperture.ah : state.h) * state.scaleY * state.screenScale * stageScale;
          const centerX = offsetX + (state.screenX + (aperture?.ax ?? 0) * state.screenScale) * stageScale;
          const centerY = offsetY + (state.screenY + (aperture?.ay ?? 0) * state.screenScale) * stageScale;
          const radius = (aperture ? aperture.radius : edit?.cornerRadius ?? payload.cornerRadius ?? 0) * stageScale;
          const cssFilter = gradeToCssFilter(edit?.grade, (edit?.blurPx ?? 0) + state.depthBlurPx);
          const sourceSec = evaluateVideoSourceTimeSec(state.localTime, entry.durationSec, edit);
          const startFromFrames = Math.max(0, Math.round(sourceSec * fps));
          const flipX = edit?.flipX ? -1 : 1;
          const flipY = edit?.flipY ? -1 : 1;

          return (
            <div
              key={state.actor.id}
              data-testid={`mvn-video-layer-${state.actor.id}`}
              style={{
                position: 'absolute',
                left: centerX - boxW * 0.5,
                top: centerY - boxH * 0.5,
                width: boxW,
                height: boxH,
                overflow: 'hidden',
                borderRadius: edit?.maskShape === 'circle' ? '9999px' : radius,
                opacity: Math.max(0, Math.min(1, state.opacity * (edit?.opacity ?? 1))),
                transform: `rotate(${state.rotationDeg}deg) scale(${flipX}, ${flipY})`,
                mixBlendMode: (edit?.blendMode && edit.blendMode !== 'source-over'
                  ? edit.blendMode
                  : 'normal') as React.CSSProperties['mixBlendMode'],
                filter: cssFilter !== 'none' ? cssFilter : undefined,
                pointerEvents: 'none',
              }}
            >
              <OffthreadVideo
                src={resolveClipUrl(entry)}
                startFrom={startFromFrames}
                playbackRate={Math.max(0.25, Math.min(4, edit?.playbackRate ?? 1))}
                muted={payload.muted !== false}
                volume={payload.volume ?? 0}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: edit?.fit ?? payload.fit ?? 'cover',
                }}
              />
            </div>
          );
        })}

      {hasVideo && (
        <canvas
          ref={fgCanvasRef}
          width={width}
          height={height}
          data-testid="mvn-fg-canvas"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            display: 'block',
            pointerEvents: 'none',
          }}
        />
      )}
    </AbsoluteFill>
  );
}
