/**
 * Shared singleton ResourceSearchIndex seeded synchronously with curated tools
 * and presets so both HTTP routes (`/api/v1/*`) and agent tools (`registry.ts`)
 * query the exact same live in-memory index without side-effectful startup I/O.
 */

import { ResourceSearchIndex } from './searchEngine.ts';
import { CURATED_TOOLS } from './seed/curatedTools.ts';
import { buildPresetsAndPlanningItems } from './seed/presetsAndPlanning.ts';
import type { ResourceItem } from './types.ts';

export const SEED_ITEMS: ResourceItem[] = [
  ...CURATED_TOOLS,
  ...buildPresetsAndPlanningItems(),
];

let sharedIndex: ResourceSearchIndex | null = null;

export function getSharedSearchIndex(): ResourceSearchIndex {
  if (!sharedIndex) {
    sharedIndex = new ResourceSearchIndex();
    sharedIndex.replaceAll(SEED_ITEMS);
  }
  return sharedIndex;
}
