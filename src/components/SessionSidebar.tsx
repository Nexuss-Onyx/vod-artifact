import { MessageSquare, Search, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ChatSession } from '../types/vod';
import { formatShortTime } from '../utils/format';

interface SessionSidebarProps {
  sessions: ChatSession[];
  activeSessionId: string;
  isLoading: boolean;
  isOpen: boolean;
  onClose: () => void;
  onSelectSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
}

export function SessionSidebar({
  sessions,
  activeSessionId,
  isLoading,
  isOpen,
  onClose,
  onSelectSession,
  onDeleteSession,
}: SessionSidebarProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filtered = sessions.filter((s) =>
    s.title.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <>
      <div
        className="fixed inset-0 bg-[#09090B]/35 backdrop-blur-[1px] z-30 lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label="Build History"
        className="fixed lg:static inset-y-0 left-0 z-40 w-[min(86vw,18rem)] sm:w-72 border-r border-[#E4E4E7] bg-[#EFEFF2] flex flex-col shrink-0"
      >
        <div className="p-3.5 border-b border-[#E4E4E7] flex items-center gap-2 bg-[#F4F4F5]">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="session-search" className="sr-only">
              Search builds
            </label>
            <input
              id="session-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search builds..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#E4E4E7] rounded-lg text-[#09090B] placeholder:text-[#71717A] focus:outline-none focus:border-[#18181B]"
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close build history"
            className="w-9 h-9 rounded-lg text-[#52525B] hover:text-[#09090B] hover:bg-[#E4E4E7]/70 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2.5 py-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-1">
          {isLoading ? (
            <div className="space-y-2 px-1 py-2">
              <div className="h-11 rounded-lg bg-[#E4E4E7]/70 animate-pulse" />
              <div className="h-11 rounded-lg bg-[#E4E4E7]/70 animate-pulse" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-[#52525B]">
              No builds found.
            </div>
          ) : (
            filtered.map((session) => {
              const isActive = session.id === activeSessionId;
              return (
                <div
                  key={session.id}
                  className={`group flex items-start gap-2 rounded-lg px-2.5 py-2 transition-colors ${
                    isActive
                      ? 'bg-white border border-[#D4D4D8] shadow-[0_1px_2px_rgba(9,9,11,0.06)]'
                      : 'border border-transparent hover:bg-white/75'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSession(session.id)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <MessageSquare
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-[#18181B]' : 'text-[#71717A]'
                        }`}
                      />
                      <span
                        className={`text-[13px] font-medium truncate ${
                          isActive ? 'text-[#09090B]' : 'text-[#3F3F46]'
                        }`}
                      >
                        {session.title}
                      </span>
                    </div>
                    <div className="mt-0.5 pl-5.5 text-[11px] text-[#71717A] font-mono-tabular truncate">
                      {formatShortTime(session.updatedAt)} · {session.messageCount} msg
                      {session.messageCount === 1 ? '' : 's'}
                    </div>
                  </button>

                  {sessions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteSession(session.id)}
                      aria-label={`Delete build ${session.title}`}
                      className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus:opacity-100 p-1.5 sm:p-1 rounded-md text-[#71717A] hover:text-red-600 hover:bg-red-50 transition-all cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
