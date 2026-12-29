import { useState } from 'react';
import { Download, Mic, Play, Pause, Loader2, Sliders } from 'lucide-react';
import type {
  AcousticSpaceId,
  AmbientBedId,
  MasteringSettings,
  SynthesizedAudioAsset,
} from '../engine/voice/types';
import { ContinuousAudioEngine, type LiveMeterSnapshot } from '../audio/dsp/playbackEngine';

interface MasteringRackPanelProps {
  settings: MasteringSettings;
  onChange: (next: MasteringSettings) => void;
  audioAsset: SynthesizedAudioAsset | null;
  peaks: number[];
  meter: LiveMeterSnapshot | null;
  isSynthesizing: boolean;
  synthError: string | null;
  onSynthesize: () => void;
  onPlayVoiceOnly: () => void;
  onStopVoiceOnly: () => void;
  audioEngine: ContinuousAudioEngine | null;
}

const SPACES: Array<{ id: AcousticSpaceId; label: string; desc: string }> = [
  { id: 'dry_booth', label: 'Dry Booth', desc: 'Crisp close-mic focus' },
  { id: 'intimate_studio', label: 'Intimate Studio', desc: 'Warm subtle bloom' },
  { id: 'warm_hall', label: 'Warm Hall', desc: 'Editorial space' },
  { id: 'documentary_stage', label: 'Doc Stage', desc: 'Wide cinema depth' },
];

const BEDS: Array<{ id: AmbientBedId; label: string }> = [
  { id: 'pure_voice', label: 'Pure Voice' },
  { id: 'studio_room_tone', label: 'Room Tone' },
  { id: 'cinema_pad', label: 'Cinema Pad' },
  { id: 'warm_vinyl', label: 'Warm Vinyl' },
];

