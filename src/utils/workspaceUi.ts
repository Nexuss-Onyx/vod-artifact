import type { BuildArtifact } from '../types/vod';

export interface PreviewVisibilityState {
  isPreviewOpen: boolean;
  activeArtifact: BuildArtifact | null;
  sessionFiles: BuildArtifact[];
}

/**
 * The top bar preview toggle (the third header control) stays hidden on
 * empty sessions and becomes visible once a build artifact exists or is launched.
 */
export function shouldShowPreviewToggle(state: PreviewVisibilityState): boolean {
  return (
    state.isPreviewOpen ||
    state.activeArtifact !== null ||
    state.sessionFiles.length > 0
  );
}
