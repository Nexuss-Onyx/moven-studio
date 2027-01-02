import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Clock,
  FolderOpen,
  Layers,
  Loader2,
  Menu,
  Moon,
  Paperclip,
  Plus,
  RefreshCw,
  Sparkles,
  Sun,
  Wrench,
  X,
} from 'lucide-react';
import { BrandMark } from '../landing/BrandMark';
import { Stage1Workbench } from './Stage1Workbench';
import { AssetLibraryPanel } from './AssetLibraryPanel';
import { RunProgressPanel } from './RunProgressPanel';
import { RunVariantsView } from './RunVariantsView';
import {
  createRunApi,
  getRunApi,
  listRunsApi,
  type AttachmentUploadPayload,
  type ClientPipelineRun,
  type ClientRunSummary,
} from '../../services/pipelineApi';

export type WorkspaceSection = 'new' | 'runs' | 'assets' | 'workbench';

interface StudioEmptyStateProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onBackToLanding: () => void;
  onOpenUpgrade: () => void;
  initialPrompt?: string;
}

const TEXT_EXTENSIONS = /\.(txt|md|markdown|json|csv|tsv|fountain|mvs|mv2|srt|vtt|yaml|yml|xml|html)$/i;
const MAX_INLINE_TEXT_CHARS = 8000;
const MAX_INLINE_BASE64_BYTES = 1_500_000;

async function readFileAsAttachment(file: File): Promise<AttachmentUploadPayload> {
  const mimeType = file.type || 'application/octet-stream';
  const payload: AttachmentUploadPayload = {
    name: file.name,
    mimeType,
    sizeBytes: file.size,
  };

  if (file.size === 0) {
    payload.unreadableReason = 'The attached file is empty (0 bytes).';
    return payload;
  }

  const isText = mimeType.startsWith('text/') || mimeType === 'application/json' || TEXT_EXTENSIONS.test(file.name);
  if (isText) {
    try {
      const text = await file.text();
      if (!text.trim()) {
        payload.unreadableReason = 'The attached text file contains no readable content.';
      } else {
        payload.textExcerpt = text.slice(0, MAX_INLINE_TEXT_CHARS);
      }
    } catch {
      payload.unreadableReason = 'Could not read text from the attached file.';
    }
    return payload;
  }

  if (file.size <= MAX_INLINE_BASE64_BYTES) {
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = '';
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      payload.base64Content = btoa(binary);
    } catch {
      payload.unreadableReason = 'Could not read bytes from the attached file.';
    }
  }

  return payload;
}

function runStatusLabel(status: ClientRunSummary['status'] | ClientPipelineRun['status']): string {
  switch (status) {
    case 'done':
      return 'Ready';
    case 'running':
      return 'Working';
    case 'waiting_approval':
      return 'Needs approval';
    case 'blocked':
      return 'Blocked';
    case 'failed':
      return 'Failed';
    default:
      return 'Draft';
  }
}

function RunStatusBadge({ status }: { status: ClientRunSummary['status'] | ClientPipelineRun['status'] }) {
  if (status === 'done') {
    return (
      <span className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">
        <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
        Ready
      </span>
    );
  }
  if (status === 'running') {
    return (
      <span className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
        <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2} />
        Working
      </span>
    );
  }
  if (status === 'blocked' || status === 'failed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-[6px] border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700">
        <AlertTriangle className="h-3 w-3" strokeWidth={2} />
        {runStatusLabel(status)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-subtle)]">
      <Clock className="h-3 w-3" strokeWidth={1.8} />
      {runStatusLabel(status)}
    </span>
  );
}

