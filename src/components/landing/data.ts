import heroDayImg from '../../assets/images/moven_hero_day_1798751039807.jpg';
import heroNightImg from '../../assets/images/moven_hero_night_1798751038896.jpg';
import reelPosterImg from '../../assets/images/showcase_reel_poster_1798751064635.jpg';
import docImg from '../../assets/images/showcase_documentary_1798751050645.jpg';
import productImg from '../../assets/images/showcase_product_1798751050400.jpg';
import archImg from '../../assets/images/showcase_architecture_1798751051339.jpg';
import kineticImg from '../../assets/images/showcase_kinetic_1798751062516.jpg';
import soundImg from '../../assets/images/showcase_sound_1798751064257.jpg';
import botanicalImg from '../../assets/images/showcase_botanical_1798751063350.jpg';

export const HERO_MEDIA = {
  day: heroDayImg,
  night: heroNightImg,
  reelPoster: reelPosterImg,
  masterVideoUrl: '',
};

export interface WalkthroughArchetype {
  id: string;
  label: string;
  stage: string;
  brief: string;
  format: string;
  bpm: string;
  duration: string;
  image: string;
  note: string;
}

export const WALKTHROUGH_ARCHETYPES: WalkthroughArchetype[] = [
  {
    id: 'documentary',
    label: 'Documentary',
    stage: 'Research',
    brief: 'A calm documentary film on coastal geology, anchored by verified field notes.',
    format: '16:9 Widescreen',
    bpm: 'Measured pace',
    duration: 'Short film',
    image: docImg,
    note: 'Verified ledger · 4 primary citations',
  },
  {
    id: 'product',
    label: 'Product film',
    stage: 'Direct',
    brief: 'Minimal daylight study of an anamorphic cinema lens resting on travertine stone.',
    format: '16:9 Cinema',
    bpm: 'Measured pace',
    duration: 'Short film',
    image: productImg,
    note: 'Lens study · directional daylight',
  },
  {
    id: 'architecture',
    label: 'Architecture',
    stage: 'Direct',
    brief: 'Follow morning sun across a curved concrete atrium with quiet room reverb.',
    format: '2.39:1 Scope',
    bpm: 'Measured pace',
    duration: 'Short film',
    image: archImg,
    note: 'Measured rhythm · natural decay',
  },
  {
    id: 'kinetic',
    label: 'Kinetic study',
    stage: 'Master',
    brief: 'Stacked emerald glass refracts warm dawn rays in exact twenty-four-frame beats.',
    format: '4:5 Editorial',
    bpm: 'Measured pace',
    duration: 'Short film',
    image: kineticImg,
    note: 'Deterministic curve · frame-locked cuts',
  },
  {
    id: 'sound',
    label: 'Voice & score',
    stage: 'Voice',
    brief: 'One continuous spoken take mastered through warm ribbon saturation and ducked bed.',
    format: '48 kHz Stereo',
    bpm: 'Measured pace',
    duration: 'Short film',
    image: soundImg,
    note: '-14 LUFS master · breath-spaced cues',
  },
  {
    id: 'botanical',
    label: 'Brand film',
    stage: 'Master',
    brief: 'Eucalyptus mist fades into quiet linen type with unhurried narrative pacing.',
    format: '16:9 Master',
    bpm: 'Measured pace',
    duration: 'Short film',
    image: botanicalImg,
    note: 'Warm archival grade · zero abrupt cuts',
  },
];

export const STUDIO_PILLARS = [
  { id: 'Direct', caption: 'Brief & creative intent' },
  { id: 'Research', caption: 'Cumulative fact ledger' },
  { id: 'Voice', caption: 'Continuous narration' },
  { id: 'Master', caption: 'Frame-locked export' },
];

export const PIPELINE_STEPS = [
  {
    num: '01',
    title: 'One Plain Brief',
    body: 'Send your message and optional files. The director handles structure, voice, and craft.',
  },
  {
    num: '02',
    title: 'Verified Research',
    body: 'Record primary facts and references in one approved ledger downstream stages respect.',
  },
  {
    num: '03',
    title: 'Continuous Voice',
    body: 'Generate natural, breath-spaced narration mastered to broadcast warmth and clarity.',
  },
  {
    num: '04',
    title: 'Reversible Mastering',
    body: 'Revise tempo, EQ, pacing, or script lines with full snapshots and instant rollback.',
  },
];

export interface ShowcaseItem {
  id: string;
  title: string;
  category: string;
  duration: string;
  spec: string;
  image: string;
  summary: string;
}

