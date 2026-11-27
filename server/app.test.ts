import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApiApp } from './app.ts';
import { buildVodBuildSystemPrompt, loadVodBuildSkill } from './systemPrompt.ts';

test('buildVodBuildSystemPrompt loads synthesized VOD-Build skill without slide references', () => {
  const skill = loadVodBuildSkill();
  assert.ok(skill.includes('VOD-Build'));
  assert.ok(skill.includes('Two-Pass Frontend Design Process'));
  assert.ok(skill.includes('TypeScript, React, & Vite Architecture Standards'));

  const prompt = buildVodBuildSystemPrompt();
  assert.ok(prompt.includes('VOD-Build'));
  assert.ok(!prompt.toLowerCase().includes('pptx'));
  assert.ok(!prompt.toLowerCase().includes('powerpoint'));
});

test('createApiApp serves health, workspace, and session endpoints for Vod Build', async () => {
  const app = createApiApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const port = (server.address() as AddressInfo).port;
    const baseUrl = `http://127.0.0.1:${port}`;

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as { ok: boolean; service: string };
    assert.equal(health.ok, true);
    assert.equal(health.service, 'vod-build');

    const wsRes = await fetch(`${baseUrl}/api/workspace`);
    assert.equal(wsRes.status, 200);
    const ws = (await wsRes.json()) as { sessions: unknown[]; files: unknown[] };
    assert.ok(Array.isArray(ws.sessions));
    assert.ok(ws.sessions.length >= 1);
    assert.ok(Array.isArray(ws.files));

    const createRes = await fetch(`${baseUrl}/api/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'session_build_test', title: 'Test Build Workspace' }),
    });
    assert.equal(createRes.status, 201);

    const getRes = await fetch(`${baseUrl}/api/sessions/session_build_test`);
    assert.equal(getRes.status, 200);
    const detail = (await getRes.json()) as { session: { title: string } };
    assert.equal(detail.session.title, 'Test Build Workspace');

    const delRes = await fetch(`${baseUrl}/api/sessions/session_build_test`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('Vercel serverless entry api/index.ts exports a working Express handler', async () => {
  const { default: vercelApp } = await import('../api/index.ts');
  const server = http.createServer(vercelApp);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const port = (server.address() as AddressInfo).port;
    const res = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { ok: boolean; service: string };
    assert.equal(body.ok, true);
    assert.equal(body.service, 'vod-build');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
