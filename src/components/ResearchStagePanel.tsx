import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Loader2, Plus, Sparkles } from 'lucide-react';
import type { StudioProject } from '../engine/studio/types';
import {
  appendReportApi,
  approveReportApi,
  listReportsApi,
  readReportApi,
  runResearchApi,
} from '../services/api';

const STAGE3_REPORT_NAME = 'STAGE-3-Research-and-Information-Gathering.md';

export function ResearchStagePanel({
  sessionId,
  project,
  onNext,
}: {
  sessionId: string;
  project: StudioProject;
  onNext: () => void;
}) {
  const [topic, setTopic] = useState(
    () => `${project.brief.brandName || 'Project'}: ${project.brief.idea}`.slice(0, 180)
  );
  const [sourcesText, setSourcesText] = useState('');
  const [manualFinding, setManualFinding] = useState('');
  const [reportMarkdown, setReportMarkdown] = useState('');
  const [reportStatus, setReportStatus] = useState<'Approved' | 'Pending review' | 'Unknown'>('Unknown');
  const [isLoading, setIsLoading] = useState(false);
  const [isResearching, setIsResearching] = useState(false);
  const [isAppending, setIsAppending] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    void listReportsApi(sessionId)
      .then(async (listing) => {
        if (cancelled) return;
        const exists = listing.reports.some((r) => r.name === STAGE3_REPORT_NAME);
        if (!exists) {
          setReportMarkdown('');
          setReportStatus('Unknown');
          return;
        }
        const res = await readReportApi(sessionId, STAGE3_REPORT_NAME);
        if (cancelled) return;
        setReportMarkdown(res.markdown);
        setReportStatus(
          res.status === 'Approved' || res.status === 'Pending review' ? res.status : 'Unknown'
        );
      })
      .catch(() => {
        if (cancelled) return;
        setReportMarkdown('');
        setReportStatus('Unknown');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const handleRunAiResearch = async () => {
    if (!topic.trim()) return;
    setError(null);
    setNotice(null);
    setIsResearching(true);
    try {
      const sources = sourcesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      await runResearchApi({
        sessionId,
        topic: topic.trim(),
        sources,
        notes: project.brief.keyDetails,
        purpose: project.decision.purpose,
      });
      const updated = await readReportApi(sessionId, STAGE3_REPORT_NAME);
      setReportMarkdown(updated.markdown);
      setReportStatus(
        updated.status === 'Approved' || updated.status === 'Pending review'
          ? updated.status
          : 'Pending review'
      );
      setNotice('Research findings appended to cumulative Stage 3 ledger.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Research pass failed.');
    } finally {
      setIsResearching(false);
    }
  };

  const handleAppendManual = async () => {
    if (!manualFinding.trim()) return;
    setError(null);
    setNotice(null);
    setIsAppending(true);
    try {
      await appendReportApi({
        sessionId,
        name: STAGE3_REPORT_NAME,
        markdown: `### Verified Fact Entry\n\n- ${manualFinding.trim()}`,
        turnLogRow: `| ${new Date().toISOString()} | Manual note | Added by director |`,
      });
      const updated = await readReportApi(sessionId, STAGE3_REPORT_NAME);
      setReportMarkdown(updated.markdown);
      setReportStatus(
        updated.status === 'Approved' || updated.status === 'Pending review'
          ? updated.status
          : 'Pending review'
      );
      setManualFinding('');
      setNotice('Finding appended to report.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to append finding.');
    } finally {
      setIsAppending(false);
    }
  };

  const handleApprove = async () => {
    setError(null);
    setNotice(null);
    setIsApproving(true);
    try {
      await approveReportApi({
        sessionId,
        name: STAGE3_REPORT_NAME,
        approver: project.brief.collaboratorName || 'user',
      });
      const updated = await readReportApi(sessionId, STAGE3_REPORT_NAME);
      setReportMarkdown(updated.markdown);
      setReportStatus('Approved');
      setNotice('Stage 3 research ledger approved and locked for downstream stages.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to approve report.');
    } finally {
      setIsApproving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-bold text-[#171816] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#18A94E] shrink-0" />
              3. Research &amp; Information Gathering
            </h2>
            <p className="text-xs text-[#5F5E58] mt-0.5 leading-relaxed">
              Gather verified facts, audience truths, and source references into one cumulative ledger (<span className="font-mono break-all">{STAGE3_REPORT_NAME}</span>).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {reportStatus !== 'Unknown' && (
              <span
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap ${
                  reportStatus === 'Approved'
                    ? 'bg-[#18A94E]/15 text-[#117A37]'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {reportStatus}
              </span>
            )}
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#171816] text-white text-xs font-semibold hover:bg-[#2A2C29] whitespace-nowrap shrink-0 cursor-pointer"
            >
              View Plan
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
        {notice && (
          <div className="px-3.5 py-2.5 rounded-lg bg-[#18A94E]/8 border border-[#18A94E]/30 text-xs text-[#117A37]">
            {notice}
          </div>
        )}

        <div className="space-y-3">
          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[#171816]">Research Subject / Question</span>
            <textarea
              rows={2}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E5E2DA] bg-[#FAF9F7] leading-relaxed"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[#171816]">Optional Public Source URLs (one per line)</span>
            <textarea
              rows={2}
              value={sourcesText}
              onChange={(e) => setSourcesText(e.target.value)}
              placeholder="https://example.com/docs"
              className="w-full px-3 py-2 rounded-lg border border-[#E5E2DA] bg-[#FAF9F7]"
            />
          </label>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              disabled={isResearching || !topic.trim()}
              onClick={handleRunAiResearch}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#18A94E] text-white text-xs font-semibold hover:bg-[#148F41] disabled:opacity-60 cursor-pointer"
            >
              {isResearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {isResearching ? 'Researching...' : 'Run Grounded Research'}
            </button>
            <button
              type="button"
              disabled={isApproving || !reportMarkdown}
              onClick={handleApprove}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5E2DA] bg-white text-xs font-semibold text-[#171816] hover:bg-[#F8F7F4] disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#18A94E]" />
              {isApproving ? 'Approving...' : 'Approve Ledger'}
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-[#E5E2DA] space-y-2">
          <label className="block text-xs font-medium text-[#171816]">Add Verified Fact Manually</label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={manualFinding}
              onChange={(e) => setManualFinding(e.target.value)}
              placeholder="Record a verified fact, quote, or audience insight..."
              className="flex-1 px-3 py-2 rounded-lg border border-[#E5E2DA] text-xs bg-[#FAF9F7]"
            />
            <button
              type="button"
              disabled={isAppending || !manualFinding.trim()}
              onClick={handleAppendManual}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#171816] text-white text-xs font-semibold hover:bg-[#2A2C29] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Append
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E5E2DA] rounded-xl p-5 space-y-2.5">
        <h3 className="font-display text-sm font-bold text-[#171816]">Cumulative Fact Ledger</h3>
        {isLoading ? (
          <div className="text-xs text-[#5F5E58]">Loading session report...</div>
        ) : reportMarkdown ? (
          <pre className="whitespace-pre-wrap text-xs text-[#343632] bg-[#FAF9F7] border border-[#E5E2DA] rounded-lg p-3.5 font-sans leading-relaxed max-h-[360px] overflow-y-auto studio-scroll">
            {reportMarkdown}
          </pre>
        ) : (
          <p className="text-xs text-[#5F5E58]">
            No research entries recorded for this session yet. Run grounded research or append a verified fact above to start the ledger.
          </p>
        )}
      </div>
    </div>
  );
}
