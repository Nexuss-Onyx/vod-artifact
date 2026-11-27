import { Eye, Monitor, X } from 'lucide-react';
import { useEffect } from 'react';
import type { BuildArtifact } from '../types/vod';
import { categorizeFilesByTime, formatBytes, formatClockTime } from '../utils/format';
import { BuildArtifactIcon } from './VodBrandMarks';

interface AllFilesModalProps {
  isOpen: boolean;
  title: string;
  files: BuildArtifact[];
  onClose: () => void;
  onOpenFile: (file: BuildArtifact) => void;
  onOpenPreviewWindow?: () => void;
}

export function AllFilesModal({
  isOpen,
  title,
  files,
  onClose,
  onOpenFile,
  onOpenPreviewWindow,
}: AllFilesModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const groups = categorizeFilesByTime(files);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 bg-[#09090B]/35 backdrop-blur-[1px] flex items-center justify-center p-2.5 sm:p-4"
    >
      <div className="bg-white border border-[#E4E4E7] rounded-xl shadow-[0_20px_50px_rgba(9,9,11,0.18)] w-full max-w-2xl max-h-[90dvh] flex flex-col overflow-hidden">
        <div className="px-4 sm:px-5 py-3 sm:py-4 border-b border-[#E4E4E7] flex items-center justify-between gap-3 sm:gap-4 bg-[#F4F4F5]">
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-bold text-[#09090B] truncate">{title}</h2>
            <p className="text-xs text-[#52525B] font-mono-tabular mt-0.5">
              {files.length} build artifact{files.length === 1 ? '' : 's'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {onOpenPreviewWindow && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPreviewWindow();
                }}
                className="px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-[#18181B] hover:bg-[#27272A] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Open Preview</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close builds dialog"
              className="p-2 rounded-lg text-[#52525B] hover:text-[#09090B] hover:bg-[#E4E4E7]/70 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
          {groups.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#52525B]">
              No build artifacts in this workspace yet.
            </div>
          ) : (
            groups.map((group) => (
              <div key={group.label}>
                <div className="px-1 pb-1.5 text-xs font-semibold text-[#52525B]">
                  {group.label}
                </div>
                <div className="divide-y divide-[#E4E4E7] border border-[#E4E4E7] rounded-xl overflow-hidden">
                  {group.files.map((file) => (
                    <div
                      key={file.id}
                      className="px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 hover:bg-[#F4F4F5]/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <BuildArtifactIcon className="w-9 h-9 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#09090B] truncate">
                            {file.title || file.filename}
                          </div>
                          <div className="text-xs text-[#52525B] font-mono-tabular mt-0.5 truncate">
                            React + TS · {file.fileCount} {file.fileCount === 1 ? 'file' : 'files'} · {formatBytes(file.sizeBytes)} · {formatClockTime(file.updatedAt)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onOpenFile(file);
                            onClose();
                          }}
                          className="w-full sm:w-auto justify-center px-3 py-2 sm:py-1.5 rounded-lg text-xs font-medium text-[#18181B] bg-white border border-[#E4E4E7] hover:border-[#18181B] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Open</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
