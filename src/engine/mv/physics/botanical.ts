/**
 * MV2 Physics — Procedural Botanical Vine & Blossom Growth Solver
 *
 * Generates organic branching splines & unfolding buds along a continuous
 * growth parameter `progress` in `[0, 1]`. Zero randomness at render time.
 */

import { clamp01, Easing } from '../../math/curves';
import { mulberry32 } from '../primitives/boil';

export interface VineBranch {
  points: Array<{ x: number; y: number }>;
  growStart: number;
  growEnd: number;
  width: number;
}

export interface VineBlossom {
  x: number;
  y: number;
  size: number;
  openAt: number;
  hueIndex: number;
  petalCount: number;
  rot: number;
}

export interface BotanicalScaffold {
  branches: VineBranch[];
  blossoms: VineBlossom[];
}

export function generateBotanicalScaffold(
  originX: number,
  originY: number,
  width: number,
  height: number,
  seed: number,
  branchCount = 5
): BotanicalScaffold {
  const rng = mulberry32(seed || 707);
  const branches: VineBranch[] = [];
  const blossoms: VineBlossom[] = [];

  for (let b = 0; b < branchCount; b++) {
    const dir = b % 2 === 0 ? 1 : -1;
    const pts: Array<{ x: number; y: number }> = [];
    const steps = 18;
    const reachX = width * (0.24 + rng() * 0.28) * dir;
    const reachY = -height * (0.35 + (b / Math.max(1, branchCount)) * 0.55);
    const waveFreq = 1.8 + rng() * 1.4;
    const waveAmp = 22 + rng() * 34;

    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const sway = Math.sin(u * Math.PI * waveFreq) * waveAmp * u;
      pts.push({
        x: originX + reachX * Easing.easeOutQuart(u) + sway,
        y: originY + reachY * u,
      });
    }

    const growStart = b * 0.09;
    const growEnd = Math.min(1, growStart + 0.52);
    branches.push({ points: pts, growStart, growEnd, width: 6.5 - b * 0.65 });

    // Place glowing blossoms along outer half of each branch
    for (let k = 0; k < 3; k++) {
      const idx = Math.floor(steps * (0.48 + k * 0.24));
      const p = pts[Math.min(steps, idx)];
      blossoms.push({
        x: p.x + (rng() - 0.5) * 18,
        y: p.y + (rng() - 0.5) * 14,
        size: 16 + rng() * 16,
        openAt: Math.min(0.88, growStart + 0.26 + k * 0.14),
        hueIndex: (b + k) % 3,
        petalCount: 5 + (k % 2),
        rot: rng() * Math.PI * 2,
      });
    }
  }

  return { branches, blossoms };
}

export function sliceBranchByGrowth(branch: VineBranch, growth: number): Array<{ x: number; y: number }> {
  const local = clamp01((growth - branch.growStart) / Math.max(0.05, branch.growEnd - branch.growStart));
  if (local <= 0) return [];
  const eased = Easing.sleekOut(local);
  const f = eased * (branch.points.length - 1);
  const count = Math.max(2, Math.ceil(f) + 1);
  return branch.points.slice(0, Math.min(branch.points.length, count));
}
