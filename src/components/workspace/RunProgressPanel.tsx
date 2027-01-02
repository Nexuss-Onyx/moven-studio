import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Loader2,
  X,
  XCircle,
} from 'lucide-react';
import {
  approveStageApi,
  fetchRunReportApi,
  resolveBlockerApi,
  type ClientPipelineRun,
  type ClientStageState,
} from '../../services/pipelineApi';

interface RunProgressPanelProps {
  run: ClientPipelineRun;
  onRunUpdated: (run: ClientPipelineRun) => void;
  compact?: boolean;
}

function StageStatusIcon({ status }: { status: ClientStageState['status'] }) {
  switch (status) {
    case 'approved':
    case 'done':
      return <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={2} />;
    case 'running':
      return <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]" strokeWidth={2} />;
    case 'waiting_approval':
      return <Clock className="h-4 w-4 shrink-0 text-amber-500" strokeWidth={2} />;
    case 'blocked':
      return <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" strokeWidth={2} />;
    case 'failed':
      return <XCircle className="h-4 w-4 shrink-0 text-red-500" strokeWidth={2} />;
    default:
      return <Circle className="h-3.5 w-3.5 shrink-0 text-[var(--ink-subtle)]" strokeWidth={1.6} />;
  }
}

function stageStatusLabel(status: ClientStageState['status']): string {
  switch (status) {
    case 'approved':
      return 'Approved';
    case 'done':
      return 'Done';
    case 'running':
      return 'Working';
    case 'waiting_approval':
      return 'Needs approval';
    case 'blocked':
      return 'Blocked';
    case 'failed':
      return 'Failed';
    default:
      return 'Waiting';
  }
}