export const SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    id: 'nordic-line',
    title: 'The Quiet Coast',
    category: 'Documentary',
    duration: 'Short film',
    spec: '16:9 · cinematic',
    image: docImg,
    summary: 'Atmospheric coastal essay built from verified archival notes and continuous narration.',
  },
  {
    id: 'glass-prism',
    title: 'Refraction Study',
    category: 'Kinetic',
    duration: 'Short film',
    spec: '4:5 · editorial',
    image: kineticImg,
    summary: 'Sculptural light refractions cut on an exact deterministic beat grid.',
  },
  {
    id: 'optic-04',
    title: 'Anamorphic Form',
    category: 'Product film',
    duration: 'Short film',
    spec: '16:9 · product',
    image: productImg,
    summary: 'Quiet hardware study pairing crisp daylight shadows with warm room tone.',
  },
  {
    id: 'atrium-light',
    title: 'Meridian Atrium',
    category: 'Architecture',
    duration: 'Short film',
    spec: '2.39:1 · scope',
    image: archImg,
    summary: 'Slow architectural study following diagonal sunlight across poured concrete.',
  },
  {
    id: 'ribbon-take',
    title: 'One Continuous Take',
    category: 'Sound design',
    duration: 'Short film',
    spec: '48 kHz · -14 LUFS',
    image: soundImg,
    summary: 'Broadcast voice mastering session with adaptive musical bed ducking.',
  },
  {
    id: 'cedar-fog',
    title: 'Morning Canopy',
    category: 'Brand film',
    duration: 'Short film',
    spec: '16:9 · master',
    image: botanicalImg,
    summary: 'Calm tactile macro sequence graded in soft archival linen tones.',
  },
];

export const CRAFT_SPECS = [
  'Deterministic frame lock',
  '48 kHz stereo mastered',
  '11-stage ledger',
  'Instant revision rollback',
  'Open .mvn format',
];

export interface PlanTier {
  id: string;
  name: string;
  description: string;
  monthly: string;
  annual: string;
  unit: string;
  featured?: boolean;
  cta: string;
  features: string[];
}

export const PLAN_TIERS: PlanTier[] = [
  {
    id: 'studio',
    name: 'Studio',
    description: 'For independent directors testing ideas locally.',
    monthly: '$0',
    annual: '$0',
    unit: 'forever',
    cta: 'Start free',
    features: [
      'Complete 11-stage production pipeline',
      'Deterministic .mvn timeline export',
      'Local revision history & rollback',
      'Standard mastering presets',
    ],
  },
  {
    id: 'director',
    name: 'Director',
    description: 'For creative studios shipping films every week.',
    monthly: '$48',
    annual: '$38',
    unit: 'per month',
    featured: true,
    cta: 'Request access',
    features: [
      'Grounded research ledger & citations',
      'Continuous expressive voice mastering',
      'Multi-turn modify plans with checksums',
      'High-quality render presets',
    ],
  },
  {
    id: 'house',
    name: 'Production House',
    description: 'For teams sharing review rooms and sound identity.',
    monthly: 'Custom',
    annual: 'Custom',
    unit: 'annual agreement',
    cta: 'Contact studio',
    features: [
      'Shared team review & timecode notes',
      'Custom sonic profiles & stem export',
      'Private archive & session retention',
      'Dedicated onboarding & engineering SLA',
    ],
  },
];

export interface FaqEntry {
  question: string;
  answer: string;
}

export const FAQ_ENTRIES: FaqEntry[] = [
  {
    question: 'What makes Moven Studio different from clip editors?',
    answer:
      'Moven treats script, research, voice, score, and motion as one continuous document. Every edit keeps timing, sound, and narrative locked together.',
  },
  {
    question: 'Can I revise a finished film without starting over?',
    answer:
      'Yes. Describe a change and Moven plans the smallest safe edit across pacing, mastering, or script lines. Every turn stores a checksum snapshot for instant rollback.',
  },
  {
    question: 'What is the .mvn film format?',
    answer:
      'An open, deterministic specification describing scenes, transitions, typography, and score timing. The same film can be re-rendered at higher quality from the same source.',
  },
  {
    question: 'How is voice narration kept natural?',
    answer:
      'Spoken cues follow intentional breath pauses rather than arbitrary clip splits. Audio passes through warmth, de-esser, compression, and gentle bed ducking before delivery.',
  },
  {
    question: 'Do I own the finished films and source ledgers?',
    answer:
      'You retain full ownership of every brief, research ledger, script, mastered audio stem, and rendered video exported from your workspace.',
  },
];
