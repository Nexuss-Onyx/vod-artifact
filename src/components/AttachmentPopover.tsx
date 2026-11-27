import { Eye, Monitor, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { BuildArtifact } from '../types/vod';
import { categorizeFilesByTime, formatBytes, formatClockTime } from '../utils/format';
import { BuildArtifactIcon } from './VodBrandMarks';

interface AttachmentPopoverProps {
  isOpen: boolean;
  files: BuildArtifact[];
  onClose: () => void;
  onOpenPreviewWindow: () => void;
  onSelectFileToAttach: (file: BuildArtifact) => void;
  onPreviewFile: (file: BuildArtifact) => void;
}

export function AttachmentPopover({
  isOpen,
  files,
  onClose,
  onOpenPreviewWindow,
  onSelectFileToAttach,
  onPreviewFile,
}: AttachmentPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-attachment-trigger="true"]')) {
        return;
      }
      if (popoverRef.current && !popoverRef.current.contains(target)) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const groups = categorizeFilesByTime(files);

  return (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label="Workspace builds and preview"
      className="absolute bottom-full left-0 mb-2 w-[min(calc(100vw-1.5rem),22rem)] rounded-xl border border-[#E4E4E7] bg-white shadow-[0_12px_32px_rgba(9,9,11,0.12)] z-30 overflow-hidden"
    >
      <div className="px-3.5 py-2.5 border-b border-[#E4E4E7] flex items-center justify-between gap-2 bg-[#F4F4F5]">
        {files.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPreviewWindow();
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#18181B]"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Open Preview</span>
          </button>
        ) : (
          <span className="text-xs font-medium text-[#52525B]">Saved builds</span>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close workspace builds menu"
          className="p-2 sm:p-1.5 rounded-lg text-[#52525B] hover:text-[#09090B] hover:bg-[#E4E4E7]/70 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="max-h-[min(52dvh,18rem)] overflow-y-auto p-2.5 space-y-3">
        {groups.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#52525B]">
            No React or TypeScript builds yet. Describe an app in chat to start.
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.label}>
              <div className="px-2 pb-1 text-[11px] font-semibold text-[#52525B]">
                {group.label}
              </div>
              <div className="space-y-1">
                {group.files.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-[#F4F4F5] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectFileToAttach(file);
                        onClose();
                      }}
                      className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
                    >
                      <BuildArtifactIcon className="w-8 h-8 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#09090B] truncate">
                          {file.title || file.filename}
                        </div>
                        <div className="text-[11px] text-[#52525B] font-mono-tabular truncate">
                          {file.fileCount} files · {formatBytes(file.sizeBytes)} · {formatClockTime(file.updatedAt)}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onPreviewFile(file);
                        onClose();
                      }}
                      aria-label={`Preview ${file.title || file.filename}`}
                      className="p-1.5 rounded-lg text-[#52525B] hover:text-[#09090B] hover:bg-white cursor-pointer shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
