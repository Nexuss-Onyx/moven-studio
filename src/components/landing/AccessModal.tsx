import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';

interface AccessModalProps {
  open: boolean;
  planName?: string;
  onClose: () => void;
}

export function AccessModal({ open, planName, onClose }: AccessModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [project, setProject] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      const id = window.setTimeout(() => setSubmitted(false), 200);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Request Moven Studio access"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[460px] rounded-[20px] border border-[var(--border)] bg-[var(--bg)] p-7 shadow-stage sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono-code text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--accent)]">
              {planName ? `${planName} plan` : 'Early access'}
            </p>
            <h3
              className="font-display mt-1 text-[30px] font-normal leading-[1.12] text-[var(--ink)]"
              style={{ letterSpacing: '-0.028em' }}
            >
              Start a film
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] text-[var(--ink-muted)] transition-colors duration-200 hover:bg-[var(--surface)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        {submitted ? (
          <div className="mt-6 rounded-[14px] border border-[var(--accent)] bg-[var(--accent-soft)] p-5">
            <div className="flex items-center gap-2 text-[var(--accent)]">
              <CheckCircle2 className="h-5 w-5" strokeWidth={1.8} />
              <span className="text-[15px] font-semibold">Request received</span>
            </div>
            <p className="mt-2 text-[14px] leading-[1.6] text-[var(--ink-muted)]">
              Your note is recorded for {email}. We review new studio seats weekly.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 inline-flex h-10 cursor-pointer items-center rounded-full bg-[var(--accent)] px-6 text-[14px] font-semibold text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)]"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block space-y-1.5 text-[13px]">
              <span className="font-medium text-[var(--ink)]">Your name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Hannah Lind"
                className="h-11 w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5 text-[13px]">
              <span className="font-medium text-[var(--ink)]">Email address</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.com"
                className="h-11 w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5 text-[13px]">
              <span className="font-medium text-[var(--ink)]">What are you making?</span>
              <textarea
                rows={3}
                value={project}
                onChange={(e) => setProject(e.target.value)}
                placeholder="A short documentary, product film, or studio anthem..."
                className="w-full resize-none rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5 text-[14px] leading-[1.5] text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <button
              type="submit"
              className="mt-2 inline-flex h-[48px] w-full cursor-pointer items-center justify-center rounded-full bg-[var(--accent)] text-[15px] font-semibold text-[var(--on-accent)] shadow-soft transition-colors duration-200 hover:bg-[var(--accent-hover)]"
            >
              Send request
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
