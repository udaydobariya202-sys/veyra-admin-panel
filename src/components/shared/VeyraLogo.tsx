import React from 'react';

interface VeyraLogoProps {
  /** Size variant matching existing sidebar/mobile (sm: 32px) and login panel (md: 36px) */
  size?: 'sm' | 'md';
  /** Surface context: light backgrounds use #6957F5 violet badge; dark backgrounds use #6957F5 violet badge */
  tone?: 'light' | 'dark';
  /** Whether to show the VEYRA wordmark next to the geometric emblem */
  showWordmark?: boolean;
}

/**
 * Minimal geometric VEYRA mobility emblem + wordmark in Primary Violet (#6957F5)
 * with Mint Green (#20C997) precision route accent.
 */
export function VeyraLogo({
  size = 'sm',
  tone = 'light',
  showWordmark = true,
}: VeyraLogoProps) {
  const boxSize = size === 'md' ? 'h-9 w-9' : 'h-8 w-8';
  const boxBg = tone === 'dark' ? 'bg-[#6957F5]' : 'bg-[#6957F5]';
  const wordmarkSize = size === 'md' ? 'text-lg' : 'text-base';
  const wordmarkColor = tone === 'dark' ? 'text-white' : 'text-[#202035]';

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`flex ${boxSize} shrink-0 items-center justify-center rounded-lg ${boxBg} shadow-xs`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={size === 'md' ? 'h-5 w-5' : 'h-4.5 w-4.5'}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Outer dynamic mobility chevron */}
          <path
            d="M4.5 5.5L12 19L19.5 5.5"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Inner precision route vector */}
          <path
            d="M8.75 5.5L12 11.75L15.25 5.5"
            stroke="#20C997"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {showWordmark && (
        <span
          className={`font-display ${wordmarkSize} font-bold tracking-tight ${wordmarkColor} whitespace-nowrap`}
        >
          VEYRA
        </span>
      )}
    </span>
  );
}
