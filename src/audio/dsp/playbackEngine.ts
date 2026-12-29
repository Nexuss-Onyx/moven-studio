import type { MasteringSettings } from '../../engine/voice/types.ts';
import { base64ToBytes, buildWaveformPeaks, encodeFloat32ToWav } from '../../engine/voice/wav.ts';
import { createAmbientBed, type AmbientBedHandle } from './ambientBed.ts';
import { buildMasteringChain, type MasteringChainNodes } from './masteringChain.ts';

export interface LiveMeterSnapshot {
  currentTimeSec: number;
  durationSec: number;
  isPlaying: boolean;
  rmsDb: number;
  peakDb: number;
  spectrum: number[];
}

/**
 * Continuous Broadcast Playback & Offline Mastering Engine.
 * Manages real-time DSP processing, sidechain-ducked ambient bed,
 * sample-accurate scrubbing, live loudness metering, and OfflineAudioContext WAV export.
 */
export class ContinuousAudioEngine {
  private ctx: AudioContext | null = null;
  private decodedBuffer: AudioBuffer | null = null;
  private peaks: number[] = [];
  private source: AudioBufferSourceNode | null = null;
  private chain: MasteringChainNodes | null = null;
  private bed: AmbientBedHandle | null = null;
  private bedType: MasteringSettings['bed'] = 'pure_voice';
  private settings: MasteringSettings | null = null;

