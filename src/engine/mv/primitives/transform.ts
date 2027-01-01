/**
 * `.mv` Motion Primitives — Deterministic Layout & Transform Evaluator
 */

import { clamp01 } from '../../math/curves';

export type MvAnchor =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'center-left'
  | 'center'
  | 'center-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type MvFitMode = 'contain' | 'cover' | 'fill' | 'none';

export interface MvLayoutBox {
  /** X position in logical stage units (or normalized 0..1 when unit='norm') */
  x: number;
  /** Y position in logical stage units (or normalized 0..1 when unit='norm') */
  y: number;
  /** Width in logical stage units (or normalized 0..1 when unit='norm') */
  w: number;
  /** Height in logical stage units (or normalized 0..1 when unit='norm') */
  h: number;
  anchor?: MvAnchor;
  fit?: MvFitMode;
  unit?: 'px' | 'norm';
}

export interface MvTransformState {
  /** Resolved anchor origin in stage pixels */
  originX: number;
  originY: number;
  /** Top-left un-rotated rect in stage pixels */
  left: number;
  top: number;
  width: number;
  height: number;
  /** Center of rect in stage pixels */
  centerX: number;
  centerY: number;
  translateX: number;
  translateY: number;
  scaleX: number;
  scaleY: number;
  rotationDeg: number;
  opacity: number;
  anchorOffsetX: number;
  anchorOffsetY: number;
}

export interface SafeAreaInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
  width: number;
  height: number;
}

export function anchorFactors(anchor: MvAnchor = 'center'): { fx: number; fy: number } {
  switch (anchor) {
    case 'top-left':
      return { fx: 0, fy: 0 };
    case 'top-center':
      return { fx: 0.5, fy: 0 };
    case 'top-right':
      return { fx: 1, fy: 0 };
    case 'center-left':
      return { fx: 0, fy: 0.5 };
    case 'center-right':
      return { fx: 1, fy: 0.5 };
    case 'bottom-left':
      return { fx: 0, fy: 1 };
    case 'bottom-center':
      return { fx: 0.5, fy: 1 };
    case 'bottom-right':
      return { fx: 1, fy: 1 };
    case 'center':
    default:
      return { fx: 0.5, fy: 0.5 };
  }
}

export function computeSafeArea(
  stageW: number,
  stageH: number,
  aspect: '16:9' | '9:16' | '1:1' | '4:5' = '16:9'
): SafeAreaInsets {
  const ratio =
    aspect === '9:16'
      ? { top: 0.11, bottom: 0.16, left: 0.07, right: 0.07 }
      : aspect === '1:1'
        ? { top: 0.08, bottom: 0.09, left: 0.08, right: 0.08 }
        : aspect === '4:5'
          ? { top: 0.08, bottom: 0.11, left: 0.07, right: 0.07 }
          : { top: 0.06, bottom: 0.08, left: 0.06, right: 0.06 };
  const top = stageH * ratio.top;
  const bottom = stageH * ratio.bottom;
  const left = stageW * ratio.left;
  const right = stageW * ratio.right;
  return { top, right, bottom, left, width: stageW - left - right, height: stageH - top - bottom };
}

/**
 * Resolve a layout box + dynamic animated offsets into exact deterministic pixel coordinates.
 */
export function evaluateTransform(
  layout: MvLayoutBox,
  stageW: number,
  stageH: number,
  delta?: {
    x?: number;
    y?: number;
    scale?: number;
    scaleX?: number;
    scaleY?: number;
    rotationDeg?: number;
    opacity?: number;
  }
): MvTransformState {
  const isNorm = layout.unit === 'norm';
  const baseX = isNorm ? layout.x * stageW : layout.x;
  const baseY = isNorm ? layout.y * stageH : layout.y;
  const width = Math.max(0, isNorm ? layout.w * stageW : layout.w);
  const height = Math.max(0, isNorm ? layout.h * stageH : layout.h);

  const { fx, fy } = anchorFactors(layout.anchor ?? 'center');
  const anchorOffsetX = fx * width;
  const anchorOffsetY = fy * height;

  const translateX = Number.isFinite(delta?.x) ? (delta!.x as number) : 0;
  const translateY = Number.isFinite(delta?.y) ? (delta!.y as number) : 0;
  const uniformScale = Number.isFinite(delta?.scale) ? (delta!.scale as number) : 1;
  const scaleX = (Number.isFinite(delta?.scaleX) ? (delta!.scaleX as number) : 1) * uniformScale;
  const scaleY = (Number.isFinite(delta?.scaleY) ? (delta!.scaleY as number) : 1) * uniformScale;
  const rotationDeg = Number.isFinite(delta?.rotationDeg) ? (delta!.rotationDeg as number) : 0;
  const opacity = clamp01(Number.isFinite(delta?.opacity) ? (delta!.opacity as number) : 1);

  const originX = baseX + translateX;
  const originY = baseY + translateY;
  const left = originX - anchorOffsetX;
  const top = originY - anchorOffsetY;

  return {
    originX,
    originY,
    left,
    top,
    width,
    height,
    centerX: left + width * 0.5,
    centerY: top + height * 0.5,
    translateX,
    translateY,
    scaleX,
    scaleY,
    rotationDeg,
    opacity,
    anchorOffsetX,
    anchorOffsetY,
  };
}

/**
 * Compute target draw rect for fitting a source asset (srcW x srcH) inside (dstW x dstH).
 */
export function computeFitRect(
  srcW: number,
  srcH: number,
  dstX: number,
  dstY: number,
  dstW: number,
  dstH: number,
  fit: MvFitMode = 'cover'
): { x: number; y: number; w: number; h: number } {
  if (srcW <= 0 || srcH <= 0 || fit === 'fill') {
    return { x: dstX, y: dstY, w: dstW, h: dstH };
  }
  if (fit === 'none') {
    return { x: dstX + (dstW - srcW) * 0.5, y: dstY + (dstH - srcH) * 0.5, w: srcW, h: srcH };
  }
  const scale = fit === 'contain' ? Math.min(dstW / srcW, dstH / srcH) : Math.max(dstW / srcW, dstH / srcH);
  const w = srcW * scale;
  const h = srcH * scale;
  return { x: dstX + (dstW - w) * 0.5, y: dstY + (dstH - h) * 0.5, w, h };
}
