/**
 * Golden `.mvs` v1 Fixtures — AI-Readable Templates (one per purpose style)
 *
 * Strictly generic, crafted reference scripts demonstrating the `.mvs` schema
 * across all four Moven delivery purposes. Not renderer presets.
 */

import { MVS_MAGIC, MVS_VERSION, type MvsDocument } from './schema';

export const FIXTURE_DOCUMENTARY_MVS: MvsDocument = {
  mvs: MVS_MAGIC,
  version: MVS_VERSION,
  id: 'doc-coastal-light',
  title: 'Low Tide Archive',
  subtitle: 'How morning light rewrites a coastline in forty minutes',
  brief: {
    idea: 'A quiet documentary essay observing how shifting coastal fog and low-angle light reveal basalt geology before the tide returns.',
    audience: 'Designers, filmmakers, and curious readers drawn to patient observational cinema.',
    keyDetails: 'Open on pre-dawn tidepools, trace the mineral grain under grazing sunlight, mark the turning tide, and resolve on calm horizon.',
    tagline: 'Every shoreline keeps two clocks.',
  },
  intent: {
    method: 'descriptive',
    purpose: 'documentary',
    toneKeywords: ['observational', 'calm', 'tactile', 'measured'],
    corePromise: 'Slowing down long enough to watch one familiar place transform twice a day.',
    emotionalArc: 'Still anticipation -> textured discovery -> quiet shift -> enduring clarity.',
  },
  voice: {
    voiceName: 'Aoede',
    language: 'en-US',
    paceNotes: 'Unhurried field-journal delivery with gentle trailing pauses between observations.',
  },
  scenes: [
    {
      id: 'tide-opening',
      label: 'Before First Light',
      role: 'hook',
      narration: {
        spokenText: 'At five fifteen, the basalt shelf still holds the night. <breath> Nothing announces the change yet.',
        displayText: 'At five fifteen, the basalt shelf still holds the night. Nothing announces the change yet.',
      },
      onScreenText: {
        headline: 'Before First Light',
        subtitle: 'Low tide exposes six hours of quiet stone',
      },
      visualIntent: 'Cool slate horizon band, wet basalt geometry, calm central focal ring.',
      pauseIntent: 'thought_settle',
      emphasis: 'quiet',
      assetHints: [
        { kind: 'video', description: 'Wide pre-dawn coastline with still tidepools', mood: 'calm', required: true },
        { kind: 'audio_sfx', description: 'Soft distant surf wash', mood: 'ambient', required: false },
      ],
    },
    {
      id: 'mineral-grain',
      label: 'Reading the Grain',
      role: 'build',
      narration: {
        spokenText: 'As sunlight skims low across the ridge, <breath> every seam turns into relief.',
        displayText: 'As sunlight skims low across the ridge, every seam turns into relief.',
      },
      onScreenText: {
        headline: 'Reading the Grain',
        subtitle: 'Grazing light separates salt crust from volcanic rock',
      },
      visualIntent: 'Slow horizontal drift across layered mineral lines with warm amber rim highlight.',
      pauseIntent: 'breath_catch',
      emphasis: 'warm',
      assetHints: [
        { kind: 'image', description: 'Macro texture of wet hexagonal basalt', mood: 'tactile', required: true },
      ],
    },
    {
      id: 'turning-clock',
      label: 'The Turning Clock',
      role: 'turn',
      narration: {
        spokenText: 'Then the wind drops two degrees. <pause:500ms> The water stops retreating and begins to return.',
        displayText: 'Then the wind drops two degrees. The water stops retreating and begins to return.',
      },
      onScreenText: {
        headline: 'The Turning Clock',
        subtitle: 'Slack water lasts barely eleven minutes',
      },
      visualIntent: 'Deep indigo contrast frame with measured vertical pulse marking slack tide.',
      pauseIntent: 'dramatic_turn',
      emphasis: 'tense',
      assetHints: [
        { kind: 'video', description: 'Tidewater creeping over dry flat rock', mood: 'focused', required: true },
      ],
    },
    {
      id: 'horizon-resolve',
      label: 'Two Clocks',
      role: 'resolve',
      narration: {
        spokenText: 'By six, the map is erased again. <breath> Every shoreline keeps two clocks.',
        displayText: 'By six, the map is erased again. Every shoreline keeps two clocks.',
      },
      onScreenText: {
        headline: 'Low Tide Archive',
        subtitle: 'Every shoreline keeps two clocks.',
      },
      visualIntent: 'Warm daylight surface settling into generous whitespace and clear title hold.',
      pauseIntent: 'landing_hold',
      emphasis: 'warm',
      assetHints: [
        { kind: 'video', description: 'Calm sunlit ocean horizon receding slowly', mood: 'resolved', required: true },
      ],
    },
  ],
  captions: {
    enabled: true,
    styleHint: 'cinema_lower_third',
  },
  metadata: {
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    authoringSource: 'fixture',
    revision: 1,
    tags: ['documentary', 'descriptive', 'coastal', 'observational'],
  },
};

