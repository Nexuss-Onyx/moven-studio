import type { AcousticSpaceId, MasteringSettings } from '../../engine/voice/types.ts';
import { createAcousticImpulseBuffer } from './impulseResponse.ts';

export interface MasteringChainNodes {
  input: GainNode;
  output: GainNode;
  analyser: AnalyserNode | null;
  applySettings: (settings: MasteringSettings) => void;
  setSpace: (space: AcousticSpaceId) => void;
  dispose: () => void;
}

function dbToLinear(db: number): number {
  return Math.pow(10, db / 20);
}

/**
 * Broadcast vocal mastering chain usable in both real-time AudioContext and OfflineAudioContext:
 * Input -> High-Pass (80Hz) -> Mud Cut (250Hz) -> Warmth Shelf (140Hz) -> Presence Peak (3.2kHz)
 *       -> De-Esser Shelf (6.5kHz) -> Air Shelf (10kHz) -> Optical Compressor
 *       -> Parallel Convolution Reverb (Dry/Wet) -> Brickwall True-Peak Limiter -> Output Trim -> Output
 */
export function buildMasteringChain(
  context: BaseAudioContext,
  initial: MasteringSettings,
  includeAnalyser = false,
): MasteringChainNodes {
  const input = context.createGain();
  const bypassGain = context.createGain();
  const processedIn = context.createGain();

  const hpf = context.createBiquadFilter();
  hpf.type = 'highpass';
  hpf.frequency.value = 80;
  hpf.Q.value = 0.707;

  const mudCut = context.createBiquadFilter();
  mudCut.type = 'peaking';
  mudCut.frequency.value = 250;
  mudCut.Q.value = 1.4;
  mudCut.gain.value = -1.6;

  const warmthShelf = context.createBiquadFilter();
  warmthShelf.type = 'lowshelf';
  warmthShelf.frequency.value = 140;

  const presencePeak = context.createBiquadFilter();
  presencePeak.type = 'peaking';
  presencePeak.frequency.value = 3200;
  presencePeak.Q.value = 1.0;

  const deEsser = context.createBiquadFilter();
  deEsser.type = 'peaking';
  deEsser.frequency.value = 6500;
  deEsser.Q.value = 2.6;

  const airShelf = context.createBiquadFilter();
  airShelf.type = 'highshelf';
  airShelf.frequency.value = 10000;

  const compressor = context.createDynamicsCompressor();
  compressor.knee.value = 14;
  compressor.attack.value = 0.012;
  compressor.release.value = 0.16;

  const makeupGain = context.createGain();

  // Parallel acoustic space send
  const dryBus = context.createGain();
  const wetSend = context.createGain();
  const convolver = context.createConvolver();
  convolver.normalize = true;
  convolver.buffer = createAcousticImpulseBuffer(context, initial.space);
  const wetReturn = context.createGain();

  const preLimiterBus = context.createGain();

  // Soft brickwall limiter ceiling (-1.0 dBTP safety)
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -1.2;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.08;

  const outputTrim = context.createGain();
  const output = context.createGain();

  let analyser: AnalyserNode | null = null;
  if (includeAnalyser && 'createAnalyser' in context) {
    analyser = (context as AudioContext).createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.78;
  }

  // Wire bypassed path
  input.connect(bypassGain);
  bypassGain.connect(output);

  // Wire processed broadcast DSP path
  input.connect(processedIn);
  processedIn.connect(hpf);
  hpf.connect(mudCut);
  mudCut.connect(warmthShelf);
  warmthShelf.connect(presencePeak);
  presencePeak.connect(deEsser);
  deEsser.connect(airShelf);
  airShelf.connect(compressor);
  compressor.connect(makeupGain);

  makeupGain.connect(dryBus);
  dryBus.connect(preLimiterBus);

  makeupGain.connect(wetSend);
  wetSend.connect(convolver);
  convolver.connect(wetReturn);
  wetReturn.connect(preLimiterBus);

  preLimiterBus.connect(limiter);
  limiter.connect(outputTrim);
  outputTrim.connect(output);

  if (analyser) {
    output.connect(analyser);
  }

  let currentSpace: AcousticSpaceId = initial.space;

  const applySettings = (settings: MasteringSettings) => {
    const t = context.currentTime;
    const isBypass = settings.bypassDsp;

    bypassGain.gain.setTargetAtTime(isBypass ? 1 : 0, t, 0.025);
    processedIn.gain.setTargetAtTime(isBypass ? 0 : 1, t, 0.025);

    warmthShelf.gain.setTargetAtTime(settings.warmthDb, t, 0.03);
    presencePeak.gain.setTargetAtTime(settings.presenceDb, t, 0.03);
    airShelf.gain.setTargetAtTime(settings.airDb, t, 0.03);
    deEsser.gain.setTargetAtTime(-settings.deEsserAmount * 7.5, t, 0.03);

    // Smooth optical compression mapping
    const comp = Math.max(0, Math.min(1, settings.compressionAmount));
    compressor.threshold.setTargetAtTime(-8 - comp * 20, t, 0.04);
    compressor.ratio.setTargetAtTime(1.4 + comp * 3.8, t, 0.04);
    makeupGain.gain.setTargetAtTime(dbToLinear(comp * 4.2), t, 0.04);

    const wet = Math.max(0, Math.min(0.45, settings.roomMix));
    dryBus.gain.setTargetAtTime(1 - wet * 0.25, t, 0.04);
    wetReturn.gain.setTargetAtTime(wet, t, 0.04);

    outputTrim.gain.setTargetAtTime(dbToLinear(settings.outputTrimDb), t, 0.03);

    if (settings.space !== currentSpace) {
      currentSpace = settings.space;
      convolver.buffer = createAcousticImpulseBuffer(context, settings.space);
    }
  };

  applySettings(initial);

  return {
    input,
    output,
    analyser,
    applySettings,
    setSpace: (space: AcousticSpaceId) => {
      if (space !== currentSpace) {
        currentSpace = space;
        convolver.buffer = createAcousticImpulseBuffer(context, space);
      }
    },
    dispose: () => {
      [
        input,
        bypassGain,
        processedIn,
        hpf,
        mudCut,
        warmthShelf,
        presencePeak,
        deEsser,
        airShelf,
        compressor,
        makeupGain,
        dryBus,
        wetSend,
        convolver,
        wetReturn,
        preLimiterBus,
        limiter,
        outputTrim,
        output,
      ].forEach((node) => {
        try {
          node.disconnect();
        } catch {
          // ignore
        }
      });
    },
  };
}
