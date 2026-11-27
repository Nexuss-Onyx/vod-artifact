import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { WorkspaceStore } from './store.ts';

test('WorkspaceStore persists partitioned index, per-session messages, and build artifacts across reloads', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vod-build-store-test-'));
  try {
    const store1 = new WorkspaceStore(tmpDir);
    await store1.init();

    const created = store1.createSession('Analytics Dashboard', 'session_custom_1');
    const duplicate = store1.createSession('Ignored Title', 'session_custom_1');
    assert.equal(duplicate.id, created.id);
    assert.equal(duplicate.title, 'Analytics Dashboard');

    store1.appendMessage({
      id: 'msg_test_1',
      sessionId: created.id,
      role: 'user',
      content: 'Build an analytics workspace',
    });

    const sampleBuffer = Buffer.from(JSON.stringify({ entry: 'App.tsx' }), 'utf8');
    const savedFile = store1.saveBuildArtifact({
      sessionId: created.id,
      filename: 'Analytics App',
      title: 'Analytics App',
      buffer: sampleBuffer,
      summary: 'React + TypeScript project',
      fileCount: 4,
      source: 'generated',
    });

    await store1.flush();

    assert.equal(fs.existsSync(path.join(tmpDir, 'index.json')), true);
    assert.equal(fs.existsSync(path.join(tmpDir, 'sessions', 'session_custom_1.json')), true);
    assert.equal(fs.existsSync(path.join(tmpDir, 'files', `${savedFile.id}.json`)), true);

    const indexRaw = fs.readFileSync(path.join(tmpDir, 'index.json'), 'utf8');
    assert.equal(indexRaw.includes('\n'), false);

    const store2 = new WorkspaceStore(tmpDir);
    await store2.init();

    const loadedSession = store2.getSession('session_custom_1');
    assert.ok(loadedSession);
    assert.equal(loadedSession.title, 'Analytics Dashboard');
    assert.equal(store2.getSessionMessages('session_custom_1').length, 1);
    assert.equal(store2.getSessionMessages('session_custom_1')[0].content, 'Build an analytics workspace');

    const loadedBuffer = await store2.getFileBufferAsync(savedFile.id);
    assert.deepEqual(loadedBuffer, sampleBuffer);

    assert.equal(store2.deleteSession('session_custom_1'), true);
    await store2.flush();
    assert.equal(fs.existsSync(path.join(tmpDir, 'sessions', 'session_custom_1.json')), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('WorkspaceStore resets pre-Build v3 slide index cleanly', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vod-build-reset-'));
  try {
    fs.writeFileSync(
      path.join(tmpDir, 'index.json'),
      JSON.stringify({ version: 3, engine: 'pptx', sessions: [{ id: 'old' }], files: [] }),
      'utf8',
    );
    const store = new WorkspaceStore(tmpDir);
    await store.init();
    const snap = store.getWorkspaceSnapshot();
    assert.equal(snap.files.length, 0);
    assert.equal(snap.sessions[0].title, 'New Build');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