export function RunProgressPanel({ run, onRunUpdated, compact = false }: RunProgressPanelProps) {
  const [selectedReport, setSelectedReport] = useState<{
    name: string;
    markdown: string;
    status: string;
  } | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleOpenReport = async (stage: ClientStageState) => {
    if (!stage.reportPath) return;
    setReportLoading(true);
    setActionError(null);
    try {
      const res = await fetchRunReportApi(run.runId, stage.reportName);
      setSelectedReport({
        name: res.report.name,
        markdown: res.report.markdown,
        status: res.report.status,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not load report.');
    } finally {
      setReportLoading(false);
    }
  };

  const handleApprove = async (stageN: number) => {
    setActionBusy(`approve-${stageN}`);
    setActionError(null);
    try {
      const res = await approveStageApi(run.runId, stageN, true);
      onRunUpdated(res.run);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setActionBusy(null);
    }
  };

  const handleBlockerAction = async (action: 'confirm' | 'cancel' | 'resume') => {
    setActionBusy(`blocker-${action}`);
    setActionError(null);
    try {
      const res = await resolveBlockerApi(run.runId, action);
      onRunUpdated(res.run);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not resolve blocker.');
    } finally {
      setActionBusy(null);
    }
  };

  const completedCount = run.stages.filter((s) => s.status === 'done' || s.status === 'approved').length;

  return (
    <section
      aria-label="Production stage progress"
      className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-elevated)] p-4 shadow-card sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[14px] font-semibold text-[var(--ink)]">
            Stage ledger
          </h2>
          <p className="mt-0.5 text-[12px] text-[var(--ink-subtle)]">
            {completedCount} of {run.stages.length} stages complete · Revision {run.activeRevision}
          </p>
        </div>
        <span className="font-mono-code rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] text-[var(--ink-muted)]">
          {run.runId}
        </span>
      </div>

      {/* Real Blocker Card (only shown when a genuine blocker exists) */}
      {run.blocker && !run.blocker.resolvedAt && (
        <div
          role="alert"
          className="mb-4 rounded-[14px] border border-amber-500/40 bg-amber-500/10 p-3.5 text-left"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" strokeWidth={2} />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[var(--ink)]">
                Stopped at Stage {run.blocker.stage}: {run.blocker.reason}
              </p>
              <p className="mt-1 text-[12.5px] leading-[1.5] text-[var(--ink-muted)]">
                {run.blocker.needed}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {run.blocker.code === 'rewrite_confirmation' ? (
                  <>
                    <button
                      type="button"
                      disabled={actionBusy !== null}
                      onClick={() => handleBlockerAction('confirm')}
                      className="inline-flex h-8 cursor-pointer items-center rounded-[8px] bg-[var(--accent)] px-3 text-[12px] font-semibold text-[var(--on-accent)] transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      {actionBusy === 'blocker-confirm' ? 'Applying…' : 'Confirm rewrite'}
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy !== null}
                      onClick={() => handleBlockerAction('cancel')}
                      className="inline-flex h-8 cursor-pointer items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-[12px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] disabled:opacity-50"
                    >
                      Keep current version
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={actionBusy !== null}
                    onClick={() => handleBlockerAction('resume')}
                    className="inline-flex h-8 cursor-pointer items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-[12px] font-medium text-[var(--ink)] hover:border-[var(--accent)] disabled:opacity-50"
                  >
                    Mark resolved
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {actionError && (
        <p role="alert" className="mb-3 rounded-[10px] border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-600">
          {actionError}
        </p>
      )}

      <ol className={`divide-y divide-[var(--border)]/70 ${compact ? 'text-[12.5px]' : ''}`}>
        {run.stages.map((stage) => (
          <li key={stage.n} className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-2.5">
              <div className="mt-0.5">
                <StageStatusIcon status={stage.status} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-code text-[11px] font-semibold text-[var(--ink-subtle)]">
                    {String(stage.n).padStart(2, '0')}
                  </span>
                  <span className="text-[13px] font-medium text-[var(--ink)]">
                    {stage.label}
                  </span>
                  <span className="text-[11px] text-[var(--ink-subtle)]">
                    {stageStatusLabel(stage.status)}
                  </span>
                </div>
                {stage.summary && (
                  <p className="mt-0.5 text-[12px] leading-[1.45] text-[var(--ink-muted)]">
                    {stage.summary}
                  </p>
                )}
                {stage.error && (
                  <p className="mt-0.5 text-[12px] text-red-600">
                    {stage.error}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 pl-6 sm:pl-0">
              {stage.status === 'waiting_approval' && (
                <button
                  type="button"
                  disabled={actionBusy !== null}
                  onClick={() => handleApprove(stage.n)}
                  className="inline-flex h-7 cursor-pointer items-center rounded-[7px] bg-[var(--accent)] px-2.5 text-[11.5px] font-semibold text-[var(--on-accent)] hover:opacity-90 disabled:opacity-50"
                >
                  {actionBusy === `approve-${stage.n}` ? 'Approving…' : 'Approve'}
                </button>
              )}
              {stage.reportPath && (
                <button
                  type="button"
                  onClick={() => handleOpenReport(stage)}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[7px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11.5px] font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
                >
                  <FileText className="h-3 w-3" strokeWidth={1.8} />
                  <span>Report</span>
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>

      {/* Report Drawer Modal */}
      {(selectedReport || reportLoading) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedReport ? selectedReport.name : 'Loading report'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setSelectedReport(null)}
        >
          <div
            className="flex max-h-[82vh] w-full max-w-[700px] flex-col overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface-elevated)] shadow-stage"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
              <div>
                <p className="font-mono-code text-[12px] font-semibold text-[var(--ink)]">
                  {selectedReport?.name ?? 'Loading…'}
                </p>
                {selectedReport && (
                  <p className="text-[11px] text-[var(--ink-subtle)]">
                    Status: {selectedReport.status}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close report"
                onClick={() => setSelectedReport(null)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </div>
            <div className="overflow-y-auto p-4">
              {reportLoading ? (
                <div className="flex items-center gap-2 py-8 text-[13px] text-[var(--ink-muted)]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Loading stage report…</span>
                </div>
              ) : (
                <pre className="whitespace-pre-wrap font-mono-code text-[12px] leading-[1.6] text-[var(--ink)]">
                  {selectedReport?.markdown}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
