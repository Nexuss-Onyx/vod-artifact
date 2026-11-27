import {
  Check,
  Code2,
  Copy,
  Eye,
  Maximize2,
  MessageSquarePlus,
  Minimize2,
  Monitor,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { BuildArtifact, BuildViewerMode, ViewportPreset } from '../types/vod';
import { BuildArtifactIcon } from './VodBrandMarks';

interface BuildPreviewPaneProps {
  artifact: BuildArtifact | null;
  onClose: () => void;
  onFocusPrompt: () => void;
}

const STARTER_APP_TSX = `import { useState } from 'react';

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <main className="min-h-screen bg-zinc-50 text-zinc-900 p-8">
      <h1 className="text-2xl font-semibold tracking-tight">
        VOD-Build Workspace
      </h1>
      <p className="mt-2 text-sm text-zinc-600">
        React & TypeScript runtime ready for live generation.
      </p>
      <button
        type="button"
        onClick={() => setCount((c) => c + 1)}
        className="mt-6 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white"
      >
        Interactions: {count}
      </button>
    </main>
  );
}`;

const STARTER_INDEX_CSS = `@import "tailwindcss";

:root {
  color-scheme: light;
}`;

export function BuildPreviewPane({
  artifact,
  onClose,
  onFocusPrompt,
}: BuildPreviewPaneProps) {
  const [mode, setMode] = useState<BuildViewerMode>('preview');
  const [viewport, setViewport] = useState<ViewportPreset>('desktop');
  const [isExpanded, setIsExpanded] = useState(false);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [selectedFile, setSelectedFile] = useState<'src/App.tsx' | 'src/index.css'>('src/App.tsx');

  const optionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOptionsOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOptionsOpen(false);
    };
    const handleOutside = (e: MouseEvent) => {
      if (optionsRef.current && !optionsRef.current.contains(e.target as Node)) {
        setIsOptionsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('mousedown', handleOutside);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('mousedown', handleOutside);
    };
  }, [isOptionsOpen]);

  const activeCode = selectedFile === 'src/App.tsx' ? STARTER_APP_TSX : STARTER_INDEX_CSS;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const viewportWidthClass =
    viewport === 'mobile'
      ? 'max-w-[390px]'
      : viewport === 'tablet'
        ? 'max-w-[768px]'
        : 'max-w-full';

  return (
    <aside
      aria-label="Build Preview Window"
      className={`${
        isExpanded
          ? 'fixed inset-0 z-40'
          : 'w-full lg:w-[54%] xl:w-[56%] lg:border-l border-[#E4E4E7]'
      } bg-white flex flex-col min-w-0 min-h-0`}
    >
      {/* Minimal Second Window Top Bar */}
      <div className="h-14 px-3 sm:px-4 border-b border-[#E4E4E7] bg-[#F4F4F5] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <BuildArtifactIcon className="w-7 h-7 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-xs sm:text-[13px] font-semibold text-[#09090B] truncate">
              {artifact ? artifact.title || artifact.filename : 'Build Engine'}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Preview / Code Mode Segmented Control */}
          <div
            role="tablist"
            aria-label="Preview window view mode"
            className="inline-flex items-center p-0.5 rounded-lg bg-[#EAEAEF] border border-[#E4E4E7]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'preview'}
              onClick={() => setMode('preview')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'preview'
                  ? 'bg-white text-[#09090B] shadow-xs'
                  : 'text-[#52525B] hover:text-[#09090B]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'code'}
              onClick={() => setMode('code')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'code'
                  ? 'bg-white text-[#09090B] shadow-xs'
                  : 'text-[#52525B] hover:text-[#09090B]'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Code</span>
            </button>
          </div>

          {/* Discoverable Display & Size Options Menu (tablets & desktop) */}
          <div className="relative hidden md:block" ref={optionsRef}>
            <button
              type="button"
              onClick={() => setIsOptionsOpen((v) => !v)}
              aria-expanded={isOptionsOpen}
              aria-label="Display options"
              className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                isOptionsOpen
                  ? 'border-[#18181B] bg-white text-[#09090B]'
                  : 'border-[#E4E4E7] bg-white hover:bg-[#EAEAEF] text-[#52525B] hover:text-[#09090B]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>

            {isOptionsOpen && (
              <div
                role="menu"
                aria-label="Preview display options"
                className="absolute right-0 top-full mt-1.5 w-48 rounded-xl border border-[#E4E4E7] bg-white shadow-[0_12px_28px_rgba(9,9,11,0.12)] p-1.5 z-30"
              >
                {mode === 'preview' && (
                  <>
                    <div className="px-2.5 py-1 text-[11px] font-medium text-[#71717A]">
                      Viewport size
                    </div>
                    {(
                      [
                        { id: 'desktop', label: 'Desktop', icon: Monitor },
                        { id: 'tablet', label: 'Tablet (768px)', icon: Tablet },
                        { id: 'mobile', label: 'Mobile (390px)', icon: Smartphone },
                      ] as const
                    ).map((item) => {
                      const Icon = item.icon;
                      const active = viewport === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={active}
                          onClick={() => {
                            setViewport(item.id);
                            setIsOptionsOpen(false);
                          }}
                          className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#F4F4F5] text-[#09090B] font-medium'
                              : 'text-[#3F3F46] hover:bg-[#F4F4F5]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            <Icon className="w-3.5 h-3.5 text-[#52525B]" />
                            <span>{item.label}</span>
                          </span>
                          {active && <Check className="w-3.5 h-3.5 text-[#18181B]" />}
                        </button>
                      );
                    })}
                    <div className="my-1 border-t border-[#E4E4E7]" />
                  </>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsExpanded((v) => !v);
                    setIsOptionsOpen(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs text-[#3F3F46] hover:bg-[#F4F4F5] flex items-center gap-2 cursor-pointer transition-colors"
                >
                  {isExpanded ? (
                    <>
                      <Minimize2 className="w-3.5 h-3.5 text-[#52525B]" />
                      <span>Exit full screen</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-3.5 h-3.5 text-[#52525B]" />
                      <span>Expand full screen</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setIsExpanded(false);
              setIsOptionsOpen(false);
              onClose();
            }}
            aria-label="Close preview window"
            className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg border border-[#E4E4E7] bg-white hover:bg-[#EAEAEF] text-[#52525B] hover:text-[#09090B] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Second Window Stage */}
      {mode === 'preview' ? (
        <div className="flex-1 min-h-0 overflow-auto bg-[#F4F4F5] p-2.5 sm:p-4 lg:p-5 flex justify-center">
          <div
            data-testid="build-preview-stage"
            className={`w-full ${viewportWidthClass} h-full min-h-[280px] sm:min-h-[360px] rounded-xl border border-[#E4E4E7] bg-white shadow-[0_2px_10px_rgba(9,9,11,0.04)] flex flex-col overflow-hidden transition-all`}
          >
            <div className="h-9 px-3 border-b border-[#E4E4E7] bg-[#FAFAFA] flex items-center justify-between gap-3 shrink-0">
              <div className="text-[11px] font-mono-tabular text-[#71717A] truncate">
                vod-build://app
              </div>
              <div className="text-[11px] font-mono-tabular text-[#71717A] whitespace-nowrap">
                {viewport === 'desktop'
                  ? 'Responsive'
                  : viewport === 'tablet'
                    ? '768px'
                    : '390px'}
              </div>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 text-center">
              <div className="w-11 h-11 rounded-xl bg-[#F4F4F5] border border-[#E4E4E7] flex items-center justify-center mb-4">
                <BuildArtifactIcon className="w-6 h-6" />
              </div>
              <h3 className="font-display text-base font-semibold text-[#09090B] text-balance">
                Build Engine Ready
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-[#52525B] max-w-sm leading-relaxed">
                Your generated React and TypeScript app will appear here live.
              </p>
              <button
                type="button"
                onClick={onFocusPrompt}
                className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>Describe an App</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col md:flex-row bg-[#F4F4F5]">
          <nav
            aria-label="Project source files"
            className="md:w-48 border-b md:border-b-0 md:border-r border-[#E4E4E7] bg-[#FAFAFA] p-2 sm:p-2.5 flex md:flex-col gap-1 overflow-x-auto md:overflow-x-visible shrink-0"
          >
            {(['src/App.tsx', 'src/index.css'] as const).map((filePath) => {
              const active = selectedFile === filePath;
              return (
                <button
                  key={filePath}
                  type="button"
                  onClick={() => setSelectedFile(filePath)}
                  className={`px-2.5 py-1.5 rounded-lg text-left text-xs font-mono-tabular transition-colors cursor-pointer whitespace-nowrap truncate ${
                    active
                      ? 'bg-[#18181B] text-white font-medium'
                      : 'text-[#52525B] hover:bg-[#EAEAEF] hover:text-[#09090B]'
                  }`}
                >
                  {filePath}
                </button>
              );
            })}
          </nav>

          <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-white">
            <div className="h-9 px-3 border-b border-[#E4E4E7] bg-[#FAFAFA] flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] font-mono-tabular text-[#52525B] truncate">
                {selectedFile}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-[#52525B] hover:text-[#09090B] hover:bg-[#EAEAEF] transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedCode ? (
                  <Check className="w-3 h-3 text-[#16A34A]" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>{copiedCode ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="flex-1 min-w-0 min-h-0 overflow-auto">
              <div className="p-4 min-w-max">
                {activeCode.split('\n').map((line, idx) => (
                  <div key={idx} className="flex font-mono-tabular text-xs leading-6">
                    <span className="w-8 pr-4 text-right text-[#A1A1AA] select-none shrink-0">
                      {idx + 1}
                    </span>
                    <span className="text-[#18181B] whitespace-pre">{line || ' '}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
