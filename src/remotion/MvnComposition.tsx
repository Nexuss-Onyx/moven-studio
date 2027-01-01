import { useEffect, useMemo, useRef } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { MovenRenderer } from '../engine/render/renderer';
import type { MvnCompositionProps } from './types';

/**
 * Single Source of Truth Remotion Composition.
 *
 * Used identically by:
 * - Studio interactive preview (`<Player component={MvnComposition} ... />`)
 * - Headless server export (`@remotion/renderer` -> MP4 / WebM)
 *
 * Every frame is rendered purely as `f(bundle, frame / fps)`.
 */
export function MvnComposition({ bundle, showSafeZones = false }: MvnCompositionProps) {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderer = useMemo(() => new MovenRenderer(), []);

  const timeSec = frame / Math.max(1, fps);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderer.renderFrame(bundle, timeSec, ctx, width, height, { showSafeZones });
  }, [bundle, timeSec, width, height, showSafeZones, renderer]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#0D0F0E' }}>
      <canvas
        ref={canvasRef}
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
    </AbsoluteFill>
  );
}
