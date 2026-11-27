interface MarkProps {
  className?: string;
}

/**
 * Abstract Vod Brand Logo: interlocking folded prism planes in monochrome graphite & pewter.
 */
export function VodLogo({ className = 'w-7 h-7' }: MarkProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Left ascending structural plane — Obsidian Charcoal */}
      <path
        d="M5.5 8.5L13.5 6L18.5 23.5L11.5 28.5L5.5 8.5Z"
        fill="#18181B"
      />
      {/* Upper intersecting facet — Deep Graphite */}
      <path
        d="M13.5 6L21.5 11.5L18.5 23.5L13.5 6Z"
        fill="#3F3F46"
      />
      {/* Right kinetic ribbon — Cool Pewter */}
      <path
        d="M23.5 7.5L31 10L23.5 29.5L16.5 26.5L23.5 7.5Z"
        fill="#52525B"
      />
      {/* Crystalline highlight fold — Mist Silver */}
      <path
        d="M23.5 7.5L26.5 15.5L19.8 18.2L23.5 7.5Z"
        fill="#A1A1AA"
        fillOpacity="0.9"
      />
    </svg>
  );
}

/**
 * Minimal layered app/component window mark for Vod Build artifacts.
 */
export function BuildArtifactIcon({ className = 'w-10 h-10' }: MarkProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="8"
        y="6"
        width="28"
        height="22"
        rx="4"
        fill="#F4F4F5"
        stroke="#D4D4D8"
        strokeWidth="1.25"
      />
      <rect
        x="5"
        y="10"
        width="28"
        height="22"
        rx="4"
        fill="#FFFFFF"
        stroke="#A1A1AA"
        strokeWidth="1.25"
      />
      <rect x="8.5" y="13.5" width="21" height="3.5" rx="1" fill="#E4E4E7" />
      <rect x="8.5" y="19.5" width="11" height="8.5" rx="1.5" fill="#18181B" />
      <rect x="21.5" y="19.5" width="8" height="3.5" rx="1" fill="#71717A" />
      <rect x="21.5" y="24.5" width="8" height="3.5" rx="1" fill="#D4D4D8" />
    </svg>
  );
}
