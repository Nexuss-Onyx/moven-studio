import { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import type { QuestionAnswerItem, QuestionRequest } from '../engine/studio/modifyTypes';

/**
 * Renders clarification questions one at a time per Instruction/TOOLS.md §2.2:
 * answered questions slide out to reveal the next question, and free-form input
 * is always supplied automatically by the UI.
 */
export function QuestionCard({
  request,
  onSubmitAnswers,
  isSubmitting,
}: {
  request: QuestionRequest;
  onSubmitAnswers: (answers: QuestionAnswerItem[]) => void;
  isSubmitting?: boolean;
}) {
  const [step, setStep] = useState(0);
  const [collected, setCollected] = useState<QuestionAnswerItem[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [freeText, setFreeText] = useState('');

  const current = request.questions[step];
  if (!current) return null;

  const isLast = step === request.questions.length - 1;

  const toggleOption = (label: string) => {
    if (current.multiple) {
      setSelected((prev) =>
        prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
      );
    } else {
      setSelected([label]);
    }
  };

  const handleConfirm = () => {
    const trimmed = freeText.trim();
    if (selected.length === 0 && !trimmed) return;
    const answer: QuestionAnswerItem = {
      questionIndex: step,
      selectedLabels: selected,
      ...(trimmed ? { freeText: trimmed } : {}),
    };
    const nextCollected = [...collected, answer];
    if (isLast) {
      onSubmitAnswers(nextCollected);
    } else {
      setCollected(nextCollected);
      setStep(step + 1);
      setSelected([]);
      setFreeText('');
    }
  };

  return (
    <div
      role="region"
      aria-label={`Clarification question: ${current.header}`}
      className="bg-white border border-[#18A94E]/40 rounded-xl p-5 space-y-4 shadow-xs"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#117A37]">
            <HelpCircle className="w-3.5 h-3.5" />
            {current.header}
          </div>
          <h3 className="font-display text-sm font-bold text-[#171816]">{current.question}</h3>
          {request.context && (
            <p className="text-xs text-[#5F5E58]">{request.context}</p>
          )}
        </div>
        <span className="font-mono text-[11px] tabular-nums text-[#5F5E58] shrink-0">
          {step + 1} / {request.questions.length}
        </span>
      </div>

      <div className="space-y-2">
        {current.options.map((opt) => {
          const active = selected.includes(opt.label);
          return (
            <button
              key={opt.label}
              type="button"
              onClick={() => toggleOption(opt.label)}
              className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                active
                  ? 'border-[#18A94E] bg-[#18A94E]/8'
                  : 'border-[#E5E2DA] bg-[#FAF9F7] hover:bg-[#F1EFEA]'
              }`}
            >
              <div className="text-xs font-semibold text-[#171816]">{opt.label}</div>
              <div className="text-[11px] text-[#5F5E58] mt-0.5">{opt.description}</div>
            </button>
          );
        })}
      </div>

      <label className="block space-y-1 text-xs">
        <span className="text-[#5F5E58]">Type your own answer</span>
        <input
          type="text"
          value={freeText}
          onChange={(e) => setFreeText(e.target.value)}
          placeholder="Optional custom answer..."
          className="w-full px-3 py-2 rounded-lg border border-[#E5E2DA] bg-[#FAF9F7] text-xs"
        />
      </label>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={isSubmitting || (selected.length === 0 && !freeText.trim())}
          onClick={handleConfirm}
          className="px-4 py-2 rounded-lg bg-[#171816] text-white text-xs font-semibold hover:bg-[#2A2C29] disabled:opacity-50 cursor-pointer"
        >
          {isSubmitting ? 'Saving...' : isLast ? 'Submit Answer' : 'Next Question'}
        </button>
      </div>
    </div>
  );
}
