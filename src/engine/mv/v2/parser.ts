/**
 * MV2 Parser, Validator & Determinism Scanner
 */

import {
  MV_V2_MAGIC,
  type MvProgramV2,
} from './schema';

export interface MvV2Diagnostic {
  level: 'error' | 'warning' | 'info';
  code: string;
  path: string;
  message: string;
}

export interface MvV2ParseResult {
  ok: boolean;
  program: MvProgramV2 | null;
  diagnostics: MvV2Diagnostic[];
}

const FORBIDDEN_CODE_PATTERNS: Array<{ re: RegExp; reason: string }> = [
  { re: /\bMath\.random\s*\(/, reason: 'Math.random() breaks frame determinism; use seeded PRNG.' },
  { re: /\bDate\.now\s*\(/, reason: 'Date.now() breaks frame determinism.' },
  { re: /\bperformance\.now\s*\(/, reason: 'performance.now() breaks frame determinism.' },
  { re: /\beval\s*\(/, reason: 'eval() is forbidden in declarative MV2 programs.' },
  { re: /\bnew\s+Function\s*\(/, reason: 'Function constructor is forbidden in declarative MV2 programs.' },
  { re: /\bfetch\s*\(/, reason: 'Network fetch() is forbidden during frame evaluation.' },
];

const VALID_ACTOR_KINDS = new Set([
  'vector',
  'squircle',
  'kinetic_text',
  'cursor',
  'counter',
  'waveform',
  'rig',
  'particles',
  'ribbon',
  'light',
  'environment',
  'callout',
  'media',
  'media_grid',
  'caption',
  'group',
]);

const VALID_ASSET_KINDS = new Set([
  'image',
  'video',
  'svg',
  'audio_music',
  'audio_sfx',
  'audio_ambience',
  'audio_voice',
  'font',
  'lut',
  'overlay',
  'displacement',
]);

const VALID_MOCKUP_KINDS = new Set(['phone', 'laptop', 'browser', 'tablet']);
const VALID_STEM_ROLES = new Set(['music', 'ambience', 'sfx', 'voice']);
const VALID_GRID_LAYOUTS = new Set(['2-up', '3-up', 'bento-4', 'pip']);

function validateMediaEdit(edit: Record<string, unknown>, path: string, diags: MvV2Diagnostic[]): void {
  const num = (k: string) => edit[k] as number | undefined;
  if (num('trimInSec') !== undefined && (!Number.isFinite(num('trimInSec')) || num('trimInSec')! < 0)) {
    diags.push({ level: 'error', code: 'MV2_E070', path: `${path}.trimInSec`, message: 'trimInSec must be >= 0.' });
  }
  if (num('trimOutSec') !== undefined) {
    if (!Number.isFinite(num('trimOutSec')) || num('trimOutSec')! < 0) {
      diags.push({ level: 'error', code: 'MV2_E071', path: `${path}.trimOutSec`, message: 'trimOutSec must be >= 0.' });
    } else if (num('trimInSec') !== undefined && num('trimOutSec')! <= num('trimInSec')!) {
      diags.push({ level: 'error', code: 'MV2_E072', path: `${path}.trimOutSec`, message: 'trimOutSec must be > trimInSec.' });
    }
  }
  if (num('playbackRate') !== undefined) {
    const r = num('playbackRate')!;
    if (!Number.isFinite(r) || r < 0.25 || r > 4.0) {
      diags.push({ level: 'error', code: 'MV2_E073', path: `${path}.playbackRate`, message: 'playbackRate must be within 0.25..4.0.' });
    }
  }
  if (num('lutStrength') !== undefined) {
    const s = num('lutStrength')!;
    if (!Number.isFinite(s) || s < 0 || s > 1) {
      diags.push({ level: 'error', code: 'MV2_E074', path: `${path}.lutStrength`, message: 'lutStrength must be within 0..1.' });
    }
  }
  if (num('opacity') !== undefined) {
    const o = num('opacity')!;
    if (!Number.isFinite(o) || o < 0 || o > 1) {
      diags.push({ level: 'error', code: 'MV2_E075', path: `${path}.opacity`, message: 'opacity must be within 0..1.' });
    }
  }
  if (num('blurPx') !== undefined && (!Number.isFinite(num('blurPx')) || num('blurPx')! < 0 || num('blurPx')! > 120)) {
    diags.push({ level: 'error', code: 'MV2_E076', path: `${path}.blurPx`, message: 'blurPx must be within 0..120.' });
  }
  if (num('freezeAtSec') !== undefined && (!Number.isFinite(num('freezeAtSec')) || num('freezeAtSec')! < 0)) {
    diags.push({ level: 'error', code: 'MV2_E077', path: `${path}.freezeAtSec`, message: 'freezeAtSec must be >= 0.' });
  }
  if (edit.crop && typeof edit.crop === 'object') {
    const c = edit.crop as { x: number; y: number; w: number; h: number };
    const bad =
      !Number.isFinite(c.x) || !Number.isFinite(c.y) || !Number.isFinite(c.w) || !Number.isFinite(c.h) ||
      c.x < 0 || c.x >= 1 || c.y < 0 || c.y >= 1 || c.w <= 0 || c.w > 1 || c.h <= 0 || c.h > 1 ||
      c.x + c.w > 1.0001 || c.y + c.h > 1.0001;
    if (bad) {
      diags.push({ level: 'error', code: 'MV2_E078', path: `${path}.crop`, message: 'crop {x,y,w,h} must stay normalized inside [0..1].' });
    }
  }
  if (edit.focalPoint && typeof edit.focalPoint === 'object') {
    const f = edit.focalPoint as { x: number; y: number };
    if (!Number.isFinite(f.x) || !Number.isFinite(f.y) || f.x < 0 || f.x > 1 || f.y < 0 || f.y > 1) {
      diags.push({ level: 'error', code: 'MV2_E079', path: `${path}.focalPoint`, message: 'focalPoint {x,y} must stay within [0..1].' });
    }
  }
  if (edit.kenBurns && typeof edit.kenBurns === 'object') {
    const kb = edit.kenBurns as Record<string, number>;
    if (!Number.isFinite(kb.fromZoom) || kb.fromZoom < 0.5 || !Number.isFinite(kb.toZoom) || kb.toZoom < 0.5) {
      diags.push({ level: 'error', code: 'MV2_E080', path: `${path}.kenBurns`, message: 'kenBurns zoom bounds must be >= 0.5.' });
    }
    for (const k of ['fromX', 'fromY', 'toX', 'toY']) {
      const v = kb[k];
      if (!Number.isFinite(v) || v < 0 || v > 1) {
        diags.push({ level: 'error', code: 'MV2_E081', path: `${path}.kenBurns.${k}`, message: `kenBurns.${k} must stay within [0..1].` });
      }
    }
  }
  if (edit.chromaKey && typeof edit.chromaKey === 'object') {
    const ck = edit.chromaKey as { similarity?: number; smoothness?: number; spill?: number };
    if (ck.similarity !== undefined && (ck.similarity < 0 || ck.similarity > 1)) {
      diags.push({ level: 'error', code: 'MV2_E082', path: `${path}.chromaKey.similarity`, message: 'chromaKey.similarity must be within [0..1].' });
    }
    if (ck.smoothness !== undefined && (ck.smoothness < 0 || ck.smoothness > 1)) {
      diags.push({ level: 'error', code: 'MV2_E083', path: `${path}.chromaKey.smoothness`, message: 'chromaKey.smoothness must be within [0..1].' });
    }
    if (ck.spill !== undefined && (ck.spill < 0 || ck.spill > 1)) {
      diags.push({ level: 'error', code: 'MV2_E084', path: `${path}.chromaKey.spill`, message: 'chromaKey.spill must be within [0..1].' });
    }
  }
  if (edit.mockup && typeof edit.mockup === 'object') {
    const mk = edit.mockup as { kind?: string };
    if (!mk.kind || !VALID_MOCKUP_KINDS.has(mk.kind)) {
      diags.push({ level: 'error', code: 'MV2_E085', path: `${path}.mockup.kind`, message: `Unknown mockup kind "${String(mk.kind)}".` });
    }
  }
}

function stripHeaderComment(raw: string): string {
  const trimmed = raw.trimStart();
  if (trimmed.startsWith('//')) {
    const nl = trimmed.indexOf('\n');
    return nl >= 0 ? trimmed.slice(nl + 1).trim() : '';
  }
  return raw;
}

function scanStringsForDeterminism(value: unknown, path: string, diags: MvV2Diagnostic[]): void {
  if (typeof value === 'string') {
    for (const pat of FORBIDDEN_CODE_PATTERNS) {
      if (pat.re.test(value)) {
        diags.push({
          level: 'error',
          code: 'MV2_E090',
          path,
          message: `Non-deterministic or unsafe pattern detected: ${pat.reason}`,
        });
      }
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => scanStringsForDeterminism(v, `${path}[${i}]`, diags));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      scanStringsForDeterminism(v, path ? `${path}.${k}` : k, diags);
    }
  }
}

export function validateMv2(input: unknown): MvV2Diagnostic[] {
  const diags: MvV2Diagnostic[] = [];
  if (!input || typeof input !== 'object') {
    diags.push({ level: 'error', code: 'MV2_E001', path: '$', message: 'MV2 program must be a JSON object.' });
    return diags;
  }

  const p = input as Partial<MvProgramV2>;
  if (p.mv !== MV_V2_MAGIC) {
    diags.push({
      level: 'error',
      code: 'MV2_E002',
      path: 'mv',
      message: `Expected mv magic "${MV_V2_MAGIC}", got "${String(p.mv)}".`,
    });
  }
  if (!p.meta || typeof p.meta.id !== 'string' || !p.meta.id.trim()) {
    diags.push({ level: 'error', code: 'MV2_E010', path: 'meta.id', message: 'meta.id is required.' });
  }
  if (!p.meta || typeof p.meta.fps !== 'number' || p.meta.fps < 12 || p.meta.fps > 120) {
    diags.push({ level: 'error', code: 'MV2_E011', path: 'meta.fps', message: 'meta.fps must be 12..120.' });
  }
  if (!Array.isArray(p.beats) || p.beats.length === 0) {
    diags.push({ level: 'error', code: 'MV2_E020', path: 'beats', message: 'At least one beat marker is required.' });
  }
  if (!Array.isArray(p.actors) || p.actors.length === 0) {
    diags.push({ level: 'error', code: 'MV2_E021', path: 'actors', message: 'At least one world actor is required.' });
  }

  const actorIds = new Set<string>();
  const actorMap = new Map<string, { parentId?: string; maskId?: string }>();
  const emitterIds = new Set<string>();

  if (Array.isArray(p.emitters)) {
    p.emitters.forEach((em, i) => {
      if (!em.id || emitterIds.has(em.id)) {
        diags.push({
          level: 'error',
          code: 'MV2_E060',
          path: `emitters[${i}].id`,
          message: `Duplicate or missing emitter id "${em.id}".`,
        });
      }
      emitterIds.add(em.id);
      if (em.endSec < em.startSec) {
        diags.push({
          level: 'error',
          code: 'MV2_E061',
          path: `emitters[${i}]`,
          message: `Emitter "${em.id}" endSec (${em.endSec}) < startSec (${em.startSec}).`,
        });
      }
    });
  }

  if (Array.isArray(p.actors)) {
    p.actors.forEach((actor, i) => {
      const ap = `actors[${i}]`;
      if (!actor.id || actorIds.has(actor.id)) {
        diags.push({ level: 'error', code: 'MV2_E030', path: `${ap}.id`, message: `Duplicate or missing actor id "${actor.id}".` });
      }
      actorIds.add(actor.id);
      actorMap.set(actor.id, { parentId: actor.parentId, maskId: actor.maskId });

      if (!VALID_ACTOR_KINDS.has(actor.kind)) {
        diags.push({ level: 'error', code: 'MV2_E031', path: `${ap}.kind`, message: `Unknown actor kind "${actor.kind}".` });
      }
      if (!Number.isFinite(actor.enterSec) || !Number.isFinite(actor.exitSec) || actor.exitSec <= actor.enterSec) {
        diags.push({
          level: 'error',
          code: 'MV2_E032',
          path: `${ap}`,
          message: `Actor "${actor.id}" must have exitSec (${actor.exitSec}) > enterSec (${actor.enterSec}).`,
        });
      }
      if (actor.payload?.kind === 'particles' && !emitterIds.has(actor.payload.emitterId)) {
        diags.push({
          level: 'error',
          code: 'MV2_E033',
          path: `${ap}.payload.emitterId`,
          message: `Particles actor "${actor.id}" references unknown emitter "${actor.payload.emitterId}".`,
        });
      }
      if (actor.payload?.kind === 'media' && actor.payload.edit) {
        validateMediaEdit(actor.payload.edit as unknown as Record<string, unknown>, `${ap}.payload.edit`, diags);
      }
      if (actor.payload?.kind === 'media_grid') {
        if (!VALID_GRID_LAYOUTS.has(actor.payload.layout)) {
          diags.push({
            level: 'error',
            code: 'MV2_E086',
            path: `${ap}.payload.layout`,
            message: `Unknown media_grid layout "${actor.payload.layout}".`,
          });
        }
        if (!Array.isArray(actor.payload.cells) || actor.payload.cells.length === 0) {
          diags.push({
            level: 'error',
            code: 'MV2_E087',
            path: `${ap}.payload.cells`,
            message: `media_grid "${actor.id}" must declare at least one cell.`,
          });
        } else {
          actor.payload.cells.forEach((cell, ci) => {
            if (cell.edit) {
              validateMediaEdit(cell.edit as unknown as Record<string, unknown>, `${ap}.payload.cells[${ci}].edit`, diags);
            }
          });
        }
      }
    });

    // Check parentId / maskId existence and cycle safety
    p.actors.forEach((actor, i) => {
      const ap = `actors[${i}]`;
      if (actor.parentId && !actorIds.has(actor.parentId)) {
        diags.push({ level: 'error', code: 'MV2_E034', path: `${ap}.parentId`, message: `Unknown parentId "${actor.parentId}".` });
      }
      if (actor.maskId && !actorIds.has(actor.maskId)) {
        diags.push({ level: 'error', code: 'MV2_E035', path: `${ap}.maskId`, message: `Unknown maskId "${actor.maskId}".` });
      }
      if (actor.parentId) {
        const seen = new Set<string>([actor.id]);
        let cur: string | undefined = actor.parentId;
        while (cur) {
          if (seen.has(cur)) {
            diags.push({
              level: 'error',
              code: 'MV2_E036',
              path: `${ap}.parentId`,
              message: `Cycle detected in actor parent chain involving "${actor.id}".`,
            });
            break;
          }
          seen.add(cur);
          cur = actorMap.get(cur)?.parentId;
        }
      }
    });

    // Frame-0 readable check
    const frame0Visible = p.actors.some(
      (a) => a.enterSec <= 0 && a.exitSec > 0 && a.kind !== 'light' && a.kind !== 'group' && a.kind !== 'environment'
    );
    if (!frame0Visible) {
      diags.push({
        level: 'warning',
        code: 'MV2_W040',
        path: 'actors',
        message: 'No foreground actor is active at Frame 0; pre-roll an iconic hero actor for thumbnail readability.',
      });
    }
  }

  // Beat validation & ending hold check
  if (Array.isArray(p.beats) && p.beats.length > 0) {
    const sorted = [...p.beats].sort((a, b) => a.start - b.start);
    sorted.forEach((b, i) => {
      if (!Number.isFinite(b.start) || !Number.isFinite(b.end) || b.end <= b.start) {
        diags.push({
          level: 'error',
          code: 'MV2_E040',
          path: `beats[${i}]`,
          message: `Beat "${b.id}" must have end (${b.end}) > start (${b.start}).`,
        });
      }
    });
    const last = sorted[sorted.length - 1];
    if (last && last.end - last.start < 3.0) {
      diags.push({
        level: 'warning',
        code: 'MV2_W041',
        path: `beats[${sorted.length - 1}]`,
        message: `Final beat "${last.id}" holds ${(last.end - last.start).toFixed(2)}s (< 3.0s recommended closing hold).`,
      });
    }
  }

  // matchLinks reference validation
  if (Array.isArray(p.matchLinks)) {
    p.matchLinks.forEach((ml, i) => {
      if (!actorIds.has(ml.fromActorId)) {
        diags.push({
          level: 'error',
          code: 'MV2_E050',
          path: `matchLinks[${i}].fromActorId`,
          message: `Unknown fromActorId "${ml.fromActorId}".`,
        });
      }
      if (!actorIds.has(ml.toActorId)) {
        diags.push({
          level: 'error',
          code: 'MV2_E051',
          path: `matchLinks[${i}].toActorId`,
          message: `Unknown toActorId "${ml.toActorId}".`,
        });
      }
      if (ml.durationSec <= 0) {
        diags.push({
          level: 'error',
          code: 'MV2_E052',
          path: `matchLinks[${i}].durationSec`,
          message: `matchLink "${ml.id}" durationSec must be > 0.`,
        });
      }
    });
  }

  // Stage 2: Asset slot & audio stem validation
  if (Array.isArray(p.assets)) {
    const slotIds = new Set<string>();
    p.assets.forEach((slot, i) => {
      const sp = `assets[${i}]`;
      if (!slot.id || slotIds.has(slot.id)) {
        diags.push({ level: 'error', code: 'MV2_E091', path: `${sp}.id`, message: `Duplicate or missing asset slot id "${slot.id}".` });
      }
      slotIds.add(slot.id);
      if (!VALID_ASSET_KINDS.has(slot.kind)) {
        diags.push({ level: 'error', code: 'MV2_E092', path: `${sp}.kind`, message: `Unknown asset slot kind "${slot.kind}".` });
      }
      if (slot.pinnedSha256 && !/^[a-f0-9]{64}$/i.test(slot.pinnedSha256)) {
        diags.push({ level: 'error', code: 'MV2_E093', path: `${sp}.pinnedSha256`, message: 'pinnedSha256 must be a 64-char hex SHA-256.' });
      }
      if (slot.constraints?.minWidth !== undefined && slot.constraints.minWidth < 0) {
        diags.push({ level: 'error', code: 'MV2_E094', path: `${sp}.constraints.minWidth`, message: 'minWidth must be >= 0.' });
      }
      if (slot.constraints?.minHeight !== undefined && slot.constraints.minHeight < 0) {
        diags.push({ level: 'error', code: 'MV2_E095', path: `${sp}.constraints.minHeight`, message: 'minHeight must be >= 0.' });
      }
      if (slot.constraints?.minDurationSec !== undefined && slot.constraints.minDurationSec < 0) {
        diags.push({ level: 'error', code: 'MV2_E096', path: `${sp}.constraints.minDurationSec`, message: 'minDurationSec must be >= 0.' });
      }
    });
  }

  if (p.audio && Array.isArray(p.audio.stems)) {
    const stemIds = new Set<string>();
    p.audio.stems.forEach((stem, i) => {
      const sp = `audio.stems[${i}]`;
      if (!stem.id || stemIds.has(stem.id)) {
        diags.push({ level: 'error', code: 'MV2_E100', path: `${sp}.id`, message: `Duplicate or missing audio stem id "${stem.id}".` });
      }
      stemIds.add(stem.id);
      if (!VALID_STEM_ROLES.has(stem.role)) {
        diags.push({ level: 'error', code: 'MV2_E101', path: `${sp}.role`, message: `Unknown stem role "${stem.role}".` });
      }
      if (!Number.isFinite(stem.startSec) || stem.startSec < 0) {
        diags.push({ level: 'error', code: 'MV2_E102', path: `${sp}.startSec`, message: 'stem.startSec must be >= 0.' });
      }
      if (stem.endSec !== undefined && stem.endSec <= stem.startSec) {
        diags.push({ level: 'error', code: 'MV2_E103', path: `${sp}.endSec`, message: 'stem.endSec must be > startSec.' });
      }
      if (stem.trimInSec !== undefined && stem.trimInSec < 0) {
        diags.push({ level: 'error', code: 'MV2_E104', path: `${sp}.trimInSec`, message: 'stem.trimInSec must be >= 0.' });
      }
      if (stem.trimOutSec !== undefined && stem.trimInSec !== undefined && stem.trimOutSec <= stem.trimInSec) {
        diags.push({ level: 'error', code: 'MV2_E105', path: `${sp}.trimOutSec`, message: 'stem.trimOutSec must be > trimInSec.' });
      }
      if (!Number.isFinite(stem.pan) || stem.pan < -1 || stem.pan > 1) {
        diags.push({ level: 'error', code: 'MV2_E106', path: `${sp}.pan`, message: 'stem.pan must be within [-1..1].' });
      }
      if (stem.fadeInSec !== undefined && stem.fadeInSec < 0) {
        diags.push({ level: 'error', code: 'MV2_E107', path: `${sp}.fadeInSec`, message: 'stem.fadeInSec must be >= 0.' });
      }
      if (stem.fadeOutSec !== undefined && stem.fadeOutSec < 0) {
        diags.push({ level: 'error', code: 'MV2_E108', path: `${sp}.fadeOutSec`, message: 'stem.fadeOutSec must be >= 0.' });
      }
      if (stem.jCutLeadSec !== undefined && stem.jCutLeadSec < 0) {
        diags.push({ level: 'error', code: 'MV2_E109', path: `${sp}.jCutLeadSec`, message: 'stem.jCutLeadSec must be >= 0.' });
      }
      if (stem.lCutTrailSec !== undefined && stem.lCutTrailSec < 0) {
        diags.push({ level: 'error', code: 'MV2_E110', path: `${sp}.lCutTrailSec`, message: 'stem.lCutTrailSec must be >= 0.' });
      }
    });
  }

  scanStringsForDeterminism(input, '', diags);
  return diags;
}

export function parseMv2(raw: string | object): MvV2ParseResult {
  let obj: unknown;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(stripHeaderComment(raw));
    } catch (err) {
      return {
        ok: false,
        program: null,
        diagnostics: [
          {
            level: 'error',
            code: 'MV2_E000',
            path: '$',
            message: `Malformed MV2 JSON: ${err instanceof Error ? err.message : String(err)}`,
          },
        ],
      };
    }
  } else {
    obj = raw;
  }

  const diagnostics = validateMv2(obj);
  const ok = !diagnostics.some((d) => d.level === 'error');
  return { ok, program: ok ? (obj as MvProgramV2) : null, diagnostics };
}
