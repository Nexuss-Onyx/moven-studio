import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode2,
  Film,
  Layers,
  Loader2,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import { formatCreditsMarkdown } from '../../engine/assets/credits';
import type { GoldenMvsFixtureKey, MvsDocument } from '../../engine/mvs';
import type { MvAspectRatio } from '../../engine/mv';
import { compileMv2ToMvn, serializeMvn, type QualityTier, type ResolutionId } from '../../engine/mvn';
import type { AssetCreditRecord, MvProgramV2, ResolvedAssetManifest } from '../../engine/mv/v2/schema';
import { MvnPlayer } from '../../remotion';
import { resolveSlotsApi, uploadLockerFileApi } from '../../services/assetsApi';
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

type InspectorTab = 'audit' | 'slots' | 'clip' | 'mvs' | 'mv' | 'mvn';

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
  const [resolvedManifest, setResolvedManifest] = useState<ResolvedAssetManifest | null>(null);
  const [credits, setCredits] = useState<AssetCreditRecord[]>([]);
  const [resolvingSlots, setResolvingSlots] = useState(false);
  const [slotStatusMsg, setSlotStatusMsg] = useState<string | null>(null);
  const [selectedActorId, setSelectedActorId] = useState<string | null>(null);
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

  const recompileMv2WithManifest = (
    nextMv2: MvProgramV2,
    manifest: ResolvedAssetManifest | null,
    nextCredits: AssetCreditRecord[]
  ) => {
    const res = compileMv2ToMvn(nextMv2, {
      resolvedAssets: manifest ?? undefined,
      credits: nextCredits,
      audioSampleRate: 24000,
    });
    if (res.ok && res.bundle && artifacts) {
      const updated: Stage1ArtifactBundle = {
        ...artifacts,
        mv2: nextMv2,
        serializedMv2: JSON.stringify(nextMv2, null, 2),
        mvn: res.bundle,
        serializedMvn: serializeMvn(res.bundle),
      };
      setArtifacts(updated);
      saveCompiledMvnToStorage(res.bundle);
      onArtifactCompiled?.(updated);
      setCompileError(null);
    }
  };

  const handleAutoResolveAllSlots = async () => {
    if (!artifacts) return;
    setResolvingSlots(true);
    setSlotStatusMsg(null);
    try {
      const res = await resolveSlotsApi({
        mv2: artifacts.mv2,
        offlineOnly: false,
        includeLive: false,
        commercialSafeOnly: true,
      });
      setResolvedManifest(res.manifest);
      setCredits(res.credits);
      recompileMv2WithManifest(artifacts.mv2, res.manifest, res.credits);
      setSlotStatusMsg(
        `Resolved ${res.manifest.entries.length} slot(s): ${res.stats.pinnedHits} pinned, ${res.stats.searchHits} indexed, ${res.stats.proceduralHits} procedural.`
      );
    } catch (err) {
      setSlotStatusMsg(err instanceof Error ? err.message : 'Slot resolution failed.');
    } finally {
      setResolvingSlots(false);
    }
  };

  const handleUploadSlotFile = async (slotId: string, file: File) => {
    if (!artifacts) return;
    const slot = artifacts.mv2.assets.find((s) => s.id === slotId);
    if (!slot) return;
    setResolvingSlots(true);
    setSlotStatusMsg(null);
    try {
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let binary = '';
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
      }
      const entry = await uploadLockerFileApi({
        kind: slot.kind,
        filename: file.name,
        mimeType: file.type || undefined,
        dataBase64: btoa(binary),
        slotId,
      });
      const prevEntries = resolvedManifest?.entries ?? [];
      const nextManifest: ResolvedAssetManifest = {
        version: '2.3.0',
        generatedAt: new Date().toISOString(),
        offlineReady: true,
        entries: [...prevEntries.filter((e) => e.slotId !== slotId), entry],
      };
      const nextCredits: AssetCreditRecord[] = [
        ...credits.filter((c) => c.slotId !== slotId),
        {
          slotId,
          kind: entry.kind,
          sha256: entry.sha256,
          provider: entry.provider,
          licenseId: entry.license.id,
          author: entry.license.author,
          sourceUrl: entry.license.sourceUrl,
          attributionRequired: entry.license.attributionRequired,
          attributionText: entry.license.attributionText ?? `${file.name} (user-supplied)`,
        },
      ];
      const nextMv2: MvProgramV2 = {
        ...artifacts.mv2,
        assets: artifacts.mv2.assets.map((a) =>
          a.id === slotId ? { ...a, pinnedSha256: entry.sha256, source: 'local', resolvedRef: entry.localUri } : a
        ),
      };
      setResolvedManifest(nextManifest);
      setCredits(nextCredits);
      recompileMv2WithManifest(nextMv2, nextManifest, nextCredits);
      setSlotStatusMsg(`Pinned "${file.name}" to slot "${slotId}".`);
    } catch (err) {
      setSlotStatusMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setResolvingSlots(false);
    }
  };

  const handleUnpinSlot = (slotId: string) => {
    if (!artifacts) return;
    const nextManifest: ResolvedAssetManifest | null = resolvedManifest
      ? { ...resolvedManifest, entries: resolvedManifest.entries.filter((e) => e.slotId !== slotId) }
      : null;
    const nextCredits = credits.filter((c) => c.slotId !== slotId);
    const nextMv2: MvProgramV2 = {
      ...artifacts.mv2,
      assets: artifacts.mv2.assets.map((a) =>
        a.id === slotId ? { ...a, pinnedSha256: undefined, source: 'unresolved', resolvedRef: undefined } : a
      ),
    };
    setResolvedManifest(nextManifest);
    setCredits(nextCredits);
    recompileMv2WithManifest(nextMv2, nextManifest, nextCredits);
  };

  const handleUpdateMediaEdit = (
    actorId: string,
    patch: Partial<NonNullable<Extract<MvProgramV2['actors'][number]['payload'], { kind: 'media' }>['edit']>>
  ) => {
    if (!artifacts) return;
    const nextMv2: MvProgramV2 = {
      ...artifacts.mv2,
      actors: artifacts.mv2.actors.map((a) => {
        if (a.id !== actorId || a.payload.kind !== 'media') return a;
        return {
          ...a,
          payload: {
            ...a.payload,
            edit: {
              ...a.payload.edit,
              ...patch,
            },
          },
        };
      }),
    };
    recompileMv2WithManifest(nextMv2, resolvedManifest, credits);
  };

  const handleUpdateGlobalGrade = (patch: Partial<NonNullable<MvProgramV2['color']['grade']>>) => {
    if (!artifacts) return;
    const nextMv2: MvProgramV2 = {
      ...artifacts.mv2,
      color: {
        ...artifacts.mv2.color,
        grade: {
          ...artifacts.mv2.color.grade,
          ...patch,
        },
      },
    };
    recompileMv2WithManifest(nextMv2, resolvedManifest, credits);
  };

  const handleUpdatePostLutStrength = (strength: number) => {
    if (!artifacts) return;
    const nextMv2: MvProgramV2 = {
      ...artifacts.mv2,
      post: {
        ...artifacts.mv2.post,
        lutStrength: strength,
      },
    };
    recompileMv2WithManifest(nextMv2, resolvedManifest, credits);
  };

  const handleUpdateStem = (stemId: string, patch: Partial<NonNullable<MvProgramV2['audio']['stems']>[number]>) => {
    if (!artifacts) return;
    const nextMv2: MvProgramV2 = {
      ...artifacts.mv2,
      audio: {
        ...artifacts.mv2.audio,
        stems: (artifacts.mv2.audio.stems ?? []).map((s) => (s.id === stemId ? { ...s, ...patch } : s)),
      },
    };
    recompileMv2WithManifest(nextMv2, resolvedManifest, credits);
  };

  const audit = artifacts?.mvn.audit ?? null;
  const motionChecks = audit?.checks.slice(0, 10) ?? [];
  const mediaChecks = audit?.checks.slice(10) ?? [];
  const mediaActors = useMemo(
    () => (artifacts?.mv2.actors ?? []).filter((a) => a.payload.kind === 'media' || a.payload.kind === 'media_grid'),
    [artifacts]
  );
  const activeClipActor =
    mediaActors.find((a) => a.id === selectedActorId) ?? mediaActors[0] ?? null;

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

              {/* Quick Artifact Downloads & Continuous World Summary */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)]/70 pt-3 text-[11.5px] text-[var(--ink-subtle)]">
                <div className="flex flex-wrap items-center gap-3 font-mono-code">
                  <span>{artifacts.mvn.metrics.actCount} beats</span>
                  <span>{artifacts.mvn.metrics.layerCount} actors</span>
                  <span>{artifacts.mvn.motionAuditMetrics?.depthPlaneCount ?? 1} depth planes</span>
                  <span>{artifacts.mvn.motionAuditMetrics?.matchLinkCount ?? 0} links</span>
                  <span>{artifacts.mvn.program.duration.toFixed(1)}s</span>
                  <span className="text-[var(--accent)]">
                    MVN{artifacts.mvn.version} · {artifacts.mvn.checksum.slice(0, 8)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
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
                  <button
                    type="button"
                    onClick={() => {
                      const md = formatCreditsMarkdown(artifacts.mvn.program.title, artifacts.mvn.credits ?? credits);
                      triggerDownload(`${artifacts.mvn.program.id}.credits.md`, md, 'text/markdown');
                    }}
                    className="cursor-pointer rounded-[6px] border border-[var(--border)] px-2 py-1 font-mono-code text-[10.5px] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
                  >
                    credits.md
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
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-2">
            <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Pipeline inspector">
              {(
                [
                  { id: 'audit', label: 'Audit', icon: ShieldCheck },
                  { id: 'slots', label: 'Slots', icon: Layers },
                  { id: 'clip', label: 'Clip', icon: Sliders },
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
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[7px] px-2 text-[12px] font-medium transition-colors ${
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
                {audit.score}/100 ({audit.checks.filter((c) => c.status === 'pass').length}/{audit.checks.length})
              </span>
            )}
          </div>

          <div className="flex flex-1 flex-col overflow-y-auto p-3.5">
            {inspectorTab === 'audit' && audit ? (
              <div className="flex flex-col gap-4">
                <div>
                  <p className="mb-2 font-mono-code text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
                    Motion &amp; Continuity ({motionChecks.length})
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {motionChecks.map((check) => (
                      <div key={check.id} className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-2.5">
                        <div className="flex items-center gap-2">
                          {check.status === 'pass' ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          ) : check.status === 'warn' ? (
                            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                          ) : (
                            <XCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                          )}
                          <span className="text-[12.5px] font-semibold text-[var(--ink)]">{check.label}</span>
                        </div>
                        <p className="mt-1 pl-6 text-[11.5px] leading-[1.45] text-[var(--ink-muted)]">{check.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {mediaChecks.length > 0 && (
                  <div>
                    <p className="mb-2 font-mono-code text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
                      Media, Audio &amp; Licensing ({mediaChecks.length})
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {mediaChecks.map((check) => (
                        <div key={check.id} className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-2.5">
                          <div className="flex items-center gap-2">
                            {check.status === 'pass' ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            ) : check.status === 'warn' ? (
                              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                            ) : (
                              <XCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                            )}
                            <span className="text-[12.5px] font-semibold text-[var(--ink)]">{check.label}</span>
                          </div>
                          <p className="mt-1 pl-6 text-[11.5px] leading-[1.45] text-[var(--ink-muted)]">{check.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : inspectorTab === 'slots' && artifacts ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-[11px] text-[var(--ink-subtle)]">
                    {artifacts.mv2.assets.length} declared slot(s)
                  </span>
                  <button
                    type="button"
                    onClick={handleAutoResolveAllSlots}
                    disabled={resolvingSlots || artifacts.mv2.assets.length === 0}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] bg-[var(--accent)] px-3 text-[11.5px] font-semibold text-[var(--on-accent)] hover:opacity-90 disabled:opacity-50"
                  >
                    {resolvingSlots ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    <span>Auto-Resolve All</span>
                  </button>
                </div>

                {slotStatusMsg && (
                  <p className="rounded-[8px] border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-2.5 py-1.5 text-[11.5px] text-[var(--ink)]">
                    {slotStatusMsg}
                  </p>
                )}

                {artifacts.mv2.assets.length === 0 ? (
                  <div className="rounded-[10px] border border-dashed border-[var(--border)] bg-[var(--bg)] p-6 text-center text-[12.5px] text-[var(--ink-muted)]">
                    This script uses pure procedural world geometry with zero external media slots.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {artifacts.mv2.assets.map((slot) => {
                      const entry = resolvedManifest?.entries.find((e) => e.slotId === slot.id);
                      const status = entry?.source ?? (slot.source === 'procedural' ? 'procedural' : 'fallback');
                      return (
                        <div key={slot.id} className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-mono-code text-[11px] font-bold text-[var(--ink)]">{slot.id}</p>
                              <p className="text-[11px] text-[var(--ink-muted)]">
                                {slot.kind} · “{slot.query}”
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-[6px] px-2 py-0.5 font-mono-code text-[10px] font-semibold uppercase ${
                                status === 'locker'
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : status === 'procedural'
                                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              }`}
                            >
                              {status === 'locker' ? 'pinned' : status}
                            </span>
                          </div>
                          {entry && (
                            <p className="mt-1.5 font-mono-code text-[10px] text-[var(--ink-subtle)]">
                              {entry.sha256.slice(0, 12)} · {entry.license.id}
                              {entry.width && entry.height ? ` · ${entry.width}×${entry.height}` : ''}
                            </p>
                          )}
                          <div className="mt-2 flex items-center gap-2">
                            <label className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[7px] border border-[var(--border)] px-2 text-[11px] font-medium text-[var(--ink)] hover:border-[var(--accent)]">
                              <Upload className="h-3 w-3" />
                              <span>Swap</span>
                              <input
                                type="file"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) void handleUploadSlotFile(slot.id, f);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            {entry && (
                              <button
                                type="button"
                                onClick={() => handleUnpinSlot(slot.id)}
                                className="h-7 cursor-pointer rounded-[7px] border border-[var(--border)] px-2 text-[11px] text-[var(--ink-muted)] hover:text-red-600"
                              >
                                Unpin
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : inspectorTab === 'clip' && artifacts ? (
              <div className="flex flex-col gap-4">
                {/* Global Film Grade & LUT Strength */}
                <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3">
                  <p className="mb-2 font-mono-code text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
                    Color Grade &amp; LUT
                  </p>
                  <div className="flex flex-col gap-2.5 text-[12px]">
                    <label className="flex flex-col gap-1">
                      <span className="flex justify-between text-[var(--ink-muted)]">
                        <span>Exposure</span>
                        <span className="font-mono-code">{(artifacts.mv2.color.grade?.exposure ?? 0).toFixed(2)}</span>
                      </span>
                      <input
                        type="range"
                        min={-1.5}
                        max={1.5}
                        step={0.05}
                        value={artifacts.mv2.color.grade?.exposure ?? 0}
                        onChange={(e) => handleUpdateGlobalGrade({ exposure: Number(e.target.value) })}
                        className="accent-[var(--accent)]"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="flex justify-between text-[var(--ink-muted)]">
                        <span>Contrast</span>
                        <span className="font-mono-code">{(artifacts.mv2.color.grade?.contrast ?? 1).toFixed(2)}</span>
                      </span>
                      <input
                        type="range"
                        min={0.6}
                        max={1.6}
                        step={0.05}
                        value={artifacts.mv2.color.grade?.contrast ?? 1}
                        onChange={(e) => handleUpdateGlobalGrade({ contrast: Number(e.target.value) })}
                        className="accent-[var(--accent)]"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="flex justify-between text-[var(--ink-muted)]">
                        <span>Saturation</span>
                        <span className="font-mono-code">{(artifacts.mv2.color.grade?.saturation ?? 1).toFixed(2)}</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={1.8}
                        step={0.05}
                        value={artifacts.mv2.color.grade?.saturation ?? 1}
                        onChange={(e) => handleUpdateGlobalGrade({ saturation: Number(e.target.value) })}
                        className="accent-[var(--accent)]"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="flex justify-between text-[var(--ink-muted)]">
                        <span>LUT Strength</span>
                        <span className="font-mono-code">{Math.round((artifacts.mv2.post.lutStrength ?? 0) * 100)}%</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={artifacts.mv2.post.lutStrength ?? 0}
                        onChange={(e) => handleUpdatePostLutStrength(Number(e.target.value))}
                        className="accent-[var(--accent)]"
                      />
                    </label>
                  </div>
                </div>

                {/* Selected Media Clip Controls */}
                {activeClipActor && activeClipActor.payload.kind === 'media' ? (
                  <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <p className="font-mono-code text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
                        Media Clip
                      </p>
                      <select
                        value={activeClipActor.id}
                        onChange={(e) => setSelectedActorId(e.target.value)}
                        aria-label="Select media actor"
                        className="h-7 rounded-[6px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2 font-mono-code text-[11px] text-[var(--ink)]"
                      >
                        {mediaActors.map((a) => (
                          <option key={a.id} value={a.id}>{a.id}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-2.5 text-[12px]">
                      <div className="grid grid-cols-2 gap-2">
                        <label className="flex flex-col gap-1">
                          <span className="text-[11px] text-[var(--ink-muted)]">Fit</span>
                          <select
                            value={activeClipActor.payload.edit?.fit ?? activeClipActor.payload.fit ?? 'cover'}
                            onChange={(e) =>
                              handleUpdateMediaEdit(activeClipActor.id, {
                                fit: e.target.value as 'cover' | 'contain' | 'fill',
                              })
                            }
                            className="h-7 rounded-[6px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2 text-[11.5px]"
                          >
                            <option value="cover">Cover</option>
                            <option value="contain">Contain</option>
                            <option value="fill">Fill</option>
                          </select>
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="text-[11px] text-[var(--ink-muted)]">Speed</span>
                          <input
                            type="number"
                            min={0.25}
                            max={4}
                            step={0.05}
                            value={activeClipActor.payload.edit?.playbackRate ?? 1}
                            onChange={(e) =>
                              handleUpdateMediaEdit(activeClipActor.id, {
                                playbackRate: Math.max(0.25, Math.min(4, Number(e.target.value) || 1)),
                              })
                            }
                            className="h-7 rounded-[6px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2 font-mono-code text-[11.5px]"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="flex flex-col gap-1">
                          <span className="text-[11px] text-[var(--ink-muted)]">Trim In (s)</span>
                          <input
                            type="number"
                            min={0}
                            step={0.1}
                            value={activeClipActor.payload.edit?.trimInSec ?? 0}
                            onChange={(e) =>
                              handleUpdateMediaEdit(activeClipActor.id, {
                                trimInSec: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="h-7 rounded-[6px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2 font-mono-code text-[11.5px]"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="text-[11px] text-[var(--ink-muted)]">Trim Out (s)</span>
                          <input
                            type="number"
                            min={0}
                            step={0.1}
                            value={activeClipActor.payload.edit?.trimOutSec ?? 10}
                            onChange={(e) =>
                              handleUpdateMediaEdit(activeClipActor.id, {
                                trimOutSec: Math.max(0.1, Number(e.target.value) || 10),
                              })
                            }
                            className="h-7 rounded-[6px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2 font-mono-code text-[11.5px]"
                          />
                        </label>
                      </div>

                      {/* Interactive Focal Point Picker */}
                      <div>
                        <p className="mb-1 text-[11px] text-[var(--ink-muted)]">
                          Focal Point ({Math.round((activeClipActor.payload.edit?.focalPoint?.x ?? 0.5) * 100)}%,{' '}
                          {Math.round((activeClipActor.payload.edit?.focalPoint?.y ?? 0.5) * 100)}%)
                        </p>
                        <button
                          type="button"
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const fx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                            const fy = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
                            handleUpdateMediaEdit(activeClipActor.id, {
                              focalPoint: { x: Number(fx.toFixed(2)), y: Number(fy.toFixed(2)) },
                            });
                          }}
                          className="relative h-20 w-full cursor-crosshair rounded-[8px] border border-[var(--border)] bg-[var(--surface)]"
                          aria-label="Pick focal point"
                        >
                          <span
                            className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[var(--accent)] shadow"
                            style={{
                              left: `${(activeClipActor.payload.edit?.focalPoint?.x ?? 0.5) * 100}%`,
                              top: `${(activeClipActor.payload.edit?.focalPoint?.y ?? 0.5) * 100}%`,
                            }}
                          />
                        </button>
                      </div>

                      {/* Chroma-Key Toggle */}
                      <label className="flex items-center justify-between pt-1">
                        <span className="text-[11.5px] text-[var(--ink-muted)]">Chroma Key</span>
                        <input
                          type="checkbox"
                          checked={Boolean(activeClipActor.payload.edit?.chromaKey)}
                          onChange={(e) =>
                            handleUpdateMediaEdit(activeClipActor.id, {
                              chromaKey: e.target.checked
                                ? { colorHex: '#00B140', similarity: 0.28, smoothness: 0.12, spill: 0.45 }
                                : undefined,
                            })
                          }
                          className="accent-[var(--accent)]"
                        />
                      </label>
                    </div>
                  </div>
                ) : (
                  <p className="rounded-[10px] border border-dashed border-[var(--border)] bg-[var(--bg)] p-4 text-[12px] text-[var(--ink-muted)]">
                    No media clips in the active script yet. Bind real images, videos, or SVGs in the Slots tab or load a Stage 2 media fixture.
                  </p>
                )}

                {/* Audio Stem Mix Controls */}
                {(artifacts.mv2.audio.stems?.length ?? 0) > 0 && (
                  <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <p className="mb-2 font-mono-code text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
                      Audio Stems ({artifacts.mv2.audio.loudnessTargetLufs ?? -14} LUFS)
                    </p>
                    <div className="flex flex-col gap-2">
                      {artifacts.mv2.audio.stems!.map((stem) => (
                        <div key={stem.id} className="rounded-[8px] border border-[var(--border)] p-2 text-[11.5px]">
                          <div className="flex items-center justify-between">
                            <span className="font-mono-code font-bold text-[var(--ink)]">{stem.id}</span>
                            <span className="text-[var(--ink-subtle)]">{stem.role}</span>
                          </div>
                          <label className="mt-1 flex items-center gap-2">
                            <span className="w-12 text-[var(--ink-muted)]">Gain</span>
                            <input
                              type="range"
                              min={-24}
                              max={6}
                              step={0.5}
                              value={stem.gainDb}
                              onChange={(e) => handleUpdateStem(stem.id, { gainDb: Number(e.target.value) })}
                              className="flex-1 accent-[var(--accent)]"
                            />
                            <span className="w-12 text-right font-mono-code">{stem.gainDb} dB</span>
                          </label>
                          <label className="mt-1 flex items-center justify-between">
                            <span className="text-[var(--ink-muted)]">Duck under voice</span>
                            <input
                              type="checkbox"
                              checked={Boolean(stem.duckUnderVoice)}
                              onChange={(e) => handleUpdateStem(stem.id, { duckUnderVoice: e.target.checked })}
                              className="accent-[var(--accent)]"
                            />
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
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