export const FIXTURE_PRODUCT_MVS: MvsDocument = {
  mvs: MVS_MAGIC,
  version: MVS_VERSION,
  id: 'prod-cadence-timer',
  title: 'Cadence Desk Timer',
  subtitle: 'A machined dial built for uninterrupted deep work',
  brief: {
    idea: 'Product launch film introducing a silent aluminum desk timer that replaces phone notifications with one tactile turn.',
    audience: 'Writers, engineers, and studio teams seeking distraction-free work blocks.',
    keyDetails: 'Show the noisy problem, the tactile turn of the dial, the silent visual countdown ring, and the calm finished session.',
    brandName: 'Cadence',
    tagline: 'Turn to begin.',
  },
  intent: {
    method: 'narrative',
    purpose: 'product_ad',
    toneKeywords: ['crisp', 'tactile', 'confident', 'minimal'],
    corePromise: 'Start focus in one physical gesture without picking up a screen.',
    emotionalArc: 'Cluttered friction -> physical simplicity -> measurable proof -> assured calm.',
  },
  voice: {
    voiceName: 'Charon',
    language: 'en-US',
    paceNotes: 'Crisp, grounded cadence with tight breaths and clean consonant endings.',
  },
  scenes: [
    {
      id: 'screen-friction',
      label: 'Stop Checking the Clock',
      role: 'hook',
      narration: {
        spokenText: 'Every time you glance at a screen for the time, <breath> something else steals the next ten minutes.',
        displayText: 'Every time you glance at a screen for the time, something else steals the next ten minutes.',
      },
      onScreenText: {
        headline: 'Stop Checking the Clock',
        subtitle: 'One glance breaks twenty minutes of focus',
      },
      visualIntent: 'High-contrast minimal opening frame with clean geometric dial silhouette.',
      pauseIntent: 'breath_catch',
      emphasis: 'steady',
      assetHints: [
        { kind: 'video', description: 'Clean overhead desk bathed in soft daylight', mood: 'crisp', required: true },
      ],
    },
    {
      id: 'one-turn',
      label: 'One Machined Turn',
      role: 'build',
      narration: {
        spokenText: 'Cadence gives time a physical edge. <breath> Turn the ring once, and the session starts.',
        displayText: 'Cadence gives time a physical edge. Turn the ring once, and the session starts.',
      },
      onScreenText: {
        headline: 'One Machined Turn',
        subtitle: 'Anodized aluminum dial with zero ticking sound',
      },
      visualIntent: 'Circular precision ring rotating smoothly into active arc state.',
      pauseIntent: 'thought_settle',
      emphasis: 'bright',
      assetHints: [
        { kind: 'image', description: 'Matte aluminum rotary dial detail on stone surface', mood: 'industrial', required: true },
      ],
    },
    {
      id: 'silent-proof',
      label: 'Built to Disappear',
      role: 'proof',
      narration: {
        spokenText: 'No apps. No alerts. Just a quiet arc closing at the corner of your eye.',
        displayText: 'No apps. No alerts. Just a quiet arc closing at the corner of your eye.',
      },
      onScreenText: {
        headline: 'Built to Disappear',
        subtitle: 'Zero notifications · 90-day USB-C battery',
      },
      visualIntent: 'Structured split composition with clean metric markers and steady progress arc.',
      pauseIntent: 'breath_catch',
      emphasis: 'bright',
      assetHints: [
        { kind: 'graphic', description: 'Minimal circular countdown indicator diagram', mood: 'clean', required: false },
      ],
    },
    {
      id: 'turn-to-begin',
      label: 'Cadence',
      role: 'resolve',
      narration: {
        spokenText: 'Cadence. <breath> Turn to begin.',
        displayText: 'Cadence. Turn to begin.',
      },
      onScreenText: {
        headline: 'Cadence',
        subtitle: 'Turn to begin.',
      },
      visualIntent: 'Centered closing lockup with generous breathing room and calm ring settle.',
      pauseIntent: 'landing_hold',
      emphasis: 'triumphant',
      assetHints: [
        { kind: 'image', description: 'Hero studio shot of desk timer centered on clean backdrop', mood: 'assured', required: true },
      ],
    },
  ],
  captions: {
    enabled: true,
    styleHint: 'minimal_center',
  },
  metadata: {
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    authoringSource: 'fixture',
    revision: 1,
    tags: ['product', 'narrative', 'hardware', 'minimal'],
  },
};

