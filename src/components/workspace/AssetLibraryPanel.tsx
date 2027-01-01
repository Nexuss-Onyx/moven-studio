import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Film,
  HardDrive,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  Music,
  Palette,
  Pin,
  Search,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { extractLutSwatches, parseCubeLut } from '../../engine/render/lut';
import type { MvV2AssetKind } from '../../engine/mv/v2/schema';
import {
  deleteLockerBlobApi,
  gcLockerBlobsApi,
  listLockerBlobsApi,
  pinLockerAssetApi,
  searchAssetsApi,
  uploadLockerFileApi,
  type LockerBlobRecord,
  type MovenAssetResource,
} from '../../services/assetsApi';

type AssetTab = 'all' | 'image' | 'video' | 'svg' | 'audio' | 'lut' | 'font' | 'locker';

export interface AssetLibraryPanelProps {
  onBindToSlot?: (entry: { sha256: string; kind: MvV2AssetKind; localUri: string; label: string }) => void;
  compact?: boolean;
}

const TABS: Array<{ id: AssetTab; label: string; icon: typeof Layers }> = [
  { id: 'all', label: 'All', icon: Layers },
  { id: 'image', label: 'Images', icon: ImageIcon },
  { id: 'video', label: 'Video', icon: Film },
  { id: 'svg', label: 'Vectors', icon: Sparkles },
  { id: 'audio', label: 'Audio', icon: Music },
  { id: 'lut', label: 'LUTs', icon: Palette },
  { id: 'font', label: 'Fonts', icon: Type },
  { id: 'locker', label: 'Locker', icon: Lock },
];

const CURATED_GENERATORS: Array<{
  id: string;
  label: string;
  kind: MvV2AssetKind;
  genType: 'lut' | 'sfx' | 'background' | 'overlay' | 'displacement';
  genId: string;
  detail: string;
}> = [
  { id: 'gen-lut-cinema', label: 'Teal & Orange Cinema LUT', kind: 'lut', genType: 'lut', genId: 'teal-orange-cinema', detail: '33³ .cube film grade' },
  { id: 'gen-lut-kodak', label: 'Warm Editorial Print LUT', kind: 'lut', genType: 'lut', genId: 'warm-editorial', detail: '33³ .cube daylight print' },
  { id: 'gen-sfx-whoosh', label: 'Transition Whoosh WAV', kind: 'audio_sfx', genType: 'sfx', genId: 'whoosh', detail: '48 kHz stereo sweep' },
  { id: 'gen-sfx-chime', label: 'Resolution Chime WAV', kind: 'audio_sfx', genType: 'sfx', genId: 'chime', detail: 'Warm harmonic bell' },
  { id: 'gen-overlay-leak', label: 'Optical Light Leak SVG', kind: 'overlay', genType: 'overlay', genId: 'light-leak', detail: 'Procedural screen overlay' },
  { id: 'gen-disp-wave', label: 'Ripple Displacement SVG', kind: 'displacement', genType: 'displacement', genId: 'water', detail: 'Deterministic distortion map' },
];

function detectUploadKind(file: File): MvV2AssetKind {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  if (name.endsWith('.cube') || name.endsWith('.3dl')) return 'lut';
  if (name.endsWith('.svg') || type === 'image/svg+xml') return 'svg';
  if (type.startsWith('video/') || name.endsWith('.mp4') || name.endsWith('.webm') || name.endsWith('.mov')) return 'video';
  if (type.startsWith('audio/') || name.endsWith('.wav') || name.endsWith('.mp3') || name.endsWith('.ogg') || name.endsWith('.m4a')) {
    if (name.includes('amb') || name.includes('room') || name.includes('rain')) return 'audio_ambience';
    if (name.includes('voice') || name.includes('vo') || name.includes('narr')) return 'audio_voice';
    if (name.includes('sfx') || name.includes('hit') || name.includes('whoosh') || name.includes('click')) return 'audio_sfx';
    return 'audio_music';
  }
  if (name.endsWith('.woff2') || name.endsWith('.woff') || name.endsWith('.ttf') || name.endsWith('.otf')) return 'font';
  return 'image';
}

