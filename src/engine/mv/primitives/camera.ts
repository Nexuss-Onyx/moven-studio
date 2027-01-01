/**
 * `.mv` Motion Primitives — Deterministic Camera Evaluator (pan / zoom / focus / rotate)
 */

import { evaluateKeyframes, type MvPrimitiveKeyframe } from './keyframes';

export interface MvCameraDef {
  x?: MvPrimitiveKeyframe[];
  y?: MvPrimitiveKeyframe[];
  zoom?: MvPrimitiveKeyframe[];
  rotationDeg?: MvPrimitiveKeyframe[];
  focusX?: MvPrimitiveKeyframe[];
  focusY?: MvPrimitiveKeyframe[];
}

export interface EvaluatedCameraState {
  x: number;
  y: number;
  zoom: number;
  rotationDeg: number;
  focusX: number; // normalized 0..1 stage coordinate
  focusY: number; // normalized 0..1 stage coordinate
}

export const DEFAULT_CAMERA_STATE: EvaluatedCameraState = {
  x: 0,
  y: 0,
  zoom: 1,
  rotationDeg: 0,
  focusX: 0.5,
  focusY: 0.5,
};

/**
 * Pure camera evaluator for a scene at scene-relative `localTimeSec`.
 * Zoom is safely bounded [0.25..4.0] so camera moves can never invert or vanish.
 */
export function evaluateCamera(
  camera: MvCameraDef | undefined,
  localTimeSec: number
): EvaluatedCameraState {
  if (!camera) return { ...DEFAULT_CAMERA_STATE };
  const t = Number.isFinite(localTimeSec) ? localTimeSec : 0;
  return {
    x: evaluateKeyframes(camera.x ?? [], t, 0),
    y: evaluateKeyframes(camera.y ?? [], t, 0),
    zoom: evaluateKeyframes(camera.zoom ?? [], t, 1, { clampMin: 0.25, clampMax: 4.0 }),
    rotationDeg: evaluateKeyframes(camera.rotationDeg ?? [], t, 0, { clampMin: -45, clampMax: 45 }),
    focusX: evaluateKeyframes(camera.focusX ?? [], t, 0.5, { clampMin: 0, clampMax: 1 }),
    focusY: evaluateKeyframes(camera.focusY ?? [], t, 0.5, { clampMin: 0, clampMax: 1 }),
  };
}
