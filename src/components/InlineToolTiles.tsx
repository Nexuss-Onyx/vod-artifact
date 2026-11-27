import { AlertCircle, Check, ChevronDown, ChevronRight, Loader2, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AgentToolStep } from '../types/vod';

interface InlineToolTilesProps {
  steps: AgentToolStep[];
  isTurnActive: boolean;
}

export function InlineToolTiles({ steps, isTurnActive }: InlineToolTilesProps) {
  const allFinished =
    steps.length > 0 &&
    !isTurnActive &&
    steps.every((s) => s.status === 'finished' || s.status === 'error');

  const [isExpanded, setIsExpanded] = useState(!allFinished);
  const wasActiveRef = useRef(isTurnActive);

  useEffect(() => {
    if (isTurnActive) {
      setIsExpanded(true);
    } else if (wasActiveRef.current && allFinished) {
      setIsExpanded(false);
    }
    wasActiveRef.current = isTurnActive;
  }, [isTurnActive, allFinished]);

  if (!steps || steps.length === 0) return null;

  const hasError = steps.some((s) => s.status === 'error');
  const activeCount = steps.filter(
    (s) => s.status === 'started' || s.status === 'processing',
  ).length;

  return (
    <div className="mb-3">
      {allFinished ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F4F4F5] hover:bg-[#EAEAEF] border border-[#E4E4E7] text-xs font-medium text-[#18181B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {hasError ? (
              <AlertCircle className="w-3.5 h-3.5 text-[#D97706]" />
            ) : (
              <Check className="w-3.5 h-3.5 text-[#16A34A]" />
            )}
            <span>
              {steps.length} step{steps.length === 1 ? '' : 's'} · Done
            </span>
            {isExpanded ? (
              <ChevronDown className="w-3 h-3 text-[#71717A]" />
            ) : (
              <ChevronRight className="w-3 h-3 text-[#71717A]" />
            )}
          </button>

          {isExpanded &&
            steps.map((step) => (
              <span
                key={step.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F4F4F5] border border-[#E4E4E7] text-[11px] text-[#09090B]"
              >
                {step.status === 'error' ? (
                  <AlertCircle className="w-3 h-3 text-[#DC2626] shrink-0" />
                ) : (
                  <Check className="w-3 h-3 text-[#16A34A] shrink-0" />
                )}
                <span className="font-medium">{step.label}</span>
                {step.summary && (
                  <span className="text-[#52525B] font-mono-tabular">· {step.summary}</span>
                )}
              </span>
            ))}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-1.5">
          {steps.map((step) => (
            <span
              key={step.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F4F4F5] border border-[#E4E4E7] text-[11px] text-[#09090B]"
            >
              {step.status === 'started' && (
                <Play className="w-3 h-3 text-[#71717A] shrink-0" />
              )}
              {step.status === 'processing' && (
                <Loader2 className="w-3 h-3 text-[#18181B] animate-spin shrink-0" />
              )}
              {step.status === 'finished' && (
                <Check className="w-3 h-3 text-[#16A34A] shrink-0" />
              )}
              {step.status === 'error' && (
                <AlertCircle className="w-3 h-3 text-[#DC2626] shrink-0" />
              )}
              <span className="font-medium">{step.label}</span>
              <span className="text-[#52525B]">
                {step.status === 'started'
                  ? 'Started'
                  : step.status === 'processing'
                    ? 'Processing'
                    : step.status === 'finished'
                      ? step.summary || 'Finished'
                      : step.summary || 'Failed'}
              </span>
            </span>
          ))}
          {activeCount > 0 && (
            <span className="sr-only">{activeCount} steps running</span>
          )}
        </div>
      )}
    </div>
  );
}