  private isPlayingState = false;
  private startOffsetSec = 0;
  private startedAtCtxTime = 0;
  private rafId: number | null = null;
  private meterData: Float32Array<ArrayBuffer> = new Float32Array(new ArrayBuffer(512 * 4));
  private freqData: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(64));
  private voiceEnvelope = 0;
  private onMeter?: (snapshot: LiveMeterSnapshot) => void;
  private onEnded?: () => void;

  public setCallbacks(
    onMeter: (snapshot: LiveMeterSnapshot) => void,
    onEnded: () => void,
  ) {
    this.onMeter = onMeter;
    this.onEnded = onEnded;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  public async loadWavBase64(wavBase64: string, settings: MasteringSettings): Promise<{ durationSec: number; peaks: number[] }> {
    this.stop();
    const ctx = this.ensureContext();
    const bytes = base64ToBytes(wavBase64);
    const arrayBuf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    this.decodedBuffer = await ctx.decodeAudioData(arrayBuf);
    this.settings = { ...settings };
    this.peaks = buildWaveformPeaks(this.decodedBuffer.getChannelData(0), 220);
    this.startOffsetSec = 0;
    this.emitMeter();
    return { durationSec: this.decodedBuffer.duration, peaks: this.peaks };
  }

  public getPeaks(): number[] {
    return this.peaks;
  }

  public getDuration(): number {
    return this.decodedBuffer?.duration ?? 0;
  }

  public updateSettings(settings: MasteringSettings) {
    const prevBed = this.settings?.bed;
    this.settings = { ...settings };
    if (this.chain) {
      this.chain.applySettings(settings);
    }
    if (this.isPlayingState && this.ctx) {
      if (settings.bed !== prevBed) {
        this.mountBed(this.ctx, settings);
      } else if (this.bed) {
        this.bed.setLevel(settings.bypassDsp ? 0 : settings.bedLevel);
      }
    }
  }

  private mountBed(ctx: AudioContext, settings: MasteringSettings) {
    if (this.bed) {
      this.bed.dispose();
      this.bed = null;
    }
    this.bedType = settings.bed;
    if (settings.bypassDsp || settings.bed === 'pure_voice') return;
    this.bed = createAmbientBed(ctx, settings.bed, settings.bedLevel);
    this.bed.output.connect(ctx.destination);
  }

  public async play(fromSec?: number): Promise<void> {
    if (!this.decodedBuffer || !this.settings) return;
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    this.tearDownNodes();

    const offset = Math.max(
      0,
      Math.min(this.decodedBuffer.duration - 0.02, fromSec ?? this.startOffsetSec),
    );
    this.startOffsetSec = offset;

    const source = ctx.createBufferSource();
    source.buffer = this.decodedBuffer;

    const chain = buildMasteringChain(ctx, this.settings, true);
    source.connect(chain.input);
    chain.output.connect(ctx.destination);

    this.mountBed(ctx, this.settings);

    this.source = source;
    this.chain = chain;
    this.startedAtCtxTime = ctx.currentTime;
    this.isPlayingState = true;

    if (chain.analyser) {
      const tdLen = chain.analyser.fftSize;
      if (this.meterData.length !== tdLen) {
        this.meterData = new Float32Array(new ArrayBuffer(tdLen * 4));
      }
      const fdLen = chain.analyser.frequencyBinCount;
      if (this.freqData.length !== fdLen) {
        this.freqData = new Uint8Array(new ArrayBuffer(fdLen));
      }
    }

    source.onended = () => {
      if (this.source !== source) return;
      this.isPlayingState = false;
      this.startOffsetSec = 0;
      this.tearDownNodes();
      this.stopRaf();
      this.emitMeter();
      this.onEnded?.();
    };

    source.start(0, offset);
    this.startRaf();
  }

  public pause() {
    if (!this.isPlayingState || !this.ctx) return;
    const elapsed = this.ctx.currentTime - this.startedAtCtxTime;
    this.startOffsetSec = Math.min(this.getDuration(), this.startOffsetSec + elapsed);
    this.isPlayingState = false;
    this.tearDownNodes();
    this.stopRaf();
    this.emitMeter();
  }

  public stop() {
    this.isPlayingState = false;
    this.startOffsetSec = 0;
    this.tearDownNodes();
    this.stopRaf();
    this.emitMeter();
  }

  public seek(targetSec: number) {
    const clamped = Math.max(0, Math.min(this.getDuration(), targetSec));
    if (this.isPlayingState) {
      void this.play(clamped);
    } else {
      this.startOffsetSec = clamped;
      this.emitMeter();
    }
  }

  public getCurrentTime(): number {
    if (!this.isPlayingState || !this.ctx) return this.startOffsetSec;
    return Math.min(
      this.getDuration(),
      this.startOffsetSec + (this.ctx.currentTime - this.startedAtCtxTime),
    );
  }

  private tearDownNodes() {
    if (this.source) {
      const s = this.source;
      this.source = null;
      s.onended = null;
      try {
        s.stop();
        s.disconnect();
      } catch {
        // already stopped
      }
    }
    if (this.chain) {
      this.chain.dispose();
      this.chain = null;
    }
    if (this.bed) {
      this.bed.dispose();
      this.bed = null;
    }
  }

  private startRaf() {
    this.stopRaf();
    const tick = () => {
      if (!this.isPlayingState) return;
      this.emitMeter();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopRaf() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private emitMeter() {
    let rmsDb = -60;
    let peakDb = -60;
    const spectrum = new Array<number>(24).fill(0);

    if (this.isPlayingState && this.chain?.analyser) {
      this.chain.analyser.getFloatTimeDomainData(this.meterData);
      let sum = 0;
      let peak = 0;
      for (let i = 0; i < this.meterData.length; i++) {
        const s = this.meterData[i];
        sum += s * s;
        const a = Math.abs(s);
        if (a > peak) peak = a;
      }
      const rms = Math.sqrt(sum / Math.max(1, this.meterData.length));
      rmsDb = rms <= 1e-5 ? -60 : Math.max(-60, 20 * Math.log10(rms));
      peakDb = peak <= 1e-5 ? -60 : Math.max(-60, 20 * Math.log10(peak));

      // Real-time sidechain ducking on the ambient bed driven by speech envelope
      const targetEnv = Math.min(1, rms * 6.5);
      this.voiceEnvelope = this.voiceEnvelope * 0.78 + targetEnv * 0.22;
      if (this.bed && this.settings) {
        const duckStrength = this.settings.bedDucking;
        const mult = 1 - this.voiceEnvelope * duckStrength * 0.78;
        this.bed.setDuckMultiplier(mult);
      }

      this.chain.analyser.getByteFrequencyData(this.freqData);
      const binGroup = Math.max(1, Math.floor(Math.min(this.freqData.length, 192) / 24));
      for (let i = 0; i < 24; i++) {
        let acc = 0;
        for (let j = 0; j < binGroup; j++) {
          acc += this.freqData[i * binGroup + j] ?? 0;
        }
        spectrum[i] = acc / binGroup / 255;
      }
    }

    this.onMeter?.({
      currentTimeSec: this.getCurrentTime(),
      durationSec: this.getDuration(),
      isPlaying: this.isPlayingState,
      rmsDb: Number(rmsDb.toFixed(1)),
      peakDb: Number(peakDb.toFixed(1)),
      spectrum,
    });
  }

  /**
   * Renders the full broadcast mastered audio (EQ + De-Esser + Optical Comp + Convolution Reverb
   * + Sidechain-Ducked Ambient Bed + Brickwall Limiter) offline to a stereo 16-bit WAV Blob.
   */
  public async renderMasteredWavBlob(
    wavBase64: string,
    settings: MasteringSettings,
  ): Promise<Blob> {
    const tempCtx = this.ensureContext();
    const bytes = base64ToBytes(wavBase64);
    const arrayBuf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    const rawBuffer = await tempCtx.decodeAudioData(arrayBuf);

    const sampleRate = 48000;
    const tailSec = settings.bypassDsp ? 0 : 0.8;
    const totalFrames = Math.ceil((rawBuffer.duration + tailSec) * sampleRate);
    const offline = new OfflineAudioContext(2, totalFrames, sampleRate);

    const voiceSrc = offline.createBufferSource();
    voiceSrc.buffer = rawBuffer;

    const chain = buildMasteringChain(offline, settings, false);
    voiceSrc.connect(chain.input);
    chain.output.connect(offline.destination);
    voiceSrc.start(0);

    if (!settings.bypassDsp && settings.bed !== 'pure_voice' && settings.bedLevel > 0) {
      const bedHandle = createAmbientBed(offline, settings.bed, settings.bedLevel, rawBuffer.duration + tailSec);
      // Pre-compute gentle offline ducking curve from the voice buffer RMS envelope
      const voiceMono = rawBuffer.getChannelData(0);
      const stepSec = 0.08;
      const duckNode = offline.createGain();
      duckNode.gain.setValueAtTime(1, 0);
      const stepSamples = Math.max(1, Math.floor(stepSec * rawBuffer.sampleRate));
      for (let t = 0; t < voiceMono.length; t += stepSamples) {
        let sum = 0;
        const end = Math.min(voiceMono.length, t + stepSamples);
        for (let i = t; i < end; i++) sum += voiceMono[i] * voiceMono[i];
        const rms = Math.sqrt(sum / Math.max(1, end - t));
        const active = Math.min(1, rms * 6.5);
        const mult = Math.max(0.22, 1 - active * settings.bedDucking * 0.78);
        duckNode.gain.linearRampToValueAtTime(mult, t / rawBuffer.sampleRate + stepSec * 0.5);
      }
      bedHandle.output.connect(duckNode);
      duckNode.connect(offline.destination);
    }

    const rendered = await offline.startRendering();
    const left = rendered.getChannelData(0);
    const right = rendered.numberOfChannels > 1 ? rendered.getChannelData(1) : left;
    const wavBytes = encodeFloat32ToWav([left, right], rendered.sampleRate);
    return new Blob([wavBytes.slice().buffer as ArrayBuffer], { type: 'audio/wav' });
  }

  public dispose() {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export function getBedLabel(bed: AmbientBedHandle | null): string {
  return bed ? 'active' : 'off';
}
