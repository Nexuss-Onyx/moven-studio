/**
 * Moven Procedural Voiceover Engine
 *
 * Programming-driven voice profiling & timed cue scheduler supporting 6 distinct
 * flavors tailored to modern motion design films. Uses native SpeechSynthesis
 * with deterministic pitch/rate/cadence curves (and gracefully no-ops when
 * unavailable in headless environments).
 */

import { VoiceCue, VoiceFlavorId } from '../mvn/schema';

export interface VoiceFlavorProfile {
  id: VoiceFlavorId;
  label: string;
  description: string;
  baseRate: number;
  basePitch: number;
  volume: number;
  preferredKeywords: string[];
}

export const VOICE_FLAVORS: Record<VoiceFlavorId, VoiceFlavorProfile> = {
  storyteller_warm: {
    id: 'storyteller_warm',
    label: 'Storyteller Warm',
    description: 'Intimate, human, smiling cadence (ideal for product storytelling).',
    baseRate: 0.96,
    basePitch: 0.98,
    volume: 0.9,
    preferredKeywords: ['Samantha', 'Daniel', 'Natural', 'Google US English', 'Aaron'],
  },
  minimalist_narrator: {
    id: 'minimalist_narrator',
    label: 'Minimalist Narrator',
    description: 'Calm, ultra-clean studio precision with gentle pauses.',
    baseRate: 0.9,
    basePitch: 0.92,
    volume: 0.85,
    preferredKeywords: ['Oliver', 'Arthur', 'Google UK English Male', 'Alex'],
  },
  optimistic_founder: {
    id: 'optimistic_founder',
    label: 'Optimistic Founder',
    description: 'Bright, energetic, forward-leaning momentum for launches.',
    baseRate: 1.05,
    basePitch: 1.06,
    volume: 0.92,
    preferredKeywords: ['Google US English', 'Karen', 'Moira', 'Samantha'],
  },
  documentary_deep: {
    id: 'documentary_deep',
    label: 'Documentary Deep',
    description: 'Grounded, resonant, measured pacing for epic reveals.',
    baseRate: 0.84,
    basePitch: 0.78,
    volume: 0.92,
    preferredKeywords: ['Daniel', 'Google UK English Male', 'Fred', 'Arthur'],
  },
  playful_guide: {
    id: 'playful_guide',
    label: 'Playful Guide',
    description: 'Light, nimble, charming warmth for interactive explainers.',
    baseRate: 1.08,
    basePitch: 1.14,
    volume: 0.88,
    preferredKeywords: ['Tessa', 'Samantha', 'Victoria', 'Google UK English Female'],
  },
  crisp_broadcast: {
    id: 'crisp_broadcast',
    label: 'Crisp Broadcast',
    description: 'Articulate, high-tempo clarity for kinetic typography reels.',
    baseRate: 1.12,
    basePitch: 1.0,
    volume: 0.9,
    preferredKeywords: ['Google US English', 'Alex', 'Rishi'],
  },
};

export const VOICE_FLAVOR_LIST: VoiceFlavorProfile[] = Object.values(VOICE_FLAVORS);

export class MovenVoiceEngine {
  private flavor: VoiceFlavorId = 'storyteller_warm';
  private enabled = false;
  private firedIds: Set<string> = new Set();

  setFlavor(flavor: VoiceFlavorId): void {
    this.flavor = flavor;
  }

  getFlavor(): VoiceFlavorId {
    return this.flavor;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.stop();
  }

  reset(): void {
    this.firedIds.clear();
    this.stop();
  }

  stop(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Safe no-op in sandboxed contexts
    }
  }

  private pickVoice(profile: VoiceFlavorProfile): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;
    for (const kw of profile.preferredKeywords) {
      const match = voices.find((v) => v.name.toLowerCase().includes(kw.toLowerCase()));
      if (match) return match;
    }
    return voices.find((v) => v.lang.startsWith('en')) ?? voices[0];
  }

  speak(text: string, emphasis: VoiceCue['emphasis'] = 'warm', overrideFlavor?: VoiceFlavorId): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const profile = VOICE_FLAVORS[overrideFlavor ?? this.flavor];
      const utter = new SpeechSynthesisUtterance(text);
      const voice = this.pickVoice(profile);
      if (voice) utter.voice = voice;

      let rate = profile.baseRate;
      let pitch = profile.basePitch;
      if (emphasis === 'bright') {
        rate *= 1.06;
        pitch *= 1.05;
      } else if (emphasis === 'tense') {
        rate *= 0.88;
        pitch *= 0.9;
      } else if (emphasis === 'triumphant') {
        rate *= 0.98;
        pitch *= 1.08;
      } else if (emphasis === 'calm') {
        rate *= 0.92;
        pitch *= 0.96;
      }

      utter.rate = Math.max(0.6, Math.min(1.5, rate));
      utter.pitch = Math.max(0.5, Math.min(1.6, pitch));
      utter.volume = profile.volume;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore synthesis restrictions cleanly
    }
  }

  /**
   * Poll voice cues deterministically as timeline advances between prevTime and currTime.
   */
  tick(cues: VoiceCue[], prevTime: number, currTime: number): void {
    if (!this.enabled) return;
    if (currTime < prevTime) {
      this.reset();
      return;
    }
    for (let i = 0; i < cues.length; i++) {
      const cue = cues[i];
      if (!this.firedIds.has(cue.id) && cue.start >= prevTime - 0.05 && cue.start <= currTime + 0.05) {
        this.firedIds.add(cue.id);
        this.speak(cue.text, cue.emphasis, cue.flavor);
      }
    }
  }
}
