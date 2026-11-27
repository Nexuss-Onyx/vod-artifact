import path from 'node:path';

export function sanitizeArtifactFilename(input: string, fallback = 'app.tsx'): string {
  const base = path.basename(input || '').replace(/[\x00-\x1f<>:"/\\|?*]+/g, '_').trim();
  if (!base || /^\.+$/.test(base)) {
    return fallback;
  }
  return base.replace(/\s+/g, '_');
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(2)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function isValidEntityId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{2,80}$/.test(id);
}
