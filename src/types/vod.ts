export type BuildViewerMode = 'preview' | 'code';

export type ViewportPreset = 'desktop' | 'tablet' | 'mobile';

export interface BuildArtifact {
  id: string;
  sessionId: string;
  filename: string;
  title: string;
  sizeBytes: number;
  createdAt: string;
  updatedAt: string;
  version: number;
  summary: string;
  framework: 'react-ts';
  fileCount: number;
  source: 'generated' | 'uploaded' | 'edited';
}

export interface AgentToolStep {
  id: string;
  toolName: string;
  label: string;
  status: 'started' | 'processing' | 'finished' | 'error';
  summary?: string;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  model?: string;
  thoughtText?: string;
  toolSteps?: AgentToolStep[];
  attachments?: BuildArtifact[];
  error?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  fileCount: number;
}

export interface WorkspaceSnapshot {
  sessions: ChatSession[];
  files: BuildArtifact[];
}
