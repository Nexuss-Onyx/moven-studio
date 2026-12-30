import test from 'node:test';
import assert from 'node:assert/strict';
import { ResourceSearchIndex, tokenize } from './searchEngine';
import type { ResourceItem } from './types';

const sampleItems: ResourceItem[] = [
  {
    id: 'font-roboto-flex',
    name: 'Roboto Flex',
    category: 'typography-color',
    subcategory: 'Variable fonts',
    kind: 'font',
    source: 'Fontsource',
    license: 'OFL-1.1',
    accessTier: 'free-no-key',
    isFree: true,
    requiresKey: false,
    isLiveFetchable: true,
    description: 'Variable sans-serif typeface with optical size and weight axes.',
    tags: ['font', 'variable', 'sans-serif'],
    formats: ['woff2', 'css'],
    url: 'https://fontsource.org/fonts/roboto-flex',
  },
  {
    id: 'tool-openverse-audio',
    name: 'Openverse Audio API',
    category: 'sound',
    subcategory: 'Music',
    kind: 'api',
    source: 'Openverse',
    license: 'CC0',
    accessTier: 'free-no-key',
    isFree: true,
    requiresKey: false,
    isLiveFetchable: true,
    description: 'Zero-key search for music tracks, whoosh SFX, foley, and ambience.',
    tags: ['music', 'sfx', 'whoosh', 'audio'],
    formats: ['mp3', 'json'],
    url: 'https://openverse.org',
  },
  {
    id: 'tool-freesound-api',
    name: 'Freesound API',
    category: 'sound',
    subcategory: 'Sound effects',
    kind: 'api',
    source: 'Freesound',
    license: 'CC-BY',
    accessTier: 'free-key-required',
    isFree: true,
    requiresKey: true,
    isLiveFetchable: true,
    description: 'Tagged SFX library with whooshes, clicks, and risers.',
    tags: ['sfx', 'whoosh', 'api'],
    formats: ['wav', 'mp3'],
    url: 'https://freesound.org',
  },
];

test('tokenize normalizes and drops 1-char noise', () => {
  assert.deepEqual(tokenize('Roboto-Flex & 3D LUT! a'), ['roboto-flex', '3d', 'lut']);
});

test('search index supports exact, prefix, and facet filtering', () => {
  const index = new ResourceSearchIndex(sampleItems);
  assert.equal(index.size, 3);

  const roboto = index.search({ q: 'rob' });
  assert.equal(roboto.total, 1);
  assert.equal(roboto.items[0].id, 'font-roboto-flex');

  const noKeySound = index.search({ q: 'whoosh', category: 'sound', noKeyOnly: true });
  assert.equal(noKeySound.total, 1);
  assert.equal(noKeySound.items[0].id, 'tool-openverse-audio');

  const sorted = index.search({ sort: 'name', limit: 2, offset: 0 });
  assert.equal(sorted.items.length, 2);
  assert.equal(sorted.items[0].name, 'Freesound API');
  assert.equal(sorted.facets.categories.find((c) => c.value === 'sound')?.count, 2);
});

test('getById returns exact resource or undefined', () => {
  const index = new ResourceSearchIndex(sampleItems);
  assert.equal(index.getById('font-roboto-flex')?.name, 'Roboto Flex');
  assert.equal(index.getById('missing'), undefined);
});
