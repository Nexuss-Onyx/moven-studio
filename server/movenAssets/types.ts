export type CategoryId =
  | 'sound'
  | 'visuals'
  | 'typography-color'
  | 'textures-overlays'
  | '3d-assets'
  | 'presets-plugins'
  | 'planning';

export type ResourceKind =
  | 'tool'
  | 'api'
  | 'model'
  | 'font'
  | 'icon'
  | 'icon-set'
  | 'hdri'
  | '3d-model'
  | 'texture'
  | 'gradient'
  | 'lut'
  | 'easing'
  | 'transition'
  | 'shader'
  | 'preset'
  | 'template'
  | 'overlay'
  | 'audio'
  | 'video'
  | 'image'
  | 'palette'
  | 'mockup';

export type AccessTier = 'free-no-key' | 'free-key-required' | 'open-source-local' | 'free-tier';

export interface CategoryMeta {
  id: CategoryId;
  order: number;
  name: string;
  shortName: string;
  description: string;
  subcategories: string[];
}

export interface ResourceItem {
  id: string;
  name: string;
  category: CategoryId;
  subcategory: string;
  kind: ResourceKind;
  source: string;
  license: string;
  accessTier: AccessTier;
  isFree: boolean;
  requiresKey: boolean;
  isLiveFetchable: boolean;
  description: string;
  tags: string[];
  formats: string[];
  url: string;
  fetchUrl?: string;
  previewUrl?: string;
  docsUrl?: string;
  apiEndpoint?: string;
  sampleCode?: string;
  metadata?: Record<string, string | number | boolean | string[] | number[]>;
}

export interface SearchQuery {
  q?: string;
  category?: CategoryId;
  subcategory?: string;
  kind?: ResourceKind;
  source?: string;
  license?: string;
  freeOnly?: boolean;
  noKeyOnly?: boolean;
  liveOnly?: boolean;
  tag?: string;
  sort?: 'relevance' | 'name' | 'category' | 'source';
  limit?: number;
  offset?: number;
}

export interface FacetBucket {
  value: string;
  count: number;
}

export interface SearchResult {
  items: ResourceItem[];
  total: number;
  limit: number;
  offset: number;
  tookMs: number;
  facets: {
    categories: FacetBucket[];
    kinds: FacetBucket[];
    sources: FacetBucket[];
    accessTiers: FacetBucket[];
  };
}

export interface LiveAssetResult {
  id: string;
  title: string;
  provider: string;
  category: CategoryId;
  kind: ResourceKind;
  license: string;
  creator?: string;
  url: string;
  downloadUrl?: string;
  previewUrl?: string;
  thumbnailUrl?: string;
  durationSec?: number;
  width?: number;
  height?: number;
  formats?: string[];
  tags?: string[];
  metadata?: Record<string, string | number | boolean | string[]>;
}

export interface ProviderStatus {
  id: string;
  name: string;
  category: CategoryId;
  accessTier: AccessTier;
  requiresKey: boolean;
  keyEnvVar?: string;
  configured: boolean;
  baseUrl: string;
  description: string;
}

export interface ProbeCheckResult {
  id: string;
  category: CategoryId | 'system';
  label: string;
  endpoint: string;
  ok: boolean;
  status: number;
  latencyMs: number;
  sampleCount?: number;
  contentType?: string;
  note?: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'sound',
    order: 1,
    name: 'Sound',
    shortName: 'Sound',
    description: 'Music, sound effects, foley, ambience, beat detection, and voiceover tools.',
    subcategories: ['Music', 'Sound effects', 'Foley', 'Ambience', 'Voiceover'],
  },
  {
    id: 'visuals',
    order: 2,
    name: 'Visuals',
    shortName: 'Visuals',
    description: 'Video footage, cutouts, brand logos, vector icons, mockups, and procedural backgrounds.',
    subcategories: [
      'Video footage & green screen',
      'Photos & PNG cutouts',
      'Logos, icons & vectors',
      'App screens & mockups',
      'Backgrounds',
    ],
  },
  {
    id: 'typography-color',
    order: 3,
    name: 'Typography and color',
    shortName: 'Type & Color',
    description: 'Open-source typefaces, variable fonts, palettes, gradients, and 3D .cube LUTs.',
    subcategories: ['Headline & body fonts', 'Variable fonts', 'Palettes & gradients', 'LUTs'],
  },
  {
    id: 'textures-overlays',
    order: 4,
    name: 'Textures and overlays',
    shortName: 'Textures',
    description: 'Film grain, paper noise, PBR materials, light leaks, particles, and GLSL shaders.',
    subcategories: [
      'Grain, noise & paper',
      'Light leaks, flares & glows',
      'Smoke, dust & particles',
      'Glitch & displacement',
    ],
  },
  {
    id: '3d-assets',
    order: 5,
    name: '3D assets',
    shortName: '3D Assets',
    description: 'CC0 3D models, HDRI environment maps, PBR materials, and image-to-3D tools.',
    subcategories: ['HDRIs', '3D Models', 'PBR Materials', 'Image-to-3D'],
  },
  {
    id: 'presets-plugins',
    order: 6,
    name: 'Presets and plugins',
    shortName: 'Presets',
    description: 'Cubic-bezier easings, FFmpeg xfade transitions, particle configs, Three.js, rigging, and Lottie.',
    subcategories: [
      'Easing',
      'Transitions & templates',
      'Particles',
      '3D',
      'Character animation',
      'Lottie',
    ],
  },
  {
    id: 'planning',
    order: 7,
    name: 'Planning materials',
    shortName: 'Planning',
    description: 'Fountain script templates, storyboard schemas, animatic tools, and DESIGN.md specs.',
    subcategories: ['Brief & script', 'Storyboard & animatic', 'Brand guidelines'],
  },
];
