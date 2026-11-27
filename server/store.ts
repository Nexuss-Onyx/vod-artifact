import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Response } from 'express';
import type {
  BuildArtifact,
  ChatMessage,
  ChatSession,
  WorkspaceSnapshot,
} from '../src/types/vod.ts';
import { isValidEntityId, sanitizeArtifactFilename } from './utils.ts';

export function resolveWritableDataDir(preferredOverride?: string): string {
  const candidates = [
    preferredOverride,
    process.env.VOD_DATA_DIR,
    path.resolve(process.cwd(), 'data'),
    path.resolve(os.tmpdir(), 'vod-build-data'),
  ].filter((v): v is string => Boolean(v && v.trim()));

  for (const dir of candidates) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.accessSync(dir, fs.constants.W_OK);
      return dir;
    } catch {
      // Try next writable location
    }
  }
  return path.resolve(os.tmpdir(), 'vod-build-data');
}

interface PersistedIndex {
  version: 4;
  engine: 'build';
  sessions: ChatSession[];
  files: BuildArtifact[];
}

interface LegacyWorkspace {
  sessions?: ChatSession[];
  messages?: ChatMessage[];
  files?: BuildArtifact[];
}

async function atomicWriteText(targetPath: string, content: string): Promise<void> {
  const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  await fs.promises.writeFile(tmpPath, content, 'utf8');
  await fs.promises.rename(tmpPath, targetPath);
}

export class WorkspaceStore {
  private readonly dataDir: string;
  private readonly filesDir: string;
  private readonly sessionsDir: string;
  private readonly indexPath: string;
  private readonly legacyStatePath: string;

  private sessions: ChatSession[] = [];
  private files: BuildArtifact[] = [];
  private messagesBySession = new Map<string, ChatMessage[]>();

  private sseClients = new Set<Response>();
  private initialized = false;

  private indexDirty = false;
  private dirtySessions = new Set<string>();
  private deletedSessionIds = new Set<string>();
  private flushTimer: NodeJS.Timeout | null = null;
  private activeFlushPromise: Promise<void> | null = null;

  constructor(customDataDir?: string) {
    this.dataDir = resolveWritableDataDir(customDataDir);
    this.filesDir = path.resolve(this.dataDir, 'files');
    this.sessionsDir = path.resolve(this.dataDir, 'sessions');
    this.indexPath = path.resolve(this.dataDir, 'index.json');
    this.legacyStatePath = path.resolve(this.dataDir, 'workspace.json');
  }

  getDataDir(): string {
    return this.dataDir;
  }

  private ensureStorageDirs(): void {
    fs.mkdirSync(this.dataDir, { recursive: true });
    fs.mkdirSync(this.filesDir, { recursive: true });
    fs.mkdirSync(this.sessionsDir, { recursive: true });
  }

  private resolveSafeFilePath(fileId: string): string {
    if (!isValidEntityId(fileId)) {
      throw new Error('Invalid file identifier.');
    }
    const resolved = path.resolve(this.filesDir, `${fileId}.json`);
    if (!resolved.startsWith(this.filesDir + path.sep)) {
      throw new Error('Path traversal rejected.');
    }
    return resolved;
  }