export function StudioEmptyState({
  theme,
  onToggleTheme,
  onBackToLanding,
  onOpenUpgrade,
  initialPrompt = '',
}: StudioEmptyStateProps) {
  const [section, setSection] = useState<WorkspaceSection>('new');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Composer state — freeform brief + optional attachments only
  const [brief, setBrief] = useState(initialPrompt);
  const [attachments, setAttachments] = useState<AttachmentUploadPayload[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Server-backed runs state
  const [runs, setRuns] = useState<ClientRunSummary[]>([]);
  const [runsLoading, setRunsLoading] = useState(false);
  const [runsError, setRunsError] = useState<string | null>(null);
  const [activeRun, setActiveRun] = useState<ClientPipelineRun | null>(null);
  const [openingRunId, setOpeningRunId] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const refreshRuns = useCallback(async () => {
    setRunsLoading(true);
    setRunsError(null);
    try {
      const res = await listRunsApi();
      setRuns(res.runs ?? []);
    } catch (err) {
      setRunsError(err instanceof Error ? err.message : 'Could not load runs.');
    } finally {
      setRunsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshRuns();
  }, [refreshRuns]);

  useEffect(() => {
    if (!activeRun) return;
    if (activeRun.status !== 'idle' && activeRun.status !== 'running') return;
    let cancelled = false;
    const timer = window.setInterval(() => {
      void getRunApi(activeRun.runId)
        .then((res) => {
          if (!cancelled) handleRunUpdated(res.run);
        })
        .catch(() => {
          // Keep polling quietly on transient network hiccups
        });
    }, 1000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeRun?.runId, activeRun?.status]);

  const handleRunUpdated = useCallback((updated: ClientPipelineRun) => {
    setActiveRun(updated);
    setRuns((prev) => {
      const summary: ClientRunSummary = {
        runId: updated.runId,
        title: updated.title,
        brief: updated.brief,
        status: updated.status,
        currentStage: updated.currentStage,
        completedStages: updated.stages.filter((s) => s.status === 'done' || s.status === 'approved').length,
        requestedVariantCount: updated.requestedVariantCount,
        variantCount: updated.variants.length,
        activeRevision: updated.activeRevision,
        hasBlocker: Boolean(updated.blocker && !updated.blocker.resolvedAt),
        blockerReason: updated.blocker && !updated.blocker.resolvedAt ? updated.blocker.reason : undefined,
        executionMode: updated.executionMode,
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
      };
      const idx = prev.findIndex((r) => r.runId === updated.runId);
      if (idx === -1) return [summary, ...prev];
      const next = [...prev];
      next[idx] = summary;
      return next;
    });
  }, []);

  const handleAttachFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!files.length) return;
    const processed = await Promise.all(files.map(readFileAsAttachment));
    setAttachments((prev) => {
      const existing = new Set(prev.map((a) => `${a.name}:${a.sizeBytes}`));
      const additions = processed.filter((a) => !existing.has(`${a.name}:${a.sizeBytes}`));
      return [...prev, ...additions];
    });
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = brief.trim();
    if (!trimmed) {
      setSubmitError('Write a brief describing the film you want to make.');
      textareaRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await createRunApi({
        brief: trimmed,
        attachments: attachments.length > 0 ? attachments : undefined,
        autoRun: true,
        asyncRun: true,
        autoApproveGates: true,
      });
      handleRunUpdated(res.run);
      setBrief('');
      setAttachments([]);
      setSection('new');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not start production run.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenRun = async (runId: string) => {
    setOpeningRunId(runId);
    setRunsError(null);
    try {
      const res = await getRunApi(runId);
      setActiveRun(res.run);
      setSection('new');
      setSidebarOpen(false);
    } catch (err) {
      setRunsError(err instanceof Error ? err.message : 'Could not open run.');
    } finally {
      setOpeningRunId(null);
    }
  };

  const handleStartNew = () => {
    setActiveRun(null);
    setSubmitError(null);
    setSection('new');
    setSidebarOpen(false);
    window.setTimeout(() => textareaRef.current?.focus(), 40);
  };

  const navItems: Array<{ id: WorkspaceSection; label: string; icon: typeof Plus }> = [
    { id: 'new', label: 'New', icon: Plus },
    { id: 'runs', label: 'Runs', icon: FolderOpen },
    { id: 'assets', label: 'Assets', icon: Layers },
  ];

  const atmosphereStyle =
    theme === 'light'
      ? {
          background:
            'radial-gradient(ellipse 75% 58% at 18% 12%, rgba(26, 92, 69, 0.14) 0%, rgba(26, 92, 69, 0) 62%), radial-gradient(ellipse 68% 54% at 86% 18%, rgba(154, 198, 174, 0.28) 0%, rgba(154, 198, 174, 0) 60%), radial-gradient(ellipse 80% 62% at 52% 68%, rgba(226, 214, 191, 0.56) 0%, rgba(247, 245, 240, 0) 70%), linear-gradient(180deg, #f3f0e8 0%, #eef2ee 48%, #e8ece7 100%)',
        }
      : {
          background:
            'radial-gradient(ellipse 75% 58% at 18% 12%, rgba(94, 201, 154, 0.18) 0%, rgba(94, 201, 154, 0) 62%), radial-gradient(ellipse 68% 54% at 84% 18%, rgba(26, 92, 69, 0.32) 0%, rgba(26, 92, 69, 0) 62%), radial-gradient(ellipse 82% 58% at 52% 76%, rgba(19, 38, 31, 0.65) 0%, rgba(11, 14, 13, 0) 72%), linear-gradient(180deg, #0b0e0d 0%, #0e1512 52%, #0b0e0d 100%)',
        };

  return (
    <div className="flex min-h-screen w-full bg-[var(--surface)] text-[var(--ink)]">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Left Sidebar Rail */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[252px] shrink-0 flex-col justify-between border-r border-[var(--border)] bg-[var(--bg)] p-3.5 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0 shadow-stage' : '-translate-x-full'
        }`}
        style={{ transitionTimingFunction: 'var(--ease-ui)' }}
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1.5 pt-0.5">
            <button
              type="button"
              onClick={onBackToLanding}
              title="Back to landing page"
              className="inline-flex cursor-pointer items-center gap-2 text-[var(--ink)] transition-colors duration-200 hover:text-[var(--accent)]"
            >
              <BrandMark className="h-6 w-6" />
              <span className="font-mono-code text-[12px] font-bold uppercase tracking-[0.06em]">
                Moven
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface)] lg:hidden"
            >
              <X className="h-4 w-4" strokeWidth={1.7} />
            </button>
          </div>

          <div className="flex items-center gap-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-2 shadow-xs">
            <span
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] text-[11px] font-bold text-[var(--on-accent)]"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              M
            </span>
            <span className="truncate text-[13px] font-semibold text-[var(--ink)]">
              Moven Studio
            </span>
          </div>

          <nav aria-label="Workspace navigation" className="mt-1 flex flex-col gap-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'new') {
                      handleStartNew();
                      return;
                    }
                    setSection(item.id);
                    if (item.id === 'runs') {
                      void refreshRuns();
                    }
                    setSidebarOpen(false);
                  }}
                  className={`flex h-9 w-full cursor-pointer items-center justify-between rounded-[10px] px-3 text-[13.5px] font-medium transition-colors duration-200 ${
                    isActive
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold'
                      : 'text-[var(--ink-muted)] hover:bg-[var(--surface)]/70 hover:text-[var(--ink)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={isActive ? 2 : 1.6} />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'runs' && runs.length > 0 && (
                    <span className="font-mono-code text-[11px] text-[var(--accent)]">
                      {runs.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar Controls */}
        <div className="space-y-2.5">
          {typeof window !== 'undefined' &&
            new URLSearchParams(window.location.search).get('dev') === '1' && (
              <button
                type="button"
                onClick={() => {
                  setSection('workbench');
                  setSidebarOpen(false);
                }}
                className={`flex h-8 w-full cursor-pointer items-center gap-2 rounded-[9px] px-2.5 text-[12px] font-medium transition-colors ${
                  section === 'workbench'
                    ? 'bg-[var(--surface)] text-[var(--ink)]'
                    : 'text-[var(--ink-subtle)] hover:bg-[var(--surface)]/60 hover:text-[var(--ink)]'
                }`}
              >
                <Wrench className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
                <span>Workbench (dev)</span>
              </button>
            )}

          <button
            type="button"
            onClick={onOpenUpgrade}
            className="group flex w-full cursor-pointer items-center justify-between rounded-[14px] border border-[var(--border)] bg-[var(--surface-elevated)] p-3 text-left transition-colors duration-200 hover:border-[var(--accent)]"
          >
            <div>
              <p className="text-[13px] font-semibold text-[var(--ink)]">Director Plan</p>
              <p className="mt-0.5 text-[11.5px] text-[var(--ink-subtle)]">
                Higher-quality renders &amp; cloud ledger
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)] transition-colors duration-200 group-hover:bg-[var(--accent)] group-hover:text-[var(--on-accent)]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
            </span>
          </button>

          <div className="flex items-center justify-between px-1 pt-1">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12px] font-medium text-[var(--ink-muted)] transition-colors duration-200 hover:bg-[var(--surface)] hover:text-[var(--ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>Site</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'Switch to night mode' : 'Switch to day mode'}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] text-[var(--ink-muted)] transition-colors duration-200 hover:border-[var(--border-strong)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
            >
              {theme === 'light' ? (
                <Moon className="h-3.5 w-3.5" strokeWidth={1.7} />
              ) : (
                <Sun className="h-3.5 w-3.5" strokeWidth={1.7} />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Inset Atmospheric Workspace Panel */}
      <main className="flex min-w-0 flex-1 flex-col p-2 sm:p-3">
        <div
          className="relative flex flex-1 flex-col overflow-hidden rounded-[20px] border border-[var(--border)] shadow-card"
          style={atmosphereStyle}
        >
          {/* Mobile top bar */}
          <div className="flex items-center justify-between px-4 pt-3.5 lg:hidden">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--bg-glass)] text-[var(--ink)] backdrop-blur-md"
            >
              <Menu className="h-4 w-4" strokeWidth={1.7} />
            </button>
            <span className="font-mono-code text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
              Moven Studio
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'Switch to night mode' : 'Switch to day mode'}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-glass)] text-[var(--ink)] backdrop-blur-md"
            >
              {theme === 'light' ? (
                <Moon className="h-3.5 w-3.5" strokeWidth={1.7} />
              ) : (
                <Sun className="h-3.5 w-3.5" strokeWidth={1.7} />
              )}
            </button>
          </div>

          {section === 'workbench' ? (
            <Stage1Workbench initialMvs={null} initialAspect="16:9" />
          ) : section === 'assets' ? (
            <div className="flex-1 overflow-y-auto p-5 sm:p-7">
              <AssetLibraryPanel />
            </div>
          ) : section === 'runs' ? (
            <div className="mx-auto flex w-full max-w-[920px] flex-1 flex-col p-5 sm:p-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-[28px] font-normal tracking-[-0.025em] text-[var(--ink)]">
                    Runs
                  </h1>
                  <p className="mt-0.5 text-[13px] text-[var(--ink-muted)]">
                    Previous films and stage ledgers saved on this server.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void refreshRuns()}
                    disabled={runsLoading}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-[12.5px] font-medium text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)] disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${runsLoading ? 'animate-spin' : ''}`} strokeWidth={1.8} />
                    <span>Refresh</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleStartNew}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] bg-[var(--accent)] px-3.5 text-[12.5px] font-semibold text-[var(--on-accent)] hover:opacity-90"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                    <span>New film</span>
                  </button>
                </div>
              </div>

              {runsError && (
                <p role="alert" className="mb-4 rounded-[12px] border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-[13px] text-red-600">
                  {runsError}
                </p>
              )}

              {runsLoading && runs.length === 0 ? (
                <div className="flex flex-1 items-center justify-center gap-2 py-16 text-[13.5px] text-[var(--ink-muted)]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Loading runs…</span>
                </div>
              ) : runs.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-[18px] border border-[var(--border)] bg-[var(--surface-elevated)]/80 px-6 py-16 text-center">
                  <FolderOpen className="h-8 w-8 text-[var(--ink-subtle)]" strokeWidth={1.4} />
                  <p className="mt-3 text-[15px] font-medium text-[var(--ink)]">No runs yet</p>
                  <p className="mt-1 text-[13px] text-[var(--ink-muted)]">
                    Describe a film in the composer to start your first production.
                  </p>
                  <button
                    type="button"
                    onClick={handleStartNew}
                    className="mt-5 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] bg-[var(--accent)] px-4 text-[13px] font-semibold text-[var(--on-accent)] hover:opacity-90"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                    <span>Open composer</span>
                  </button>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {runs.map((item) => (
                    <li key={item.runId}>
                      <button
                        type="button"
                        disabled={openingRunId === item.runId}
                        onClick={() => void handleOpenRun(item.runId)}
                        className="flex w-full cursor-pointer flex-col gap-2 rounded-[16px] border border-[var(--border)] bg-[var(--surface-elevated)] p-4 text-left transition-colors hover:border-[var(--accent)] disabled:opacity-60 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-[14.5px] font-semibold text-[var(--ink)]">
                              {item.title}
                            </span>
                            <RunStatusBadge status={item.status} />
                          </div>
                          <p className="mt-1 line-clamp-2 text-[12.5px] leading-[1.45] text-[var(--ink-muted)]">
                            {item.brief}
                          </p>
                          <p className="mt-1.5 font-mono-code text-[11px] text-[var(--ink-subtle)]">
                            {item.completedStages}/11 stages · {item.variantCount} {item.variantCount === 1 ? 'version' : 'versions'} · Rev {item.activeRevision}
                          </p>
                        </div>
                        <span className="shrink-0 text-[12px] font-medium text-[var(--accent)]">
                          {openingRunId === item.runId ? 'Opening…' : 'Open'}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : activeRun ? (
            /* Active Run View: Ready -> Variants + Preview + Feedback; Running/Blocked -> Stage Ledger */
            <div className="mx-auto flex w-full max-w-[980px] flex-1 flex-col gap-5 p-5 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-3 rounded-[18px] border border-[var(--border)] bg-[var(--surface-elevated)]/90 p-4 shadow-xs">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="truncate font-display text-[24px] font-normal tracking-[-0.02em] text-[var(--ink)] sm:text-[28px]">
                      {activeRun.title}
                    </h1>
                    <RunStatusBadge status={activeRun.status} />
                  </div>
                  <p className="mt-1 text-[13px] leading-[1.5] text-[var(--ink-muted)]">
                    {activeRun.brief}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleStartNew}
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[12.5px] font-medium text-[var(--ink)] hover:border-[var(--accent)]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>New film</span>
                </button>
              </div>

              {activeRun.status === 'done' ? (
                <>
                  <RunVariantsView run={activeRun} onRunUpdated={handleRunUpdated} />
                  <RunProgressPanel run={activeRun} onRunUpdated={handleRunUpdated} compact />
                </>
              ) : (
                <>
                  <RunProgressPanel run={activeRun} onRunUpdated={handleRunUpdated} />
                  {activeRun.variants.length > 0 && (
                    <RunVariantsView run={activeRun} onRunUpdated={handleRunUpdated} />
                  )}
                </>
              )}
            </div>
          ) : (
            /* Idle State — Pure Composer Only (optional attach + textarea + send) */
            <div className="relative z-20 flex flex-1 flex-col items-center justify-center px-5 pt-14 pb-16 sm:px-8">
              <div className="w-full max-w-[720px] text-center">
                <h1
                  className="font-display text-balance text-[36px] font-normal leading-[1.08] text-[var(--ink)] sm:text-[48px]"
                  style={{ letterSpacing: '-0.032em' }}
                >
                  What should we direct today?
                </h1>

                <form
                  onSubmit={(e) => void handleSubmit(e)}
                  className="mt-8 rounded-[20px] border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 text-left shadow-float transition-shadow duration-200 focus-within:border-[var(--accent)] sm:p-4"
                >
                  <textarea
                    ref={textareaRef}
                    rows={3}
                    value={brief}
                    disabled={submitting}
                    onChange={(e) => {
                      setBrief(e.target.value);
                      if (submitError) setSubmitError(null);
                    }}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                        e.preventDefault();
                        void handleSubmit();
                      }
                    }}
                    placeholder="Describe the film you want to make..."
                    aria-label="Describe the film you want to make"
                    className="w-full resize-none bg-transparent px-1.5 py-1 text-[16px] leading-[1.55] text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:outline-none disabled:opacity-60 sm:text-[17px]"
                  />

                  {attachments.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5 px-1">
                      {attachments.map((file, idx) => (
                        <span
                          key={`${file.name}-${file.sizeBytes}-${idx}`}
                          className={`inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-[12px] ${
                            file.unreadableReason
                              ? 'border-amber-500/40 bg-amber-500/10 text-amber-700'
                              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)]'
                          }`}
                          title={file.unreadableReason ?? file.mimeType}
                        >
                          <Paperclip className="h-3 w-3 shrink-0" strokeWidth={1.7} />
                          <span className="max-w-[180px] truncate">{file.name}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${file.name}`}
                            onClick={() =>
                              setAttachments((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="cursor-pointer opacity-75 hover:opacity-100"
                          >
                            <X className="h-3 w-3" strokeWidth={1.9} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {submitError && (
                    <p role="alert" className="mt-2 px-1 text-[12.5px] text-red-600">
                      {submitError}
                    </p>
                  )}

                  <div className="mt-3 flex items-center justify-between gap-2 pt-1">
                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        className="hidden"
                        onChange={(e) => void handleAttachFiles(e)}
                      />
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => fileInputRef.current?.click()}
                        aria-label="Attach files"
                        title="Attach reference files"
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] disabled:opacity-50"
                      >
                        <Paperclip className="h-4 w-4" strokeWidth={1.8} />
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || !brief.trim()}
                      aria-label="Send brief"
                      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] shadow-xs transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.1} />
                      ) : (
                        <ArrowUp className="h-4 w-4" strokeWidth={2.2} />
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
