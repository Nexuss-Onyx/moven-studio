import { Loader2, ArrowRight, Plus, Trash2, Wand2 } from 'lucide-react';
import {
  DURATION_SKILLS,
  PURPOSE_SKILLS,
  RHETORICAL_SKILLS,
} from '../engine/voice/skills';
import { VOICE_PROFILES } from '../engine/voice/voices';
import { analyzeContinuity, countBreathCues, countWords } from '../engine/voice/prosody';
import type {
  DurationTarget,
  GeminiVoiceName,
  PauseIntent,
  ProsodicMovement,
  RhetoricalMethod,
  ScriptPurpose,
} from '../engine/voice/types';
import type { MvnSceneAct, TransitionType } from '../engine/mvn/schema';
import type { MotionStylePreset, StudioProject } from '../engine/studio/types';
import { formatTimecode } from './StageCanvas';

const MOTION_STYLES: Array<{ id: MotionStylePreset; label: string; desc: string; swatch: string[] }> = [
  { id: 'optimistic_daylight', label: 'Optimistic Daylight', desc: 'Warm cream, emerald, amber sunrise', swatch: ['#FAF8F4', '#38D962', '#F5A623', '#5C2AE8'] },
  { id: 'kinetic_editorial', label: 'Kinetic Editorial', desc: 'Crisp off-white, cobalt, emerald', swatch: ['#F9F8F6', '#14B86E', '#0EA5E9', '#1E3A8A'] },
  { id: 'atmospheric_story', label: 'Atmospheric Story', desc: 'Soft parchment, emerald, deep violet', swatch: ['#F6F4EF', '#2DC653', '#7C3AED', '#EC4899'] },
  { id: 'clean_geometric', label: 'Clean Geometric', desc: 'Neutral white, sharp green, indigo', swatch: ['#FAFAFA', '#22C55E', '#6366F1', '#18181B'] },
];

const TRANSITIONS: TransitionType[] = [
  'cut',
  'emerald_wipe',
  'iris_zoom_out',
  'camera_pull',
  'hard_obsidian',
  'sunrise_bloom',
  'iris_cream_clear',
  'cross_morph',
];

const PAUSE_INTENTS: PauseIntent[] = [
  'breath_catch',
  'thought_settle',
  'dramatic_turn',
  'scene_drift',
  'cadence_close',
];

