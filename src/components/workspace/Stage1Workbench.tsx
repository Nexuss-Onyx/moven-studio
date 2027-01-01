import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode2,
  Film,
  Loader2,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { GoldenMvsFixtureKey, MvsDocument } from '../../engine/mvs';
import type { MvAspectRatio } from '../../engine/mv';
import type { QualityTier, ResolutionId } from '../../engine/mvn';
import { MvnPlayer } from '../../remotion';
import {
  compileStage1Local,
  getGoldenMvsFixture,
  pollServerExportJob,
  saveCompiledMvnToStorage,
  startServerExportJob,
  type ExportJobState,
  type Stage1ArtifactBundle,
} from '../../services/stage1Api';

export interface Stage1WorkbenchProps {
  initialMvs?: MvsDocument | null;
  initialAspect?: MvAspectRatio;
  onArtifactCompiled?: (artifacts: Stage1ArtifactBundle) => void;
}

type InspectorTab = 'audit' | 'mvs' | 'mv' | 'mvn';

const FIXTURE_LIST: Array<{ key: GoldenMvsFixtureKey; label: string }> = [
  { key: 'documentary', label: 'Documentary' },
  { key: 'product', label: 'Product' },
  { key: 'lesson', label: 'Lesson' },
  { key: 'informative', label: 'Informative' },
];

