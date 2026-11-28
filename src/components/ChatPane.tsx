import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Globe,
  LayoutGrid,
  Loader2,
  Monitor,
  Paperclip,
  RotateCcw,
  Square,
  Terminal,
  X,
} from 'lucide-react';
import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type {
  AgentToolStep,
  BuildArtifact,
  ChatMessage,
} from '../types/vod';
import { formatBytes, formatClockTime } from '../utils/format';
import { AttachmentPopover } from './AttachmentPopover';
import { BuildArtifactRow } from './BuildArtifactCard';
import { InlineToolTiles } from './InlineToolTiles';
import { ThinkingCard } from './ThinkingCard';
import { BuildArtifactIcon, VodLogo } from './VodBrandMarks';

interface ChatPaneProps {
  sessionId: string;
  messages: ChatMessage[];
  allFiles: BuildArtifact[];
  sessionFileCount: number;
  activeFileId: string | null;
  isPreviewOpen: boolean;
  isStreaming: boolean;
  liveModel: string | null;
  liveThoughtText: string;
  liveSteps: AgentToolStep[];
  liveText: string;
  pendingFileAttachment: BuildArtifact | null;
  onClearPendingFile: () => void;
  onSelectPendingFile: (file: BuildArtifact) => void;
  onSendMessage: (prompt: string) => void;
  onStopStreaming: () => void;
  onRegenerateMessage: (assistantMessageId: string) => void;
  onOpenFile: (file: BuildArtifact) => void;
  onViewAllFiles: () => void;
  onOpenPreviewWindow: () => void;
}

const STARTER_PROMPTS = [
  {
    title: 'Personal Tracker',
    summary: 'Habits, goals & daily checklist',
    icon: LayoutGrid,
    prompt:
      'Build a clean personal habit and daily goal tracker with quick check-ins and weekly progress.',
  },
  {
    title: 'Landing Page',
    summary: 'Clean hero, highlights & pricing',
    icon: Globe,
    prompt:
      'Design a minimal product landing page with a clear hero, key highlights, and simple pricing.',
  },
  {
    title: 'Team Workspace',
    summary: 'Tasks, filters & detail panel',
    icon: Code2,
    prompt:
      'Create a team task workspace with fast search filters and a slide-over detail view.',
  },
  {
    title: 'Quick Calculator',
    summary: 'Interactive inputs & breakdown',
    icon: Terminal,
    prompt:
      'Design an everyday interactive calculator with clear presets and an instant summary breakdown.',
  },
];