/* ------------------ Stage 1: Analyze Request ------------------ */
export function AnalyzeStagePanel({
  project,
  onBriefChange,
  onRunAnalyze,
  isBusy,
  error,
  onNext,
}: {
  project: StudioProject;
  onBriefChange: (patch: Partial<StudioProject['brief']>) => void;
  onRunAnalyze: (useAi: boolean) => void;
  isBusy: boolean;
  error: string | null;
  onNext: () => void;
}) {
  const { brief, analysis } = project;

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="font-display text-lg font-bold text-[#171816]">1. Analyze Request &amp; Intent</h2>
            <p className="text-xs text-[#5F5E58] mt-0.5">
              Describe your product or story. Moven surfaces hidden creative needs—vocal warmth, acoustic space, pacing, and Frame 0 legibility.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onRunAnalyze(false)}
              className="px-3 py-2 rounded-lg border border-[#E5E2DA] text-xs font-medium text-[#171816] hover:bg-[#F8F7F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Instant Local Analysis
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onRunAnalyze(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#18A94E] text-white text-xs font-semibold hover:bg-[#148F41] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
              {isBusy ? 'Analyzing...' : 'Analyze with AI'}
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#171816]">Brand / Product</span>
            <input
              type="text"
              value={brief.brandName}
              onChange={(e) => onBriefChange({ brandName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E5E2DA] text-sm bg-[#FAF9F7] focus:outline-none focus:ring-2 focus:ring-[#18A94E]/30"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#171816]">Collaborator Cursor</span>
            <input
              type="text"
              value={brief.collaboratorName}
              onChange={(e) => onBriefChange({ collaboratorName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E5E2DA] text-sm bg-[#FAF9F7] focus:outline-none focus:ring-2 focus:ring-[#18A94E]/30"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#171816]">Tagline</span>
            <input
              type="text"
              value={brief.tagline}
              onChange={(e) => onBriefChange({ tagline: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E5E2DA] text-sm bg-[#FAF9F7] focus:outline-none focus:ring-2 focus:ring-[#18A94E]/30"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-[#171816]">Core Idea &amp; Feeling</span>
          <textarea
            rows={3}
            value={brief.idea}
            onChange={(e) => onBriefChange({ idea: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-[#E5E2DA] text-sm bg-[#FAF9F7] focus:outline-none focus:ring-2 focus:ring-[#18A94E]/30"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-[#171816]">Key Story Moments &amp; Product Details</span>
          <textarea
            rows={2}
            value={brief.keyDetails}
            onChange={(e) => onBriefChange({ keyDetails: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-[#E5E2DA] text-sm bg-[#FAF9F7] focus:outline-none focus:ring-2 focus:ring-[#18A94E]/30"
          />
        </label>
      </div>

      {/* Analysis Readout */}
      <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-display text-sm font-bold text-[#171816]">Creative &amp; Hidden Needs Diagnosis</h3>
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#18A94E] hover:text-[#117A37] cursor-pointer"
          >
            Continue to Decide
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
          <div className="space-y-1">
            <div className="font-semibold text-[#171816]">Core Promise</div>
            <p className="text-[#5F5E58]">{analysis.corePromise}</p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-[#171816]">Emotional Arc</div>
            <p className="text-[#5F5E58]">{analysis.emotionalArc}</p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-[#171816]">Visual Metaphor</div>
            <p className="text-[#5F5E58]">{analysis.visualMetaphor}</p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-[#171816]">Pacing Rationale</div>
            <p className="text-[#5F5E58]">{analysis.pacingRationale}</p>
          </div>
        </div>

        <div className="pt-3 border-t border-[#E5E2DA] space-y-1.5">
          <div className="text-xs font-semibold text-[#171816]">Hidden Production Requirements Detected</div>
          <ul className="space-y-1 text-xs text-[#5F5E58] list-disc pl-4">
            {analysis.hiddenRequirements.map((req, idx) => (
              <li key={idx}>{req}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ------------------ Stage 2: Decide Methods & Config ------------------ */
export function DecideStagePanel({
  project,
  onUpdateDecision,
  onNext,
}: {
  project: StudioProject;
  onUpdateDecision: (patch: Partial<StudioProject['decision']>) => void;
  onNext: () => void;
}) {
  const { decision } = project;
  const methods = Object.values(RHETORICAL_SKILLS);
  const purposes = Object.values(PURPOSE_SKILLS);
  const durations = Object.values(DURATION_SKILLS);

  return (
    <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-6">
      <div className="flex items-start justify-between gap-4 sm:flex-nowrap flex-wrap">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold text-[#171816]">2. Decide Scripting, Delivery &amp; Warmth</h2>
          <p className="text-xs text-[#5F5E58] mt-0.5">
            All 4 rhetorical scripting methods × 4 delivery purposes paired with voice character, acoustic warmth, and visual palette.
          </p>
        </div>
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#171816] text-white text-xs font-semibold hover:bg-[#2A2C29] whitespace-nowrap shrink-0 cursor-pointer"
        >
          View Research
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 4 Types of Scripting */}
      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-3 flex-wrap">
          <h3 className="text-xs font-bold text-[#171816]">4 Scripting Methods (Rhetorical Flow)</h3>
          <span className="text-xs text-[#5F5E58]">{RHETORICAL_SKILLS[decision.method].coreGoal}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {methods.map((m) => {
            const active = decision.method === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onUpdateDecision({ method: m.id as RhetoricalMethod })}
                className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#171816] text-white border-[#171816]'
                    : 'bg-[#FAF9F7] text-[#171816] border-[#E5E2DA] hover:bg-[#F1EFEA]'
                }`}
              >
                <div className="text-xs font-bold">{m.name}</div>
                <p className={`text-[11px] mt-1 leading-snug ${active ? 'text-white/75' : 'text-[#5F5E58]'}`}>
                  {m.coreGoal}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 Types of Delivery */}
      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-3 flex-wrap">
          <h3 className="text-xs font-bold text-[#171816]">4 Delivery Purposes (Tone &amp; Cadence)</h3>
          <span className="text-xs text-[#5F5E58]">{PURPOSE_SKILLS[decision.purpose].summary}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {purposes.map((p) => {
            const active = decision.purpose === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onUpdateDecision({ purpose: p.id as ScriptPurpose })}
                className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#18A94E] text-white border-[#18A94E]'
                    : 'bg-[#FAF9F7] text-[#171816] border-[#E5E2DA] hover:bg-[#F1EFEA]'
                }`}
              >
                <div className="text-xs font-bold">{p.name}</div>
                <p className={`text-[11px] mt-1 leading-snug ${active ? 'text-white/85' : 'text-[#5F5E58]'}`}>
                  {p.summary}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Voice Persona & Warmth Calibration */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-[#E5E2DA]">
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-[#171816]">Voice Persona (Warmth &amp; Register)</h3>
          <div className="space-y-1.5">
            {VOICE_PROFILES.map((v) => {
              const active = decision.voiceName === v.name;
              return (
                <button
                  key={v.name}
                  type="button"
                  onClick={() =>
                    onUpdateDecision({
                      voiceName: v.name as GeminiVoiceName,
                      mastering: {
                        ...decision.mastering,
                        warmthDb: v.defaultWarmthDb,
                        presenceDb: v.defaultPresenceDb,
                        space: v.defaultSpace,
                      },
                    })
                  }
                  className={`w-full text-left px-3 py-2 rounded-lg border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#171816] text-white border-[#171816]'
                      : 'bg-white text-[#171816] border-[#E5E2DA] hover:bg-[#F8F7F4]'
                  }`}
                >
                  <div>
                    <div className="text-xs font-semibold">{v.name} · {v.register}</div>
                    <div className={`text-[11px] ${active ? 'text-white/70' : 'text-[#5F5E58]'}`}>{v.deliveryCharacter}</div>
                  </div>
                  <span className={`font-mono text-[11px] tabular-nums shrink-0 ${active ? 'text-[#8CF4A5]' : 'text-[#5F5E58]'}`}>
                    {v.defaultWarmthDb > 0 ? '+' : ''}{v.defaultWarmthDb} dB
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-[#5F5E58] pt-1">{decision.warmthRationale}</p>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-[#171816]">Duration Envelope &amp; Tempo</h3>
            <div className="grid grid-cols-2 gap-2">
              {durations.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onUpdateDecision({ durationTarget: d.id as DurationTarget })}
                  className={`px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                    decision.durationTarget === d.id
                      ? 'bg-[#171816] text-white border-[#171816]'
                      : 'bg-white text-[#171816] border-[#E5E2DA] hover:bg-[#F8F7F4]'
                  }`}
                >
                  <div className="font-semibold">{d.label}</div>
                  <div className={`text-[11px] font-mono tabular-nums ${decision.durationTarget === d.id ? 'text-white/70' : 'text-[#5F5E58]'}`}>
                    {d.minWords}–{d.maxWords} words
                  </div>
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-medium text-[#171816]">Musical Beat-Grid Tempo</span>
              <span className="font-mono text-xs tabular-nums text-[#5F5E58]">{decision.bpm} BPM</span>
            </div>
            <input
              type="range"
              min={80}
              max={132}
              value={decision.bpm}
              onChange={(e) => onUpdateDecision({ bpm: Number(e.target.value) })}
              className="studio-slider w-full cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold text-[#171816]">Visual Palette &amp; Atmosphere</h3>
            <div className="grid grid-cols-2 gap-2">
              {MOTION_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onUpdateDecision({ motionStyle: st.id })}
                  className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    decision.motionStyle === st.id
                      ? 'border-[#18A94E] bg-[#18A94E]/5'
                      : 'border-[#E5E2DA] bg-white hover:bg-[#F8F7F4]'
                  }`}
                >
                  <div className="flex items-center gap-1 mb-1.5">
                    {st.swatch.map((hex) => (
                      <span key={hex} className="w-3.5 h-3.5 rounded-sm border border-black/10" style={{ backgroundColor: hex }} />
                    ))}
                  </div>
                  <div className="text-xs font-semibold text-[#171816]">{st.label}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------ Stage 3: End-to-End Plan ------------------ */
export function PlanStagePanel({
  project,
  onSeek,
  onNext,
}: {
  project: StudioProject;
  onSeek: (t: number) => void;
  onNext: () => void;
}) {
  return (
    <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-4">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="font-display text-lg font-bold text-[#171816]">4. End-to-End Production Plan</h2>
          <p className="text-xs text-[#5F5E58] mt-0.5">
            Beat-by-beat blueprint aligning visual action, transition, voice cadence, and score cues. Click any row to preview.
          </p>
        </div>
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#171816] text-white text-xs font-semibold hover:bg-[#2A2C29] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Edit Script
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E5E2DA] text-[#5F5E58]">
              <th className="py-2 pr-3 font-medium">Window</th>
              <th className="py-2 px-3 font-medium">Act</th>
              <th className="py-2 px-3 font-medium">Visual Action</th>
              <th className="py-2 px-3 font-medium">Voice &amp; Pause</th>
              <th className="py-2 pl-3 font-medium">Sound Motif</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEDE7]">
            {project.planBeats.map((b) => (
              <tr
                key={b.id}
                onClick={() => onSeek(b.targetStartSec)}
                className="hover:bg-[#F8F7F4] cursor-pointer transition-colors"
              >
                <td className="py-3 pr-3 font-mono tabular-nums text-[#5F5E58] whitespace-nowrap">
                  {formatTimecode(b.targetStartSec)} – {formatTimecode(b.targetEndSec)}
                </td>
                <td className="py-3 px-3 font-semibold text-[#171816] whitespace-nowrap">{b.title}</td>
                <td className="py-3 px-3 text-[#5F5E58] max-w-[260px]">{b.visualAction}</td>
                <td className="py-3 px-3 text-[#5F5E58] whitespace-nowrap">{b.voiceBeat}</td>
                <td className="py-3 pl-3 text-[#5F5E58] whitespace-nowrap">{b.soundMotif}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ------------------ Stage 4: Continuous Script Editor ------------------ */
export function ScriptStagePanel({
  project,
  onUpdateMovement,
  onAddMovement,
  onDeleteMovement,
  onGenerateAiScript,
  isBusy,
  error,
  onNext,
}: {
  project: StudioProject;
  onUpdateMovement: (idx: number, patch: Partial<ProsodicMovement>) => void;
  onAddMovement: () => void;
  onDeleteMovement: (idx: number) => void;
  onGenerateAiScript: () => void;
  isBusy: boolean;
  error: string | null;
  onNext: () => void;
}) {
  const audit = analyzeContinuity(project.script);
  const totalWords = project.script.movements.reduce((s, m) => s + countWords(m.spokenText), 0);
  const totalBreaths = project.script.movements.reduce((s, m) => s + countBreathCues(m.spokenText), 0);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="font-display text-lg font-bold text-[#171816]">5. Continuous-Flow Script</h2>
            <p className="text-xs text-[#5F5E58] mt-0.5">
              {RHETORICAL_SKILLS[project.decision.method].name} · {PURPOSE_SKILLS[project.decision.purpose].name} · {totalWords} words · {totalBreaths} breath cues · {audit.totalDurationSec.toFixed(1)}s est. · Continuity {audit.continuityScore}/100
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={onGenerateAiScript}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#18A94E] text-white text-xs font-semibold hover:bg-[#148F41] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
              {isBusy ? 'Writing...' : 'Rewrite with AI'}
            </button>
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#171816] text-white text-xs font-semibold hover:bg-[#2A2C29] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Voice &amp; Mastering
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="space-y-3">
          {project.script.movements.map((mov, idx) => (
            <div key={mov.id} className="p-4 rounded-xl bg-[#FAF9F7] border border-[#E5E2DA] space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <input
                  type="text"
                  value={mov.label}
                  aria-label={`Movement ${idx + 1} title`}
                  onChange={(e) => onUpdateMovement(idx, { label: e.target.value })}
                  className="font-display font-bold text-sm text-[#171816] bg-transparent border-b border-transparent focus:border-[#18A94E] focus:outline-none"
                />
                <div className="flex items-center gap-2 text-xs">
                  <select
                    value={mov.pace}
                    aria-label={`Movement ${idx + 1} pace`}
                    onChange={(e) => onUpdateMovement(idx, { pace: e.target.value as ProsodicMovement['pace'] })}
                    className="px-2 py-1 rounded-md border border-[#E5E2DA] bg-white text-xs"
                  >
                    <option value="measured">Measured</option>
                    <option value="conversational">Conversational</option>
                    <option value="flowing">Flowing</option>
                    <option value="brisk">Brisk</option>
                  </select>
                  <select
                    value={mov.pauseIntent}
                    aria-label={`Movement ${idx + 1} pause intent`}
                    onChange={(e) => onUpdateMovement(idx, { pauseIntent: e.target.value as PauseIntent })}
                    className="px-2 py-1 rounded-md border border-[#E5E2DA] bg-white text-xs"
                  >
                    {PAUSE_INTENTS.map((pi) => (
                      <option key={pi} value={pi}>{pi.replace('_', ' ')}</option>
                    ))}
                  </select>
                  {project.script.movements.length > 2 && (
                    <button
                      type="button"
                      aria-label={`Remove movement ${mov.label}`}
                      onClick={() => onDeleteMovement(idx)}
                      className="p-1 text-[#5F5E58] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <textarea
                rows={2}
                value={mov.spokenText}
                aria-label={`Movement ${idx + 1} spoken text`}
                onChange={(e) => onUpdateMovement(idx, { spokenText: e.target.value, displayText: e.target.value.replace(/<[^>]+>/g, '') })}
                className="w-full px-3 py-2 rounded-lg border border-[#E5E2DA] bg-white text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#18A94E]/30"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <input
                  type="text"
                  value={mov.voiceStyle}
                  aria-label={`Movement ${idx + 1} vocal acting direction`}
                  placeholder="Acting note for voice delivery..."
                  onChange={(e) => onUpdateMovement(idx, { voiceStyle: e.target.value })}
                  className="px-2.5 py-1.5 rounded-md border border-[#E5E2DA] bg-white text-[#5F5E58]"
                />
                <div className="flex items-center gap-3">
                  <span className="text-[#5F5E58] whitespace-nowrap">Pause</span>
                  <input
                    type="range"
                    min={250}
                    max={1400}
                    step={20}
                    value={mov.intentionalPauseMs}
                    onChange={(e) => onUpdateMovement(idx, { intentionalPauseMs: Number(e.target.value) })}
                    className="studio-slider flex-1 cursor-pointer"
                  />
                  <span className="font-mono tabular-nums text-[#171816] w-14 text-right">{mov.intentionalPauseMs} ms</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onAddMovement}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-[#C8C4B8] text-xs font-medium text-[#5F5E58] hover:text-[#171816] hover:bg-[#FAF9F7] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Movement
        </button>

        {audit.warnings.length > 0 && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1">
            {audit.warnings.map((w, i) => (
              <div key={i}>• {w}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------ Stage 5: Clips & Motion Editor ------------------ */
export function ClipsStagePanel({
  project,
  onUpdateAct,
  onSeek,
  onNext,
}: {
  project: StudioProject;
  onUpdateAct: (idx: number, patch: Partial<MvnSceneAct>) => void;
  onSeek: (t: number) => void;
  onNext: () => void;
}) {
  return (
    <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-4">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="font-display text-lg font-bold text-[#171816]">7. Clips, Scenes &amp; Motion Editing</h2>
          <p className="text-xs text-[#5F5E58] mt-0.5">
            Every edit immediately updates the deterministic live canvas film and re-compiles the `.mvn` bundle.
          </p>
        </div>
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#171816] text-white text-xs font-semibold hover:bg-[#2A2C29] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Integrate &amp; Sync
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="space-y-3">
        {project.mvnProgram.acts.map((act, idx) => (
          <div key={act.id} className="p-4 rounded-xl bg-[#FAF9F7] border border-[#E5E2DA] space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="font-mono tabular-nums text-xs text-[#5F5E58]">
                  0{idx + 1} · {formatTimecode(act.start)}–{formatTimecode(act.end)}
                </span>
                <input
                  type="text"
                  value={act.title}
                  aria-label={`Clip ${idx + 1} title`}
                  onChange={(e) => onUpdateAct(idx, { title: e.target.value })}
                  className="font-display font-bold text-sm text-[#171816] bg-transparent border-b border-transparent focus:border-[#18A94E] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => onSeek(act.start + 0.4)}
                className="px-2.5 py-1 rounded-md border border-[#E5E2DA] bg-white text-xs font-medium text-[#171816] hover:bg-[#F1EFEA] cursor-pointer"
              >
                Preview Frame
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[#5F5E58]">On-Screen Copy</span>
                <input
                  type="text"
                  value={act.subtitle ?? ''}
                  onChange={(e) => onUpdateAct(idx, { subtitle: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-md border border-[#E5E2DA] bg-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#5F5E58]">Scene Template</span>
                <select
                  value={act.role}
                  onChange={(e) => onUpdateAct(idx, { role: e.target.value as MvnSceneAct['role'] })}
                  className="w-full px-2.5 py-1.5 rounded-md border border-[#E5E2DA] bg-white"
                >
                  <option value="hook">Hook (Kinetic Typing)</option>
                  <option value="build">Build (Focus Desk)</option>
                  <option value="tension">Tension (Bubbles)</option>
                  <option value="turn">Turn (City Skyline)</option>
                  <option value="proof">Proof (Streak Bars)</option>
                  <option value="climax">Climax (Sunrise)</option>
                  <option value="resolve">Resolve (Brand Lockup)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[#5F5E58]">Transition In</span>
                <select
                  value={act.transitionIn}
                  onChange={(e) => onUpdateAct(idx, { transitionIn: e.target.value as TransitionType })}
                  className="w-full px-2.5 py-1.5 rounded-md border border-[#E5E2DA] bg-white"
                >
                  {TRANSITIONS.map((tr) => (
                    <option key={tr} value={tr}>{tr.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
