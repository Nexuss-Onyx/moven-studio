/**
 * Moven Automated Film Quality Auditor (v2.1 — Stage 1 Motion Readiness)
 *
 * Runs deterministically at compile time for both legacy `MvnSourceProgram`
 * and Stage 1 `MotionRenderPlan` bundles.
 */

import { analyzeScoreLevels } from '../audio/score';
import type { MotionRenderPlan } from '../mv/schema';
import type { MvnSourceProgram } from './schema';

export type AuditStatus = 'pass' | 'warn' | 'fail';

export interface AuditCheck {
  id: string;
  label: string;
  status: AuditStatus;
  detail: string;
}

export interface FilmAuditReport {
  score: number; // 0..100
  passed: boolean;
  checks: AuditCheck[];
}

export function auditMvnProgram(program: MvnSourceProgram, renderPlan?: MotionRenderPlan): FilmAuditReport {
  const checks: AuditCheck[] = [];

  // 1. Thumbnail Frame 0 Rule: opening scene starts at <= 0 with pre-roll >= 0.25s
  const sortedActs = [...program.acts].sort((a, b) => a.start - b.start);
  const firstAct = sortedActs[0];
  const hasThumbnailPreRoll = Boolean(firstAct && firstAct.start <= 0 && (firstAct.preRollSec ?? 0) >= 0.25);
  const hasVisibleFrame0Layer = renderPlan
    ? Boolean(renderPlan.scenes[0]?.layers.some((l) => l.kind === 'text' || l.kind === 'shape'))
    : Boolean(firstAct?.title);

  checks.push({
    id: 'frame0-thumbnail',
    label: 'Frame 0 Thumbnail Readiness',
    status: hasThumbnailPreRoll && hasVisibleFrame0Layer ? 'pass' : firstAct && firstAct.start <= 0 ? 'warn' : 'fail',
    detail:
      hasThumbnailPreRoll && hasVisibleFrame0Layer
        ? `Opening scene pre-rolled -${firstAct?.preRollSec?.toFixed(2)}s with intentional foreground content at t=0.`
        : 'Add preRollSec >= 0.25s and visible foreground content on the opening scene so frame 0 is never blank.',
  });

  // 2. Scene timing & Anti-Flash Safety (WCAG 2.3.1: valid ranges, no scene < 1.0s, <= 3 cuts/sec)
  const invalidRanges = program.acts.filter((a) => a.end <= a.start || a.start < 0);
  const shortActs = program.acts.filter((a) => a.end - a.start < 1.0);
  const avgCutsPerSec = program.acts.length / Math.max(1, program.duration);
  checks.push({
    id: 'anti-flash-safety',
    label: 'Scene Timing & Pacing Safety',
    status: invalidRanges.length === 0 && shortActs.length === 0 && avgCutsPerSec <= 3 ? 'pass' : 'fail',
    detail:
      invalidRanges.length > 0
        ? `${invalidRanges.length} scene(s) have invalid/negative ranges.`
        : shortActs.length === 0
          ? `All ${program.acts.length} scenes >= 1.0s (${avgCutsPerSec.toFixed(2)} cuts/s average).`
          : `${shortActs.length} scene(s) shorter than 1.0s: ${shortActs.map((a) => a.id).join(', ')}.`,
  });

  // 3. End-Card Hold Check (>= 3.0s settle & absorption)
  const lastAct = [...program.acts].sort((a, b) => b.end - a.end)[0];
  const endHold = lastAct ? lastAct.end - lastAct.start : 0;
  checks.push({
    id: 'end-card-hold',
    label: 'Closing Scene Hold (>= 3.0s)',
    status: endHold >= 3.0 ? 'pass' : 'warn',
    detail: `Closing scene "${lastAct?.title ?? 'none'}" holds for ${endHold.toFixed(1)}s.`,
  });

  // 4. Content-Driven Film Extent (no artificial runtime ceiling)
  checks.push({
    id: 'duration-envelope',
    label: 'Content-Driven Extent',
    status: Number.isFinite(program.duration) && program.duration > 0 ? 'pass' : 'fail',
    detail: `${program.duration.toFixed(1)}s (${program.type}) · determined by material, no clock cap.`,
  });

  // 5. Caption readability check (no extremely long unbroken strings or missing timing)
  const captions = renderPlan?.captions ?? program.voiceCues.map((c) => ({ start: c.start, end: c.end, text: c.text }));
  const brokenCaptions = captions.filter((c) => c.end < c.start || c.text.trim().length > 260);
  checks.push({
    id: 'caption-readability',
    label: 'Caption Readability & Bounds',
    status: brokenCaptions.length === 0 ? 'pass' : 'warn',
    detail:
      captions.length === 0
        ? 'No caption cues attached (silent visual film).'
        : brokenCaptions.length === 0
          ? `${captions.length} caption cue(s) cleanly bounded and wrap-safe.`
          : `${brokenCaptions.length} caption cue(s) exceed safe length or timing bounds.`,
  });

  // 6. Motion & transition bounds check
  if (renderPlan) {
    const badTransitions = renderPlan.scenes.filter((s) => {
      const dur = s.transitionIn.durationSec ?? 0;
      return dur < 0 || dur > s.duration;
    });
    const outOfRangeCamera = renderPlan.scenes.filter((s) =>
      (s.camera?.zoom ?? []).some((k) => k.v < 0.25 || k.v > 4.0)
    );
    checks.push({
      id: 'motion-bounds',
      label: 'Transition & Camera Bounds',
      status: badTransitions.length === 0 && outOfRangeCamera.length === 0 ? 'pass' : 'warn',
      detail:
        badTransitions.length === 0 && outOfRangeCamera.length === 0
          ? `All ${renderPlan.scenes.length} scene transitions and camera tracks are bounded within scene windows.`
          : `${badTransitions.length} transition(s) exceed scene duration; ${outOfRangeCamera.length} camera track(s) outside zoom bounds.`,
    });

    // 7. Asset slot fallback readiness check
    const unresolvedSlots = renderPlan.assets.filter((a) => a.status === 'fallback_warning');
    checks.push({
      id: 'asset-slot-readiness',
      label: 'Asset Slot & Fallback Readiness',
      status: unresolvedSlots.length === 0 ? 'pass' : 'warn',
      detail:
        unresolvedSlots.length === 0
          ? `All ${renderPlan.assets.length} asset slot(s) resolved or procedural.`
          : `${unresolvedSlots.length} unresolved asset slot(s) use visible safe fallbacks (Stage 2 binds real media).`,
    });

    // 8. Export profile readiness
    const exp = renderPlan.exports;
    checks.push({
      id: 'export-profile-ready',
      label: 'Export Profile Readiness',
      status: exp && exp.fps >= 12 && exp.fps <= 120 ? 'pass' : 'fail',
      detail: exp
        ? `${exp.format.toUpperCase()} · ${exp.resolution} · ${exp.fps} fps · ${exp.quality}`
        : 'Missing export profile metadata.',
    });
  }

  // 9. Musical Score Grid & Loudness Arc Check
  if (program.score && program.score.events.length > 0) {
    const levels = analyzeScoreLevels(program.score);
    const silentMid = levels.filter((b) => b.second >= 2 && b.second < program.duration - 2 && b.rmsDbfs < -38);
    const hasWarn = program.score.warnings.length > 0;
    checks.push({
      id: 'score-loudness-arc',
      label: 'Beat-Grid Score & Loudness Arc',
      status: hasWarn ? 'warn' : silentMid.length <= 2 ? 'pass' : 'warn',
      detail: `${program.score.events.length} events @ ${program.score.bpm.toFixed(1)} BPM · ${silentMid.length} quiet sec mid-film.`,
    });
  } else {
    checks.push({
      id: 'score-loudness-arc',
      label: 'Beat-Grid Score & Loudness Arc',
      status: 'warn',
      detail: 'No compiled musical score attached (foley/caption-safe baseline).',
    });
  }

  // 10. Accessibility Chapters Check
  const chapterCount = program.chapters?.length ?? program.acts.length;
  checks.push({
    id: 'chapters',
    label: 'Listener-Friendly Chapters',
    status: chapterCount >= 1 && chapterCount <= 8 ? 'pass' : 'warn',
    detail: `${chapterCount} navigable chapters defined.`,
  });

  const weights: Record<AuditStatus, number> = { pass: 1, warn: 0.65, fail: 0 };
  const totalScore = Math.round(
    (checks.reduce((sum, c) => sum + weights[c.status], 0) / Math.max(1, checks.length)) * 100
  );

  return {
    score: totalScore,
    passed: !checks.some((c) => c.status === 'fail'),
    checks,
  };
}

