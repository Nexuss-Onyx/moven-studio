import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clapperboard,
  FolderOpen,
  ImagePlus,
  Layers,
  Menu,
  Mic,
  Moon,
  Paperclip,
  Plus,
  Search,
  Sparkles,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { BrandMark } from '../landing/BrandMark';
import { SHOWCASE_ITEMS, type ShowcaseItem } from '../landing/data';
import { Stage1Workbench } from './Stage1Workbench';
import { buildMvsFromBrief } from '../../services/stage1Api';
import type { MvsDocument } from '../../engine/mvs';
import type { MvAspectRatio } from '../../engine/mv';

export type WorkspaceSection = 'new' | 'engine' | 'search' | 'films' | 'research' | 'assets';

interface DraftFilm {
  id: string;
  brief: string;
  scriptType: string;
  target: string;
  width: string;
  quantity?: number;
  attachments: string[];
  createdAt: string;
}

interface StudioEmptyStateProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onBackToLanding: () => void;
  onOpenUpgrade: () => void;
  initialPrompt?: string;
}

const SCRIPT_TYPES = ['Narrative', 'Descriptive', 'Expository', 'Persuasive'] as const;
const TARGET_OPTIONS = [
  { label: 'Product & Ads', value: 'Product & Ads' },
  { label: 'Lecture', value: 'Lecture & Lesson' },
  { label: 'Documentary', value: 'Documentary' },
  { label: 'Informative', value: 'Informative' },
] as const;
const WIDTH_OPTIONS = ['16:9', '9:16', '4:5', '1:1'] as const;
const QUANTITY_OPTIONS = [1, 2, 3, 4] as const;

function formatDraftMeta(d: Pick<DraftFilm, 'scriptType' | 'target' | 'width' | 'quantity'>): string {
  const parts: string[] = [];
  if (d.scriptType && d.scriptType !== 'Auto') parts.push(d.scriptType);
  if (d.target && d.target !== 'Auto') parts.push(d.target);
  if (d.width && d.width !== 'Auto') parts.push(d.width);
  const qty = d.quantity ?? 2;
  parts.push(`${qty} ${qty === 1 ? 'version' : 'versions'}`);
  return parts.join(' · ');
}

const PLACEHOLDERS = [
  'Direct a documentary about coastal geology...',
  'Score a calm product film for a precision analog camera...',
  'Follow morning light through a curved concrete atrium...',
  'Shape a quiet brand essay with continuous narration...',
];

const STARTER_CHIPS = [
  {
    label: 'Documentary essay',
    prompt:
      'A calm documentary essay on quiet coastal light, anchored by verified field notes and warm narration.',
    scriptType: 'Narrative',
    target: 'Documentary',
    width: '16:9',
  },
  {
    label: 'Product film',
    prompt:
      'Minimal daylight study of a precision matte-black cinema lens on travertine stone, with a steady measured pulse.',
    scriptType: 'Persuasive',
    target: 'Product & Ads',
    width: '16:9',
  },
  {
    label: 'Architectural study',
    prompt:
      'Track diagonal morning sunlight across a raw concrete museum atrium with natural room ambience and slow dissolves.',
    scriptType: 'Descriptive',
    target: 'Documentary',
    width: '16:9',
  },
  {
    label: 'Brand anthem',
    prompt:
      'Poetic eucalyptus mist fading into refined serif titles with continuous, unhurried breath-spaced voiceover.',
    scriptType: 'Expository',
    target: 'Informative',
    width: '4:5',
  },
];

const TEMPLATE_CATEGORIES = ['All', 'Documentary', 'Product film', 'Architecture', 'Sound design'];

const STORAGE_DRAFTS_KEY = 'moven_studio_workspace_drafts_v1';

function loadDrafts(): DraftFilm[] {
  try {
    const raw = localStorage.getItem(STORAGE_DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DraftFilm[]) : [];
  } catch {
    return [];
  }
}

