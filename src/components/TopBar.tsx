import { Menu, PanelRight, Plus } from 'lucide-react';
import { VodLogo } from './VodBrandMarks';

interface TopBarProps {
  isPreviewOpen: boolean;
  canShowPreviewToggle: boolean;
  onToggleSidebar: () => void;
  onTogglePreview: () => void;
  onNewChat: () => void;
}

export function TopBar({
  isPreviewOpen,
  canShowPreviewToggle,
  onToggleSidebar,
  onTogglePreview,
  onNewChat,
}: TopBarProps) {
  return (
    <header className="relative h-14 border-b border-[#E4E4E7] bg-white px-3 sm:px-6 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] flex items-center justify-between gap-2 sm:gap-4 shrink-0">
      <button
        type="button"
        onClick={onToggleSidebar}
        aria-label="Toggle build history"
        className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] hover:border-[#D4D4D8] text-[#18181B] flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#18181B]"
      >
        <Menu className="w-4 h-4" />
      </button>

      <div className="flex items-center gap-2 min-w-0 whitespace-nowrap">
        <VodLogo className="w-6 h-6 shrink-0" />
        <span className="font-display text-[15px] font-bold tracking-tight text-[#09090B] truncate">
          VOD-Build
        </span>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {canShowPreviewToggle && (
          <button
            type="button"
            onClick={onTogglePreview}
            aria-pressed={isPreviewOpen}
            aria-label={isPreviewOpen ? 'Hide preview window' : 'Show preview window'}
            className={`min-h-10 sm:min-h-9 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#18181B] ${
              isPreviewOpen
                ? 'border-[#D4D4D8] bg-[#F4F4F5] text-[#09090B]'
                : 'border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] text-[#52525B] hover:text-[#09090B]'
            }`}
          >
            <PanelRight className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            <span className="hidden sm:inline">Preview</span>
          </button>
        )}

        <button
          type="button"
          onClick={onNewChat}
          className="min-h-10 sm:min-h-9 px-3 sm:px-4 py-1.5 text-xs font-medium text-white bg-[#18181B] hover:bg-[#27272A] rounded-lg transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#18181B]"
        >
          <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          <span className="hidden min-[380px]:inline">New Build</span>
          <span className="min-[380px]:hidden">New</span>
        </button>
      </div>
    </header>
  );
}
