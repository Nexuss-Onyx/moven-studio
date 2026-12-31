import type { GoogleGenAI } from '@google/genai';
import dns from 'node:dns/promises';
import net from 'node:net';
import { appendReport } from './reportStore.ts';

function isPrivateOrBlockedIp(ip: string): boolean {
  if (!net.isIP(ip)) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 127) return true; // loopback
    if (parts[0] === 10) return true; // 10.0.0.0/8
    if (parts[0] === 169 && parts[1] === 254) return true; // link-local metadata
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true; // 172.16.0.0/12
    if (parts[0] === 192 && parts[1] === 168) return true; // 192.168.0.0/16
    if (parts[0] === 0) return true;
  } else {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80:')) {
      return true;
    }
  }
  return false;
}

export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL supplied for research fetch.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are allowed.');
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host === 'metadata.google.internal' || host.endsWith('.local')) {
    throw new Error('Blocked private or loopback host.');
  }
  if (net.isIP(host)) {
    if (isPrivateOrBlockedIp(host)) {
      throw new Error('Blocked private or loopback IP address.');
    }
    return parsed;
  }
  const addrs = await dns.lookup(host, { all: true });
  if (addrs.length === 0 || addrs.some((a) => isPrivateOrBlockedIp(a.address))) {
    throw new Error('URL resolves to a private or blocked IP address.');
  }
  return parsed;
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function runStage3Research(
  deps: {
    ai: GoogleGenAI;
    ensureKeyConfigured: () => string | null;
    withRetry: <T>(fn: () => Promise<T>, maxAttempts?: number) => Promise<T>;
  },
  params: {
    sessionId: string;
    topic: string;
    sources?: string[];
    notes?: string;
    purpose?: string;
  }
): Promise<{
  markdown: string;
  reportPath: string;
  fetchedSources: Array<{ url: string; excerpt: string; error?: string }>;
}> {
  const keyErr = deps.ensureKeyConfigured();
  if (keyErr) {
    const err = new Error(keyErr) as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const topic = String(params.topic ?? '').trim();
  if (!topic) {
    const err = new Error('Research topic is required.') as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  // Optional SSRF-safe source fetch
  const fetchedSources: Array<{ url: string; excerpt: string; error?: string }> = [];
  const rawSources = Array.isArray(params.sources) ? params.sources.slice(0, 4) : [];
  for (const url of rawSources) {
    const trimmed = String(url ?? '').trim();
    if (!trimmed) continue;
    try {
      const safeUrl = await assertSafePublicUrl(trimmed);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(safeUrl.toString(), {
        signal: controller.signal,
        headers: { 'User-Agent': 'MovenStudioResearch/1.0' },
        redirect: 'error',
      }).finally(() => clearTimeout(timeout));
      if (!res.ok) {
        fetchedSources.push({ url: safeUrl.toString(), excerpt: '', error: `HTTP ${res.status}` });
        continue;
      }
      const text = await res.text();
      fetchedSources.push({
        url: safeUrl.toString(),
        excerpt: stripHtmlToText(text).slice(0, 1800),
      });
    } catch (err) {
      fetchedSources.push({
        url: trimmed,
        excerpt: '',
        error: err instanceof Error ? err.message : 'Unable to fetch source',
      });
    }
  }

  const sourceBlock = fetchedSources
    .filter((s) => s.excerpt)
    .map((s) => `SOURCE: ${s.url}\n${s.excerpt}`)
    .join('\n\n');

  const prompt = [
    `RESEARCH SUBJECT: ${topic}`,
    params.purpose ? `DELIVERY PURPOSE: ${params.purpose}` : '',
    params.notes ? `USER NOTES / DIRECTIVES:\n${params.notes}` : '',
    sourceBlock ? `FETCHED SOURCE EXCERPTS:\n${sourceBlock}` : '',
    `Produce a concise, verified Stage 3 cumulative research entry in markdown with:
- Verified Facts (bulleted, citing source URLs or noting primary grounding)
- Audience Truths & Authentic Details (sensory/human specifics that amplify story)
- Technicality Directive (${params.purpose === 'product_ad' ? 'Zero technical jargon — translate everything into felt human outcomes.' : 'Match audience clarity without filler.'})
Never invent statistics, never recommend runtimes or word counts.`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const interaction = await deps.withRetry(() =>
    deps.ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction:
        'You are the Moven Studio Stage 3 research director and factual grounding agent. Produce crisp markdown research entries grounded strictly in verified facts and provided sources.',
      input: prompt,
      tools: [{ type: 'google_search' }],
      generation_config: { thinking_level: 'high' },
      store: false,
    })
  );

  const entryMarkdown = interaction.output_text?.trim();
  if (!entryMarkdown) {
    throw new Error('Research agent returned empty output.');
  }

  const citations: Array<{ url: string; title?: string }> = [];
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url && !citations.some((c) => c.url === ann.url)) {
              citations.push({ url: ann.url, title: ann.title });
            }
          }
        }
      }
    }
  }

  const citationSection =
    citations.length > 0
      ? `\n\n#### Grounded Web Sources\n${citations.map((c) => `- [${c.title || c.url}](${c.url})`).join('\n')}`
      : '';
  const finalMarkdown = `${entryMarkdown}${citationSection}`;

  const turnRow = `| ${new Date().toISOString()} | ${topic.replace(/\|/g, '/').slice(0, 80)} | ${fetchedSources.filter((s) => s.excerpt).length} fetched + ${citations.length} web citations |`;
  const reportName = 'STAGE-3-Research-and-Information-Gathering.md';
  const appended = appendReport({
    sessionId: params.sessionId,
    name: reportName,
    markdown: `### Research Pass — ${new Date().toISOString()}\n\n${finalMarkdown}`,
    turnLogRow: turnRow,
  });

  return {
    markdown: finalMarkdown,
    reportPath: appended.path,
    fetchedSources,
  };
}
