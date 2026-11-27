import {
  type Content,
  GoogleGenAI,
  type Part,
  ThinkingLevel,
} from '@google/genai';
import type { AgentToolStep, BuildArtifact } from '../src/types/vod.ts';
import { workspaceStore } from './store.ts';
import { buildVodBuildSystemPrompt } from './systemPrompt.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface AgentStreamEvent {
  type: 'thought_delta' | 'text_delta' | 'tool_update' | 'done' | 'error';
  payload: unknown;
}

export async function runVodBuildChatAgent(params: {
  sessionId: string;
  userPrompt: string;
  attachedFileId?: string;
  onEvent: (ev: AgentStreamEvent) => void;
}): Promise<{
  assistantText: string;
  thoughtText: string;
  toolSteps: AgentToolStep[];
  attachments: BuildArtifact[];
}> {
  const ai = getGeminiClient();
  const systemInstruction = buildVodBuildSystemPrompt();

  const historyMessages = workspaceStore.getSessionMessages(params.sessionId);
  const contents: Content[] = [];

  for (const msg of historyMessages.slice(-14)) {
    contents.push({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }],
    });
  }

  const lastMsg = historyMessages[historyMessages.length - 1];
  if (!lastMsg || lastMsg.role !== 'user' || lastMsg.content !== params.userPrompt) {
    contents.push({ role: 'user', parts: [{ text: params.userPrompt }] });
  }

  const stream = await ai.models.generateContentStream({
    model: 'gemini-4-hydrogen',
    contents,
    config: {
      systemInstruction,
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.HIGH,
        includeThoughts: true,
      },
    },
  });

  let accumulatedThoughts = '';
  let turnText = '';

  for await (const chunk of stream) {
    const candidateParts: Part[] = chunk.candidates?.[0]?.content?.parts ?? [];
    for (const part of candidateParts) {
      if (part.thought && part.text) {
        accumulatedThoughts += part.text;
        params.onEvent({
          type: 'thought_delta',
          payload: { delta: part.text },
        });
      } else if (part.text) {
        turnText += part.text;
        params.onEvent({
          type: 'text_delta',
          payload: { delta: part.text },
        });
      }
    }
  }

  return {
    assistantText: turnText.trim() || 'Completed.',
    thoughtText: accumulatedThoughts.trim(),
    toolSteps: [],
    attachments: [],
  };
}
