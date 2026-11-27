import { FolderGit2 } from 'lucide-react';
import type { BuildArtifact } from '../types/vod';
import { formatBytes } from '../utils/format';
import { BuildArtifactIcon } from './VodBrandMarks';

interface BuildArtifactRowProps {
  attachments: BuildArtifact[];
  activeFileId: string | null;
  onOpenFile: (file: BuildArtifact) => void;
  onViewAllFiles: () => void;
}

export function BuildArtifactRow({
  attachments,
  activeFileId,
  onOpenFile,
  onViewAllFiles,
}: BuildArtifactRowProps) {
  if (!attachments || attachments.length === 0) {
    return null;
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      {attachments.map((file) => {
        const isActive = activeFileId === file.id;
        return (
          <button
            key={file.id}
            type="button"
            onClick={() => onOpenFile(file)}
            aria-label={`Open ${file.title || file.filename} in build preview window`}
            className={`group max-w-full rounded-xl border px-3 sm:px-3.5 py-2.5 flex items-center gap-2.5 sm:gap-3 text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#18181B] ${
              isActive
                ? 'border-[#18181B] bg-[#F4F4F5] shadow-[0_1px_3px_rgba(9,9,11,0.08)]'
                : 'border-[#E4E4E7] bg-[#FAFAFA] hover:bg-[#F4F4F5] hover:border-[#A1A1AA]'
            }`}
          >
            <BuildArtifactIcon className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" />
            <div className="min-w-0 pr-1">
              <div className="text-[13px] sm:text-[13.5px] font-semibold text-[#09090B] leading-tight truncate max-w-[180px] sm:max-w-[230px]">
                {file.title || file.filename}
              </div>
              <div className="text-[11.5px] sm:text-[12px] text-[#52525B] font-mono-tabular mt-0.5 whitespace-nowrap">
                React + TS · {file.fileCount} {file.fileCount === 1 ? 'file' : 'files'} · {formatBytes(file.sizeBytes)}
              </div>
            </div>
          </button>
        );
      })}

      <button
        type="button"
        onClick={onViewAllFiles}
        className="rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] hover:border-[#A1A1AA] px-3.5 py-2.5 flex items-center gap-2 text-[12.5px] font-medium text-[#18181B] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#18181B]"
      >
        <FolderGit2 className="w-4 h-4 text-[#52525B] shrink-0" />
        <span>All builds</span>
      </button>
    </div>
  );
}
