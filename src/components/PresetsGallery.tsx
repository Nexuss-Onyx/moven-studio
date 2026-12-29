import { PRESET_PROGRAMS } from '../engine/presets';
import { AGI_DEMOS } from '../engine/voice/agiDemos';
import { PURPOSE_SKILLS, RHETORICAL_SKILLS } from '../engine/voice/skills';
import type { MvnSourceProgram } from '../engine/mvn/schema';
import type { VoiceScriptPlan } from '../engine/voice/types';
import { Play } from 'lucide-react';

interface PresetsGalleryProps {
  onLoadAgiQuietDawn: () => void;
  onLoadOptimisticSeed: () => void;
  onLoadMotionPreset: (program: MvnSourceProgram) => void;
  onLoadAudioDemo: (demo: VoiceScriptPlan) => void;
}

export function PresetsGallery({
  onLoadAgiQuietDawn,
  onLoadOptimisticSeed,
  onLoadMotionPreset,
  onLoadAudioDemo,
}: PresetsGalleryProps) {
  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#171816]">Motion Film Presets (moven-frame)</h2>
          <p className="text-xs text-[#5F5E58] mt-0.5">
            Load any deterministic `.mvn` v2.0 film preset directly into the live stage renderer and timeline.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl border border-[#2D6BFF]/40 bg-[#2D6BFF]/5 flex flex-col justify-between gap-3">
            <div>
              <div className="text-xs font-mono text-[#1D4ED8] tabular-nums">60s Master · MP4 Ready</div>
              <h3 className="font-display font-bold text-sm text-[#171816] mt-1">AGI — The Quiet Dawn</h3>
              <p className="text-xs text-[#5F5E58] mt-1">
                Full 60.0s narrated documentary film with Charon voiceover, 100 BPM score &amp; continuous optical morphs.
              </p>
            </div>
            <button
              type="button"
              onClick={onLoadAgiQuietDawn}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#2D6BFF] text-white text-xs font-semibold hover:bg-[#1D4ED8] cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Open 60s Master
            </button>
          </div>

          <div className="p-4 rounded-xl border border-[#18A94E]/40 bg-[#18A94E]/5 flex flex-col justify-between gap-3">
            <div>
              <div className="text-xs font-mono text-[#117A37] tabular-nums">Flagship · optimistic_story</div>
              <h3 className="font-display font-bold text-sm text-[#171816] mt-1">Sprout — It Takes Two</h3>
              <p className="text-xs text-[#5F5E58] mt-1">
                Cream kinetic intro, dusk-to-night desk vines, skyline bridge, sunrise waveform &amp; duo lockup.
              </p>
            </div>
            <button
              type="button"
              onClick={onLoadOptimisticSeed}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#18A94E] text-white text-xs font-semibold hover:bg-[#148F41] cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Load Film
            </button>
          </div>

          {PRESET_PROGRAMS.map((prog) => (
            <div
              key={prog.id}
              className="p-4 rounded-xl border border-[#E5E2DA] bg-[#FAF9F7] flex flex-col justify-between gap-3"
            >
              <div>
                <div className="text-xs font-mono text-[#5F5E58] tabular-nums">
                  {prog.duration.toFixed(0)}s · {prog.bpm} BPM
                </div>
                <h3 className="font-display font-bold text-sm text-[#171816] mt-1">{prog.title}</h3>
                <p className="text-xs text-[#5F5E58] mt-1">{prog.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => onLoadMotionPreset(prog)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#E5E2DA] bg-white text-[#171816] text-xs font-semibold hover:bg-[#F1EFEA] cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Load Preset
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#171816]">4 Scripting × 4 Delivery Demos (moven-audio)</h2>
          <p className="text-xs text-[#5F5E58] mt-0.5">
            Four crafted continuous-flow voice scripts showcasing Narrative, Descriptive, Expository, and Persuasive direction. Loading one syncs its movements directly onto the stage.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {AGI_DEMOS.map((demo) => (
            <div
              key={demo.id}
              className="p-4 rounded-xl border border-[#E5E2DA] bg-[#FAF9F7] flex flex-col justify-between gap-3"
            >
              <div>
                <div className="text-xs text-[#5F5E58]">
                  <span className="font-semibold text-[#171816]">{RHETORICAL_SKILLS[demo.method].name}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{PURPOSE_SKILLS[demo.purpose].name}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{demo.voiceName}</span>
                </div>
                <h3 className="font-display font-bold text-sm text-[#171816] mt-1">{demo.title}</h3>
                <p className="text-xs text-[#5F5E58] mt-1">{demo.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => onLoadAudioDemo(demo)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#171816] text-white text-xs font-semibold hover:bg-[#2A2C29] w-fit cursor-pointer"
              >
                Load into Pipeline
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
