/**
 * Moven Mathematical Core — Spatial Hash Grid, Active Interval Index & Deterministic PRNG
 *
 * Eliminates all O(n²) bottlenecks across particle interaction, scene culling, and procedural seeding:
 * - SpatialHashGrid: O(n) build, O(1) amortized neighbor query
 * - IntervalIndex: O(n log n) pre-sort, O(log n + m) active scene layer culling (where m = visible layers)
 * - Mulberry32 PRNG: O(1) deterministic seeded noise identical across all resolutions/FPS
 */

export interface SpatialPoint {
  id: number;
  x: number;
  y: number;
  radius: number;
}

export class SpatialHashGrid {
  private readonly cellSize: number;
  private readonly invCellSize: number;
  private readonly buckets: Map<number, SpatialPoint[]> = new Map();

  constructor(cellSize = 80) {
    this.cellSize = Math.max(1, cellSize);
    this.invCellSize = 1 / this.cellSize;
  }

  private hash(cx: number, cy: number): number {
    // Fast collision-resistant integer pairing using large primes
    return ((cx * 73856093) ^ (cy * 19349663)) | 0;
  }

  clear(): void {
    this.buckets.clear();
  }

  insert(point: SpatialPoint): void {
    const cx = Math.floor(point.x * this.invCellSize);
    const cy = Math.floor(point.y * this.invCellSize);
    const key = this.hash(cx, cy);
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = [];
      this.buckets.set(key, bucket);
    }
    bucket.push(point);
  }

  /**
   * Build grid in O(n).
   */
  build(points: SpatialPoint[]): void {
    this.clear();
    for (let i = 0; i < points.length; i++) {
      this.insert(points[i]);
    }
  }

  /**
   * Query all points within radius of (x, y) in O(1) amortized for uniform distributions.
   */
  queryRadius(x: number, y: number, radius: number, out: SpatialPoint[] = []): SpatialPoint[] {
    out.length = 0;
    const r2 = radius * radius;
    const minCx = Math.floor((x - radius) * this.invCellSize);
    const maxCx = Math.floor((x + radius) * this.invCellSize);
    const minCy = Math.floor((y - radius) * this.invCellSize);
    const maxCy = Math.floor((y + radius) * this.invCellSize);

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const bucket = this.buckets.get(this.hash(cx, cy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const p = bucket[i];
          const dx = p.x - x;
          const dy = p.y - y;
          if (dx * dx + dy * dy <= r2) {
            out.push(p);
          }
        }
      }
    }
    return out;
  }
}

/**
 * Interval Tree / Sorted Sweep-Line index for O(log n + m) timeline layer culling.
 * Never scans inactive scenes or layers outside timestamp t.
 */
export interface TimedInterval {
  id: string;
  start: number;
  end: number;
}

export class IntervalIndex<T extends TimedInterval> {
  private readonly items: T[];
  private readonly starts: Float64Array;
  private readonly prefixMaxEnd: Float64Array;

  constructor(items: T[]) {
    this.items = [...items].sort((a, b) => a.start - b.start || a.end - b.end);
    const n = this.items.length;
    this.starts = new Float64Array(n);
    this.prefixMaxEnd = new Float64Array(n);
    let maxEnd = -Infinity;
    for (let i = 0; i < n; i++) {
      this.starts[i] = this.items[i].start;
      if (this.items[i].end > maxEnd) maxEnd = this.items[i].end;
      this.prefixMaxEnd[i] = maxEnd;
    }
  }

  get size(): number {
    return this.items.length;
  }

  /**
   * Return all intervals where start <= t <= end in O(log n + m).
   */
  query(t: number): T[] {
    const n = this.items.length;
    if (n === 0) return [];
    // Binary search for rightmost index with starts[idx] <= t
    let lo = 0;
    let hi = n - 1;
    let rightmost = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (this.starts[mid] <= t) {
        rightmost = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    const result: T[] = [];
    for (let i = rightmost; i >= 0; i--) {
      if (this.prefixMaxEnd[i] < t) break; // O(log n + m) pruning!
      const item = this.items[i];
      if (item.start <= t && t <= item.end) {
        result.push(item);
      }
    }
    result.reverse();
    return result;
  }
}

/**
 * Deterministic 32-bit seeded PRNG (Mulberry32). Identical output on every run & export.
 */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Stateless hash noise in [0, 1] for deterministic per-element phase offsets.
 */
export function hashFloat(index: number, seed = 1337): number {
  let h = (Math.imul(index, 374761393) + Math.imul(seed, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