export const FIXTURE_LESSON_MVS: MvsDocument = {
  mvs: MVS_MAGIC,
  version: MVS_VERSION,
  id: 'lesson-cubic-splines',
  title: 'Why Cubic Splines Feel Smooth',
  subtitle: 'A plain-language lesson on velocity and curvature',
  brief: {
    idea: 'Short visual lecture explaining why natural cubic splines outperform straight-line interpolation for camera and motion design.',
    audience: 'Beginner motion engineers and technical designers.',
    keyDetails: 'Contrast sharp linear corners, introduce matched slope and curvature, demonstrate keyframe continuity, and summarize the takeaway.',
    tagline: 'Match the curve, remove the bump.',
  },
  intent: {
    method: 'expository',
    purpose: 'lesson_lecture',
    toneKeywords: ['clear', 'patient', 'analytical', 'approachable'],
    corePromise: 'Understand C2 continuity in one minute without memorizing heavy formulas.',
    emotionalArc: 'Simple puzzle -> clear mechanism -> visual proof -> confident takeaway.',
  },
  voice: {
    voiceName: 'Kore',
    language: 'en-US',
    paceNotes: 'Clear teacher pacing; pause slightly after introducing each new term.',
    pronunciationNotes: [{ term: 'C2', pronunciation: 'see-two' }],
  },
  scenes: [
    {
      id: 'linear-jerk',
      label: 'The Corner Problem',
      role: 'hook',
      narration: {
        spokenText: 'Connect three points with straight lines, <breath> and every turn hits a sudden corner.',
        displayText: 'Connect three points with straight lines, and every turn hits a sudden corner.',
      },
      onScreenText: {
        headline: 'The Corner Problem',
        subtitle: 'Linear keyframes jump instantly between speeds',
      },
      visualIntent: 'Clean diagram grid highlighting sharp inflection point between linear segments.',
      pauseIntent: 'thought_settle',
      emphasis: 'steady',
      assetHints: [
        { kind: 'graphic', description: 'Minimal graph comparing sharp polyline corner', mood: 'educational', required: true },
      ],
    },
    {
      id: 'match-slope',
      label: 'Matching Slope and Bend',
      role: 'build',
      narration: {
        spokenText: 'A natural cubic spline keeps both speed and curvature continuous as it passes through every point.',
        displayText: 'A natural cubic spline keeps both speed and curvature continuous as it passes through every point.',
      },
      onScreenText: {
        headline: 'C2 Continuity',
        subtitle: 'Same position · Same speed · Same curvature',
      },
      visualIntent: 'Smooth sweeping arc curve spanning left to right across subtle measurement grid.',
      pauseIntent: 'breath_catch',
      emphasis: 'bright',
      assetHints: [
        { kind: 'graphic', description: 'Continuous cubic spline curve passing through three knots', mood: 'clear', required: true },
      ],
    },
    {
      id: 'camera-proof',
      label: 'Why Your Eye Notices',
      role: 'proof',
      narration: {
        spokenText: 'Your eye catches sudden acceleration before it notices speed. <breath> Smooth curvature removes the hitch.',
        displayText: 'Your eye catches sudden acceleration before it notices speed. Smooth curvature removes the hitch.',
      },
      onScreenText: {
        headline: 'Acceleration Matters',
        subtitle: 'Removing curvature jumps makes motion feel weighted',
      },
      visualIntent: 'Paired indicator bars moving smoothly with gentle spring settle.',
      pauseIntent: 'breath_catch',
      emphasis: 'warm',
      assetHints: [
        { kind: 'graphic', description: 'Side-by-side linear vs spline acceleration chart', mood: 'analytical', required: false },
      ],
    },
    {
      id: 'spline-summary',
      label: 'Key Takeaway',
      role: 'resolve',
      narration: {
        spokenText: 'Use linear for switches. <breath> Use cubic splines whenever something travels through space.',
        displayText: 'Use linear for switches. Use cubic splines whenever something travels through space.',
      },
      onScreenText: {
        headline: 'Match the Curve',
        subtitle: 'Linear for toggles · Splines for physical motion',
      },
      visualIntent: 'Calm centered summary board with clean two-line visual rule.',
      pauseIntent: 'landing_hold',
      emphasis: 'steady',
      assetHints: [
        { kind: 'graphic', description: 'Summary reference card diagram', mood: 'clean', required: false },
      ],
    },
  ],
  captions: {
    enabled: true,
    styleHint: 'lecture_crisp',
  },
  metadata: {
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    authoringSource: 'fixture',
    revision: 1,
    tags: ['lesson', 'expository', 'motion-math', 'splines'],
  },
};

