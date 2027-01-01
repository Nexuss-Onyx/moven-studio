/**
 * SRT / VTT Caption Importer, Formatter & Active-Word Sync Helpers (`WP-S2-6`)
 */

import type { CaptionCue, CaptionWordTiming } from '../mv/v2/schema';

function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, '0');
}

function pad3(n: number): string {
  return String(Math.floor(n)).padStart(3, '0');
}

export function formatTimestamp(sec: number, separator: ',' | '.' = '.'): string {
  const clamped = Math.max(0, Number.isFinite(sec) ? sec : 0);
  const totalMs = Math.round(clamped * 1000);
  const hrs = Math.floor(totalMs / 3_600_000);
  const mins = Math.floor((totalMs % 3_600_000) / 60_000);
  const secs = Math.floor((totalMs % 60_000) / 1000);
  const ms = totalMs % 1000;
  return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}${separator}${pad3(ms)}`;
}

export function parseTimestamp(raw: string): number {
  const clean = raw.trim().replace(',', '.');
  const m = clean.match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/);
  if (!m) return NaN;
  const hrs = m[1] ? Number(m[1]) : 0;
  const mins = Number(m[2]);
  const secs = Number(m[3]);
  return hrs * 3600 + mins * 60 + secs;
}

/**
 * Evenly distribute word timings inside a cue when explicit wordTimings[] are absent.
 */
export function synthesizeWordTimings(text: string, startSec: number, endSec: number): CaptionWordTiming[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const dur = Math.max(0.05, endSec - startSec);
  const weights = words.map((w) => Math.max(1, w.replace(/[^a-zA-Z0-9]/g, '').length));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let cursor = startSec;
  return words.map((word, idx) => {
    const share = (weights[idx] / totalWeight) * dur;
    const wStart = cursor;
    const wEnd = idx === words.length - 1 ? endSec : cursor + share;
    cursor = wEnd;
    return { word, startSec: wStart, endSec: wEnd };
  });
}

export function parseSrtOrVtt(input: string): CaptionCue[] {
  const normalized = input.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/^\uFEFF/, '');
  const withoutHeader = normalized.replace(/^WEBVTT[^\n]*\n+/, '').trim();
  if (!withoutHeader) return [];

  const blocks = withoutHeader.split(/\n{2,}/);
  const cues: CaptionCue[] = [];
  blocks.forEach((block, idx) => {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('NOTE'));
    if (lines.length === 0) return;

    const timingIdx = lines.findIndex((l) => l.includes('-->'));
    if (timingIdx < 0) return;
    const [rawStart, rawEndPart] = lines[timingIdx].split('-->');
    const rawEnd = (rawEndPart ?? '').trim().split(/\s+/)[0];
    const startSec = parseTimestamp(rawStart);
    const endSec = parseTimestamp(rawEnd);
    if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || endSec <= startSec) return;

    const text = lines
      .slice(timingIdx + 1)
      .join(' ')
      .replace(/<[^>]+>/g, '')
      .trim();
    if (!text) return;

    const explicitId = timingIdx > 0 ? lines[0] : `cue-${idx + 1}`;
    cues.push({
      id: explicitId,
      startSec: Math.round(startSec * 1000) / 1000,
      endSec: Math.round(endSec * 1000) / 1000,
      text,
      words: synthesizeWordTimings(text, startSec, endSec),
    });
  });

  return cues;
}

export function formatCuesToSrt(cues: CaptionCue[]): string {
  return cues
    .map(
      (c, i) =>
        `${i + 1}\n${formatTimestamp(c.startSec, ',')} --> ${formatTimestamp(c.endSec, ',')}\n${c.text}`,
    )
    .join('\n\n')
    .concat(cues.length > 0 ? '\n' : '');
}

export function formatCuesToVtt(cues: CaptionCue[]): string {
  const body = cues
    .map((c) => `${formatTimestamp(c.startSec, '.')} --> ${formatTimestamp(c.endSec, '.')}\n${c.text}`)
    .join('\n\n');
  return `WEBVTT\n\n${body}${cues.length > 0 ? '\n' : ''}`;
}

export function cuesFromWordTimings(
  wordTimings: CaptionWordTiming[],
  maxWordsPerCue = 6,
): CaptionCue[] {
  if (!wordTimings.length) return [];
  const cues: CaptionCue[] = [];
  for (let i = 0; i < wordTimings.length; i += maxWordsPerCue) {
    const slice = wordTimings.slice(i, i + maxWordsPerCue);
    const startSec = slice[0].startSec;
    const endSec = slice[slice.length - 1].endSec;
    cues.push({
      id: `cue-${cues.length + 1}`,
      startSec,
      endSec,
      text: slice.map((w) => w.word).join(' '),
      words: slice,
    });
  }
  return cues;
}

export function findActiveCaptionCue(cues: CaptionCue[], timeSec: number): {
  cue: CaptionCue;
  activeWordIndex: number;
} | null {
  for (const cue of cues) {
    if (timeSec >= cue.startSec && timeSec <= cue.endSec) {
      const words = cue.words ?? synthesizeWordTimings(cue.text, cue.startSec, cue.endSec);
      let activeWordIndex = -1;
      for (let i = 0; i < words.length; i++) {
        if (timeSec >= words[i].startSec && timeSec <= words[i].endSec) {
          activeWordIndex = i;
          break;
        }
      }
      if (activeWordIndex === -1 && words.length > 0 && timeSec >= cue.startSec) {
        activeWordIndex = words.length - 1;
      }
      return { cue: { ...cue, words }, activeWordIndex };
    }
  }
  return null;
}