function mapResourceToLockerKind(r: MovenAssetResource): MvV2AssetKind {
  const k = `${r.kind} ${r.category} ${r.subcategory}`.toLowerCase();
  if (k.includes('lut') || k.includes('cube')) return 'lut';
  if (k.includes('font')) return 'font';
  if (k.includes('video') || k.includes('b-roll') || k.includes('stock_video')) return 'video';
  if (k.includes('svg') || k.includes('vector') || k.includes('icon')) return 'svg';
  if (k.includes('sfx') || k.includes('foley')) return 'audio_sfx';
  if (k.includes('amb')) return 'audio_ambience';
  if (k.includes('music') || k.includes('audio')) return 'audio_music';
  if (k.includes('overlay') || k.includes('grain') || k.includes('leak')) return 'overlay';
  if (k.includes('displacement')) return 'displacement';
  return 'image';
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function triggerTextDownload(filename: string, content: string, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function LutSwatchStrip({ sha256 }: { sha256: string }) {
  const [swatches, setSwatches] = useState<string[] | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`/api/v1/locker/${sha256}`)
      .then((r) => (r.ok ? r.text() : ''))
      .then((text) => {
        if (!alive || !text) return;
        const parsed = parseCubeLut(text, `preview-${sha256}`);
        if (parsed) setSwatches(extractLutSwatches(parsed));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [sha256]);

  if (!swatches?.length) {
    return (
      <div className="flex h-16 w-full items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--surface)] font-mono-code text-[10.5px] text-[var(--ink-subtle)]">
        3D .cube LUT
      </div>
    );
  }

  return (
    <div className="flex h-16 w-full overflow-hidden rounded-[10px] border border-[var(--border)]">
      {swatches.map((hex, i) => (
        <div
          key={`${hex}-${i}`}
          title={hex}
          className="h-full flex-1"
          style={{ backgroundColor: hex }}
        />
      ))}
    </div>
  );
}

export function AssetLibraryPanel({ onBindToSlot, compact = false }: AssetLibraryPanelProps) {
  const [tab, setTab] = useState<AssetTab>('all');
  const [query, setQuery] = useState('');
  const [catalog, setCatalog] = useState<MovenAssetResource[]>([]);
  const [lockerItems, setLockerItems] = useState<LockerBlobRecord[]>([]);
  const [lockerBytes, setLockerBytes] = useState(0);
  const [pinnedCount, setPinnedCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadLocker = useCallback(async () => {
    try {
      const res = await listLockerBlobsApi();
      setLockerItems(res.items);
      setLockerBytes(res.totalBytes);
      setPinnedCount(res.pinnedCount);
    } catch {
      // Locker endpoint unavailable in static-only preview
    }
  }, []);

  const loadCatalog = useCallback(async (q: string, activeTab: AssetTab) => {
    if (activeTab === 'locker') return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const kindMap: Record<AssetTab, string | undefined> = {
        all: undefined,
        image: 'image',
        video: 'video',
        svg: 'svg',
        audio: 'audio',
        lut: 'lut',
        font: 'font',
        locker: undefined,
      };
      const res = await searchAssetsApi({
        q: q.trim() || undefined,
        kind: kindMap[activeTab],
        limit: 24,
      });
      setCatalog(res.items);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to search asset catalog.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLocker();
  }, [loadLocker]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadCatalog(query, tab);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query, tab, loadCatalog]);

  const handleUploadFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (!list.length) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setBusyId('upload');
    try {
      let uploaded = 0;
      for (const file of list) {
        const buf = await file.arrayBuffer();
        const bytes = new Uint8Array(buf);
        let binary = '';
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
          binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
        }
        const b64 = btoa(binary);
        const kind = detectUploadKind(file);
        const entry = await uploadLockerFileApi({
          kind,
          filename: file.name,
          mimeType: file.type || undefined,
          dataBase64: b64,
        });
        uploaded++;
        onBindToSlot?.({
          sha256: entry.sha256,
          kind: entry.kind,
          localUri: entry.localUri,
          label: file.name,
        });
      }
      await loadLocker();
      setTab('locker');
      setStatusMsg(`Pinned ${uploaded} local file${uploaded === 1 ? '' : 's'} into the offline locker.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePinGenerator = async (gen: (typeof CURATED_GENERATORS)[number]) => {
    setBusyId(gen.id);
    setErrorMsg(null);
    try {
      const entry = await pinLockerAssetApi({
        kind: gen.kind,
        generator: { type: gen.genType, id: gen.genId },
        slotId: gen.genId,
        pinned: true,
      });
      await loadLocker();
      setStatusMsg(`Pinned "${gen.label}" (${entry.sha256.slice(0, 8)}).`);
      onBindToSlot?.({
        sha256: entry.sha256,
        kind: entry.kind,
        localUri: entry.localUri,
        label: gen.label,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to pin procedural asset.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePinResource = async (item: MovenAssetResource) => {
    const targetUrl = item.downloadUrl || item.url;
    if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
      setErrorMsg(`"${item.name}" is a catalog reference without a direct download URL.`);
      return;
    }
    setBusyId(item.id);
    setErrorMsg(null);
    try {
      const entry = await pinLockerAssetApi({
        kind: mapResourceToLockerKind(item),
        url: targetUrl,
        provider: item.source || 'catalog',
        pinned: true,
        license: {
          id: item.license || 'CC0-1.0',
          sourceUrl: item.url,
          attributionRequired: /cc[-\s]?by/i.test(item.license || ''),
        },
      });
      await loadLocker();
      setStatusMsg(`Pinned "${item.name}" locally (${entry.sha256.slice(0, 8)}).`);
      onBindToSlot?.({
        sha256: entry.sha256,
        kind: entry.kind,
        localUri: entry.localUri,
        label: item.name,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to pin resource.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteBlob = async (sha256: string) => {
    setBusyId(sha256);
    setErrorMsg(null);
    try {
      await deleteLockerBlobApi(sha256);
      await loadLocker();
      setStatusMsg(`Removed ${sha256.slice(0, 8)} from locker.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleGc = async () => {
    setBusyId('gc');
    setErrorMsg(null);
    try {
      const res = await gcLockerBlobsApi();
      await loadLocker();
      setStatusMsg(`Cleared ${res.evictedCount} unpinned cache item${res.evictedCount === 1 ? '' : 's'} (${formatBytes(res.freedBytes)} freed).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Cache cleanup failed.');
    } finally {
      setBusyId(null);
    }
  };

  const filteredLocker = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lockerItems.filter((item) => {
      if (!q) return true;
      return (
        item.sha256.includes(q) ||
        item.kind.toLowerCase().includes(q) ||
        item.provider.toLowerCase().includes(q) ||
        item.license.id.toLowerCase().includes(q)
      );
    });
  }, [lockerItems, query]);

  const handleDownloadCredits = (format: 'json' | 'md') => {
    if (format === 'json') {
      const payload = lockerItems.map((i) => ({
        sha256: i.sha256,
        kind: i.kind,
        provider: i.provider,
        licenseId: i.license.id,
        author: i.license.author ?? '',
        sourceUrl: i.license.sourceUrl ?? i.sourceUrl ?? '',
        attributionRequired: i.license.attributionRequired,
        attributionText: i.license.attributionText ?? `${i.provider} [${i.license.id}]`,
      }));
      triggerTextDownload('credits.json', JSON.stringify(payload, null, 2), 'application/json');
    } else {
      const lines = [
        '# Moven Studio — Asset Credits',
        '',
        '| SHA-256 | Kind | Provider | License | Attribution |',
        '|---|---|---|---|---|',
        ...lockerItems.map(
          (i) =>
            `| \`${i.sha256.slice(0, 12)}\` | ${i.kind} | ${i.provider} | ${i.license.id} | ${i.license.attributionRequired ? 'Required' : 'Optional'} |`,
        ),
        '',
      ];
      triggerTextDownload('credits.md', lines.join('\n'), 'text/markdown');
    }
  };

  return (
    <div
      className={`flex flex-1 flex-col gap-5 ${compact ? 'p-3' : 'p-5 sm:p-8'}`}
      data-testid="asset-library-panel"
    >
      {/* Header */}
      {!compact && (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-code text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--accent)]">
              Media &amp; Offline Locker
            </p>
            <h2
              className="font-display mt-1 text-[30px] font-normal leading-[1.08] text-[var(--ink)] sm:text-[36px]"
              style={{ letterSpacing: '-0.028em' }}
            >
              Assets &amp; Audio
            </h2>
            <p className="mt-1.5 text-[14px] text-[var(--ink-muted)]">
              Search, upload, and pin verified media locally so every export renders offline.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 font-mono-code text-[11px] text-[var(--ink-muted)]">
              <HardDrive className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{pinnedCount} pinned · {formatBytes(lockerBytes)}</span>
            </span>
            <button
              type="button"
              onClick={() => handleDownloadCredits('md')}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-[12px] font-medium text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>credits.md</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadCredits('json')}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 text-[12px] font-medium text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>credits.json</span>
            </button>
          </div>
        </div>
      )}

      {/* Search + Upload Dropzone */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--ink-subtle)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search images, B-roll video, sanitized SVGs, WAV SFX, .cube LUTs, fonts…"
            aria-label="Search assets"
            className="h-10 w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] pr-3 pl-9 text-[13.5px] text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            if (e.dataTransfer.files?.length) void handleUploadFiles(e.dataTransfer.files);
          }}
          className={`flex items-center gap-2 rounded-[10px] border border-dashed px-3 transition-colors ${
            dragActive
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-[var(--border-strong)] bg-[var(--surface-elevated)]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/*,audio/*,.svg,.cube,.3dl,.woff2,.woff,.ttf,.otf"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) void handleUploadFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={busyId === 'upload'}
            className="inline-flex h-10 cursor-pointer items-center gap-2 px-1 text-[13px] font-medium text-[var(--ink)] hover:text-[var(--accent)] disabled:opacity-60"
          >
            {busyId === 'upload' ? (
              <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
            ) : (
              <Upload className="h-4 w-4 text-[var(--accent)]" />
            )}
            <span>Upload &amp; Pin</span>
          </button>
          {tab === 'locker' && (
            <button
              type="button"
              onClick={handleGc}
              disabled={busyId === 'gc'}
              className="ml-1 cursor-pointer rounded-[7px] border border-[var(--border)] px-2 py-1 text-[11.5px] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
            >
              Clean Cache
            </button>
          )}
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Asset categories">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] border px-3 text-[12px] font-medium transition-colors ${
                active
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]'
                  : 'border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>{t.label}</span>
              {t.id === 'locker' && lockerItems.length > 0 && (
                <span className="font-mono-code text-[10.5px] opacity-80">{lockerItems.length}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Feedback messages */}
      {statusMsg && (
        <div className="flex items-center gap-2 rounded-[10px] border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 py-2 text-[12.5px] text-[var(--ink)]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-[10px] border border-red-500/35 bg-red-500/10 px-3 py-2 text-[12.5px] text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Content Grid */}
      {tab === 'locker' ? (
        filteredLocker.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-[var(--border)] bg-[var(--surface-elevated)] py-14 text-center">
            <Lock className="h-7 w-7 text-[var(--accent)]" strokeWidth={1.6} />
            <p className="font-display mt-3 text-[22px] text-[var(--ink)]">Locker is empty</p>
            <p className="mt-1 max-w-[360px] text-[13.5px] text-[var(--ink-muted)]">
              Upload local images, video, WAV stems, SVGs, or .cube LUTs — or pin procedural assets from the catalog.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredLocker.map((blob) => (
              <article
                key={blob.sha256}
                className="flex flex-col justify-between gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5"
              >
                <div className="flex flex-col gap-2.5">
                  {/* Inline Preview */}
                  {blob.kind === 'image' && (
                    <img
                      src={`/api/v1/locker/${blob.sha256}`}
                      alt={blob.provider}
                      className="h-28 w-full rounded-[10px] border border-[var(--border)] object-cover"
                    />
                  )}
                  {blob.kind === 'video' && (
                    <video
                      src={`/api/v1/locker/${blob.sha256}`}
                      controls
                      preload="metadata"
                      className="h-28 w-full rounded-[10px] border border-[var(--border)] bg-black object-cover"
                    />
                  )}
                  {(blob.kind === 'svg' || blob.kind === 'overlay' || blob.kind === 'displacement') && (
                    <div className="flex h-24 w-full items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-2">
                      <img
                        src={`/api/v1/locker/${blob.sha256}`}
                        alt={blob.provider}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  )}
                  {blob.kind === 'lut' && <LutSwatchStrip sha256={blob.sha256} />}
                  {blob.kind.startsWith('audio_') && (
                    <audio
                      src={`/api/v1/locker/${blob.sha256}`}
                      controls
                      preload="none"
                      className="w-full"
                    />
                  )}

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-mono-code text-[11px] font-bold text-[var(--accent)]">
                        {blob.kind.toUpperCase()} · {blob.sha256.slice(0, 10)}
                      </p>
                      <p className="truncate text-[13px] font-semibold text-[var(--ink)]">
                        {blob.provider}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono-code text-[10px] text-[var(--ink-muted)]">
                      {blob.license.id}
                    </span>
                  </div>

                  <p className="font-mono-code text-[11px] text-[var(--ink-subtle)]">
                    {formatBytes(blob.bytes)}
                    {blob.width && blob.height ? ` · ${blob.width}×${blob.height}` : ''}
                    {blob.durationSec !== undefined ? ` · ${blob.durationSec.toFixed(1)}s` : ''}
                    {blob.fps ? ` · ${blob.fps}fps` : ''}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--border)]/70 pt-2.5">
                  {onBindToSlot ? (
                    <button
                      type="button"
                      onClick={() =>
                        onBindToSlot({
                          sha256: blob.sha256,
                          kind: blob.kind,
                          localUri: `/api/v1/locker/${blob.sha256}`,
                          label: blob.provider,
                        })
                      }
                      className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[7px] bg-[var(--accent)] px-2.5 text-[11.5px] font-semibold text-[var(--on-accent)] hover:opacity-90"
                    >
                      <Pin className="h-3 w-3" />
                      <span>Bind</span>
                    </button>
                  ) : (
                    <span className="font-mono-code text-[10.5px] text-[var(--ink-subtle)]">
                      {blob.pinned ? 'Pinned offline' : 'Cached'}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteBlob(blob.sha256)}
                    disabled={busyId === blob.sha256}
                    aria-label={`Delete ${blob.sha256.slice(0, 8)}`}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[7px] border border-[var(--border)] text-[var(--ink-muted)] hover:border-red-500/50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )
      ) : (
        <div className="flex flex-col gap-6">
          {/* Curated Zero-Network Procedural Assets */}
          <div>
            <p className="mb-2.5 font-mono-code text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
              Procedural Studio Kits (Zero-Key · Instant Offline Pin)
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {CURATED_GENERATORS.filter(
                (g) => tab === 'all' || g.kind === tab || (tab === 'audio' && g.kind.startsWith('audio_')) || (tab === 'svg' && (g.kind === 'overlay' || g.kind === 'displacement')),
              ).map((gen) => (
                <div
                  key={gen.id}
                  className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-elevated)] p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[var(--ink)]">{gen.label}</p>
                    <p className="text-[11.5px] text-[var(--ink-muted)]">{gen.detail} · CC0-1.0</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePinGenerator(gen)}
                    disabled={busyId === gen.id}
                    className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-[8px] border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 text-[11.5px] font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--on-accent)] disabled:opacity-55"
                  >
                    {busyId === gen.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Pin className="h-3 w-3" />}
                    <span>Pin</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Search Catalog Results */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <p className="font-mono-code text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
                Asset Index Results
              </p>
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />}
            </div>
            {catalog.length === 0 ? (
              <div className="rounded-[14px] border border-dashed border-[var(--border)] bg-[var(--surface-elevated)] py-10 text-center text-[13px] text-[var(--ink-muted)]">
                No catalog entries matched your query. Try another search or upload a local file above.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {catalog.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between gap-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[13.5px] font-semibold text-[var(--ink)]">{item.name}</p>
                        <span className="shrink-0 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono-code text-[10px] text-[var(--ink-muted)]">
                          {item.license || 'Verify'}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[12px] leading-[1.45] text-[var(--ink-muted)]">
                        {item.description}
                      </p>
                      <p className="mt-2 font-mono-code text-[10.5px] text-[var(--ink-subtle)]">
                        {item.category} · {item.kind} · {item.source}
                      </p>
                    </div>
                    <div className="flex items-center justify-end gap-2 border-t border-[var(--border)]/70 pt-2">
                      <button
                        type="button"
                        onClick={() => handlePinResource(item)}
                        disabled={busyId === item.id}
                        className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[7px] border border-[var(--border)] px-2.5 text-[11.5px] font-medium text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-55"
                      >
                        {busyId === item.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Pin className="h-3 w-3" />}
                        <span>Pin</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
