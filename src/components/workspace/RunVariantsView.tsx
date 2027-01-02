import { useEffect, useState } from 'react';
import {
  ArrowUp,
  CheckCircle2,
  Download,
  FileText,
  Film,
  History,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { deserializeMvn, type CompiledMvnFile } from '../../engine/mvn';
import { MvnPlayer } from '../../remotion/MvnPlayer';
import {
  fetchVariantAudioBytesApi,
  fetchVariantMvnTextApi,
  rerenderVariantApi,
  submitFeedbackApi,
  variantCreditsUrl,
  variantMvnDownloadUrl,
  type ClientPipelineRun,
  type ClientVariant,
} from '../../services/pipelineApi';

interface RunVariantsViewProps {
  run: ClientPipelineRun;
  onRunUpdated: (run: ClientPipelineRun) => void;
}

export function RunVariantsView({ run, onRunUpdated }: RunVariantsViewProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(run.variants[0]?.id ?? 'v1');
  const [previewBundle, setPreviewBundle] = useState<CompiledMvnFile | null>(null);
  const [previewAudio, setPreviewAudio] = useState<Uint8Array | undefined>(undefined);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [rerenderingId, setRerenderingId] = useState<string | null>(null);

  const activeVariant: ClientVariant | undefined =
    run.variants.find((v) => v.id === selectedVariantId) ?? run.variants[0];

  useEffect(() => {
    if (!activeVariant?.id || !activeVariant.mvnPath) {
      setPreviewBundle(null);
      setPreviewAudio(undefined);
      return;
    }

    let cancelled = false;
    setPreviewLoading(true);
    setPreviewError(null);

    Promise.all([
      fetchVariantMvnTextApi(run.runId, activeVariant.id),
      activeVariant.audioWavPath
        ? fetchVariantAudioBytesApi(run.runId, activeVariant.id).catch(() => undefined)
        : Promise.resolve(undefined),
    ])
      .then(([mvnText, wavBytes]) => {
        if (cancelled) return;
        const parsed = deserializeMvn(mvnText);
        if (!parsed.ok || !parsed.bundle) {
          throw new Error('Could not parse .mvn package for preview.');
        }
        setPreviewBundle(parsed.bundle);
        setPreviewAudio(wavBytes);
      })
      .catch((err) => {
        if (!cancelled) {
          setPreviewError(err instanceof Error ? err.message : 'Preview failed to load.');
          setPreviewBundle(null);
        }
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [run.runId, run.activeRevision, activeVariant?.id, activeVariant?.mvnChecksum]);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = feedback.trim();
    if (!trimmed || !activeVariant) return;

    setSubmitting(true);
    setFeedbackError(null);
    setFeedbackMessage(null);
    try {
      const res = await submitFeedbackApi(run.runId, {
        feedback: trimmed,
        variantId: activeVariant.id,
      });
      onRunUpdated(res.run);
      setFeedbackMessage(res.summary);
      setFeedback('');
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : 'Could not apply feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleHigherQuality = async (variant: ClientVariant) => {
    setRerenderingId(variant.id);
    setFeedbackError(null);
    setFeedbackMessage(null);
    try {
      const res = await rerenderVariantApi(run.runId, variant.id, {
        resolution: '1080p',
        quality: 'high',
        fps: 30,
        format: 'mp4',
      });
      onRunUpdated(res.run);
      setFeedbackMessage(
        `Prepared ${variant.label} at 1080p / high from the exact same .mvn package.`,
      );
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : 'Could not re-render.');
    } finally {
      setRerenderingId(null);
    }
  };

  if (run.variants.length === 0) return null;

  return (
    <div className="space-y-5">
      {/* Version cards (plain labels: Version 1 / Version 2 / etc.) */}
      <div className="grid gap-3 sm:grid-cols-2">
        {run.variants.map((variant) => {
          const isSelected = activeVariant?.id === variant.id;
          return (
            <div
              key={variant.id}
              className={`rounded-[16px] border p-4 transition-colors ${
                isSelected
                  ? 'border-[var(--accent)] bg-[var(--surface-elevated)] shadow-card'
                  : 'border-[var(--border)] bg-[var(--surface-elevated)]/80 hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedVariantId(variant.id)}
                  className="min-w-0 flex-1 cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2">
                    <Film className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.9} />
                    <span className="text-[14.5px] font-semibold text-[var(--ink)]">
                      {variant.label}
                    </span>
                    {variant.auditPassed && (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" strokeWidth={2} />
                    )}
                  </div>
                  <p className="mt-1 text-[12.5px] leading-[1.45] text-[var(--ink-muted)]">
                    {variant.execution.makingSummary}
                  </p>
                </button>
                <span className="shrink-0 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono-code text-[10.5px] text-[var(--ink-muted)]">
                  {variant.exportProfile.resolution} · {variant.exportProfile.quality}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[var(--ink-subtle)]">
                {typeof variant.auditScore === 'number' && (
                  <span>Audit {variant.auditScore}/100 ({variant.auditGateCount ?? 16} gates)</span>
                )}
                {typeof variant.resolvedAssetCount === 'number' && (
                  <span>{variant.resolvedAssetCount} assets bound</span>
                )}
                {variant.previousRevisions && variant.previousRevisions.length > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <History className="h-3 w-3" />
                    {variant.previousRevisions.length} prior {variant.previousRevisions.length === 1 ? 'revision' : 'revisions'} kept
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedVariantId(variant.id)}
                  className={`inline-flex h-8 cursor-pointer items-center rounded-[8px] px-3 text-[12px] font-medium transition-colors ${
                    isSelected
                      ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                      : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)]'
                  }`}
                >
                  {isSelected ? 'Previewing' : 'Preview'}
                </button>

                {variant.mvnPath && (
                  <a
                    href={variantMvnDownloadUrl(run.runId, variant.id)}
                    download
                    className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[12px] font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
                  >
                    <Download className="h-3.5 w-3.5" strokeWidth={1.8} />
                    <span>Download .mvn</span>
                  </a>
                )}

                {variant.creditsPath && (
                  <a
                    href={variantCreditsUrl(run.runId, variant.id, 'md')}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px] font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
                  >
                    <FileText className="h-3.5 w-3.5" strokeWidth={1.8} />
                    <span>Credits</span>
                  </a>
                )}

                <button
                  type="button"
                  disabled={rerenderingId !== null}
                  onClick={() => handleHigherQuality(variant)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px] font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)] disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
                  <span>{rerenderingId === variant.id ? 'Preparing…' : 'Higher quality'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Preview Player sharing exact .mvn + mastered master.wav artifact */}
      {activeVariant && (
        <div className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-elevated)] p-4 shadow-card">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[14px] font-semibold text-[var(--ink)]">
                {activeVariant.label} preview
              </h3>
              <p className="text-[12px] text-[var(--ink-subtle)]">
                Same .mvn package and mastered audio used for export
              </p>
            </div>
            {activeVariant.mvnChecksum && (
              <span className="font-mono-code text-[11px] text-[var(--ink-subtle)]">
                {activeVariant.mvnChecksum.slice(0, 12)}
              </span>
            )}
          </div>

          {previewLoading ? (
            <div className="flex h-[240px] items-center justify-center gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--bg)] text-[13px] text-[var(--ink-muted)]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading preview and mastered audio…</span>
            </div>
          ) : previewError ? (
            <div role="alert" className="rounded-[12px] border border-red-500/30 bg-red-500/10 p-4 text-[13px] text-red-600">
              {previewError}
            </div>
          ) : previewBundle ? (
            <MvnPlayer
              bundle={previewBundle}
              resolution={activeVariant.exportProfile.resolution}
              fps={activeVariant.exportProfile.fps}
              audioWavBytes={previewAudio}
            />
          ) : (
            <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-6 text-center text-[13px] text-[var(--ink-muted)]">
              Preview will appear once integration finishes.
            </div>
          )}
        </div>
      )}

      {/* Plain-language Feedback Box -> ModifyPlan / Selective revision / Re-render */}
      <form
        onSubmit={handleFeedbackSubmit}
        className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-elevated)] p-4 shadow-card"
      >
        <label
          htmlFor="run-feedback-input"
          className="block text-[13px] font-semibold text-[var(--ink)]"
        >
          Ask for a change on {activeVariant?.label ?? 'this film'}
        </label>
        <p className="mt-0.5 text-[12px] text-[var(--ink-subtle)]">
          Describe what you want adjusted in plain words. Earlier revisions are kept automatically.
        </p>

        <div className="mt-3 flex items-end gap-2">
          <textarea
            id="run-feedback-input"
            rows={2}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Describe any change you want to make..."
            className="min-w-0 flex-1 resize-none rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting || !feedback.trim()}
            aria-label="Submit feedback"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4" strokeWidth={2.2} />
            )}
          </button>
        </div>

        {feedbackMessage && (
          <p className="mt-2.5 text-[12.5px] font-medium text-[var(--accent)]">
            {feedbackMessage}
          </p>
        )}
        {feedbackError && (
          <p role="alert" className="mt-2.5 text-[12.5px] text-red-600">
            {feedbackError}
          </p>
        )}
      </form>

      {/* Revision History */}
      {run.revisions.length > 0 && (
        <section
          aria-label="Revision history"
          className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-elevated)] p-4"
        >
          <h3 className="text-[13px] font-semibold text-[var(--ink)]">
            Revisions
          </h3>
          <ol className="mt-2 space-y-2">
            {run.revisions.map((rev) => (
              <li
                key={rev.id}
                className="flex flex-wrap items-baseline justify-between gap-2 rounded-[10px] border border-[var(--border)]/70 bg-[var(--surface)] px-3 py-2 text-[12px]"
              >
                <span className="font-medium text-[var(--ink)]">
                  Rev {rev.revision} · {rev.summary}
                </span>
                <span className="font-mono-code text-[10.5px] text-[var(--ink-subtle)]">
                  stages {rev.affectedStages.join(',')}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