function triggerDownload(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Stage 1 Film Engine Workbench.
 * Note: `motion/react` is used strictly for studio UI shell transitions,
 * NEVER for film-frame truth (film frames come solely from MvnComposition -> MovenRenderer).
 */
export function Stage1Workbench({
  initialMvs,
  initialAspect = '16:9',
  onArtifactCompiled,
}: Stage1WorkbenchProps) {
  const [mvsSource, setMvsSource] = useState<MvsDocument>(() => initialMvs ?? getGoldenMvsFixture('documentary'));
  const [aspect, setAspect] = useState<MvAspectRatio>(initialAspect);
  const [fps, setFps] = useState<number>(30);
  const [resolution, setResolution] = useState<ResolutionId>('480p');
  const [exportFormat, setExportFormat] = useState<'mp4' | 'webm'>('mp4');
  const [exportQuality, setExportQuality] = useState<QualityTier>('normal');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('audit');
  const [editorText, setEditorText] = useState('');
  const [compileError, setCompileError] = useState<string | null>(null);
  const [artifacts, setArtifacts] = useState<Stage1ArtifactBundle | null>(null);
  const [exportJob, setExportJob] = useState<ExportJobState | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Sync external brief/document updates cleanly
  useEffect(() => {
    if (initialMvs) {
      setMvsSource(initialMvs);
    }
  }, [initialMvs]);

  // Deterministically compile `.mvs -> .mv -> .mvn` whenever source or settings change
  useEffect(() => {
    const res = compileStage1Local(mvsSource, {
      aspect,
      fps,
      resolution,
      exportFormat,
      exportQuality,
    });
    if (res.ok) {
      setArtifacts(res.artifacts);
      setEditorText(res.artifacts.serializedMvs);
      setCompileError(null);
      saveCompiledMvnToStorage(res.artifacts.mvn);
      onArtifactCompiled?.(res.artifacts);
    } else {
      setCompileError(
        `[${res.stage.toUpperCase()}] ${res.diagnostics.map((d) => `${d.code}: ${d.message}`).join(' · ')}`
      );
    }
  }, [mvsSource, aspect, fps, resolution, exportFormat, exportQuality, onArtifactCompiled]);

  // Poll active export job until terminal status
  useEffect(() => {
    if (!exportJob || exportJob.status === 'completed' || exportJob.status === 'failed') return;
    const timer = window.setInterval(async () => {
      const res = await pollServerExportJob(exportJob.id);
      if (res.ok) {
        setExportJob(res.job);
        if (res.job.status === 'completed' || res.job.status === 'failed') {
          setExporting(false);
        }
      }
    }, 1200);
    return () => window.clearInterval(timer);
  }, [exportJob]);

  const handleLoadFixture = (key: GoldenMvsFixtureKey) => {
    setExportError(null);
    setExportJob(null);
    setMvsSource(getGoldenMvsFixture(key));
  };

  const handleRecompileEditor = () => {
    const res = compileStage1Local(editorText, {
      aspect,
      fps,
      resolution,
      exportFormat,
      exportQuality,
    });
    if (res.ok) {
      setMvsSource(res.artifacts.mvs);
      setArtifacts(res.artifacts);
      setCompileError(null);
      saveCompiledMvnToStorage(res.artifacts.mvn);
    } else {
      setCompileError(
        `[${res.stage.toUpperCase()}] ${res.diagnostics.map((d) => `${d.code}: ${d.message}`).join(' · ')}`
      );
    }
  };

  const handleStartExport = async () => {
    if (!artifacts) return;
    setExportError(null);
    setExporting(true);
    const res = await startServerExportJob({
      bundle: artifacts.mvn,
      format: exportFormat,
      quality: exportQuality,
      resolution,
      fps,
    });
    if (res.ok) {
      setExportJob(res.job);
    } else {
      setExportError(res.error);
      setExporting(false);
    }
  };

  const audit = artifacts?.mvn.audit ?? null;
  const inspectorContent = useMemo(() => {
    if (!artifacts) return '';
    if (inspectorTab === 'mvs') return artifacts.serializedMvs;
    if (inspectorTab === 'mv') return artifacts.serializedMv2 || artifacts.serializedMv;
    if (inspectorTab === 'mvn') return artifacts.serializedMvn;
    return '';
  }, [artifacts, inspectorTab]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-1 flex-col gap-5 p-5 sm:p-8"
      data-testid="stage1-workbench"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono-code text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--accent)]">
            Stage 1 · Deterministic Film Pipeline
          </p>
          <h2
            className="font-display mt-1 text-[28px] font-normal leading-[1.1] text-[var(--ink)] sm:text-[34px]"
            style={{ letterSpacing: '-0.025em' }}
          >
            {artifacts?.mvn.program.title ?? mvsSource.title}
          </h2>
          <p className="mt-1 text-[13.5px] text-[var(--ink-muted)]">
            .mvs (meaning) → .mv (motion) → .mvn (package) · Same evaluator for preview and export.
          </p>
        </div>

        {/* Golden Fixture Switcher */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Load reference script fixture">
          {FIXTURE_LIST.map((fx) => {
            const active = mvsSource.id === getGoldenMvsFixture(fx.key).id;
            return (
              <button
                key={fx.key}
                type="button"
                onClick={() => handleLoadFixture(fx.key)}
                className={`h-8 cursor-pointer rounded-[8px] border px-3 text-[12px] font-medium transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                    : 'border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]'
                }`}
              >
                {fx.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compile Error Banner */}
      {compileError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[12px] border border-red-500/40 bg-red-500/10 p-3.5 text-[13px] text-red-700 dark:text-red-300"
        >
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="font-mono-code text-[12px]">{compileError}</span>
        </div>
      )}

      {/* Main Split: Preview Stage + Controls / Inspector */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(340px,1fr)]">
        {/* Left: Remotion Player + Key Metrics + Export Bar */}
        <div className="flex flex-col gap-4">
          {artifacts ? (
            <MvnPlayer
              bundle={artifacts.mvn}
              resolution={resolution}
              fps={fps}
              audioWavBytes={artifacts.audioWavBytes}
            />
          ) : (
            <div className="flex aspect-video items-center justify-center rounded-[14px] border border-dashed border-[var(--border)] bg-[var(--surface-elevated)] text-[13px] text-[var(--ink-muted)]">
              Compile a valid .mvs script to preview.
            </div>
          )}

          {/* Export Controls Strip */}
          {artifacts && (
            <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-elevated)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Aspect ratio"
                    value={aspect}
                    onChange={(e) => setAspect(e.target.value as MvAspectRatio)}
                    className="h-8 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-2 font-mono-code text-[11.5px] text-[var(--ink)]"
                  >
                    <option value="16:9">16:9</option>
                    <option value="9:16">9:16</option>
                    <option value="1:1">1:1</option>
                    <option value="4:5">4:5</option>
                  </select>
                  <select
                    aria-label="Export resolution"
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value as ResolutionId)}
                    className="h-8 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-2 font-mono-code text-[11.5px] text-[var(--ink)]"
                  >
                    <option value="360p">360p</option>
                    <option value="480p">480p</option>
                    <option value="720p">720p</option>
                    <option value="1080p">1080p</option>
                  </select>
                  <select
                    aria-label="Frame rate"
                    value={fps}
                    onChange={(e) => setFps(Number(e.target.value))}
                    className="h-8 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-2 font-mono-code text-[11.5px] text-[var(--ink)]"
                  >
                    <option value={24}>24 fps</option>
                    <option value={30}>30 fps</option>
                    <option value={60}>60 fps</option>
                  </select>
                  <select
                    aria-label="Export format"
                    value={exportFormat}
                    onChange={(e) => setExportFormat(e.target.value as 'mp4' | 'webm')}
                    className="h-8 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-2 font-mono-code text-[11.5px] uppercase text-[var(--ink)]"
                  >
                    <option value="mp4">MP4</option>
                    <option value="webm">WebM</option>
                  </select>
                  <select
                    aria-label="Export quality"
                    value={exportQuality}
                    onChange={(e) => setExportQuality(e.target.value as QualityTier)}
                    className="h-8 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-2 text-[11.5px] text-[var(--ink)]"
                  >
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="ultra">Ultra</option>
                    <option value="master">Master</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleStartExport}
                  disabled={exporting}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3.5 text-[12px] font-semibold text-[var(--on-accent)] transition-opacity hover:opacity-90 disabled:opacity-55"
                >
                  {exporting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Film className="h-3.5 w-3.5" strokeWidth={1.9} />
                  )}
                  <span>{exporting ? 'Rendering…' : `Export ${exportFormat.toUpperCase()}`}</span>
                </button>
              </div>

              {/* Export Job Status */}
              {exportJob && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[12px]">
                  <span className="font-mono-code text-[11px] text-[var(--ink-muted)]">
                    {exportJob.status.toUpperCase()} · {exportJob.progress}% · {exportJob.width}×{exportJob.height} @ {exportJob.fps}fps · MVN {exportJob.mvnChecksum.slice(0, 8)}
                  </span>
                  {exportJob.status === 'completed' && (
                    <a
                      href={`/api/render/jobs/${encodeURIComponent(exportJob.id)}/file`}
                      className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download {exportJob.format.toUpperCase()}
                    </a>
                  )}
                  {exportJob.status === 'failed' && (
                    <span className="text-red-600 dark:text-red-400">{exportJob.error}</span>
                  )}
                </div>
              )}
              {exportError && (
                <p className="mt-2 text-[12px] text-red-600 dark:text-red-400">{exportError}</p>
              )}

              {/* Quick Artifact Downloads & Continuous World Telemetry */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)]/70 pt-3 text-[11.5px] text-[var(--ink-subtle)]">
                <div className="flex flex-wrap items-center gap-3 font-mono-code">
                  <span>{artifacts.mvn.metrics.actCount} beats</span>
                  <span>{artifacts.mvn.metrics.layerCount} actors</span>
                  <span>{artifacts.mvn.motionAuditMetrics?.depthPlaneCount ?? 1} depth planes</span>
                  <span>{artifacts.mvn.motionAuditMetrics?.matchLinkCount ?? 0} links</span>
                  <span>{artifacts.mvn.program.duration.toFixed(1)}s</span>
                  <span className="text-[var(--accent)]">MVN2.2 · {artifacts.mvn.checksum.slice(0, 8)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => triggerDownload(`${artifacts.mvs.id}.mvs`, artifacts.serializedMvs)}
                    className="cursor-pointer rounded-[6px] border border-[var(--border)] px-2 py-1 font-mono-code text-[10.5px] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
                  >
                    .mvs
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerDownload(`${artifacts.mv2.meta.id}.mv`, artifacts.serializedMv2)}
                    className="cursor-pointer rounded-[6px] border border-[var(--border)] px-2 py-1 font-mono-code text-[10.5px] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
                  >
                    .mv
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerDownload(`${artifacts.mvn.program.id}.mvn`, artifacts.serializedMvn)}
                    className="cursor-pointer rounded-[6px] border border-[var(--border)] px-2 py-1 font-mono-code text-[10.5px] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
                  >
                    .mvn
                  </button>
                  {artifacts.audioWavBytes && (
                    <button
                      type="button"
                      onClick={() => {
                        const copy = new Uint8Array(artifacts.audioWavBytes!.byteLength);
                        copy.set(artifacts.audioWavBytes!);
                        const blob = new Blob([copy], { type: 'audio/wav' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `${artifacts.mvn.program.id}.wav`;
                        a.click();
                        setTimeout(() => URL.revokeObjectURL(url), 1000);
                      }}
                      className="cursor-pointer rounded-[6px] border border-[var(--border)] px-2 py-1 font-mono-code text-[10.5px] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
                    >
                      .wav
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Audit Report + Source Inspectors */}
        <div className="flex min-h-[420px] flex-col overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--surface-elevated)]">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-2">
            <div className="flex items-center gap-1" role="tablist" aria-label="Pipeline inspector">
              {(
                [
                  { id: 'audit', label: 'Audit', icon: ShieldCheck },
                  { id: 'mvs', label: '.mvs', icon: FileCode2 },
                  { id: 'mv', label: '.mv', icon: PlayCircle },
                  { id: 'mvn', label: '.mvn', icon: FileCode2 },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = inspectorTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setInspectorTab(tab.id)}
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[7px] px-2.5 text-[12px] font-medium transition-colors ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {audit && (
              <span
                className="font-mono-code text-[11px] font-bold text-[var(--accent)]"
                data-testid="mvn-audit-score"
              >
                {audit.score}/100
              </span>
            )}
          </div>

          <div className="flex flex-1 flex-col overflow-y-auto p-3.5">
            {inspectorTab === 'audit' && audit ? (
              <div className="flex flex-col gap-2">
                {audit.checks.map((check) => (
                  <div
                    key={check.id}
                    className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-2.5"
                  >
                    <div className="flex items-center gap-2">
                      {check.status === 'pass' ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : check.status === 'warn' ? (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                      )}
                      <span className="text-[12.5px] font-semibold text-[var(--ink)]">
                        {check.label}
                      </span>
                    </div>
                    <p className="mt-1 pl-6 text-[11.5px] leading-[1.45] text-[var(--ink-muted)]">
                      {check.detail}
                    </p>
                  </div>
                ))}
              </div>
            ) : inspectorTab === 'mvs' ? (
              <div className="flex flex-1 flex-col gap-2">
                <textarea
                  value={editorText}
                  onChange={(e) => setEditorText(e.target.value)}
                  aria-label="Edit MVS script source"
                  spellCheck={false}
                  className="min-h-[340px] flex-1 resize-none rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3 font-mono-code text-[11px] leading-[1.5] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleRecompileEditor}
                  className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 text-[12px] font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--on-accent)]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Validate &amp; Recompile .mvs → .mvn</span>
                </button>
              </div>
            ) : (
              <pre className="max-h-[460px] flex-1 overflow-auto rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3 font-mono-code text-[11px] leading-[1.5] text-[var(--ink)]">
                {inspectorContent}
              </pre>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