export function ChatPane({
  sessionId,
  messages,
  allFiles,
  sessionFileCount,
  activeFileId,
  isPreviewOpen,
  isStreaming,
  liveModel,
  liveThoughtText,
  liveSteps,
  liveText,
  pendingFileAttachment,
  onClearPendingFile,
  onSelectPendingFile,
  onSendMessage,
  onStopStreaming,
  onRegenerateMessage,
  onOpenFile,
  onViewAllFiles,
  onOpenPreviewWindow,
}: ChatPaneProps) {
  const [input, setInput] = useState('');
  const [isAttachmentMenuOpen, setIsAttachmentMenuOpen] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedDetailIds, setExpandedDetailIds] = useState<Record<string, boolean>>({});

  const toggleMessageDetails = (id: string) => {
    setExpandedDetailIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = (smooth = true) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto',
    });
  };

  useEffect(() => {
    scrollToBottom(false);
  }, [sessionId]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 260) {
      scrollToBottom(true);
    }
  }, [messages.length, liveText, liveThoughtText, liveSteps.length]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 144)}px`;
  }, [input]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 140);
  };

  const handleSubmit = (e?: FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput('');
    onSendMessage(trimmed);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <section
      aria-label="Vod Build Chat"
      className="flex-1 flex flex-col min-w-0 bg-[#F4F4F5] relative"
    >
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 sm:py-6"
      >
        <div className="max-w-2xl mx-auto space-y-5 sm:space-y-6">
          {messages.length === 0 && !isStreaming && (
            <div className="py-4 sm:py-10 lg:py-16">
              <h1 className="font-display text-[22px] sm:text-3xl font-bold text-[#09090B] tracking-tight text-balance">
                What are we building today?
              </h1>
              <p className="mt-2 text-sm text-[#52525B] max-w-md leading-relaxed">
                Describe an app, page, or everyday tool in plain words.
              </p>

              <div className="mt-6 sm:mt-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {STARTER_PROMPTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => onSendMessage(item.prompt)}
                      className="group p-3.5 rounded-xl border border-[#E4E4E7] bg-white hover:border-[#18181B] hover:bg-[#FAFAFA] text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#18181B]"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-lg bg-[#F4F4F5] text-[#18181B] flex items-center justify-center shrink-0 border border-[#E4E4E7]">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#09090B]">
                            {item.title}
                          </div>
                          <div className="text-xs text-[#52525B] truncate">{item.summary}</div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {sessionFileCount > 0 && !isPreviewOpen && (
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={onOpenPreviewWindow}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-[#D4D4D8] hover:border-[#18181B] hover:bg-[#FAFAFA] text-xs font-semibold text-[#18181B] transition-colors cursor-pointer"
                  >
                    <Monitor className="w-3.5 h-3.5 text-[#52525B]" />
                    <span>Open Preview</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex flex-col items-end">
                  <div className="max-w-[92%] sm:max-w-xl rounded-xl border border-[#D4D4D8] bg-[#EAEAEF] px-3.5 sm:px-4 py-2.5 sm:py-3 text-[14.5px] sm:text-[15px] leading-relaxed text-[#09090B] break-words">
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {msg.attachments.map((att) => (
                          <button
                            key={att.id}
                            type="button"
                            onClick={() => onOpenFile(att)}
                            className="max-w-full inline-flex items-center gap-2 rounded-lg bg-white border border-[#D4D4D8] px-2.5 py-1.5 text-xs font-medium text-[#09090B] hover:border-[#18181B] cursor-pointer"
                          >
                            <Code2 className="w-3.5 h-3.5 text-[#52525B] shrink-0" />
                            <span className="truncate">{att.title || att.filename}</span>
                            <span className="text-[#52525B] font-mono-tabular shrink-0">
                              {att.fileCount}f · {formatBytes(att.sizeBytes)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="mt-2 text-right text-[11px] text-[#52525B] font-mono-tabular whitespace-nowrap">
                      You · {formatClockTime(msg.createdAt)}
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <article key={msg.id} className="flex items-start gap-2.5 sm:gap-3">
                <div
                  aria-hidden="true"
                  className="hidden sm:flex w-9 h-9 rounded-xl bg-white border border-[#E4E4E7] items-center justify-center shrink-0 mt-0.5 shadow-[0_1px_2px_rgba(9,9,11,0.04)]"
                >
                  <VodLogo className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0 rounded-xl bg-white border border-[#E4E4E7] px-3.5 py-3 sm:px-5 sm:py-4 shadow-[0_1px_2px_rgba(9,9,11,0.03)]">
                  {(msg.thoughtText || (msg.toolSteps && msg.toolSteps.length > 0)) && (
                    <div className="mb-2.5">
                      <button
                        type="button"
                        aria-expanded={Boolean(expandedDetailIds[msg.id])}
                        onClick={() => toggleMessageDetails(msg.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#52525B] hover:text-[#09090B] transition-colors cursor-pointer"
                      >
                        {expandedDetailIds[msg.id] ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {expandedDetailIds[msg.id]
                            ? 'Hide steps'
                            : msg.toolSteps && msg.toolSteps.length > 0
                              ? `Show ${msg.toolSteps.length} step${msg.toolSteps.length === 1 ? '' : 's'}`
                              : 'Show reasoning'}
                        </span>
                      </button>

                      {expandedDetailIds[msg.id] && (
                        <div className="mt-2 pt-2 border-t border-[#F4F4F5] space-y-2">
                          {msg.toolSteps && msg.toolSteps.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {msg.toolSteps.map((step) => (
                                <span
                                  key={step.id}
                                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#F4F4F5] border border-[#E4E4E7] text-[11px] text-[#09090B]"
                                >
                                  <Check className="w-3 h-3 text-[#16A34A] shrink-0" />
                                  <span className="font-medium">{step.label}</span>
                                  {step.summary && (
                                    <span className="text-[#52525B]">· {step.summary}</span>
                                  )}
                                </span>
                              ))}
                            </div>
                          )}
                          {msg.thoughtText && (
                            <p className="rounded-lg bg-[#F4F4F5] border border-[#E4E4E7] px-3 py-2 text-xs leading-relaxed text-[#52525B] whitespace-pre-wrap">
                              {msg.thoughtText}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="text-[14.5px] sm:text-[15px] leading-[1.65] text-[#09090B] space-y-2.5 break-words [&_p]:my-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1 [&_strong]:font-semibold [&_code]:font-mono-tabular [&_code]:text-[13px] [&_code]:bg-[#F4F4F5] [&_code]:border [&_code]:border-[#E4E4E7] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_pre]:bg-[#F4F4F5] [&_pre]:border [&_pre]:border-[#E4E4E7] [&_pre]:rounded-lg [&_pre]:p-3 [&_pre]:overflow-x-auto [&_pre_code]:border-0 [&_pre_code]:p-0 [&_pre_code]:bg-transparent [&_h1]:text-lg [&_h1]:font-bold [&_h2]:text-base [&_h2]:font-semibold [&_table]:block [&_table]:overflow-x-auto [&_table]:w-full [&_table]:border-collapse [&_th]:bg-[#F4F4F5] [&_th]:text-left [&_th]:px-3 [&_th]:py-2 [&_th]:text-xs [&_th]:font-semibold [&_td]:border-t [&_td]:border-[#E4E4E7] [&_td]:px-3 [&_td]:py-2 [&_td]:text-xs">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                  </div>

                  {msg.error && (
                    <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
                      {msg.error}
                    </div>
                  )}

                  {msg.attachments && msg.attachments.length > 0 && (
                    <BuildArtifactRow
                      attachments={msg.attachments}
                      activeFileId={activeFileId}
                      onOpenFile={onOpenFile}
                      onViewAllFiles={onViewAllFiles}
                    />
                  )}

                  <div className="mt-4 pt-2.5 border-t border-[#F4F4F5] flex items-center justify-between gap-3 text-[11px] text-[#71717A]">
                    <span className="font-mono-tabular whitespace-nowrap truncate">
                      VOD-Build{msg.model ? ` · ${msg.model}` : ''} · {formatClockTime(msg.createdAt)}
                    </span>

                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="inline-flex items-center gap-1 hover:text-[#09090B] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isStreaming}
                        onClick={() => onRegenerateMessage(msg.id)}
                        className="inline-flex items-center gap-1 hover:text-[#09090B] transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Regenerate</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}

          {isStreaming && (
            <div className="flex items-start gap-2.5 sm:gap-3" aria-live="polite">
              <div
                aria-hidden="true"
                className="hidden sm:flex w-9 h-9 rounded-xl bg-white border border-[#E4E4E7] items-center justify-center shrink-0 mt-0.5"
              >
                <Loader2 className="w-4 h-4 animate-spin text-[#18181B]" />
              </div>

              <div className="flex-1 min-w-0 rounded-xl bg-white border border-[#E4E4E7] px-3.5 py-3 sm:px-5 sm:py-4 shadow-[0_1px_2px_rgba(9,9,11,0.03)]">
                <ThinkingCard
                  thoughtText={liveThoughtText}
                  isStreaming={!liveText && liveSteps.length === 0}
                />

                <InlineToolTiles steps={liveSteps} isTurnActive={true} />

                {liveText ? (
                  <div className="text-[15px] leading-[1.65] text-[#09090B] space-y-2.5 [&_p]:my-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1 [&_strong]:font-semibold">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{liveText}</ReactMarkdown>
                    <span
                      aria-hidden="true"
                      className="inline-block w-1.5 h-4 align-middle bg-[#18181B] animate-pulse rounded-xs"
                    />
                  </div>
                ) : (
                  !liveThoughtText &&
                  liveSteps.length === 0 && (
                    <div className="text-xs text-[#52525B]">
                      Streaming response{liveModel ? ` via ${liveModel}` : ''}...
                    </div>
                  )
                )}

                {liveModel && (
                  <div className="mt-3 pt-2 border-t border-[#F4F4F5] text-[11px] text-[#71717A] font-mono-tabular">
                    Live SSE · {liveModel}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {showScrollBottom && (
        <button
          type="button"
          onClick={() => scrollToBottom(true)}
          aria-label="Scroll to latest message"
          className="absolute right-4 sm:right-6 bottom-24 sm:bottom-28 z-20 w-10 h-10 rounded-full bg-white border border-[#E4E4E7] shadow-[0_4px_14px_rgba(9,9,11,0.1)] flex items-center justify-center text-[#18181B] hover:border-[#18181B] transition-colors cursor-pointer"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      )}

      <div className="bg-[#F4F4F5] px-3 sm:px-6 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-4 pt-2 shrink-0">
        <form onSubmit={handleSubmit} className="max-w-2xl mx-auto relative">
          <AttachmentPopover
            isOpen={isAttachmentMenuOpen}
            files={allFiles}
            onClose={() => setIsAttachmentMenuOpen(false)}
            onOpenPreviewWindow={onOpenPreviewWindow}
            onSelectFileToAttach={(file) => onSelectPendingFile(file)}
            onPreviewFile={(file) => onOpenFile(file)}
          />

          {pendingFileAttachment && (
            <div className="mb-2 max-w-full inline-flex items-center gap-2 rounded-lg border border-[#D4D4D8] bg-white px-3 py-1.5 text-xs text-[#09090B] shadow-xs">
              <BuildArtifactIcon className="w-5 h-5 shrink-0" />
              <span className="font-medium truncate">{pendingFileAttachment.title || pendingFileAttachment.filename}</span>
              <span className="text-[#52525B] font-mono-tabular shrink-0">
                {pendingFileAttachment.fileCount}f · {formatBytes(pendingFileAttachment.sizeBytes)}
              </span>
              <button
                type="button"
                onClick={onClearPendingFile}
                aria-label={`Remove ${pendingFileAttachment.title || pendingFileAttachment.filename}`}
                className="ml-0.5 p-1 text-[#52525B] hover:text-[#09090B] cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="rounded-xl border border-[#D4D4D8] bg-white shadow-[0_2px_10px_rgba(9,9,11,0.04)] focus-within:border-[#18181B] focus-within:ring-2 focus-within:ring-[#18181B]/10 transition-all flex items-end gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 sm:py-2.5">
            <button
              type="button"
              data-attachment-trigger="true"
              aria-label="Workspace builds"
              aria-expanded={isAttachmentMenuOpen}
              disabled={isStreaming}
              onClick={() => setIsAttachmentMenuOpen((v) => !v)}
              className={`w-10 h-10 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50 ${
                isAttachmentMenuOpen
                  ? 'bg-[#EAEAEF] text-[#09090B]'
                  : 'text-[#71717A] hover:text-[#09090B] hover:bg-[#F4F4F5]'
              }`}
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <label htmlFor="vod-chat-input" className="sr-only">
              Message VOD-Build
            </label>
            <textarea
              id="vod-chat-input"
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Describe what to build..."
              className="flex-1 min-w-0 resize-none bg-transparent py-2 text-base sm:text-sm text-[#09090B] placeholder:text-[#71717A] focus:outline-none max-h-36"
            />

            {isStreaming ? (
              <button
                type="button"
                onClick={onStopStreaming}
                aria-label="Stop generating"
                className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg bg-[#18181B] hover:bg-[#27272A] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                aria-label="Send message"
                disabled={!input.trim()}
                className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg bg-[#18181B] hover:bg-[#27272A] disabled:bg-[#E4E4E7] disabled:text-[#A1A1AA] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