export interface MotionAuditMetrics {
  persistentActorRatio: number;
  avgCameraSpeed: number;
  depthPlaneCount: number;
  matchLinkCount: number;
  kineticTextRatio: number;
  deadHoldSec: number;
  uniqueActorKinds: number;
  hasAudioStem: boolean;
}

export interface AuditMv2Options {
  /** Measured integrated loudness in LUFS (from multi-track mixer) */
  measuredLufs?: number;
  /** Measured true peak in dBTP (from multi-track mixer) */
  truePeakDbTp?: number;
}

function isNetworkUri(uri: string | undefined): boolean {
  if (!uri) return false;
  const trimmed = uri.trim();
  return /^https?:\/\//i.test(trimmed) || /^\/\//.test(trimmed);
}

function estimateActorMaxDisplaySize(actor: import('../mv/v2/schema').MvV2Actor): { w: number; h: number } {
  let maxScaleX = actor.scale ?? 1;
  let maxScaleY = actor.scale ?? 1;
  let maxW = actor.w;
  let maxH = actor.h;
  for (const tr of actor.motion ?? []) {
    if (tr.property === 'scale') {
      for (const k of tr.keyframes) {
        maxScaleX = Math.max(maxScaleX, k.v);
        maxScaleY = Math.max(maxScaleY, k.v);
      }
    } else if (tr.property === 'scaleX') {
      for (const k of tr.keyframes) maxScaleX = Math.max(maxScaleX, k.v);
    } else if (tr.property === 'scaleY') {
      for (const k of tr.keyframes) maxScaleY = Math.max(maxScaleY, k.v);
    } else if (tr.property === 'w') {
      for (const k of tr.keyframes) maxW = Math.max(maxW, k.v);
    } else if (tr.property === 'h') {
      for (const k of tr.keyframes) maxH = Math.max(maxH, k.v);
    }
  }
  return { w: Math.max(1, maxW * maxScaleX), h: Math.max(1, maxH * maxScaleY) };
}