export function StudioEmptyState({
  theme,
  onToggleTheme,
  onBackToLanding,
  onOpenUpgrade,
  initialPrompt = '',
}: StudioEmptyStateProps) {
  const [section, setSection] = useState<WorkspaceSection>('new');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [brief, setBrief] = useState(initialPrompt);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [popupPlacement, setPopupPlacement] = useState<'bottom' | 'top' | 'center'>('bottom');
  const [scriptType, setScriptType] = useState<string>('Auto');
  const [target, setTarget] = useState<string>('Auto');
  const [width, setWidth] = useState<string>('Auto');
  const [quantity, setQuantity] = useState<number>(2);
  const [attachments, setAttachments] = useState<string[]>([]);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [templateQuery, setTemplateQuery] = useState('');
  const [templateCategory, setTemplateCategory] = useState('All');
  const [browseAll, setBrowseAll] = useState(false);
  const [drafts, setDrafts] = useState<DraftFilm[]>(loadDrafts);
  const [justCreated, setJustCreated] = useState<DraftFilm | null>(null);
  const [activeMvs, setActiveMvs] = useState<MvsDocument | null>(null);
  const [activeAspect, setActiveAspect] = useState<MvAspectRatio>('16:9');
  const [micNote, setMicNote] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const plusBtnRef = useRef<HTMLButtonElement | null>(null);
  const composerRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPlaceholderIdx((prev) => (prev + 1) % PLACEHOLDERS.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DRAFTS_KEY, JSON.stringify(drafts));
    } catch {
      // Ignore storage errors
    }
  }, [drafts]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      const targetEl = e.target as Element | null;
      if (targetEl?.closest?.('[data-preserve-composer="true"]')) return;
      if (composerRef.current && !composerRef.current.contains(e.target as Node)) {
        setOptionsOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOptionsOpen(false);
    };
    const updatePlacement = () => {
      if (!plusBtnRef.current) return;
      const rect = plusBtnRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      const needed = 385;
      if (spaceBelow >= needed) {
        setPopupPlacement('bottom');
      } else if (spaceAbove >= needed) {
        setPopupPlacement('top');
      } else {
        setPopupPlacement('center');
      }
    };
    if (optionsOpen) updatePlacement();
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', updatePlacement);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', updatePlacement);
    };
  }, [optionsOpen]);

  const allTemplates = useMemo<ShowcaseItem[]>(
    () => [...SHOWCASE_ITEMS],
    []
  );

  const filteredTemplates = useMemo(() => {
    const q = templateQuery.trim().toLowerCase();
    const list = allTemplates.filter((item) => {
      const catOk = templateCategory === 'All' || item.category === templateCategory;
      const qOk =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q);
      return catOk && qOk;
    });
    return browseAll ? list : list.slice(0, 4);
  }, [allTemplates, templateCategory, templateQuery, browseAll]);

  const handleApplyTemplate = (item: ShowcaseItem) => {
    setSection('new');
    setBrief(`${item.title}: ${item.summary}`);
    const matchWidth = WIDTH_OPTIONS.find((w) => item.spec.includes(w));
    setWidth(matchWidth ?? 'Auto');
    setJustCreated(null);
    window.setTimeout(() => {
      textareaRef.current?.focus();
      textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleAttachFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setAttachments((prev) => Array.from(new Set([...prev, ...files.map((f) => f.name)])));
    e.target.value = '';
  };

  const hasCustomOptions =
    scriptType !== 'Auto' || target !== 'Auto' || width !== 'Auto' || quantity !== 2;

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = brief.trim();
    if (!trimmed) {
      textareaRef.current?.focus();
      return;
    }
    const created: DraftFilm = {
      id: `film-${Date.now()}`,
      brief: trimmed,
      scriptType,
      target,
      width,
      quantity,
      attachments: [...attachments],
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    const generatedMvs = buildMvsFromBrief({
      brief: trimmed,
      scriptType,
      target,
    });
    const chosenAspect: MvAspectRatio =
      width === '9:16' || width === '1:1' || width === '4:5' ? width : '16:9';
    setActiveMvs(generatedMvs);
    setActiveAspect(chosenAspect);
    setDrafts((prev) => [created, ...prev]);
    setJustCreated(created);
    setBrief('');
    setAttachments([]);
    setOptionsOpen(false);
    setSection('engine');
  };

  const navItems: Array<{ id: WorkspaceSection; label: string; icon: typeof Plus }> = [
    { id: 'new', label: 'New', icon: Plus },
    { id: 'engine', label: 'Engine', icon: Clapperboard },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'films', label: 'Films', icon: FolderOpen },
    { id: 'research', label: 'Ledger', icon: BookOpen },
    { id: 'assets', label: 'Assets', icon: Layers },
  ];

  const atmosphereStyle =
    theme === 'light'
      ? {
          background:
            'radial-gradient(ellipse 75% 58% at 18% 12%, rgba(26, 92, 69, 0.14) 0%, rgba(26, 92, 69, 0) 62%), radial-gradient(ellipse 68% 54% at 86% 18%, rgba(154, 198, 174, 0.28) 0%, rgba(154, 198, 174, 0) 60%), radial-gradient(ellipse 80% 62% at 52% 68%, rgba(226, 214, 191, 0.56) 0%, rgba(247, 245, 240, 0) 70%), linear-gradient(180deg, #f3f0e8 0%, #eef2ee 48%, #e8ece7 100%)',
        }
      : {
          background:
            'radial-gradient(ellipse 75% 58% at 18% 12%, rgba(94, 201, 154, 0.18) 0%, rgba(94, 201, 154, 0) 62%), radial-gradient(ellipse 68% 54% at 84% 18%, rgba(26, 92, 69, 0.32) 0%, rgba(26, 92, 69, 0) 62%), radial-gradient(ellipse 82% 58% at 52% 76%, rgba(19, 38, 31, 0.65) 0%, rgba(11, 14, 13, 0) 72%), linear-gradient(180deg, #0b0e0d 0%, #0e1512 52%, #0b0e0d 100%)',
        };

  return (
    <div className="flex min-h-screen w-full bg-[var(--surface)] text-[var(--ink)]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Left Sidebar Rail (Lovable rhythm, Moven Studio craft) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[252px] shrink-0 flex-col justify-between border-r border-[var(--border)] bg-[var(--bg)] p-3.5 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0 shadow-stage' : '-translate-x-full'
        }`}
        style={{ transitionTimingFunction: 'var(--ease-ui)' }}
      >
        <div className="flex flex-col gap-3">
          {/* Top Brand + Return to Landing */}
          <div className="flex items-center justify-between px-1.5 pt-0.5">
            <button
              type="button"
              onClick={onBackToLanding}
              title="Back to landing page"
              className="inline-flex cursor-pointer items-center gap-2 text-[var(--ink)] transition-colors duration-200 hover:text-[var(--accent)]"
            >
              <BrandMark className="h-6 w-6" />
              <span className="font-mono-code text-[12px] font-bold uppercase tracking-[0.06em]">
                Moven
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface)] lg:hidden"
            >
              <X className="h-4 w-4" strokeWidth={1.7} />
            </button>
          </div>

          {/* Workspace Selector */}
          <div className="flex items-center justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-2 shadow-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] text-[11px] font-bold text-[var(--on-accent)]"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                M
              </span>
              <span className="truncate text-[13px] font-semibold text-[var(--ink)]">
                Moven Studio
              </span>
            </div>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--ink-subtle)]" strokeWidth={1.8} />
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Workspace navigation" className="mt-1 flex flex-col gap-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`flex h-9 w-full cursor-pointer items-center justify-between rounded-[10px] px-3 text-[13.5px] font-medium transition-colors duration-200 ${
                    isActive
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold'
                      : 'text-[var(--ink-muted)] hover:bg-[var(--surface)]/70 hover:text-[var(--ink)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={isActive ? 2 : 1.6} />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'films' && drafts.length > 0 && (
                    <span className="font-mono-code text-[11px] text-[var(--accent)]">
                      {drafts.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar Controls & Upgrade Card */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onOpenUpgrade}
            className="group flex w-full cursor-pointer items-center justify-between rounded-[14px] border border-[var(--border)] bg-[var(--surface-elevated)] p-3 text-left transition-colors duration-200 hover:border-[var(--accent)]"
          >
            <div>
              <p className="text-[13px] font-semibold text-[var(--ink)]">Director Plan</p>
              <p className="mt-0.5 text-[11.5px] text-[var(--ink-subtle)]">
                Unlock higher-quality renders &amp; cloud ledger
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)] transition-colors duration-200 group-hover:bg-[var(--accent)] group-hover:text-[var(--on-accent)]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
            </span>
          </button>

          <div className="flex items-center justify-between px-1 pt-1">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12px] font-medium text-[var(--ink-muted)] transition-colors duration-200 hover:bg-[var(--surface)] hover:text-[var(--ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>Site</span>
            </button>

            <button
              type="button"
              data-preserve-composer="true"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'Switch to night mode' : 'Switch to day mode'}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] text-[var(--ink-muted)] transition-colors duration-200 hover:border-[var(--border-strong)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
            >
              {theme === 'light' ? (
                <Moon className="h-3.5 w-3.5" strokeWidth={1.7} />
              ) : (
                <Sun className="h-3.5 w-3.5" strokeWidth={1.7} />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Inset Atmospheric Workspace Panel */}
      <main className="flex min-w-0 flex-1 flex-col p-2 sm:p-3">
        <div
          className="relative flex flex-1 flex-col overflow-hidden rounded-[20px] border border-[var(--border)] shadow-card"
          style={atmosphereStyle}
        >
          {/* Mobile top bar */}
          <div className="flex items-center justify-between px-4 pt-3.5 lg:hidden">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--bg-glass)] text-[var(--ink)] backdrop-blur-md"
            >
              <Menu className="h-4 w-4" strokeWidth={1.7} />
            </button>
            <span className="font-mono-code text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
              Moven Studio
            </span>
            <button
              type="button"
              data-preserve-composer="true"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'Switch to night mode' : 'Switch to day mode'}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-glass)] text-[var(--ink)] backdrop-blur-md"
            >
              {theme === 'light' ? (
                <Moon className="h-3.5 w-3.5" strokeWidth={1.7} />
              ) : (
                <Sun className="h-3.5 w-3.5" strokeWidth={1.7} />
              )}
            </button>
          </div>

          {section === 'engine' ? (
            <Stage1Workbench initialMvs={activeMvs} initialAspect={activeAspect} />
          ) : section === 'new' || section === 'search' ? (
            <>
              {/* Centered Empty State Composer Area */}
              <div className="relative z-20 flex flex-1 flex-col items-center justify-center px-5 pt-14 pb-12 sm:px-8 sm:pt-20 sm:pb-16">
                <div className="w-full max-w-[740px] text-center">
                  <h1
                    className="font-display text-balance text-[36px] font-normal leading-[1.08] text-[var(--ink)] sm:text-[48px]"
                    style={{ letterSpacing: '-0.032em' }}
                  >
                    What should we direct today?
                  </h1>

                  {/* Sleek Elevated Composer Card */}
                  <form
                    ref={composerRef}
                    onSubmit={handleSubmit}
                    className="relative z-30 mt-8 rounded-[20px] border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 text-left shadow-float transition-shadow duration-200 focus-within:border-[var(--accent)] sm:p-4"
                  >
                    <textarea
                      ref={textareaRef}
                      rows={2}
                      value={brief}
                      onChange={(e) => setBrief(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                          e.preventDefault();
                          handleSubmit();
                        }
                      }}
                      placeholder={PLACEHOLDERS[placeholderIdx]}
                      aria-label="Describe the film you want to make"
                      className="w-full resize-none bg-transparent px-1.5 py-1 text-[16px] leading-[1.55] text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:outline-none sm:text-[17px]"
                    />

                    {/* Attachment pills */}
                    {attachments.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 px-1">
                        {attachments.map((fileName) => (
                          <span
                            key={fileName}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[12px] text-[var(--ink-muted)]"
                          >
                            <Paperclip className="h-3 w-3" strokeWidth={1.7} />
                            <span className="max-w-[160px] truncate">{fileName}</span>
                            <button
                              type="button"
                              aria-label={`Remove ${fileName}`}
                              onClick={() =>
                                setAttachments((prev) => prev.filter((name) => name !== fileName))
                              }
                              className="cursor-pointer text-[var(--ink-subtle)] hover:text-[var(--ink)]"
                            >
                              <X className="h-3 w-3" strokeWidth={1.9} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Composer Bottom Action Bar */}
                    <div className="mt-3 flex items-center justify-between gap-2 pt-1">
                      <div className="relative flex min-w-0 flex-1 items-center gap-2">
                        <input
                          ref={mediaInputRef}
                          type="file"
                          accept="image/*,video/*"
                          multiple
                          className="hidden"
                          onChange={handleAttachFiles}
                        />
                        <input
                          ref={fileInputRef}
                          type="file"
                          multiple
                          className="hidden"
                          onChange={handleAttachFiles}
                        />
                        {/* Sleek square frosted-glass + trigger */}
                        <button
                          ref={plusBtnRef}
                          type="button"
                          onClick={() => {
                            if (!optionsOpen && plusBtnRef.current) {
                              const rect = plusBtnRef.current.getBoundingClientRect();
                              const spaceBelow = window.innerHeight - rect.bottom;
                              const spaceAbove = rect.top;
                              const needed = 385;
                              if (spaceBelow >= needed) {
                                setPopupPlacement('bottom');
                              } else if (spaceAbove >= needed) {
                                setPopupPlacement('top');
                              } else {
                                setPopupPlacement('center');
                              }
                            }
                            setOptionsOpen((prev) => !prev);
                          }}
                          aria-label={optionsOpen ? 'Close production options' : 'Open production options'}
                          aria-expanded={optionsOpen}
                          title="Script, target, width, quantity & files"
                          className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border shadow-xs backdrop-blur-xl transition-all duration-200 ${
                            optionsOpen
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                              : 'border-[var(--border)] bg-[var(--bg-glass)] text-[var(--ink)] hover:border-[var(--border-strong)] hover:bg-[var(--surface)]'
                          }`}
                        >
                          <Plus
                            className={`h-4 w-4 transition-transform duration-200 ${
                              optionsOpen ? 'rotate-45' : ''
                            }`}
                            style={{ transitionTimingFunction: 'var(--ease-ui)' }}
                            strokeWidth={1.9}
                          />
                        </button>

                        {/* Minimal active selection chips — Auto stays hidden */}
                        {hasCustomOptions && (
                          <div className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            {scriptType !== 'Auto' && (
                              <button
                                type="button"
                                onClick={() => setScriptType('Auto')}
                                title="Clear script type"
                                className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-[8px] border border-[var(--border)] bg-[var(--bg-glass)] px-2 text-[11px] font-medium whitespace-nowrap text-[var(--accent)] backdrop-blur-md transition-colors hover:border-[var(--accent)]"
                              >
                                <span>{scriptType}</span>
                                <X className="h-2.5 w-2.5 opacity-70" strokeWidth={2.2} />
                              </button>
                            )}
                            {target !== 'Auto' && (
                              <button
                                type="button"
                                onClick={() => setTarget('Auto')}
                                title="Clear target"
                                className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-[8px] border border-[var(--border)] bg-[var(--bg-glass)] px-2 text-[11px] font-medium whitespace-nowrap text-[var(--accent)] backdrop-blur-md transition-colors hover:border-[var(--accent)]"
                              >
                                <span>
                                  {TARGET_OPTIONS.find((t) => t.value === target)?.label ?? target}
                                </span>
                                <X className="h-2.5 w-2.5 shrink-0 opacity-70" strokeWidth={2.2} />
                              </button>
                            )}
                            {width !== 'Auto' && (
                              <button
                                type="button"
                                onClick={() => setWidth('Auto')}
                                title="Clear width"
                                className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-[8px] border border-[var(--border)] bg-[var(--bg-glass)] px-2 font-mono-code text-[11px] font-bold text-[var(--accent)] backdrop-blur-md transition-colors hover:border-[var(--accent)]"
                              >
                                <span>{width}</span>
                                <X className="h-2.5 w-2.5 opacity-70" strokeWidth={2.2} />
                              </button>
                            )}
                            {quantity !== 2 && (
                              <button
                                type="button"
                                onClick={() => setQuantity(2)}
                                title="Reset quantity to 2"
                                className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-[8px] border border-[var(--border)] bg-[var(--bg-glass)] px-2 font-mono-code text-[11px] font-bold text-[var(--accent)] backdrop-blur-md transition-colors hover:border-[var(--accent)]"
                              >
                                <span>×{quantity}</span>
                              </button>
                            )}
                          </div>
                        )}

                        {/* Responsive Folded Glassmorphism Card (desktop popover / mobile bottom sheet) */}
                        {optionsOpen && (
                          <>
                            {/* Mobile-only (and short-viewport centered fallback) soft scrim backdrop */}
                            <div
                              aria-hidden="true"
                              onClick={() => setOptionsOpen(false)}
                              className={`fixed inset-0 z-40 bg-black/28 backdrop-blur-[2px] ${
                                popupPlacement === 'center' ? '' : 'sm:hidden'
                              }`}
                            />

                            <div
                              role="region"
                              aria-label="Film configuration"
                              data-placement={popupPlacement}
                              className={`folded-glass-wrap fixed inset-x-3 bottom-3 z-50 max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] sm:w-[392px] ${
                                popupPlacement === 'center'
                                  ? 'sm:fixed sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2'
                                  : popupPlacement === 'top'
                                    ? 'sm:absolute sm:inset-x-auto sm:top-auto sm:bottom-[calc(100%+12px)] sm:left-0'
                                    : 'sm:absolute sm:inset-x-auto sm:top-[calc(100%+12px)] sm:bottom-auto sm:left-0'
                              }`}
                            >
                              {/* Desktop folded glass pointer notch */}
                              {popupPlacement !== 'center' && (
                                <span
                                  aria-hidden="true"
                                  className={`folded-glass-card hidden sm:block absolute left-[13px] z-20 h-2.5 w-2.5 rotate-45 rounded-[2px] shadow-none ${
                                    popupPlacement === 'top'
                                      ? '-bottom-[5px] border-t-0 border-l-0'
                                      : '-top-[5px] border-r-0 border-b-0'
                                  }`}
                                />
                              )}
                              {/* Desktop offset folded glass back sheet */}
                              <div
                                aria-hidden="true"
                                className="folded-glass-back pointer-events-none hidden sm:block absolute inset-0 rounded-[16px]"
                              />

                              {/* Foreground frosted folded glass surface */}
                              <div className="folded-glass-card relative z-10 overflow-y-auto rounded-[20px] p-4 sm:overflow-visible sm:rounded-[16px] sm:p-2.5">
                                {/* Mobile-only drag handle & distinct sheet header */}
                                <div className="mb-3 sm:hidden">
                                  <div className="mx-auto mb-2.5 h-1 w-9 rounded-full bg-[var(--border-strong)]/80" />
                                  <div className="flex items-center justify-between">
                                    <span className="font-mono-code text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--ink)]">
                                      Film options
                                    </span>
                                    <div className="flex items-center gap-2">
                                      {hasCustomOptions && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setScriptType('Auto');
                                            setTarget('Auto');
                                            setWidth('Auto');
                                            setQuantity(2);
                                          }}
                                          className="cursor-pointer px-1 text-[11.5px] font-medium text-[var(--ink-subtle)] hover:text-[var(--ink)]"
                                        >
                                          Clear
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => setOptionsOpen(false)}
                                        aria-label="Close options sheet"
                                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-elevated)]/80 text-[var(--ink-muted)] hover:text-[var(--ink)]"
                                      >
                                        <X className="h-3.5 w-3.5" strokeWidth={2} />
                                      </button>
                                    </div>
                                  </div>
                                </div>

                                {/* Single-row media & file actions */}
                                <div className="flex flex-col gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      mediaInputRef.current?.click();
                                      setOptionsOpen(false);
                                    }}
                                    className="flex h-10 w-full cursor-pointer items-center justify-between rounded-[10px] border border-[var(--border)]/80 bg-[var(--surface-elevated)]/75 px-3 text-left text-[12.5px] font-medium text-[var(--ink)] transition-colors duration-150 hover:border-[var(--accent)] hover:text-[var(--accent)] sm:h-8 sm:rounded-[8px] sm:px-2.5 sm:text-[11.5px]"
                                  >
                                    <span className="flex items-center gap-2.5 sm:gap-2">
                                      <ImagePlus className="h-4 w-4 text-[var(--accent)] sm:h-3.5 sm:w-3.5" strokeWidth={1.8} />
                                      <span>Add photos &amp; videos</span>
                                    </span>
                                    <span className="font-mono-code text-[9.5px] tracking-[0.04em] text-[var(--ink-subtle)]">
                                      IMG · MP4
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      fileInputRef.current?.click();
                                      setOptionsOpen(false);
                                    }}
                                    className="flex h-10 w-full cursor-pointer items-center justify-between rounded-[10px] border border-[var(--border)]/80 bg-[var(--surface-elevated)]/75 px-3 text-left text-[12.5px] font-medium text-[var(--ink)] transition-colors duration-150 hover:border-[var(--accent)] hover:text-[var(--accent)] sm:h-8 sm:rounded-[8px] sm:px-2.5 sm:text-[11.5px]"
                                  >
                                    <span className="flex items-center gap-2.5 sm:gap-2">
                                      <Upload className="h-4 w-4 text-[var(--accent)] sm:h-3.5 sm:w-3.5" strokeWidth={1.8} />
                                      <span>Upload files</span>
                                    </span>
                                    <span className="font-mono-code text-[9.5px] tracking-[0.04em] text-[var(--ink-subtle)]">
                                      PDF · WAV
                                    </span>
                                  </button>
                                </div>

                                <div className="my-3 border-t border-[var(--border)]/70 sm:my-2" />

                                <div className="space-y-3 sm:space-y-1.5">
                                  {/* Row 1: Script */}
                                  <div>
                                    <div className="mb-1 flex items-baseline justify-between px-0.5">
                                      <span className="font-mono-code text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--ink)]">
                                        Script
                                      </span>
                                      <span className="text-[10px] tracking-[0.01em] text-[var(--ink-subtle)]">
                                        narrative tone
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-1">
                                      {SCRIPT_TYPES.map((option) => {
                                        const selected = scriptType === option;
                                        return (
                                          <button
                                            key={option}
                                            type="button"
                                            aria-pressed={selected}
                                            onClick={() =>
                                              setScriptType((prev) => (prev === option ? 'Auto' : option))
                                            }
                                            className={`flex h-9 cursor-pointer items-center justify-center rounded-[10px] border px-2 text-[12px] font-medium tracking-[-0.01em] transition-all duration-150 sm:h-7 sm:rounded-[8px] sm:px-1.5 sm:text-[11px] ${
                                              selected
                                                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)] shadow-xs'
                                                : 'border-[var(--border)]/80 bg-[var(--surface-elevated)]/65 text-[var(--ink-muted)] hover:border-[var(--accent)]/60 hover:text-[var(--ink)]'
                                            }`}
                                          >
                                            <span className="truncate">{option}</span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {/* Row 2: Target */}
                                  <div>
                                    <div className="mb-1 flex items-baseline justify-between px-0.5">
                                      <span className="font-mono-code text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--ink)]">
                                        Target
                                      </span>
                                      <span className="text-[10px] tracking-[0.01em] text-[var(--ink-subtle)]">
                                        film purpose
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-1">
                                      {TARGET_OPTIONS.map((option) => {
                                        const selected = target === option.value;
                                        return (
                                          <button
                                            key={option.value}
                                            type="button"
                                            title={option.value}
                                            aria-pressed={selected}
                                            onClick={() =>
                                              setTarget((prev) =>
                                                prev === option.value ? 'Auto' : option.value
                                              )
                                            }
                                            className={`flex h-9 cursor-pointer items-center justify-center rounded-[10px] border px-2 text-[12px] font-medium tracking-[-0.01em] transition-all duration-150 sm:h-7 sm:rounded-[8px] sm:px-1.5 sm:text-[11px] ${
                                              selected
                                                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)] shadow-xs'
                                                : 'border-[var(--border)]/80 bg-[var(--surface-elevated)]/65 text-[var(--ink-muted)] hover:border-[var(--accent)]/60 hover:text-[var(--ink)]'
                                            }`}
                                          >
                                            <span className="truncate">{option.label}</span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {/* Row 3 & 4: Width and Quantity (stacked compact on desktop, touch-sized on mobile) */}
                                  <div>
                                    <div className="mb-1 flex items-baseline justify-between px-0.5">
                                      <span className="font-mono-code text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--ink)]">
                                        Width
                                      </span>
                                      <span className="text-[10px] tracking-[0.01em] text-[var(--ink-subtle)]">
                                        frame ratio
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-4 gap-1.5 sm:gap-1">
                                      {WIDTH_OPTIONS.map((option) => {
                                        const selected = width === option;
                                        return (
                                          <button
                                            key={option}
                                            type="button"
                                            aria-pressed={selected}
                                            onClick={() =>
                                              setWidth((prev) => (prev === option ? 'Auto' : option))
                                            }
                                            className={`flex h-9 cursor-pointer items-center justify-center rounded-[10px] border px-1.5 font-mono-code text-[11.5px] font-medium transition-all duration-150 sm:h-7 sm:rounded-[8px] sm:text-[11px] ${
                                              selected
                                                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)] shadow-xs'
                                                : 'border-[var(--border)]/80 bg-[var(--surface-elevated)]/65 text-[var(--ink-muted)] hover:border-[var(--accent)]/60 hover:text-[var(--ink)]'
                                            }`}
                                          >
                                            <span>{option}</span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  <div>
                                    <div className="mb-1 flex items-baseline justify-between px-0.5">
                                      <span className="font-mono-code text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--ink)]">
                                        Quantity
                                      </span>
                                      <span className="text-[10px] tracking-[0.01em] text-[var(--ink-subtle)]">
                                        draft count
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-4 gap-1.5 sm:gap-1">
                                      {QUANTITY_OPTIONS.map((count) => {
                                        const selected = quantity === count;
                                        return (
                                          <button
                                            key={count}
                                            type="button"
                                            aria-label={`Quantity ${count}`}
                                            aria-pressed={selected}
                                            onClick={() => setQuantity(count)}
                                            className={`flex h-9 cursor-pointer items-center justify-center rounded-[10px] border px-1.5 font-mono-code text-[12px] font-bold transition-all duration-150 sm:h-7 sm:rounded-[8px] sm:text-[11px] ${
                                              selected
                                                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)] shadow-xs'
                                                : 'border-[var(--border)]/80 bg-[var(--surface-elevated)]/65 text-[var(--ink-muted)] hover:border-[var(--accent)]/60 hover:text-[var(--ink)]'
                                            }`}
                                          >
                                            {count}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </div>

                                {/* Desktop-only Clear link row when customized */}
                                {hasCustomOptions && (
                                  <div className="mt-2 hidden justify-end border-t border-[var(--border)]/60 pt-2 sm:flex">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setScriptType('Auto');
                                        setTarget('Auto');
                                        setWidth('Auto');
                                        setQuantity(2);
                                      }}
                                      className="cursor-pointer px-1 text-[10.5px] font-medium text-[var(--ink-subtle)] transition-colors duration-150 hover:text-[var(--ink)]"
                                    >
                                      Clear selections
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setMicNote((prev) => !prev)}
                          aria-label="Voice brief cue"
                          title="Voice brief capture"
                          className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] transition-colors duration-200 ${
                            micNote
                              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                              : 'text-[var(--ink-muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]'
                          }`}
                        >
                          <Mic className="h-4 w-4" strokeWidth={1.7} />
                        </button>

                        <button
                          type="submit"
                          aria-label="Start film from brief"
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] bg-[var(--accent)] text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)] disabled:opacity-45"
                        >
                          <ArrowUp className="h-4 w-4" strokeWidth={2.2} />
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Starter direction chips */}
                  <div className="relative z-10 mt-4 flex flex-wrap items-center justify-center gap-2">
                    {STARTER_CHIPS.map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() => {
                          setBrief(chip.prompt);
                          setScriptType(chip.scriptType);
                          setTarget(chip.target);
                          setWidth(chip.width);
                          setJustCreated(null);
                          textareaRef.current?.focus();
                        }}
                        className="inline-flex h-8 cursor-pointer items-center rounded-full border border-[var(--border)] bg-[var(--bg-glass)] px-3.5 text-[12.5px] font-medium text-[var(--ink-muted)] backdrop-blur-md transition-colors duration-200 hover:border-[var(--accent)] hover:text-[var(--ink)]"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>

                  {/* Subtle inline mic cue notice */}
                  {micNote && (
                    <p className="mt-3 text-[12px] text-[var(--ink-subtle)]">
                      Voice brief dictation connects when studio audio input is enabled.
                    </p>
                  )}

                  {/* Instant confirmation banner when a film draft is created */}
                  {justCreated && (
                    <div className="mx-auto mt-5 flex max-w-[640px] items-start justify-between gap-4 rounded-[14px] border border-[var(--accent)] bg-[var(--surface-elevated)] p-4 text-left shadow-soft">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]"
                          strokeWidth={2}
                        />
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-[var(--ink)]">
                            Film draft queued · {formatDraftMeta(justCreated)}
                          </p>
                          <p className="mt-0.5 truncate text-[12.5px] text-[var(--ink-muted)]">
                            {justCreated.brief}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSection('films')}
                        className="shrink-0 cursor-pointer text-[12.5px] font-semibold text-[var(--accent)] hover:underline underline-offset-4"
                      >
                        View
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Elevated Rounded Template Shelf Sheet (signature bottom card from Lovable reference) */}
              <div className="relative z-10 mx-3 mt-auto rounded-t-[20px] border border-b-0 border-[var(--border)] bg-[var(--bg)] p-5 shadow-soft sm:mx-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex h-9 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-[13px] text-[var(--ink-subtle)] focus-within:border-[var(--accent)]">
                      <Search className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
                      <input
                        type="text"
                        value={templateQuery}
                        onChange={(e) => setTemplateQuery(e.target.value)}
                        placeholder="Search templates"
                        className="w-32 bg-transparent text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:outline-none sm:w-40"
                      />
                    </label>

                    <div className="flex flex-wrap items-center gap-1">
                      {TEMPLATE_CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setTemplateCategory(cat)}
                          className={`h-8 cursor-pointer rounded-full px-3 text-[12.5px] font-medium transition-colors duration-200 ${
                            templateCategory === cat
                              ? 'border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--ink)] shadow-xs'
                              : 'text-[var(--ink-muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]'
                          }`}
                        >
                          {cat === 'All' ? 'Moven templates' : cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setBrowseAll((prev) => !prev)}
                    className="inline-flex cursor-pointer items-center gap-1 text-[13px] font-semibold text-[var(--ink)] transition-colors duration-200 hover:text-[var(--accent)]"
                  >
                    <span>{browseAll ? 'Show less' : 'Browse all'}</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </button>
                </div>

                {filteredTemplates.length > 0 ? (
                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {filteredTemplates.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleApplyTemplate(item)}
                        className="group flex cursor-pointer flex-col overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--surface-elevated)] text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)] hover:shadow-card"
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--surface)]">
                          <img
                            src={item.image}
                            alt={item.title}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            style={{ transitionTimingFunction: 'var(--ease-ui)' }}
                          />
                          <span className="font-mono-code absolute right-2.5 bottom-2.5 rounded-full bg-black/55 px-2 py-0.5 text-[10.5px] text-white backdrop-blur-sm">
                            {item.duration}
                          </span>
                        </div>
                        <div className="p-3.5">
                          <p className="text-[13.5px] font-semibold text-[var(--ink)] transition-colors duration-200 group-hover:text-[var(--accent)]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-[12px] text-[var(--ink-subtle)]">
                            {item.category} · {item.spec}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 rounded-[14px] border border-dashed border-[var(--border)] py-10 text-center text-[13.5px] text-[var(--ink-muted)]">
                    No templates match “{templateQuery}”. Try another phrase.
                  </div>
                )}
              </div>
            </>
          ) : section === 'films' ? (
            <div className="flex flex-1 flex-col p-6 sm:p-10">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2
                    className="font-display text-[32px] font-normal text-[var(--ink)] sm:text-[38px]"
                    style={{ letterSpacing: '-0.028em' }}
                  >
                    Your films
                  </h2>
                  <p className="mt-1 text-[14px] text-[var(--ink-muted)]">
                    Local film briefs queued from this workspace.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSection('new')}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-[13.5px] font-semibold text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)]"
                >
                  <Plus className="h-4 w-4" strokeWidth={2} />
                  <span>New film</span>
                </button>
              </div>

              {drafts.length === 0 ? (
                <div className="mt-12 flex flex-1 flex-col items-center justify-center rounded-[20px] border border-dashed border-[var(--border)] bg-[var(--bg-glass)] px-6 py-16 text-center backdrop-blur-md">
                  <Clapperboard className="h-8 w-8 text-[var(--accent)]" strokeWidth={1.5} />
                  <p className="font-display mt-4 text-[24px] text-[var(--ink)]">
                    No films yet
                  </p>
                  <p className="mt-2 max-w-[360px] text-[14px] leading-[1.6] text-[var(--ink-muted)]">
                    Start with a single sentence in the composer or pick one of the studio templates.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSection('new')}
                    className="mt-6 inline-flex h-10 cursor-pointer items-center rounded-full bg-[var(--accent)] px-6 text-[13.5px] font-semibold text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)]"
                  >
                    Start your first film
                  </button>
                </div>
              ) : (
                <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {drafts.map((d) => (
                    <article
                      key={d.id}
                      className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-elevated)] p-5 shadow-xs"
                    >
                      <div className="flex items-center justify-between font-mono-code text-[11px] text-[var(--ink-subtle)]">
                        <span className="text-[var(--accent)] font-bold">
                          {formatDraftMeta(d).toUpperCase()}
                        </span>
                        <span>{d.createdAt}</span>
                      </div>
                      <p className="mt-3 text-[15px] leading-[1.6] text-[var(--ink)]">{d.brief}</p>
                      {d.attachments.length > 0 && (
                        <p className="mt-3 text-[12px] text-[var(--ink-subtle)]">
                          Attached: {d.attachments.join(', ')}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center sm:p-12">
              <div className="max-w-[440px] rounded-[20px] border border-[var(--border)] bg-[var(--surface-elevated)] p-8 shadow-float">
                {section === 'research' ? (
                  <BookOpen className="mx-auto h-7 w-7 text-[var(--accent)]" strokeWidth={1.6} />
                ) : (
                  <Layers className="mx-auto h-7 w-7 text-[var(--accent)]" strokeWidth={1.6} />
                )}
                <h2
                  className="font-display mt-4 text-[28px] font-normal text-[var(--ink)]"
                  style={{ letterSpacing: '-0.025em' }}
                >
                  {section === 'research' ? 'Research Ledger' : 'Assets & Audio'}
                </h2>
                <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[var(--ink-muted)]">
                  {section === 'research'
                    ? 'Verified citations, field notes, and approved claims collect here automatically once you start a film.'
                    : 'Your attached references, mastered voice stems, and deterministic .mvn timelines appear here per project.'}
                </p>
                <button
                  type="button"
                  onClick={() => setSection('new')}
                  className="mt-6 inline-flex h-10 cursor-pointer items-center rounded-full bg-[var(--accent)] px-6 text-[13.5px] font-semibold text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)]"
                >
                  New film
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
