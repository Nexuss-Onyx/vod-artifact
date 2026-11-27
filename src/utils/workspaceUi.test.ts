import test from 'node:test';
import assert from 'node:assert/strict';
import type { BuildArtifact } from '../types/vod';
import { shouldShowPreviewToggle } from './workspaceUi';

const sampleArtifact: BuildArtifact = {
  id: 'build_1',
  sessionId: 'session_1',
  filename: 'app.tsx',
  title: 'Habit Tracker',
  sizeBytes: 2048,
  createdAt: '2026-11-27T12:00:00.000Z',
  updatedAt: '2026-11-27T12:00:00.000Z',
  version: 1,
  summary: 'Tracker app',
  framework: 'react-ts',
  fileCount: 2,
  source: 'generated',
};

test('shouldShowPreviewToggle stays hidden when nothing is visible or launched', () => {
  assert.equal(
    shouldShowPreviewToggle({
      isPreviewOpen: false,
      activeArtifact: null,
      sessionFiles: [],
    }),
    false,
  );
});

test('shouldShowPreviewToggle becomes visible when an artifact is active, present, or launched', () => {
  assert.equal(
    shouldShowPreviewToggle({
      isPreviewOpen: false,
      activeArtifact: sampleArtifact,
      sessionFiles: [],
    }),
    true,
  );

  assert.equal(
    shouldShowPreviewToggle({
      isPreviewOpen: false,
      activeArtifact: null,
      sessionFiles: [sampleArtifact],
    }),
    true,
  );

  assert.equal(
    shouldShowPreviewToggle({
      isPreviewOpen: true,
      activeArtifact: null,
      sessionFiles: [],
    }),
    true,
  );
});