export function MasteringRackPanel({
  settings,
  onChange,
  audioAsset,
  peaks,
  meter,
  isSynthesizing,
  synthError,
  onSynthesize,
  onPlayVoiceOnly,
  onStopVoiceOnly,
  audioEngine,
}: MasteringRackPanelProps) {
  const [exporting, setExporting] = useState(false);

  const update = <K extends keyof MasteringSettings>(key: K, value: MasteringSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const handleExportWav = async () => {
    if (!audioEngine || !audioAsset) return;
    setExporting(true);
    try {
      const blob = await audioEngine.renderMasteredWavBlob(audioAsset.wavBase64, settings);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `moven-master-${audioAsset.voiceName.toLowerCase()}.wav`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h3 className="font-display text-base font-bold text-[#171816] flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#18A94E]" />
            Voice Synthesis &amp; Broadcast Mastering Rack
          </h3>
          <p className="text-xs text-[#5F5E58] mt-1">
            Gemini 3.8 continuous-flow voiceover piped through EQ warmth, presence, de-esser, optical compression, IR space, and sidechain-ducked ambient bed.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => update('bypassDsp', !settings.bypassDsp)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              settings.bypassDsp
                ? 'bg-[#D98218]/10 border-[#D98218]/40 text-[#9A5B0E]'
                : 'border-[#E5E2DA] text-[#5F5E58] hover:text-[#171816]'
            }`}
          >
            {settings.bypassDsp ? 'Bypassed (Raw TTS)' : 'DSP Active (A/B)'}
          </button>

          <button
            type="button"
            disabled={isSynthesizing}
            onClick={onSynthesize}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#18A94E] text-white text-xs font-semibold hover:bg-[#148F41] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isSynthesizing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mic className="w-3.5 h-3.5" />}
            {isSynthesizing ? 'Synthesizing...' : audioAsset ? 'Regenerate Voice' : 'Generate Gemini Voice'}
          </button>
        </div>
      </div>

      {synthError && (
        <div role="alert" className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {synthError}
        </div>
      )}

      {/* Waveform & Loudness Readout */}
      <div className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E5E2DA] space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            {audioAsset && (
              <button
                type="button"
                onClick={meter?.isPlaying ? onStopVoiceOnly : onPlayVoiceOnly}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#171816] text-white text-xs font-medium cursor-pointer"
              >
                {meter?.isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {meter?.isPlaying ? 'Stop' : 'Audition Voice'}
              </button>
            )}
            <span className="text-xs text-[#5F5E58]">
              {audioAsset
                ? `${audioAsset.voiceName} · ${audioAsset.synthesisMode === 'unified_pass' ? 'Unified single pass' : 'Crossfaded stitch'} · ${audioAsset.durationSec.toFixed(1)}s`
                : 'No voiceover rendered yet — preview runs score + foley until you synthesize.'}
            </span>
          </div>

          {audioAsset && (
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#5F5E58]">
              <span>{audioAsset.metrics.estimatedLufs.toFixed(1)} LUFS</span>
              <span aria-hidden="true">·</span>
              <span>Peak {audioAsset.metrics.peakDb.toFixed(1)} dB</span>
              <button
                type="button"
                disabled={exporting}
                onClick={handleExportWav}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E5E2DA] bg-white text-[#171816] hover:bg-[#F1EFEA] font-sans text-xs font-medium cursor-pointer"
              >
                <Download className="w-3 h-3" />
                {exporting ? 'Rendering...' : 'WAV'}
              </button>
            </div>
          )}
        </div>

        {/* Waveform visualization */}
        <div className="h-16 flex items-center gap-[2px]" aria-label="Voice waveform preview">
          {(peaks.length > 0 ? peaks : Array.from({ length: 84 }, (_, i) => 0.14 + Math.abs(Math.sin(i * 0.24)) * 0.25)).map(
            (pk, i, arr) => {
              const progress = meter && meter.durationSec > 0 ? meter.currentTimeSec / meter.durationSec : 0;
              const isPast = i / arr.length <= progress;
              return (
                <div
                  key={i}
                  className={`flex-1 rounded-full transition-colors ${
                    peaks.length === 0
                      ? 'bg-[#D8D4C9]'
                      : isPast
                        ? 'bg-[#18A94E]'
                        : 'bg-[#171816]/25'
                  }`}
                  style={{ height: `${Math.max(10, Math.min(100, pk * 100))}%` }}
                />
              );
            }
          )}
        </div>
      </div>

      {/* Acoustic Space & Ambient Bed Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#171816]">Acoustic Space (IR Convolution)</div>
          <div className="grid grid-cols-2 gap-2">
            {SPACES.map((s) => {
              const active = settings.space === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => update('space', s.id)}
                  className={`text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#171816] text-white border-[#171816]'
                      : 'bg-white text-[#171816] border-[#E5E2DA] hover:bg-[#F8F7F4]'
                  }`}
                >
                  <div className="text-xs font-semibold">{s.label}</div>
                  <div className={`text-[11px] ${active ? 'text-white/70' : 'text-[#5F5E58]'}`}>{s.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#171816]">Ambient Bed (Sidechain-Ducked)</div>
          <div className="grid grid-cols-2 gap-2">
            {BEDS.map((b) => {
              const active = settings.bed === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => update('bed', b.id)}
                  className={`text-left px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#18A94E] text-white border-[#18A94E]'
                      : 'bg-white text-[#171816] border-[#E5E2DA] hover:bg-[#F8F7F4]'
                  }`}
                >
                  {b.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* DSP EQ & Dynamics Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-4 pt-2 border-t border-[#E5E2DA]">
        <SliderField
          label="Warmth (140 Hz)"
          value={settings.warmthDb}
          min={-4}
          max={6}
          step={0.1}
          display={`${settings.warmthDb > 0 ? '+' : ''}${settings.warmthDb.toFixed(1)} dB`}
          onChange={(v) => update('warmthDb', v)}
        />
        <SliderField
          label="Presence (3.2 kHz)"
          value={settings.presenceDb}
          min={-4}
          max={6}
          step={0.1}
          display={`${settings.presenceDb > 0 ? '+' : ''}${settings.presenceDb.toFixed(1)} dB`}
          onChange={(v) => update('presenceDb', v)}
        />
        <SliderField
          label="Air Shelf (10 kHz)"
          value={settings.airDb}
          min={-4}
          max={6}
          step={0.1}
          display={`${settings.airDb > 0 ? '+' : ''}${settings.airDb.toFixed(1)} dB`}
          onChange={(v) => update('airDb', v)}
        />
        <SliderField
          label="De-Esser (6.5 kHz)"
          value={settings.deEsserAmount}
          min={0}
          max={1}
          step={0.05}
          display={`${Math.round(settings.deEsserAmount * 100)}%`}
          onChange={(v) => update('deEsserAmount', v)}
        />
        <SliderField
          label="Optical Comp"
          value={settings.compressionAmount}
          min={0}
          max={1}
          step={0.05}
          display={`${Math.round(settings.compressionAmount * 100)}%`}
          onChange={(v) => update('compressionAmount', v)}
        />
        <SliderField
          label="Room Mix"
          value={settings.roomMix}
          min={0}
          max={0.4}
          step={0.01}
          display={`${Math.round(settings.roomMix * 100)}%`}
          onChange={(v) => update('roomMix', v)}
        />
        <SliderField
          label="Bed Level"
          value={settings.bedLevel}
          min={0}
          max={0.35}
          step={0.01}
          display={`${Math.round(settings.bedLevel * 100)}%`}
          onChange={(v) => update('bedLevel', v)}
        />
        <SliderField
          label="Sidechain Duck"
          value={settings.bedDucking}
          min={0}
          max={1}
          step={0.05}
          display={`${Math.round(settings.bedDucking * 100)}%`}
          onChange={(v) => update('bedDucking', v)}
        />
      </div>
    </div>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (val: number) => void;
}) {
  return (
    <label className="block space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[#171816]">{label}</span>
        <span className="font-mono tabular-nums text-[#5F5E58]">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="studio-slider w-full cursor-pointer"
      />
    </label>
  );
}
