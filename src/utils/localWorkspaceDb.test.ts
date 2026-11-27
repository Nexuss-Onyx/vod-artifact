import test from 'node:test';
import assert from 'node:assert/strict';
import { arrayBufferToBase64, base64ToArrayBuffer } from './localWorkspaceDb.ts';

test('arrayBufferToBase64 and base64ToArrayBuffer round-trip binary bytes cleanly', () => {
  const input = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00, 0xff, 0x7f, 0x80, 0x10]);
  const b64 = arrayBufferToBase64(input.buffer);
  const decoded = new Uint8Array(base64ToArrayBuffer(b64));
  assert.deepEqual(Array.from(decoded), Array.from(input));
});
