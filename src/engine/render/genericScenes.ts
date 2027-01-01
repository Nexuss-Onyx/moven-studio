/**
 * Legacy compatibility shim delegating directly to the Stage 1 data-driven
 * `MotionRenderPlan` renderer so no duplicate rendering truth exists.
 */

import { evaluateRenderPlanFrame } from '../mv';
import { synthesizeRenderPlanFromLegacy } from '../mvn/compiler';
import type { CompiledMvnFile } from '../mvn/schema';
import { renderEvaluatedPlanFrame } from './renderPlan';
import type { ActiveActInfo } from './renderer';

export function renderGenericSceneFrame(
  ctx: CanvasRenderingContext2D,
  bundle: CompiledMvnFile,
  t: number,
  _activeInfo?: ActiveActInfo
): void {
  const plan = bundle.renderPlan ?? synthesizeRenderPlanFromLegacy(bundle.program);
  const state = evaluateRenderPlanFrame(plan, t);
  renderEvaluatedPlanFrame(ctx, plan, state);
}
