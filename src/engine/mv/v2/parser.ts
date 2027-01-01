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
  'caption',
  'group',
]);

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
