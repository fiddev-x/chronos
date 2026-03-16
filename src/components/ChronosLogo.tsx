/**
 * CHRONOS Logo — "Time Gate" concept
 * Circular portal with orbit rings, clock hands, and branching timeline motif.
 * Works on dark backgrounds, uses gold/blue palette.
 */
interface ChronosLogoProps {
  size?: number;
  className?: string;
  /** When true, shows only the icon without glow effects */
  compact?: boolean;
}

export default function ChronosLogo({
  size = 36,
  className = "",
  compact = false,
}: ChronosLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="CHRONOS logo"
    >
      <defs>
        {/* Gold gradient for main ring */}
        <linearGradient id="chronos-gold" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBDA8B" />
          <stop offset="45%" stopColor="#F5B942" />
          <stop offset="100%" stopColor="#D4A843" />
        </linearGradient>

        {/* Blue accent gradient */}
        <linearGradient id="chronos-blue" x1="0" y1="32" x2="64" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.4" />
        </linearGradient>

        {/* Center glow */}
        {!compact && (
          <radialGradient id="chronos-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F5B942" stopOpacity="0.15" />
            <stop offset="70%" stopColor="#F5B942" stopOpacity="0.03" />
            <stop offset="100%" stopColor="#F5B942" stopOpacity="0" />
          </radialGradient>
        )}
      </defs>

      {/* Background glow */}
      {!compact && <circle cx="32" cy="32" r="30" fill="url(#chronos-glow)" />}

      {/* Outer orbit ring */}
      <circle
        cx="32"
        cy="32"
        r="28"
        stroke="url(#chronos-gold)"
        strokeWidth="1.5"
        strokeOpacity="0.3"
        fill="none"
      />

      {/* Inner orbit ring */}
      <circle
        cx="32"
        cy="32"
        r="21"
        stroke="url(#chronos-gold)"
        strokeWidth="1"
        strokeOpacity="0.2"
        fill="none"
      />

      {/* Main portal ring */}
      <circle
        cx="32"
        cy="32"
        r="24.5"
        stroke="url(#chronos-gold)"
        strokeWidth="2.5"
        fill="none"
      />

      {/* Tick marks — 12 positions like a clock */}
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 30 - 90) * (Math.PI / 180);
        const inner = i % 3 === 0 ? 21 : 22.5;
        const outer = 24.5;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        return (
          <line
            key={i}
            x1={Math.round((32 + inner * cos) * 1000) / 1000}
            y1={Math.round((32 + inner * sin) * 1000) / 1000}
            x2={Math.round((32 + outer * cos) * 1000) / 1000}
            y2={Math.round((32 + outer * sin) * 1000) / 1000}
            stroke="#F5B942"
            strokeWidth={i % 3 === 0 ? 1.5 : 0.8}
            strokeOpacity={i % 3 === 0 ? 0.7 : 0.35}
            strokeLinecap="round"
          />
        );
      })}

      {/* Clock hand — hour (pointing ~10 o'clock) */}
      <line
        x1="32"
        y1="32"
        x2="23.5"
        y2="22"
        stroke="#F5B942"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />

      {/* Clock hand — minute (pointing ~2 o'clock) */}
      <line
        x1="32"
        y1="32"
        x2="42"
        y2="20"
        stroke="#F5B942"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />

      {/* Center dot */}
      <circle cx="32" cy="32" r="2.5" fill="#F5B942" />
      <circle cx="32" cy="32" r="1.2" fill="#06080F" />

      {/* Branching timeline — diverging path from center downward */}
      <path
        d="M32 34.5 L32 44 Q32 47 29 49 L24 52"
        stroke="url(#chronos-blue)"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M32 44 Q32 47 35 49 L40 52"
        stroke="url(#chronos-gold)"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.5"
        fill="none"
      />

      {/* Small dots at branch endpoints */}
      <circle cx="24" cy="52" r="1.5" fill="#3B82F6" fillOpacity="0.5" />
      <circle cx="40" cy="52" r="1.5" fill="#F5B942" fillOpacity="0.5" />

      {/* Orbital accent dots (satellites) */}
      <circle cx="32" cy="4" r="1.8" fill="#F5B942" fillOpacity="0.6" />
      <circle cx="56" cy="18" r="1.2" fill="#3B82F6" fillOpacity="0.4" />
      <circle cx="8" cy="46" r="1" fill="#22D3EE" fillOpacity="0.3" />
    </svg>
  );
}
