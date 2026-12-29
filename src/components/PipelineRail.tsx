import { Check } from 'lucide-react';
import { PIPELINE_STAGES, type PipelineStageId } from '../engine/studio/types';

interface PipelineRailProps {
  activeStage: PipelineStageId;
  completedStages: PipelineStageId[];
  onSelectStage: (id: PipelineStageId) => void;
}

export function PipelineRail({
  activeStage,
  completedStages,
  onSelectStage,
}: PipelineRailProps) {
  return (
    <nav
      aria-label="Production pipeline stages"
      className="bg-white border border-[#E5E2DA] rounded-xl p-2 overflow-x-auto studio-scroll"
    >
      <div className="flex items-center gap-1 min-w-max">
        {PIPELINE_STAGES.map((stage) => {
          const isActive = stage.id === activeStage;
          const isDone = completedStages.includes(stage.id);
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => onSelectStage(stage.id)}
              aria-current={isActive ? 'step' : undefined}
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#171816] text-white'
                  : isDone
                    ? 'text-[#171816] hover:bg-[#F1EFEA]'
                    : 'text-[#5F5E58] hover:bg-[#F1EFEA] hover:text-[#171816]'
              }`}
            >
              <span
                className={`font-mono tabular-nums text-[11px] inline-flex items-center justify-center w-4 h-4 rounded-full ${
                  isActive
                    ? 'bg-[#34D86A] text-[#0C1C10] font-semibold'
                    : isDone
                      ? 'bg-[#18A94E]/15 text-[#117A37]'
                      : 'bg-[#F1EFEA] text-[#5F5E58]'
                }`}
              >
                {isDone && !isActive ? <Check className="w-2.5 h-2.5" /> : stage.index}
              </span>
              <span>{stage.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
