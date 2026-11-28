import express from 'express';
import { runVodBuildChatAgent } from './geminiAgent.ts';
import { GEMINI_MODEL_PRIORITY } from './modelRouter.ts';
import { workspaceStore } from './store.ts';
import { isValidEntityId } from './utils.ts';

const IS_SERVERLESS = process.env.VERCEL === '1';

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '24mb' }));

  app.use('/api', async (_req, _res, next) => {
    try {
      await workspaceStore.init();
      next();
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'vod-build',
      models: GEMINI_MODEL_PRIORITY.map((m) => ({
        id: m.id,
        label: m.label,
        tier: m.tier,
        rpdLimit: m.rpdLimit,
      })),
    });
  });

  app.get('/api/workspace', (_req, res) => {
    res.json(workspaceStore.getWorkspaceSnapshot());
  });

  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    if (IS_SERVERLESS) {
      res.write('retry: 30000\n');
      res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, serverless: true })}\n\n`);
      res.end();
      return;
    }

    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

    workspaceStore.subscribeSse(res);
    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      workspaceStore.unsubscribeSse(res);
    });
  });

  app.post('/api/sessions', async (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title : 'New Build';
    const requestedId =
      typeof req.body?.id === 'string' && isValidEntityId(req.body.id) ? req.body.id : undefined;
    const session = workspaceStore.createSession(title, requestedId);
    if (IS_SERVERLESS) {
      await workspaceStore.flush();
    }
    res.status(201).json({ session });
  });

  app.get('/api/sessions/:sessionId', (req, res) => {
    const { sessionId } = req.params;
    if (!isValidEntityId(sessionId)) {
      res.status(400).json({ error: 'Invalid session ID.' });
      return;
    }
    const session = workspaceStore.getSession(sessionId);
    if (!session) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }
    res.json({
      session,
      messages: workspaceStore.getSessionMessages(sessionId),
      files: workspaceStore.getSessionFiles(sessionId),
    });
  });

  app.delete('/api/sessions/:sessionId', async (req, res) => {
    const { sessionId } = req.params;
    if (!isValidEntityId(sessionId)) {
      res.status(400).json({ error: 'Invalid session ID.' });
      return;
    }
    const deleted = workspaceStore.deleteSession(sessionId);
    if (!deleted) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }
    if (IS_SERVERLESS) {
      await workspaceStore.flush();
    }
    res.json({ ok: true });
  });

  app.post('/api/chat/stream', async (req, res) => {
    const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId : '';
    const promptInput = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const attachedFileId =
      typeof req.body?.attachedFileId === 'string' && isValidEntityId(req.body.attachedFileId)
        ? req.body.attachedFileId
        : undefined;
    const regenerateAssistantId =
      typeof req.body?.regenerateAssistantId === 'string' &&
      isValidEntityId(req.body.regenerateAssistantId)
        ? req.body.regenerateAssistantId
        : undefined;

    if (!isValidEntityId(sessionId)) {
      res.status(400).json({ error: 'Invalid session ID.' });
      return;
    }
    if (!workspaceStore.getSession(sessionId)) {
      workspaceStore.createSession('New Build', sessionId);
    }

    let prompt = promptInput;
    let effectiveAttachedFileId = attachedFileId;

    if (regenerateAssistantId) {
      const msgs = workspaceStore.getSessionMessages(sessionId);
      const targetIdx = msgs.findIndex((m) => m.id === regenerateAssistantId);
      if (targetIdx > 0 && msgs[targetIdx - 1].role === 'user') {
        const prevUser = msgs[targetIdx - 1];
        prompt = prevUser.content;
        effectiveAttachedFileId = prevUser.attachments?.[0]?.id;
        workspaceStore.deleteMessage(sessionId, regenerateAssistantId);
      }
    }

    if (!prompt) {
      res.status(400).json({ error: 'Message prompt is required.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    req.socket?.setNoDelay(true);
    res.flushHeaders();

    const abortController = new AbortController();
    let clientDisconnected = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
        abortController.abort();
      }
    });

    const sendSse = (event: string, data: unknown) => {
      if (clientDisconnected || res.writableEnded || res.destroyed) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    const heartbeat = setInterval(() => {
      if (clientDisconnected || res.writableEnded || res.destroyed) {
        clearInterval(heartbeat);
        return;
      }
      res.write(': ping\n\n');
    }, 12000);

    if (!regenerateAssistantId) {
      const attachedMeta = effectiveAttachedFileId
        ? workspaceStore.getFileMeta(effectiveAttachedFileId)
        : undefined;
      const userMessage = workspaceStore.appendMessage({
        sessionId,
        role: 'user',
        content: prompt,
        attachments: attachedMeta ? [attachedMeta] : undefined,
      });
      workspaceStore.renameSessionIfDefault(sessionId, prompt);
      sendSse('user_message', userMessage);
    }

    try {
      const result = await runVodBuildChatAgent({
        sessionId,
        userPrompt: prompt,
        attachedFileId: effectiveAttachedFileId,
        abortSignal: abortController.signal,
        onEvent: (ev) => {
          sendSse(ev.type, ev.payload);
        },
      });

      if (clientDisconnected) {
        res.end();
        return;
      }

      const assistantMessage = workspaceStore.appendMessage({
        sessionId,
        role: 'assistant',
        content: result.assistantText,
        model: result.modelUsed,
        thoughtText: result.thoughtText || undefined,
        toolSteps: result.toolSteps.length > 0 ? result.toolSteps : undefined,
        attachments: result.attachments.length > 0 ? result.attachments : undefined,
      });

      if (IS_SERVERLESS) {
        await workspaceStore.flush();
      }

      sendSse('done', { message: assistantMessage });
      res.end();
    } catch (err) {
      if (clientDisconnected) {
        res.end();
        return;
      }
      const errorMsg = err instanceof Error ? err.message : 'Unexpected agent error.';
      const errorMessage = workspaceStore.appendMessage({
        sessionId,
        role: 'assistant',
        content: `Error: ${errorMsg}`,
        error: errorMsg,
      });
      if (IS_SERVERLESS) {
        await workspaceStore.flush();
      }
      sendSse('error', { error: errorMsg, message: errorMessage });
      res.end();
    } finally {
      clearInterval(heartbeat);
    }
  });

  return app;
}
