/**
 * MV2 Primitives — Analytical 2-Bone Inverse Kinematics Solver
 *
 * Zero iterations, closed-form law of cosines, guaranteed finite outputs even
 * when the target exceeds reach or sits directly on the shoulder.
 */

export interface TwoBoneIKResult {
  shoulderX: number;
  shoulderY: number;
  elbowX: number;
  elbowY: number;
  wristX: number;
  wristY: number;
  reached: boolean;
}

export function solveTwoBoneIK(
  shoulderX: number,
  shoulderY: number,
  targetX: number,
  targetY: number,
  upperLen: number,
  lowerLen: number,
  bendSign: 1 | -1 = 1
): TwoBoneIKResult {
  const dx = targetX - shoulderX;
  const dy = targetY - shoulderY;
  const rawDist = Math.hypot(dx, dy);
  const maxReach = Math.max(1e-4, upperLen + lowerLen - 0.01);
  const minReach = Math.max(1e-4, Math.abs(upperLen - lowerLen) + 0.01);
  const dist = Math.max(minReach, Math.min(maxReach, rawDist));

  const baseAngle = rawDist > 1e-5 ? Math.atan2(dy, dx) : Math.PI * 0.5;
  const cosShoulder = (upperLen * upperLen + dist * dist - lowerLen * lowerLen) / (2 * upperLen * dist);
  const clampedCos = Math.max(-1, Math.min(1, cosShoulder));
  const shoulderOffset = Math.acos(clampedCos) * bendSign;

  const upperAngle = baseAngle + shoulderOffset;
  const elbowX = shoulderX + Math.cos(upperAngle) * upperLen;
  const elbowY = shoulderY + Math.sin(upperAngle) * upperLen;

  const wristX = rawDist > maxReach ? shoulderX + Math.cos(baseAngle) * maxReach : targetX;
  const wristY = rawDist > maxReach ? shoulderY + Math.sin(baseAngle) * maxReach : targetY;

  return {
    shoulderX,
    shoulderY,
    elbowX,
    elbowY,
    wristX,
    wristY,
    reached: rawDist <= maxReach,
  };
}
