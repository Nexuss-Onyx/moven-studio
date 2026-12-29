import { RefreshCw, ArrowRight } from 'lucide-react';
import type { StudioProject } from '../engine/studio/types';
import { formatTimecode } from './StageCanvas';

interface TimelineSyncPanelProps {
  project: StudioProject;
  currentTime: number;
  onSeek: (t: number) => void;
  onResync: () => void;
  onBpmChange: (bpm: number) => void;
  onNext: () => void;
}

export function TimelineSyncPanel({
  project,
  currentTime,
  onSeek,
  onResync,
  onBpmChange,
  onNext,
}: TimelineSyncPanelProps) {
  const dur = Math.max(1, project.mvnProgram.duration);
  const playheadPct = Math.min(100, (currentTime / dur) * 100);
  const scoreCount = project.mvnProgram.score?.events.length ?? 0;

  return (
    <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="font-display text-lg font-bold text-[#171816]">7. Integrate &amp; Sync Timeline</h2>
          <p className="text-xs text-[#5F5E58] mt-0.5">
            Visual clips, transitions, continuous voice movements, and {scoreCount} beat-grid score events aligned on one master clock.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResync}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E5E2DA] text-xs font-medium text-[#171816] hover:bg-[#F8F7F4] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Re-Sync Tracks
          </button>
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#171816] text-white text-xs font-semibold hover:bg-[#2A2C29] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Review &amp; Ingest
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Multi-track sync canvas */}
      <div className="relative bg-[#FAF9F7] border border-[#E5E2DA] rounded-xl p-4 space-y-3 overflow-hidden">
        {/* Shared playhead indicator */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-[#18A94E] z-10"
          style={{ left: `calc(88px + (100% - 104px) * ${playheadPct / 100})` }}
        />

        {/* Video Acts Track */}
        <div className="flex items-center gap-3">
          <span className="w-[72px] text-[11px] font-semibold text-[#5F5E58] shrink-0">Video Acts</span>
          <div className="relative flex-1 h-10 bg-[#EFEDE7] rounded-lg overflow-hidden">
            {project.mvnProgram.acts.map((act, i) => {
              const left = (act.start / dur) * 100;
              const width = Math.max(2, ((act.end - act.start) / dur) * 100);
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onSeek(act.start + 0.25)}
                  title={`${act.title} (${formatTimecode(act.start)}–${formatTimecode(act.end)})`}
                  className="absolute top-1 bottom-1 rounded-md px-2 text-left text-[11px] font-semibold truncate border border-white/40 cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    left: `${left}%`,
                    width: `${width}%`,
                    backgroundColor: i % 2 === 0 ? '#171816' : '#2D302D',
                    color: '#FFFFFF',
                  }}
                >
                  {act.title}
                </button>
              );
            })}
          </div>
        </div>

        {/* Voice Movements Track */}
        <div className="flex items-center gap-3">
          <span className="w-[72px] text-[11px] font-semibold text-[#5F5E58] shrink-0">Voice Flow</span>
          <div className="relative flex-1 h-9 bg-[#EFEDE7] rounded-lg overflow-hidden">
            {project.mvnProgram.voiceCues.map((vc) => {
              const left = (vc.start / dur) * 100;
              const width = Math.max(2, ((vc.end - vc.start) / dur) * 100);
              return (
                <button
                  key={vc.id}
                  type="button"
                  onClick={() => onSeek(vc.start)}
                  className="absolute top-1 bottom-1 rounded-md px-2 text-left text-[10px] font-medium truncate bg-[#18A94E]/20 border border-[#18A94E]/40 text-[#0F6E32] cursor-pointer"
                  style={{ left: `${left}%`, width: `${width}%` }}
                >
                  {vc.text}
                </button>
              );
            })}
          </div>
        </div>

        {/* Beat-Grid Score Track */}
        <div className="flex items-center gap-3">
          <span className="w-[72px] text-[11px] font-semibold text-[#5F5E58] shrink-0">Beat Score</span>
          <div className="relative flex-1 h-8 bg-[#EFEDE7] rounded-lg overflow-hidden">
            {(project.mvnProgram.score?.events ?? []).map((ev, idx) => {
              const left = (ev.t / dur) * 100;
              if (left < 0 || left > 100) return null;
              return (
                <span
                  key={idx}
                  className="absolute bottom-1 w-[3px] rounded-full bg-[#D98218]/65"
                  style={{
                    left: `${left}%`,
                    height: `${28 + (ev.kind === 'fx' ? 50 : ev.kind === 'drum' ? 36 : 20)}%`,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Beat Lock & Alignment Controls */}
      <div className="flex items-center justify-between gap-4 flex-wrap text-xs">
        <div className="flex items-center gap-3 flex-1 max-w-sm">
          <span className="font-semibold text-[#171816] whitespace-nowrap">Master Tempo</span>
          <input
            type="range"
            min={80}
            max={132}
            value={project.decision.bpm}
            onChange={(e) => onBpmChange(Number(e.target.value))}
            className="studio-slider flex-1 cursor-pointer"
          />
          <span className="font-mono tabular-nums text-[#5F5E58] w-16 text-right">{project.decision.bpm} BPM</span>
        </div>
        <span className="text-[#5F5E58]">
          {project.audioAsset
            ? `Locked to real Gemini WAV (${project.audioAsset.durationSec.toFixed(1)}s)`
            : 'Using estimated prosody pacing (synthesize voice in Stage 6 to lock real timings)'}
        </span>
      </div>
    </div>
  );
}