export const FIXTURE_INFORMATIVE_MVS: MvsDocument = {
  mvs: MVS_MAGIC,
  version: MVS_VERSION,
  id: 'info-grid-resilience',
  title: 'How Microgrids Stay Online',
  subtitle: 'Annual technical briefing on local energy resilience',
  brief: {
    idea: 'Formal informative briefing summarizing how neighborhood microgrids isolate faults and keep essential services powered during storms.',
    audience: 'Municipal planners, operations leads, and civic stakeholders.',
    keyDetails: 'Outline outage risk, explain islanding detection, present uptime benchmark, and conclude with clear next steps.',
    tagline: 'Resilience begins locally.',
  },
  intent: {
    method: 'persuasive',
    purpose: 'informative_formality',
    toneKeywords: ['authoritative', 'measured', 'transparent', 'civic'],
    corePromise: 'Show decision-makers the operational mechanics behind reliable local power.',
    emotionalArc: 'Shared risk -> operational clarity -> verified outcome -> civic confidence.',
  },
  voice: {
    voiceName: 'Orus',
    language: 'en-US',
    paceNotes: 'Formal broadcast precision with balanced emphasis on verified figures.',
  },
  scenes: [
    {
      id: 'outage-context',
      label: 'When the Main Line Fails',
      role: 'hook',
      narration: {
        spokenText: 'A single storm-damaged corridor can darken an entire district within seconds.',
        displayText: 'A single storm-damaged corridor can darken an entire district within seconds.',
      },
      onScreenText: {
        headline: 'When the Main Line Fails',
        subtitle: 'Centralized grids propagate local disruptions rapidly',
      },
      visualIntent: 'Clean architectural grid frame highlighting isolated focal node.',
      pauseIntent: 'thought_settle',
      emphasis: 'steady',
      assetHints: [
        { kind: 'graphic', description: 'Clean schematic of regional power corridor', mood: 'formal', required: true },
      ],
    },
    {
      id: 'islanding-step',
      label: 'Automatic Islanding',
      role: 'build',
      narration: {
        spokenText: 'Microgrid controllers detect instability, <breath> decouple cleanly, and shift critical loads to local storage.',
        displayText: 'Microgrid controllers detect instability, decouple cleanly, and shift critical loads to local storage.',
      },
      onScreenText: {
        headline: 'Automatic Islanding',
        subtitle: 'Sub-second isolation protects clinics, water, and transit',
      },
      visualIntent: 'Layered geometric ring separation indicating clean local boundary.',
      pauseIntent: 'breath_catch',
      emphasis: 'bright',
      assetHints: [
        { kind: 'video', description: 'Modern clean substation and battery array in daylight', mood: 'structured', required: true },
      ],
    },
    {
      id: 'verified-uptime',
      label: 'Verified Performance',
      role: 'proof',
      narration: {
        spokenText: 'Across twelve pilot districts, essential circuits maintained uninterrupted service through peak weather events.',
        displayText: 'Across twelve pilot districts, essential circuits maintained uninterrupted service through peak weather events.',
      },
      onScreenText: {
        headline: 'Verified Performance',
        subtitle: '12 pilot districts · continuous essential service',
      },
      visualIntent: 'Structured evidence layout with steady accent bar and clear typography.',
      pauseIntent: 'thought_settle',
      emphasis: 'steady',
      assetHints: [
        { kind: 'graphic', description: 'Clean bar comparison showing uptime metrics', mood: 'trustworthy', required: false },
      ],
    },
    {
      id: 'civic-resolve',
      label: 'Resilience Begins Locally',
      role: 'resolve',
      narration: {
        spokenText: 'Strong infrastructure starts block by block. <breath> Resilience begins locally.',
        displayText: 'Strong infrastructure starts block by block. Resilience begins locally.',
      },
      onScreenText: {
        headline: 'Resilience Begins Locally',
        subtitle: 'Annual Technical Briefing',
      },
      visualIntent: 'Balanced closing title card with calm horizon tone and steady hold.',
      pauseIntent: 'landing_hold',
      emphasis: 'warm',
      assetHints: [
        { kind: 'image', description: 'Clean aerial view of well-lit neighborhood at dusk', mood: 'assured', required: false },
      ],
    },
  ],
  captions: {
    enabled: true,
    styleHint: 'editorial_clean',
  },
  metadata: {
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    authoringSource: 'fixture',
    revision: 1,
    tags: ['informative', 'formal', 'infrastructure', 'briefing'],
  },
};

export const GOLDEN_MVS_FIXTURES = {
  documentary: FIXTURE_DOCUMENTARY_MVS,
  product: FIXTURE_PRODUCT_MVS,
  lesson: FIXTURE_LESSON_MVS,
  informative: FIXTURE_INFORMATIVE_MVS,
} as const;

export type GoldenMvsFixtureKey = keyof typeof GOLDEN_MVS_FIXTURES;
