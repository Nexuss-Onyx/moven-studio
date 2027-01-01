/**
 * MV2 Primitives — 2.5D Perspective Camera, Parallax & Rack-Focus Depth of Field
 */

import type { CameraTrack25D, EvaluatedCameraState } from '../v2/schema';
import { impactShake, perpetualDrift } from './physics';
import { evalKeyframes, evalKeyframesVelocity } from './splines';

export function evaluateCamera25D(
  cam: CameraTrack25D,
  timeSec: number,
  seed: number
): EvaluatedCameraState {
  const fov = cam.fov ?? 900;
  const x = evalKeyframes(cam.x, timeSec, 0, 'natural_cubic');
  const y = evalKeyframes(cam.y, timeSec, 0, 'natural_cubic');
  const z = evalKeyframes(cam.z, timeSec, 0, 'natural_cubic');
  const zoom = Math.max(0.15, evalKeyframes(cam.zoom, timeSec, 1, 'natural_cubic'));
  const rollDeg = evalKeyframes(cam.rollDeg, timeSec, 0, 'natural_cubic');
  const focusDepth = evalKeyframes(cam.focusDepth, timeSec, 0, 'natural_cubic');
  const aperture = Math.max(0, evalKeyframes(cam.aperture, timeSec, 0, 'natural_cubic'));

  let shakeX = 0;
  let shakeY = 0;
  if (cam.shake) {
    for (const sh of cam.shake) {
      const s = impactShake(timeSec, sh.atSec, sh.durationSec, sh.ampPx, sh.freqHz ?? 22);
      shakeX += s.sx;
      shakeY += s.sy;
    }
  }

  const drift =
    (cam.driftAmp ?? 0) > 0
      ? perpetualDrift(timeSec, seed, cam.driftAmp ?? 3, cam.driftFreq ?? 0.3)
      : { dx: 0, dy: 0, drotDeg: 0 };

  const vx = evalKeyframesVelocity(cam.x, timeSec, 'natural_cubic');
  const vy = evalKeyframesVelocity(cam.y, timeSec, 'natural_cubic');
  const vz = evalKeyframesVelocity(cam.z, timeSec, 'natural_cubic');
  const speedPxPerSec = Math.hypot(vx, vy, vz);

  return {
    x,
    y,
    z,
    zoom,
    rollDeg: rollDeg + drift.drotDeg,
    fov,
    focusDepth,
    aperture,
    shakeX,
    shakeY,
    driftX: drift.dx,
    driftY: drift.dy,
    speedPxPerSec,
  };
}

export interface ProjectedPoint {
  screenX: number;
  screenY: number;
  screenScale: number;
  depthBlurPx: number;
  visible: boolean;
}

/**
 * Project a 2.5D world coordinate `(wx, wy, wz)` through the perspective camera.
 * - `zDepth < 0` sits behind the hero plane (slower parallax, recedes).
 * - `zDepth = 0` is the crisp hero focal plane.
 * - `zDepth > 0` sits closer to the lens (faster parallax, stronger foreground push).
 */
export function projectWorldPoint(
  wx: number,
  wy: number,
  wz: number,
  camera: EvaluatedCameraState,
  stageW: number,
  stageH: number
): ProjectedPoint {
  const relZ = wz - camera.z;
  const denom = Math.max(80, camera.fov - relZ);
  const persp = camera.fov / denom;
  const screenScale = persp * camera.zoom;

  const cx = stageW * 0.5;
  const cy = stageH * 0.5;

  // Apply parallax pan relative to center
  const dx = wx - cx - (camera.x + camera.shakeX + camera.driftX);
  const dy = wy - cy - (camera.y + camera.shakeY + camera.driftY);

  let rx = dx;
  let ry = dy;
  if (Math.abs(camera.rollDeg) > 1e-4) {
    const rad = (camera.rollDeg * Math.PI) / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    rx = dx * c - dy * s;
    ry = dx * s + dy * c;
  }

  const screenX = cx + rx * screenScale;
  const screenY = cy + ry * screenScale;
  const focusOffset = Math.abs(wz - camera.focusDepth);
  const depthBlurPx = camera.aperture > 0 ? Math.min(18, (focusOffset / 120) * camera.aperture) : 0;

  return {
    screenX,
    screenY,
    screenScale,
    depthBlurPx,
    visible: denom > 80,
  };
}
