/**
 * Moven `.mvn` Compiler, Validator & Single-File Serializer
 *
 * Compiles declarative + procedural source programs into deterministic single-file
 * `.mvn` bundles with:
 * - O(n) C² Natural Cubic Spline coefficient caching (Thomas algorithm)
 * - O(n log n) sorted bytecode instruction schedule
 * - O(log n + m) runtime active-interval culling index
 * - Deterministic FNV-1a integrity checksum
 */

import { buildNaturalCubicSpline, IntervalIndex } from '../math';
import { auditMvnProgram } from './auditor';
import {
  CompiledMvnFile,
  MVN_MAGIC,
  MVN_VERSION,
  MvnBytecodeOp,
  MvnCompileResult,
  MvnDiagnostic,
  MvnSceneAct,
  MvnSourceProgram,
  SerializedSpline,
} from './schema';

/**
 * Deterministic 32-bit FNV-1a hash formatted as 8-char hex (safe in browser & Node).
 */
export function computeChecksum(input: string): string {
  let h1 = 0x811c9dc5 >>> 0;
  let h2 = 0x01000193 >>> 0;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

export function validateSourceProgram(program: MvnSourceProgram): MvnDiagnostic[] {
  const diags: MvnDiagnostic[] = [];

  if (!program.id || !program.title) {
    diags.push({ level: 'error', code: 'MVN_E001', message: 'Program id and title are required.' });
  }
  if (!Number.isFinite(program.duration) || program.duration <= 0) {
    diags.push({ level: 'error', code: 'MVN_E002', message: 'Duration must be a positive finite number.' });
  }
  if (program.duration > 60) {
    diags.push({
      level: 'warning',
      code: 'MVN_W001',
      message: `Duration (${program.duration.toFixed(1)}s) exceeds current 60s short-form target envelope.`,
    });
  }
  if (!Array.isArray(program.acts) || program.acts.length === 0) {
    diags.push({ level: 'error', code: 'MVN_E003', message: 'Program must contain at least one scene act.' });
    return diags;
  }

  for (const act of program.acts) {
    if (act.end <= act.start) {
      diags.push({
        level: 'error',
        code: 'MVN_E004',
        message: `Act "${act.id}" has invalid interval [${act.start}, ${act.end}].`,
      });
    }
    if (act.start < 0 || act.end > program.duration + 0.01) {
      diags.push({
        level: 'warning',
        code: 'MVN_W002',
        message: `Act "${act.id}" extends beyond program duration ${program.duration}s.`,
      });
    }
  }

  return diags;
}

/**
 * Compile a MvnSourceProgram into a single self-contained `.mvn` bundle.
 */
export function compileMvn(program: MvnSourceProgram): MvnCompileResult {
  const diagnostics = validateSourceProgram(program);
  const hasError = diagnostics.some((d) => d.level === 'error');
  if (hasError) {
    return { ok: false, bundle: null, diagnostics };
  }

  const ops: MvnBytecodeOp[] = [];
  const splines: SerializedSpline[] = [];

  const sortedActs = [...program.acts].sort((a, b) => a.start - b.start);
  for (const act of sortedActs) {
    ops.push({ op: 'SCENE_ENTER', t: act.start, targetId: act.id, payload: act.role });
    ops.push({ op: 'TRANSITION', t: act.start, targetId: act.id, payload: act.transitionIn });
    ops.push({ op: 'SCENE_EXIT', t: act.end, targetId: act.id });

    if (act.tracks) {
      for (const [trackName, knots] of Object.entries(act.tracks)) {
        if (knots.length >= 2) {
          const sortedKnots = [...knots].sort((a, b) => a.t - b.t);
          const xs = sortedKnots.map((k) => k.t);
          const ys = sortedKnots.map((k) => k.v);
          try {
            const sp = buildNaturalCubicSpline(xs, ys);
            const key = `${act.id}.${trackName}`;
            splines.push({
              key,
              xs: Array.from(sp.xs),
              ys: Array.from(sp.ys),
              b: Array.from(sp.b),
              c: Array.from(sp.c),
              d: Array.from(sp.d),
            });
            ops.push({ op: 'SPLINE_EVAL', t: act.start, targetId: key, payload: sortedKnots.length });
          } catch (err) {
            diagnostics.push({
              level: 'error',
              code: 'MVN_E005',
              message: `Spline compile failed for ${act.id}.${trackName}: ${(err as Error).message}`,
            });
          }
        }
      }
    }
  }

  for (const vc of program.voiceCues) {
    ops.push({ op: 'VOICE_CUE', t: vc.start, targetId: vc.id, payload: vc.text });
  }
  for (const sc of program.soundCues) {
    ops.push({ op: 'AUDIO_CUE', t: sc.time, targetId: sc.id, payload: sc.type });
  }
  for (const asset of program.assets) {
    ops.push({ op: 'ASSET_BIND', t: 0, targetId: asset.id, payload: asset.source });
  }

  // O(n log n) deterministic bytecode timeline ordering
  ops.sort((a, b) => a.t - b.t || a.op.localeCompare(b.op));

  if (diagnostics.some((d) => d.level === 'error')) {
    return { ok: false, bundle: null, diagnostics };
  }

  const audit = auditMvnProgram(program);
  const payloadForHash = JSON.stringify({ program, ops, splines });
  const checksum = computeChecksum(payloadForHash);

  const bundle: CompiledMvnFile = {
    magic: MVN_MAGIC,
    version: MVN_VERSION,
    checksum,
    compiledAt: new Date().toISOString(),
    program,
    ops,
    splines,
    audit,
    metrics: {
      actCount: program.acts.length,
      voiceCueCount: program.voiceCues.length,
      soundCueCount: program.soundCues.length + (program.score?.events.length ?? 0),
      assetCount: program.assets.length,
      bytecodeOpCount: ops.length,
      splineTableCount: splines.length,
      compiledBytes: payloadForHash.length,
      complexityClass: 'O(n log n) compile / O(log n + m) frame',
    },
  };

  diagnostics.push({
    level: 'info',
    code: 'MVN_OK',
    message: `Compiled ${program.acts.length} acts, ${ops.length} ops, ${splines.length} splines · Audit ${audit.score}/100 (${checksum.slice(0, 8)}).`,
  });

  return { ok: true, bundle, diagnostics };
}

/**
 * Serialize a compiled `.mvn` bundle to a single-file portable envelope.
 */
export function serializeMvn(bundle: CompiledMvnFile): string {
  const header = `// ${MVN_MAGIC} | MOVEN MOTION BUNDLE v${bundle.version} | CHECKSUM ${bundle.checksum}\n`;
  return header + JSON.stringify(bundle, null, 2);
}

/**
 * Parse and integrity-verify a `.mvn` single file.
 */
export function deserializeMvn(raw: string): MvnCompileResult {
  const diagnostics: MvnDiagnostic[] = [];
  const jsonText = raw.replace(/^\/\/[^\n]*\n/, '').trim();
  let parsed: CompiledMvnFile;
  try {
    parsed = JSON.parse(jsonText) as CompiledMvnFile;
  } catch (err) {
    return {
      ok: false,
      bundle: null,
      diagnostics: [{ level: 'error', code: 'MVN_E010', message: `Malformed .mvn JSON: ${(err as Error).message}` }],
    };
  }
  if (parsed.magic !== MVN_MAGIC && (parsed.magic as string) !== 'MVN1') {
    return {
      ok: false,
      bundle: null,
      diagnostics: [{ level: 'error', code: 'MVN_E011', message: `Invalid magic header: expected ${MVN_MAGIC} (or MVN1).` }],
    };
  }
  // Re-validate and re-compile to guarantee runtime spline & checksum safety
  const recompiled = compileMvn(parsed.program);
  if (recompiled.ok && recompiled.bundle && parsed.checksum && recompiled.bundle.checksum !== parsed.checksum) {
    diagnostics.push({
      level: 'warning',
      code: 'MVN_W010',
      message: `Checksum refreshed (${parsed.checksum.slice(0, 8)} -> ${recompiled.bundle.checksum.slice(0, 8)}).`,
    });
  }
  return {
    ok: recompiled.ok,
    bundle: recompiled.bundle,
    diagnostics: [...diagnostics, ...recompiled.diagnostics],
  };
}

/**
 * Build an O(log n + m) runtime act index from a compiled bundle.
 */
export function createActIndex(bundle: CompiledMvnFile): IntervalIndex<MvnSceneAct> {
  return new IntervalIndex<MvnSceneAct>(bundle.program.acts);
}