/**
 * 16 Quantitative Audit Gates for Stage 1 v2 + Stage 2 (`MV2` / `MVN2.3`):
 *   - Gates 1–10: Continuous-world anti-slideshow motion & craft gates
 *   - Gates 11–16: Media resolution, video fit, pinned manifest, licensing, loudness, zero-network export
 */
export function auditMv2Plan(
  plan: import('../mv/v2/schema').MotionRenderPlanV2,
  evaluateFrame: (plan: import('../mv/v2/schema').MotionRenderPlanV2, t: number) => import('../mv/v2/schema').EvaluatedFrameV2,
  opts?: AuditMv2Options
): {
  report: FilmAuditReport;
  metrics: MotionAuditMetrics;
  mediaMetrics: import('../mv/v2/schema').MediaAuditMetrics;
} {
  const checks: AuditCheck[] = [];
  const duration = Math.max(0.5, plan.duration);
  const beatCount = Math.max(1, plan.beats.length);

  // Sample world uniformly every 0.25s to measure real motion energy & dead holds
  const step = 0.25;
  let camSpeedSum = 0;
  let camSamples = 0;
  let deadHoldSec = 0;
  let prevEnergy = 0;
  let maxEnergyJump = 0;

  for (let t = 0; t <= duration; t += step) {
    const f = evaluateFrame(plan, t);
    camSpeedSum += f.camera.speedPxPerSec + Math.abs(f.camera.driftX) + Math.abs(f.camera.driftY);
    camSamples++;
    const inClosingHold = t >= (plan.beats[plan.beats.length - 1]?.start ?? duration);
    if (!inClosingHold && f.estimatedMotionEnergy < 4 && f.activeMatchLinks.length === 0) {
      deadHoldSec += step;
    }
    if (t > 0) {
      maxEnergyJump = Math.max(maxEnergyJump, Math.abs(f.estimatedMotionEnergy - prevEnergy));
    }
    prevEnergy = f.estimatedMotionEnergy;
  }

  const avgCameraSpeed = Number((camSpeedSum / Math.max(1, camSamples)).toFixed(2));
  const avgBeatDur = duration / beatCount;
  const persistentActors = plan.actors.filter((a) => a.exitSec - a.enterSec > avgBeatDur * 1.15);
  const persistentActorRatio = Number((persistentActors.length / Math.max(1, plan.actors.length)).toFixed(3));
  const depthBuckets = new Set(plan.actors.map((a) => Math.round(a.zDepth / 40)));
  const depthPlaneCount = depthBuckets.size;
  const textActors = plan.actors.filter((a) => a.kind === 'kinetic_text');
  const kineticTextActors = textActors.filter((a) => a.payload.kind === 'kinetic_text' && a.payload.revealMode !== 'instant');
  const kineticTextRatio = textActors.length > 0 ? Number((kineticTextActors.length / textActors.length).toFixed(3)) : 1;
  const uniqueActorKinds = new Set(plan.actors.map((a) => a.kind)).size;
  const matchLinkCount = plan.matchLinks.length;
  const hasAudioStem = plan.hasAudioStem || plan.audioEventCount > 0;

  // Gate 1: Frame-0 Hero Presence
  const f0 = evaluateFrame(plan, 0);
  const hasHeroAt0 = f0.actors.some((a) => a.actor.kind !== 'environment' && a.actor.kind !== 'light' && a.opacity > 0.2);
  checks.push({
    id: 'v2-frame0-hero',
    label: '1. Frame-0 Hero Presence',
    status: hasHeroAt0 ? 'pass' : 'fail',
    detail: hasHeroAt0 ? 'Readable foreground hero active at t = 0.00s.' : 'No visible foreground hero at Frame 0.',
  });

  // Gate 2: Persistent Actor Continuity (anti-slideshow)
  checks.push({
    id: 'v2-persistent-world',
    label: '2. Persistent Cross-Beat Actors',
    status: persistentActorRatio >= 0.35 ? 'pass' : persistentActorRatio >= 0.18 ? 'warn' : 'fail',
    detail: `${Math.round(persistentActorRatio * 100)}% of actors (${persistentActors.length}/${plan.actors.length}) persist across beat boundaries.`,
  });

  // Gate 3: Shared-Element Match Links
  const minLinks = Math.max(1, beatCount - 2);
  checks.push({
    id: 'v2-match-links',
    label: '3. Velocity/Morph Match Links',
    status: matchLinkCount >= minLinks ? 'pass' : matchLinkCount >= 1 ? 'warn' : 'fail',
    detail: `${matchLinkCount} matchLink(s) connecting ${beatCount} beats.`,
  });

  // Gate 4: 2.5D Depth Parallax Separation
  checks.push({
    id: 'v2-depth-parallax',
    label: '4. Multi-Plane Depth Parallax',
    status: depthPlaneCount >= 3 ? 'pass' : depthPlaneCount === 2 ? 'warn' : 'fail',
    detail: `${depthPlaneCount} distinct z-depth plane(s) active across the world.`,
  });

  // Gate 5: Camera Life & No Dead Holds
  checks.push({
    id: 'v2-camera-life',
    label: '5. Living Camera & Zero Dead Holds',
    status: avgCameraSpeed > 0.5 && deadHoldSec <= 1.25 ? 'pass' : deadHoldSec <= 3.0 ? 'warn' : 'fail',
    detail: `Camera energy ${avgCameraSpeed.toFixed(1)} · ${deadHoldSec.toFixed(2)}s dead hold outside outro.`,
  });

  // Gate 6: Kinetic Typography Ratio
  checks.push({
    id: 'v2-kinetic-type',
    label: '6. Kinetic Typography Choreography',
    status: kineticTextRatio >= 0.8 ? 'pass' : kineticTextRatio >= 0.5 ? 'warn' : 'fail',
    detail: `${Math.round(kineticTextRatio * 100)}% of text actors use kinetic reveals (${kineticTextActors.length}/${textActors.length}).`,
  });

  // Gate 7: Actor Craft Diversity (not flat rects)
  checks.push({
    id: 'v2-actor-diversity',
    label: '7. Motion Primitive Diversity',
    status: uniqueActorKinds >= 5 ? 'pass' : uniqueActorKinds >= 3 ? 'warn' : 'fail',
    detail: `${uniqueActorKinds} distinct actor families (rigs, particles, waveforms, vectors, environments, lights, text...).`,
  });

  // Gate 8: Perceptual OkLab Color & Post-FX
  const okColor = plan.color.space === 'oklab' || plan.color.space === 'oklch';
  const hasAtmosphere = plan.post.grainAmount > 0 && Boolean(plan.post.bloom?.enabled);
  checks.push({
    id: 'v2-oklab-atmosphere',
    label: '8. OkLab Color & Optical Post-FX',
    status: okColor && hasAtmosphere ? 'pass' : okColor ? 'warn' : 'fail',
    detail: `Space=${plan.color.space} · grain=${plan.post.grainAmount.toFixed(3)} · bloom=${plan.post.bloom?.enabled ? 'on' : 'off'}.`,
  });

  // Gate 9: Synthesized Audio & Beat Lock
  checks.push({
    id: 'v2-audio-sync',
    label: '9. Procedural Score & Audio Sync',
    status: hasAudioStem && plan.audioEnvelopes.beatTimes.length >= 2 ? 'pass' : plan.audioEventCount > 0 ? 'warn' : 'fail',
    detail: `${plan.audioEventCount} audio events @ ${plan.bpm} BPM · ${plan.audioEnvelopes.beatTimes.length} beat markers.`,
  });

  // Gate 10: Closing Hold & Breath (>= 3.0s)
  const lastBeat = plan.beats[plan.beats.length - 1];
  const hold = lastBeat ? lastBeat.end - lastBeat.start : 0;
  checks.push({
    id: 'v2-closing-hold',
    label: '10. Closing Resolution Hold (>= 3.0s)',
    status: hold >= 3.0 ? 'pass' : hold >= 2.0 ? 'warn' : 'fail',
    detail: `Closing beat holds ${hold.toFixed(2)}s (max energy spike ${Math.round(maxEnergyJump)} px/s).`,
  });

  // --- Stage 2 Gates (11–16) ---
  const manifest = plan.resolvedAssets;
  const manifestBySlot = new Map<string, import('../mv/v2/schema').ResolvedAssetEntry>();
  for (const entry of manifest?.entries ?? []) {
    manifestBySlot.set(entry.slotId, entry);
  }

  let pinnedCount = 0;
  let proceduralCount = 0;
  let fallbackCount = 0;
  const unresolvedRequired: string[] = [];

  for (const slot of plan.assets) {
    const entry = manifestBySlot.get(slot.id);
    if (entry) {
      if (entry.source === 'locker' || entry.source === 'inline') {
        if (entry.sha256 && entry.sha256.length >= 16) pinnedCount++;
        else if (slot.required) unresolvedRequired.push(slot.id);
      } else if (entry.source === 'procedural') {
        proceduralCount++;
      } else {
        fallbackCount++;
        if (slot.required) unresolvedRequired.push(slot.id);
      }
    } else if (slot.source === 'procedural' || slot.source === 'inline') {
      proceduralCount++;
    } else if (slot.source === 'local' && slot.resolvedRef && !isNetworkUri(slot.resolvedRef)) {
      pinnedCount++;
    } else {
      if (slot.required) unresolvedRequired.push(slot.id);
      else fallbackCount++;
    }
  }

  // Gate 11: Asset Manifest Pinned
  const gate11Status: AuditStatus =
    unresolvedRequired.length > 0 ? 'fail' : fallbackCount > 0 ? 'warn' : 'pass';
  checks.push({
    id: 'asset-manifest-pinned',
    label: '11. Asset Manifest Pinned',
    status: gate11Status,
    detail:
      plan.assets.length === 0
        ? 'Pure procedural world (0 asset slots declared).'
        : unresolvedRequired.length > 0
          ? `${unresolvedRequired.length} required slot(s) unresolved: ${unresolvedRequired.join(', ')}.`
          : `${pinnedCount} pinned, ${proceduralCount} procedural, ${fallbackCount} fallback across ${plan.assets.length} slot(s).`,
  });

  // Gate 12: License & Attribution Complete
  const creditsBySlot = new Map<string, import('../mv/v2/schema').AssetCreditRecord>();
  for (const c of plan.credits ?? []) creditsBySlot.set(c.slotId, c);
  let externalAssetCount = 0;
  const missingAttributionSlots: string[] = [];

  for (const entry of manifest?.entries ?? []) {
    if (entry.source === 'locker' || entry.source === 'inline') {
      externalAssetCount++;
      const lic = entry.license;
      if (!lic || !lic.id || lic.id.toLowerCase() === 'unknown') {
        missingAttributionSlots.push(`${entry.slotId}:unknown-license`);
      } else if (lic.attributionRequired) {
        const creditRec = creditsBySlot.get(entry.slotId);
        const text = (creditRec?.attributionText ?? lic.attributionText ?? '').trim();
        if (!text) missingAttributionSlots.push(`${entry.slotId}:missing-attribution`);
      }
    }
  }
  checks.push({
    id: 'license-attribution-complete',
    label: '12. License & Attribution Complete',
    status: missingAttributionSlots.length === 0 ? 'pass' : 'fail',
    detail:
      externalAssetCount === 0
        ? 'No external assets require attribution.'
        : missingAttributionSlots.length === 0
          ? `All ${externalAssetCount} external asset(s) carry verified licenses and attributions.`
          : `Missing license/attribution: ${missingAttributionSlots.join(', ')}.`,
  });

  // Gate 13: Media Resolution Floor
  const lowResSlots: Array<{ slotId: string; width: number; height: number; requiredW: number; requiredH: number }> = [];
  const softResSlots: string[] = [];

  const checkMediaRes = (slotId: string, mediaKind: 'image' | 'video' | 'svg', dispW: number, dispH: number) => {
    if (mediaKind === 'svg') return;
    const entry = manifestBySlot.get(slotId);
    if (!entry || entry.source === 'procedural' || entry.source === 'fallback') return;
    if (!entry.width || !entry.height) return;
    const slot = plan.assets.find((s) => s.id === slotId);
    const reqW = Math.max(dispW, slot?.constraints?.minWidth ?? 0);
    const reqH = Math.max(dispH, slot?.constraints?.minHeight ?? 0);
    const violatesExplicit =
      Boolean(slot?.constraints?.minWidth && entry.width < slot.constraints.minWidth) ||
      Boolean(slot?.constraints?.minHeight && entry.height < slot.constraints.minHeight);
    if (violatesExplicit || entry.width < dispW * 0.7 || entry.height < dispH * 0.7) {
      lowResSlots.push({
        slotId,
        width: entry.width,
        height: entry.height,
        requiredW: Math.round(reqW),
        requiredH: Math.round(reqH),
      });
    } else if (entry.width < dispW * 0.9 || entry.height < dispH * 0.9) {
      softResSlots.push(slotId);
    }
  };

  for (const actor of plan.actors) {
    if (actor.payload.kind === 'media') {
      const sz = estimateActorMaxDisplaySize(actor);
      checkMediaRes(actor.payload.assetSlot, actor.payload.mediaKind, sz.w, sz.h);
    } else if (actor.payload.kind === 'media_grid') {
      const sz = estimateActorMaxDisplaySize(actor);
      const cellCount = Math.max(1, actor.payload.cells.length);
      for (const cell of actor.payload.cells) {
        const cw = actor.payload.layout === '2-up' ? sz.w / 2 : actor.payload.layout === 'bento-4' ? sz.w / 2 : sz.w / Math.min(2, cellCount);
        const ch = actor.payload.layout === 'bento-4' ? sz.h / 2 : sz.h;
        checkMediaRes(cell.assetSlot, cell.mediaKind, cw, ch);
      }
    }
  }
  checks.push({
    id: 'media-resolution-floor',
    label: '13. Media Resolution Floor',
    status: lowResSlots.length > 0 ? 'fail' : softResSlots.length > 0 ? 'warn' : 'pass',
    detail:
      lowResSlots.length > 0
        ? `Low-res asset(s): ${lowResSlots.map((r) => `${r.slotId} (${r.width}x${r.height} < ${r.requiredW}x${r.requiredH})`).join(', ')}.`
        : softResSlots.length > 0
          ? `Slightly upscaled (<1.11×): ${softResSlots.join(', ')}.`
          : 'All bound raster/video media meet rendered resolution floor.',
  });

  // Gate 14: Video FPS & Duration Fit
  const durationShortSlots: Array<{ slotId: string; clipDurationSec: number; requiredDurationSec: number }> = [];
  const lowFpsSlots: string[] = [];

  const checkVideoFit = (
    slotId: string,
    actorDurSec: number,
    edit?: import('../mv/v2/schema').MediaEditSpec
  ) => {
    const entry = manifestBySlot.get(slotId);
    if (!entry || entry.durationSec === undefined) return;
    if (entry.fps !== undefined && entry.fps < 15) lowFpsSlots.push(`${slotId}@${entry.fps}fps`);
    if (edit?.loop || edit?.freezeAtSec !== undefined) return;
    const trimIn = edit?.trimInSec ?? 0;
    const trimOut = edit?.trimOutSec ?? entry.durationSec;
    const available = Math.max(0, Math.min(trimOut, entry.durationSec) - trimIn);
    const rate = edit?.playbackRate ?? 1;
    const required = actorDurSec * rate;
    if (available + 0.05 < required) {
      durationShortSlots.push({
        slotId,
        clipDurationSec: Number(available.toFixed(2)),
        requiredDurationSec: Number(required.toFixed(2)),
      });
    }
  };

  for (const actor of plan.actors) {
    const span = Math.max(0, actor.exitSec - actor.enterSec);
    if (actor.payload.kind === 'media' && actor.payload.mediaKind === 'video') {
      checkVideoFit(actor.payload.assetSlot, span, actor.payload.edit);
    } else if (actor.payload.kind === 'media_grid') {
      for (const cell of actor.payload.cells) {
        if (cell.mediaKind === 'video') checkVideoFit(cell.assetSlot, span, cell.edit);
      }
    }
  }
  checks.push({
    id: 'video-fps-duration-fit',
    label: '14. Video FPS & Duration Fit',
    status: durationShortSlots.length > 0 ? 'fail' : lowFpsSlots.length > 0 ? 'warn' : 'pass',
    detail:
      durationShortSlots.length > 0
        ? `Clip too short for trimmed playback: ${durationShortSlots.map((d) => `${d.slotId} (${d.clipDurationSec}s < ${d.requiredDurationSec}s)`).join(', ')}.`
        : lowFpsSlots.length > 0
          ? `Low source frame rate: ${lowFpsSlots.join(', ')}.`
          : 'All video clips fit active durations cleanly (or loop/freeze explicitly).',
  });

  // Gate 15: Audio Loudness & True-Peak Headroom
  const targetLufs = plan.loudnessTargetLufs ?? -14;
  let gate15Status: AuditStatus = 'pass';
  let gate15Detail = `Target ${targetLufs} LUFS (pure procedural audio envelope active).`;
  if (opts?.measuredLufs !== undefined || opts?.truePeakDbTp !== undefined) {
    const lufs = opts.measuredLufs ?? targetLufs;
    const tp = opts.truePeakDbTp ?? -1.0;
    const delta = Math.abs(lufs - targetLufs);
    if (tp > 0.0 || delta > 4.0) {
      gate15Status = 'fail';
      gate15Detail = `Out of spec: ${lufs.toFixed(1)} LUFS (target ${targetLufs}), peak ${tp.toFixed(2)} dBTP.`;
    } else if (tp > -0.5 || delta > 1.5) {
      gate15Status = 'warn';
      gate15Detail = `Near limit: ${lufs.toFixed(1)} LUFS (target ${targetLufs}), peak ${tp.toFixed(2)} dBTP.`;
    } else {
      gate15Status = 'pass';
      gate15Detail = `Mastered: ${lufs.toFixed(1)} LUFS (target ${targetLufs}), peak ${tp.toFixed(2)} dBTP.`;
    }
  } else if ((plan.audioStems?.length ?? 0) > 0) {
    const hotStem = plan.audioStems!.some((s) => s.gainDb > 6);
    gate15Status = hotStem ? 'warn' : 'pass';
    gate15Detail = `${plan.audioStems!.length} multi-track stem(s) scheduled for ${targetLufs} LUFS mastering.`;
  }
  checks.push({
    id: 'audio-lufs-headroom',
    label: '15. Audio Loudness & Peak Headroom',
    status: gate15Status,
    detail: gate15Detail,
  });

  // Gate 16: Zero Network at Render Time
  const networkUriLeaks: string[] = [];
  for (const entry of manifest?.entries ?? []) {
    if (isNetworkUri(entry.localUri)) {
      networkUriLeaks.push(`manifest:${entry.slotId}=${entry.localUri}`);
    }
    if (entry.sanitizedSvg && /<script|javascript:|href\s*=\s*["']https?:/i.test(entry.sanitizedSvg)) {
      networkUriLeaks.push(`svg-unsafe:${entry.slotId}`);
    }
  }
  for (const slot of plan.assets) {
    if (isNetworkUri(slot.resolvedRef)) {
      const pinned = manifestBySlot.get(slot.id);
      if (!pinned || isNetworkUri(pinned.localUri)) {
        networkUriLeaks.push(`slot:${slot.id}=${slot.resolvedRef}`);
      }
    }
  }
  checks.push({
    id: 'zero-network-at-render',
    label: '16. Zero Network at Render Time',
    status: networkUriLeaks.length === 0 ? 'pass' : 'fail',
    detail:
      networkUriLeaks.length === 0
        ? 'All render references resolve locally (offline-safe export verified).'
        : `External URI leak(s) detected: ${networkUriLeaks.join(', ')}.`,
  });

  const weights: Record<AuditStatus, number> = { pass: 1, warn: 0.65, fail: 0 };
  const totalScore = Math.round(
    (checks.reduce((sum, c) => sum + weights[c.status], 0) / Math.max(1, checks.length)) * 100
  );

  return {
    report: {
      score: totalScore,
      passed: !checks.some((c) => c.status === 'fail'),
      checks,
    },
    metrics: {
      persistentActorRatio,
      avgCameraSpeed,
      depthPlaneCount,
      matchLinkCount,
      kineticTextRatio,
      deadHoldSec,
      uniqueActorKinds,
      hasAudioStem,
    },
    mediaMetrics: {
      totalSlots: plan.assets.length,
      requiredSlots: plan.assets.filter((s) => s.required).length,
      pinnedCount,
      proceduralCount,
      fallbackCount,
      unresolvedRequired,
      externalAssetCount,
      missingAttributionSlots,
      lowResSlots,
      durationShortSlots,
      networkUriLeaks,
      audioLufs: opts?.measuredLufs,
      audioTruePeakDbTp: opts?.truePeakDbTp,
      audioTargetLufs: targetLufs,
    },
  };
}

