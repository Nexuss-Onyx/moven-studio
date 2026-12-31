import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Download,
  Film,
  Music,
  FileCode2,
  Loader2,
  Video,
  MessageSquare,
  Sparkles,
  Upload,
  RotateCcw,
} from 'lucide-react';
import { auditMvnProgram } from '../engine/mvn/auditor';
import { exportScoreToMidi } from '../engine/audio/score';
import { downloadMvnFile, exportMvnVideo } from '../engine/render/exporter';
import { RESOLUTION_PRESETS, type CompiledMvnFile, type FpsPreset, type ResolutionId } from '../engine/mvn/schema';
import type { ModifyPlan } from '../engine/studio/modifyTypes';
import { REFERENCE_VIDEO_URL, type StudioProject, type VideoReviewFinding } from '../engine/studio/types';
import type { ContinuousAudioEngine } from '../audio/dsp/playbackEngine';
import { formatTimecode } from './StageCanvas';

/* ------------------ Stage 8: Review & Direct Video Ingestion ------------------ */
export function ReviewStagePanel({
  project,
  onRunVideoReview,
  onApplyFinding,
  onSeek,
  isReviewing,
  reviewError,
}: {
  project: StudioProject;
  onRunVideoReview: (payload: { useReferenceVideo?: boolean; videoBase64?: string; mimeType?: string }) => void;
  onApplyFinding: (finding: VideoReviewFinding) => void;
  onSeek: (t: number) => void;
  isReviewing: boolean;
  reviewError: string | null;
}) {
  const audit = auditMvnProgram(project.mvnProgram);

  const handleUpload = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : '';
      if (base64) {
        onRunVideoReview({ videoBase64: base64, mimeType: file.type || 'video/mp4' });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      {/* Automated QA Audit Gate */}
      <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#171816]">9. Review &amp; Quality Audit</h2>
            <p className="text-xs text-[#5F5E58] mt-0.5">
              Automated deterministic `.mvn` QA gates verified alongside direct video ingestion review.
            </p>
          </div>
          <span className="font-mono text-sm font-semibold tabular-nums text-[#117A37] whitespace-nowrap shrink-0">
            {audit.score} / 100
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {audit.checks.map((chk) => (
            <div
              key={chk.id}
              className="flex items-start gap-2.5 p-3 rounded-lg bg-[#FAF9F7] border border-[#E5E2DA] text-xs"
            >
              {chk.status === 'pass' ? (
                <CheckCircle2 className="w-4 h-4 text-[#18A94E] shrink-0 mt-0.5" />
              ) : chk.status === 'warn' ? (
                <AlertTriangle className="w-4 h-4 text-[#D98218] shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-semibold text-[#171816]">{chk.label}</div>
                <div className="text-[#5F5E58] mt-0.5">{chk.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Direct Video Ingestion Review */}
      <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h3 className="font-display text-base font-bold text-[#171816] flex items-center gap-2">
              <Video className="w-4 h-4 text-[#18A94E]" />
              Direct Video Ingestion Analysis
            </h3>
            <p className="text-xs text-[#5F5E58] mt-0.5">
              Feed the actual reference film or your own MP4/WebM directly into Gemini for frame-and-audio critique.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E5E2DA] text-xs font-medium text-[#171816] hover:bg-[#F8F7F4] cursor-pointer whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" />
              Upload Clip
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                className="sr-only"
                onChange={(e) => handleUpload(e.target.files?.[0] ?? null)}
              />
            </label>
            <button
              type="button"
              disabled={isReviewing}
              onClick={() => onRunVideoReview({ useReferenceVideo: true })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#18A94E] text-white text-xs font-semibold hover:bg-[#148F41] disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {isReviewing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {isReviewing ? 'Ingesting Video...' : 'Analyze Reference Video'}
            </button>
          </div>
        </div>

        {reviewError && (
          <div role="alert" className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {reviewError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-start">
          <div className="lg:col-span-2 rounded-xl overflow-hidden border border-[#E5E2DA] bg-[#171816]">
            <video
              src={REFERENCE_VIDEO_URL}
              controls
              playsInline
              preload="metadata"
              className="w-full aspect-video block"
            />
            <div className="px-3 py-2 bg-[#FAF9F7] border-t border-[#E5E2DA] text-[11px] text-[#5F5E58]">
              Attached Reference · Optimistic Launch Study
            </div>
          </div>

          <div className="lg:col-span-3 space-y-2.5">
            <p className="text-xs text-[#5F5E58] leading-relaxed">{project.reviewSummary}</p>
            {project.reviewFindings.map((f) => (
              <div
                key={f.id}
                className="p-3.5 rounded-lg bg-[#FAF9F7] border border-[#E5E2DA] space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSeek(f.timestampSec)}
                    className="font-mono tabular-nums font-semibold text-[#171816] hover:text-[#18A94E] cursor-pointer"
                  >
                    @{formatTimecode(f.timestampSec)} · {f.category}
                  </button>
                  <button
                    type="button"
                    disabled={f.applied}
                    onClick={() => onApplyFinding(f)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      f.applied
                        ? 'bg-[#18A94E]/15 text-[#117A37] cursor-default'
                        : 'bg-[#171816] text-white hover:bg-[#2C2F2B]'
                    }`}
                  >
                    {f.applied ? 'Applied' : 'Apply Upgrade'}
                  </button>
                </div>
                <p className="text-[#5F5E58]">{f.observation}</p>
                <p className="text-[#171816] font-medium">Upgrade: {f.upgradeAction}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------ Stage 9: Production Prep & Export ------------------ */
export function PrepareExportPanel({
  project,
  bundle,
  audioEngine,
  onUpdateStage,
  onUpdateExportSpec,
}: {
  project: StudioProject;
  bundle: CompiledMvnFile | null;
  audioEngine: ContinuousAudioEngine | null;
  onUpdateStage: (stage: 'rough' | 'final') => void;
  onUpdateExportSpec: (patch: { resolution?: ResolutionId; fps?: FpsPreset }) => void;
}) {
  const [exportState, setExportState] = useState<'idle' | 'rendering' | 'done' | 'error'>('idle');
  const [exportPct, setExportPct] = useState(0);
  const [exportMsg, setExportMsg] = useState('');

  const handleVideoExport = async () => {
    if (!bundle) return;
    setExportState('rendering');
    setExportPct(0);
    setExportMsg('Preparing canvas encoder...');
    try {
      const blob = await exportMvnVideo(
        bundle,
        {
          resolution: project.decision.resolution,
          fps: project.decision.fps,
          quality: 'high',
        },
        (p) => {
          setExportPct(Math.round(p.progress * 100));
          setExportMsg(p.note || p.phase);
        }
      );
      if (!blob) {
        setExportState('error');
        setExportMsg('Canvas video encoder unavailable in this browser.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.brief.brandName.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${project.decision.resolution}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      setExportState('done');
      setExportMsg('Video exported cleanly.');
    } catch (err) {
      setExportState('error');
      setExportMsg(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const handleMidiExport = () => {
    if (!project.mvnProgram.score) return;
    const midi = exportScoreToMidi(project.mvnProgram.score);
    const blob = new Blob([midi.buffer as ArrayBuffer], { type: 'audio/midi' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.brief.brandName.toLowerCase()}-score.mid`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleMasterWavExport = async () => {
    if (!audioEngine || !project.audioAsset) return;
    const blob = await audioEngine.renderMasteredWavBlob(project.audioAsset.wavBase64, project.decision.mastering);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.brief.brandName.toLowerCase()}-voice-master.wav`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const masterVideoAsset = project.mvnProgram.assets.find(
    (a) => a.kind === 'video' && a.uri && a.uri.includes('/assets/films/')
  );

  return (
    <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-5">
      {masterVideoAsset?.uri && (
        <div className="rounded-xl overflow-hidden border border-[#E5E2DA] bg-[#07090C]">
          <video
            src={masterVideoAsset.uri}
            controls
            playsInline
            preload="metadata"
            className="w-full aspect-video block"
          />
          <div className="px-4 py-3 bg-[#FAF9F7] border-t border-[#E5E2DA] flex items-center justify-between gap-3 flex-wrap">
            <div>
              <div className="text-xs font-bold text-[#171816]">Final Production Master · 60.0s (100 BPM · H.264 / AAC Stereo)</div>
              <div className="text-[11px] text-[#5F5E58]">
                Rendered with live Gemini 3.8 TTS (Charon), broadcast EQ warmth, and sidechain-ducked score.
              </div>
            </div>
            <a
              href={masterVideoAsset.uri}
              download="agi-quiet-dawn-60s.mp4"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#18A94E] text-white text-xs font-semibold hover:bg-[#148F41] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download MP4
            </a>
          </div>
        </div>
      )}

      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="font-display text-lg font-bold text-[#171816]">10. Production Prep &amp; Export</h2>
          <p className="text-xs text-[#5F5E58] mt-0.5">
            Lock your final master cut and export playable video, editable `.mvn` source bundle, mastered WAV, and MIDI score.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F1EFEA] rounded-lg">
          {(['rough', 'final'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => onUpdateStage(st)}
              className={`px-3 py-1 rounded-md text-xs font-semibold capitalize transition-colors cursor-pointer ${
                project.mvnProgram.stage === st
                  ? 'bg-white text-[#171816] shadow-xs'
                  : 'text-[#5F5E58] hover:text-[#171816]'
              }`}
            >
              {st} Cut
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="space-y-1 text-xs">
          <span className="font-semibold text-[#171816]">Export Resolution</span>
          <select
            value={project.decision.resolution}
            onChange={(e) => onUpdateExportSpec({ resolution: e.target.value as ResolutionId })}
            className="w-full px-3 py-2 rounded-lg border border-[#E5E2DA] bg-[#FAF9F7]"
          >
            {RESOLUTION_PRESETS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label} ({r.width}×{r.height}) · {r.tier}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-semibold text-[#171816]">Frame Rate</span>
          <select
            value={project.decision.fps}
            onChange={(e) => onUpdateExportSpec({ fps: Number(e.target.value) as FpsPreset })}
            className="w-full px-3 py-2 rounded-lg border border-[#E5E2DA] bg-[#FAF9F7]"
          >
            {[24, 30, 60].map((fps) => (
              <option key={fps} value={fps}>{fps} fps</option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          disabled={!bundle || exportState === 'rendering'}
          onClick={handleVideoExport}
          className="flex flex-col items-start gap-2 p-4 rounded-xl bg-[#171816] text-white hover:bg-[#2A2C29] disabled:opacity-60 transition-colors cursor-pointer text-left"
        >
          <Film className="w-4 h-4 text-[#34D86A]" />
          <div className="text-xs font-bold">
            {exportState === 'rendering' ? `Exporting ${exportPct}%` : 'Render Video (WebM)'}
          </div>
          <div className="text-[11px] text-white/70">Deterministic canvas + audio</div>
        </button>

        <button
          type="button"
          disabled={!bundle}
          onClick={() => bundle && downloadMvnFile(bundle)}
          className="flex flex-col items-start gap-2 p-4 rounded-xl border border-[#E5E2DA] bg-[#FAF9F7] hover:bg-[#F1EFEA] transition-colors cursor-pointer text-left"
        >
          <FileCode2 className="w-4 h-4 text-[#18A94E]" />
          <div className="text-xs font-bold text-[#171816]">Export .mvn Bundle</div>
          <div className="text-[11px] text-[#5F5E58]">Single-file v2.0 project</div>
        </button>

        <button
          type="button"
          disabled={!project.mvnProgram.score}
          onClick={handleMidiExport}
          className="flex flex-col items-start gap-2 p-4 rounded-xl border border-[#E5E2DA] bg-[#FAF9F7] hover:bg-[#F1EFEA] transition-colors cursor-pointer text-left"
        >
          <Music className="w-4 h-4 text-[#D98218]" />
          <div className="text-xs font-bold text-[#171816]">Export Score (.mid)</div>
          <div className="text-[11px] text-[#5F5E58]">Format 0, 480 PPQ MIDI</div>
        </button>

        <button
          type="button"
          disabled={!project.audioAsset}
          onClick={handleMasterWavExport}
          className="flex flex-col items-start gap-2 p-4 rounded-xl border border-[#E5E2DA] bg-[#FAF9F7] hover:bg-[#F1EFEA] disabled:opacity-50 transition-colors cursor-pointer text-left"
        >
          <Download className="w-4 h-4 text-[#171816]" />
          <div className="text-xs font-bold text-[#171816]">Mastered WAV</div>
          <div className="text-[11px] text-[#5F5E58]">
            {project.audioAsset ? 'Offline DSP render' : 'Synthesize voice first'}
          </div>
        </button>
      </div>

      {exportMsg && (
        <div className="text-xs text-[#5F5E58]">{exportMsg}</div>
      )}
    </div>
  );
}

/* ------------------ Stage 11: Presentation, Feedback & Modify Plans ------------------ */
export function PresentFeedbackPanel({
  project,
  currentTime,
  onSeek,
  onAddFeedback,
  onToggleResolved,
  onRefineFeedback,
  refineSuggestion,
  isRefining,
  pendingPlan,
  onApplyPlan,
  onDiscardPlan,
  onRollbackRevision,
  isApplyingPlan,
}: {
  project: StudioProject;
  currentTime: number;
  onSeek: (t: number) => void;
  onAddFeedback: (author: string, comment: string) => void;
  onToggleResolved: (id: string) => void;
  onRefineFeedback: (comment: string, feedbackId?: string, timestampSec?: number) => void;
  refineSuggestion: string | null;
  isRefining: boolean;
  pendingPlan?: ModifyPlan | null;
  onApplyPlan?: (plan: ModifyPlan) => void;
  onDiscardPlan?: () => void;
  onRollbackRevision?: (revisionId: string) => void;
  isApplyingPlan?: boolean;
}) {
  const [author, setAuthor] = useState('Chris');
  const [comment, setComment] = useState('');
  const revisions = project.revisions ?? [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    onAddFeedback(author.trim() || 'Reviewer', comment.trim());
    setComment('');
  };

  const masterVideoAsset = project.mvnProgram.assets.find(
    (a) => a.kind === 'video' && a.uri && a.uri.includes('/assets/films/')
  );

  return (
    <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-5">
      {masterVideoAsset?.uri && (
        <div className="rounded-xl overflow-hidden border border-[#E5E2DA] bg-[#07090C]">
          <video
            src={masterVideoAsset.uri}
            controls
            playsInline
            preload="metadata"
            className="w-full aspect-video block"
          />
          <div className="px-4 py-3 bg-[#FAF9F7] border-t border-[#E5E2DA] flex items-center justify-between gap-3 flex-wrap">
            <div className="text-xs font-semibold text-[#171816]">
              Master Production Video · 60.0s MP4 (H.264 + AAC Stereo)
            </div>
            <a
              href={masterVideoAsset.uri}
              download="agi-quiet-dawn-60s.mp4"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#171816] text-white text-xs font-semibold hover:bg-[#2A2C29] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download MP4
            </a>
          </div>
        </div>
      )}

      <div>
        <h2 className="font-display text-lg font-bold text-[#171816] flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#18A94E]" />
          11. Presentation, Feedback &amp; Revisions
        </h2>
        <p className="text-xs text-[#5F5E58] mt-0.5">
          Pin feedback directly to the current timecode ({formatTimecode(currentTime)}). Click any note to jump right to that frame.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <input
          type="text"
          value={author}
          aria-label="Reviewer name"
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="Name"
          className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#E5E2DA] text-xs bg-[#FAF9F7]"
        />
        <input
          type="text"
          value={comment}
          aria-label="Feedback comment"
          onChange={(e) => setComment(e.target.value)}
          placeholder={`Add note at ${formatTimecode(currentTime)}...`}
          className="sm:col-span-6 px-3 py-2 rounded-lg border border-[#E5E2DA] text-xs bg-[#FAF9F7]"
        />
        <button
          type="submit"
          className="sm:col-span-4 px-4 py-2 rounded-lg bg-[#171816] text-white text-xs font-semibold hover:bg-[#2A2C29] whitespace-nowrap cursor-pointer"
        >
          Pin Note @ {formatTimecode(currentTime)}
        </button>
      </form>

      {pendingPlan && (
        <div
          role="region"
          aria-label="Proposed modification plan"
          className="p-4 rounded-xl bg-[#FAF9F7] border border-[#18A94E]/45 space-y-3 text-xs"
        >
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-[#171816] text-white font-mono text-[10px] uppercase">
                  {pendingPlan.strategy}
                </span>
                <span className="font-bold text-[#171816]">{pendingPlan.summary}</span>
              </div>
              {pendingPlan.rationale && (
                <p className="text-[#5F5E58]">{pendingPlan.rationale}</p>
              )}
            </div>
            <span className="font-mono text-[11px] text-[#5F5E58]">
              Stages: {pendingPlan.affectedStages.join(', ')}
            </span>
          </div>

          <div className="flex flex-wrap gap-2 text-[11px] text-[#5F5E58]">
            <span>{pendingPlan.ops.length} op{pendingPlan.ops.length === 1 ? '' : 's'}</span>
            {pendingPlan.requiresTts && <span>· Re-TTS required</span>}
            {pendingPlan.requiresResync && <span>· Re-sync required</span>}
            {pendingPlan.restageFromStage !== undefined && (
              <span>· Restage from Stage {pendingPlan.restageFromStage}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onApplyPlan && (
              <button
                type="button"
                disabled={isApplyingPlan || pendingPlan.ops.length === 0}
                onClick={() => onApplyPlan(pendingPlan)}
                className="px-3.5 py-1.5 rounded-lg bg-[#18A94E] text-white font-semibold hover:bg-[#148F41] disabled:opacity-50 cursor-pointer"
              >
                {isApplyingPlan ? 'Applying...' : 'Apply Plan'}
              </button>
            )}
            {onDiscardPlan && (
              <button
                type="button"
                onClick={onDiscardPlan}
                className="px-3 py-1.5 rounded-lg border border-[#E5E2DA] bg-white text-[#171816] font-medium hover:bg-[#F1EFEA] cursor-pointer"
              >
                Discard
              </button>
            )}
          </div>
        </div>
      )}

      {refineSuggestion && !pendingPlan && (
        <div className="p-3.5 rounded-lg bg-[#18A94E]/8 border border-[#18A94E]/30 text-xs text-[#171816]">
          <span className="font-semibold text-[#117A37]">Suggested Edit: </span>
          {refineSuggestion}
        </div>
      )}

      <div className="divide-y divide-[#EFEDE7]">
        {project.feedback.map((note) => (
          <div key={note.id} className="py-3 flex items-start justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSeek(note.timestampSec)}
                  className="font-mono tabular-nums font-semibold text-[#18A94E] hover:underline cursor-pointer"
                >
                  @{formatTimecode(note.timestampSec)}
                </button>
                <span className="font-semibold text-[#171816]">{note.author}</span>
                <span className="text-[#5F5E58]">{note.status === 'resolved' ? 'Resolved' : 'Open'}</span>
              </div>
              <p className={`text-[#5F5E58] ${note.status === 'resolved' ? 'line-through opacity-65' : ''}`}>
                {note.comment}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isRefining}
                onClick={() => onRefineFeedback(note.comment, note.id, note.timestampSec)}
                className="px-2.5 py-1 rounded-md border border-[#E5E2DA] text-[#171816] hover:bg-[#F8F7F4] cursor-pointer"
              >
                {isRefining ? '...' : 'Turn Into Edit'}
              </button>
              <button
                type="button"
                onClick={() => onToggleResolved(note.id)}
                className="px-2.5 py-1 rounded-md bg-[#F1EFEA] text-[#171816] hover:bg-[#E5E2DA] cursor-pointer"
              >
                {note.status === 'resolved' ? 'Reopen' : 'Resolve'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {revisions.length > 0 && (
        <div className="pt-4 border-t border-[#E5E2DA] space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#171816]">Revision History</h3>
            <span className="font-mono text-[11px] tabular-nums text-[#5F5E58]">
              {revisions.length} revision{revisions.length === 1 ? '' : 's'}
            </span>
          </div>
          <div className="divide-y divide-[#EFEDE7]">
            {[...revisions].reverse().map((rev) => (
              <div key={rev.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] font-semibold text-[#171816]">
                      Turn {rev.turn}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-[#5F5E58]">
                      {rev.strategy}
                    </span>
                    <span className="font-semibold text-[#171816] truncate">{rev.summary}</span>
                  </div>
                  <div className="font-mono text-[10px] text-[#5F5E58]">
                    {rev.checksumBefore.slice(0, 8)} → {rev.checksumAfter.slice(0, 8)} · {rev.appliedOps.length} applied
                    {rev.skippedOps.length > 0 ? `, ${rev.skippedOps.length} skipped` : ''}
                  </div>
                </div>
                {onRollbackRevision && (
                  <button
                    type="button"
                    onClick={() => onRollbackRevision(rev.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E5E2DA] text-[#171816] hover:bg-[#F8F7F4] shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Rollback
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