  private resolveSafeSessionPath(sessionId: string): string {
    if (!isValidEntityId(sessionId)) {
      throw new Error('Invalid session identifier.');
    }
    const resolved = path.resolve(this.sessionsDir, `${sessionId}.json`);
    if (!resolved.startsWith(this.sessionsDir + path.sep)) {
      throw new Error('Path traversal rejected.');
    }
    return resolved;
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    this.ensureStorageDirs();

    if (fs.existsSync(this.indexPath)) {
      try {
        const raw = await fs.promises.readFile(this.indexPath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<PersistedIndex> & { version?: number };
        if (parsed.version === 4 && parsed.engine === 'build') {
          this.sessions = Array.isArray(parsed.sessions) ? parsed.sessions : [];
          this.files = Array.isArray(parsed.files) ? parsed.files : [];
        } else {
          // Reset pre-Build (Slide/Word) workspace data cleanly
          this.sessions = [];
          this.files = [];
        }
      } catch {
        this.sessions = [];
        this.files = [];
      }
    } else if (fs.existsSync(this.legacyStatePath)) {
      try {
        const raw = await fs.promises.readFile(this.legacyStatePath, 'utf8');
        const legacy = JSON.parse(raw) as LegacyWorkspace;
        this.sessions = Array.isArray(legacy.sessions) ? legacy.sessions : [];
        this.files = Array.isArray(legacy.files) ? legacy.files : [];
        const legacyMsgs = Array.isArray(legacy.messages) ? legacy.messages : [];
        for (const msg of legacyMsgs) {
          const list = this.messagesBySession.get(msg.sessionId) ?? [];
          list.push(msg);
          this.messagesBySession.set(msg.sessionId, list);
        }
        this.indexDirty = true;
        for (const s of this.sessions) {
          this.dirtySessions.add(s.id);
        }
        await this.flush();
      } catch {
        this.sessions = [];
        this.files = [];
      }
    }

    if (this.sessions.length === 0) {
      await this.seedInitialWorkspace();
    }
    this.initialized = true;
  }

  private schedulePersist(options: { index?: boolean; sessionId?: string; deleteSessionId?: string }): void {
    if (options.index) this.indexDirty = true;
    if (options.sessionId) {
      this.deletedSessionIds.delete(options.sessionId);
      this.dirtySessions.add(options.sessionId);
    }
    if (options.deleteSessionId) {
      this.dirtySessions.delete(options.deleteSessionId);
      this.deletedSessionIds.add(options.deleteSessionId);
    }

    if (this.flushTimer) return;
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      void this.flush();
    }, 30);
  }

  async flush(): Promise<void> {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    if (this.activeFlushPromise) {
      await this.activeFlushPromise;
    }

    const doFlush = async () => {
      this.ensureStorageDirs();
      const tasks: Promise<void>[] = [];

      if (this.indexDirty) {
        this.indexDirty = false;
        const payload: PersistedIndex = {
          version: 4,
          engine: 'build',
          sessions: this.sessions,
          files: this.files,
        };
        tasks.push(atomicWriteText(this.indexPath, JSON.stringify(payload)));
      }

      const sessionIds = Array.from(this.dirtySessions);
      this.dirtySessions.clear();
      for (const sid of sessionIds) {
        const msgs = this.messagesBySession.get(sid) ?? [];
        try {
          const target = this.resolveSafeSessionPath(sid);
          tasks.push(atomicWriteText(target, JSON.stringify({ sessionId: sid, messages: msgs })));
        } catch {
          // Ignore invalid IDs
        }
      }

      const toDelete = Array.from(this.deletedSessionIds);
      this.deletedSessionIds.clear();
      for (const sid of toDelete) {
        try {
          const target = this.resolveSafeSessionPath(sid);
          tasks.push(
            fs.promises.unlink(target).catch(() => {
              // File may not exist on disk yet
            }),
          );
        } catch {
          // Ignore invalid IDs
        }
      }

      if (tasks.length > 0) {
        await Promise.all(tasks);
      }
    };

    this.activeFlushPromise = doFlush().finally(() => {
      this.activeFlushPromise = null;
    });
    await this.activeFlushPromise;
  }

  private ensureSessionMessagesLoaded(sessionId: string): ChatMessage[] {
    const cached = this.messagesBySession.get(sessionId);
    if (cached) return cached;

    try {
      const target = this.resolveSafeSessionPath(sessionId);
      if (fs.existsSync(target)) {
        const raw = fs.readFileSync(target, 'utf8');
        const parsed = JSON.parse(raw) as { messages?: ChatMessage[] };
        const msgs = Array.isArray(parsed.messages) ? parsed.messages : [];
        this.messagesBySession.set(sessionId, msgs);
        return msgs;
      }
    } catch {
      // Fallback to empty message list
    }
    const empty: ChatMessage[] = [];
    this.messagesBySession.set(sessionId, empty);
    return empty;
  }

  private async seedInitialWorkspace(): Promise<void> {
    const nowIso = new Date().toISOString();
    const sessionId = 'session_vod_build';

    const session: ChatSession = {
      id: sessionId,
      title: 'New Build',
      createdAt: nowIso,
      updatedAt: nowIso,
      messageCount: 0,
      fileCount: 0,
    };

    this.sessions = [session];
    this.files = [];
    this.messagesBySession.set(sessionId, []);
    this.indexDirty = true;
    this.dirtySessions.add(sessionId);
    await this.flush();
  }

  subscribeSse(res: Response): void {
    this.sseClients.add(res);
  }

  unsubscribeSse(res: Response): void {
    this.sseClients.delete(res);
  }

  broadcast(eventType: string, payload: unknown): void {
    const data = `event: ${eventType}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of this.sseClients) {
      try {
        client.write(data);
      } catch {
        this.sseClients.delete(client);
      }
    }
  }

  getWorkspaceSnapshot(): WorkspaceSnapshot {
    return {
      sessions: [...this.sessions].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      files: [...this.files].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    };
  }

  getSession(sessionId: string): ChatSession | undefined {
    return this.sessions.find((s) => s.id === sessionId);
  }

  getSessionMessages(sessionId: string): ChatMessage[] {
    const msgs = this.ensureSessionMessagesLoaded(sessionId);
    return [...msgs].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  getSessionFiles(sessionId: string): BuildArtifact[] {
    return this.files
      .filter((f) => f.sessionId === sessionId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  getAllFiles(): BuildArtifact[] {
    return [...this.files].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  getFileMeta(fileId: string): BuildArtifact | undefined {
    return this.files.find((f) => f.id === fileId);
  }

  async getFileBufferAsync(fileId: string): Promise<Buffer> {
    const targetPath = this.resolveSafeFilePath(fileId);
    try {
      return await fs.promises.readFile(targetPath);
    } catch {
      throw new Error('Build artifact not found on disk.');
    }
  }

  createSession(title: string, requestedId?: string): ChatSession {
    const cleanId = requestedId && isValidEntityId(requestedId) ? requestedId : undefined;
    if (cleanId) {
      const existing = this.sessions.find((s) => s.id === cleanId);
      if (existing) {
        return existing;
      }
    }

    const now = new Date().toISOString();
    const session: ChatSession = {
      id: cleanId || `session_${crypto.randomBytes(6).toString('hex')}`,
      title: (title || 'New Build').trim().slice(0, 120),
      createdAt: now,
      updatedAt: now,
      messageCount: 0,
      fileCount: 0,
    };
    this.sessions.unshift(session);
    this.messagesBySession.set(session.id, []);
    this.schedulePersist({ index: true, sessionId: session.id });
    this.broadcast('workspace_updated', { kind: 'session_created', session });
    return session;
  }

  renameSessionIfDefault(sessionId: string, firstPrompt: string): void {
    const session = this.sessions.find((s) => s.id === sessionId);
    if (!session) return;
    if (session.title === 'New Build' || session.title === 'New Chat') {
      const cleaned = firstPrompt.replace(/\s+/g, ' ').trim();
      session.title = cleaned.length > 52 ? `${cleaned.slice(0, 49)}...` : cleaned || 'Untitled Build';
      this.schedulePersist({ index: true });
      this.broadcast('workspace_updated', { kind: 'session_updated', session });
    }
  }

  deleteSession(sessionId: string): boolean {
    const idx = this.sessions.findIndex((s) => s.id === sessionId);
    if (idx === -1) return false;
    this.sessions.splice(idx, 1);
    this.messagesBySession.delete(sessionId);

    const removedFiles = this.files.filter((f) => f.sessionId === sessionId);
    this.files = this.files.filter((f) => f.sessionId !== sessionId);
    for (const f of removedFiles) {
      try {
        const p = this.resolveSafeFilePath(f.id);
        void fs.promises.unlink(p).catch(() => {});
      } catch {
        // Ignore cleanup errors
      }
    }

    this.schedulePersist({ index: true, deleteSessionId: sessionId });
    this.broadcast('workspace_updated', { kind: 'session_deleted', sessionId });
    return true;
  }

  appendMessage(
    message: Omit<ChatMessage, 'id' | 'createdAt'> & { id?: string; createdAt?: string },
  ): ChatMessage {
    const now = message.createdAt || new Date().toISOString();
    const fullMessage: ChatMessage = {
      ...message,
      id: message.id || `msg_${crypto.randomBytes(6).toString('hex')}`,
      createdAt: now,
    };

    const msgs = this.ensureSessionMessagesLoaded(message.sessionId);
    if (!msgs.some((m) => m.id === fullMessage.id)) {
      msgs.push(fullMessage);
    }

    const session = this.sessions.find((s) => s.id === message.sessionId);
    if (session) {
      session.updatedAt = now;
      session.messageCount = msgs.length;
    }

    this.schedulePersist({ index: true, sessionId: message.sessionId });
    this.broadcast('workspace_updated', { kind: 'message_added', sessionId: message.sessionId });
    return fullMessage;
  }

  deleteMessage(sessionId: string, messageId: string): void {
    const msgs = this.ensureSessionMessagesLoaded(sessionId);
    const filtered = msgs.filter((m) => m.id !== messageId);
    this.messagesBySession.set(sessionId, filtered);

    const session = this.sessions.find((s) => s.id === sessionId);
    if (session) {
      session.messageCount = filtered.length;
    }
    this.schedulePersist({ index: true, sessionId });
  }

  saveBuildArtifact(params: {
    sessionId: string;
    filename: string;
    title: string;
    buffer: Buffer;
    summary: string;
    fileCount: number;
    source: 'generated' | 'uploaded' | 'edited';
    requestedId?: string;
  }): BuildArtifact {
    const cleanId =
      params.requestedId && isValidEntityId(params.requestedId) ? params.requestedId : undefined;
    if (cleanId) {
      const existing = this.files.find((f) => f.id === cleanId);
      if (existing) {
        return existing;
      }
    }

    const now = new Date().toISOString();
    const safeName = sanitizeArtifactFilename(params.filename);
    const fileId = cleanId || `build_${crypto.randomBytes(6).toString('hex')}`;
    this.ensureStorageDirs();
    fs.writeFileSync(this.resolveSafeFilePath(fileId), params.buffer);

    const existingSameName = this.files.filter(
      (f) => f.sessionId === params.sessionId && f.filename.toLowerCase() === safeName.toLowerCase(),
    );

    const artifact: BuildArtifact = {
      id: fileId,
      sessionId: params.sessionId,
      filename: safeName,
      title: params.title || safeName,
      sizeBytes: params.buffer.length,
      createdAt: now,
      updatedAt: now,
      version: existingSameName.length + 1,
      summary: params.summary,
      framework: 'react-ts',
      fileCount: params.fileCount,
      source: params.source,
    };

    this.files.unshift(artifact);
    const session = this.sessions.find((s) => s.id === params.sessionId);
    if (session) {
      session.updatedAt = now;
      session.fileCount = this.files.filter((f) => f.sessionId === session.id).length;
    }

    this.schedulePersist({ index: true });
    this.broadcast('workspace_updated', { kind: 'file_created', file: artifact });
    return artifact;
  }
}

export const workspaceStore = new WorkspaceStore();
