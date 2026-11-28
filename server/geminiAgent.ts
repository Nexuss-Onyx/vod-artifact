import {
  type Content,
  GoogleGenAI,
  type Part,
} from '@google/genai';
import type { AgentToolStep, BuildArtifact } from '../src/types/vod.ts';
import {
  buildThinkingConfigForModel,
  classifyModelError,
  extractErrorMessage,
  ModelCooldownTracker,
  type ModelSpec,
} from './modelRouter.ts';
import { workspaceStore } from './store.ts';
import { buildVodBuildSystemPrompt } from './systemPrompt.ts';

const modelCooldownTracker = new ModelCooldownTracker();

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

async function streamWithModelFallback(params: {
  ai: GoogleGenAI;
  contents: Content[];
  systemInstruction: string;
  abortSignal?: AbortSignal;
  onEvent: (ev: AgentStreamEvent) => void;
}): Promise<{
  model: ModelSpec;
  turnText: string;
  thoughtDeltaText: string;
}> {
  const candidates = modelCooldownTracker.getOrderedCandidates();
  let lastError: unknown = null;

  for (const candidate of candidates) {
    if (params.abortSignal?.aborted) {
      throw new Error('Request aborted by client.');
    }

    const baseThinkingConfig = buildThinkingConfigForModel(candidate);
    const thinkingAttempts: Array<ReturnType<typeof buildThinkingConfigForModel>> =
      baseThinkingConfig ? [baseThinkingConfig, undefined] : [undefined];

    for (const thinkingConfig of thinkingAttempts) {
      let emittedAnyChunk = false;
      let turnText = '';
      let thoughtDeltaText = '';

      try {
        const stream = await params.ai.models.generateContentStream({
          model: candidate.id,
          contents: params.contents,
          config: {
            systemInstruction: params.systemInstruction,
            ...(thinkingConfig ? { thinkingConfig } : {}),
            abortSignal: params.abortSignal,
          },
        });

        for await (const chunk of stream) {
          if (params.abortSignal?.aborted) {
            break;
          }
          const candidateParts: Part[] = chunk.candidates?.[0]?.content?.parts ?? [];
          for (const part of candidateParts) {
            if (part.thought && part.text) {
              emittedAnyChunk = true;
              thoughtDeltaText += part.text;
              params.onEvent({
                type: 'thought_delta',
                payload: { delta: part.text },
              });
            } else if (part.text) {
              emittedAnyChunk = true;
              turnText += part.text;
              params.onEvent({
                type: 'text_delta',
                payload: { delta: part.text },
              });
            }
          }
        }

        modelCooldownTracker.clearCooldown(candidate.id);
        return {
          model: candidate,
          turnText,
          thoughtDeltaText,
        };
      } catch (err) {
        if (params.abortSignal?.aborted) {
          return {
            model: candidate,
            turnText,
            thoughtDeltaText,
          };
        }

        if (emittedAnyChunk) {
          throw err;
        }

        lastError = err;
        const disposition = classifyModelError(err, Boolean(thinkingConfig));
        if (disposition.action === 'fail_immediately') {
          throw new Error(disposition.reason);
        }
        if (disposition.action === 'retry_without_thinking') {
          continue;
        }

        modelCooldownTracker.markCooldown(candidate.id, disposition.cooldownMs);
        break;
      }
    }
  }

  throw new Error(
    `All configured Gemini models failed. Last error: ${extractErrorMessage(lastError)}`,
  );
}

export async function runVodBuildChatAgent(params: {
  sessionId: string;
  userPrompt: string;
  attachedFileId?: string;
  abortSignal?: AbortSignal;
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

  const result = await streamWithModelFallback({
    ai,
    contents,
    systemInstruction,
    abortSignal: params.abortSignal,
    onEvent: params.onEvent,
  });

  return {
    assistantText: result.turnText.trim() || 'Completed.',
    thoughtText: result.thoughtDeltaText.trim(),
    toolSteps: [],
    attachments: [],
  };
}
