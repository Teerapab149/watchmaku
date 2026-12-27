"use client";

import React from "react";

interface MakuLogoProps {
  className?: string;
}

/**
 * Maku Iconic Brand Mark — "The Chosen Frame" (Concept 03)
 * Light-mode optimized: Graphite Ink + Translucent Stone + Moss Sage
 */
export function MakuLogo({ className = "h-6 w-6" }: MakuLogoProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="7" y="13" width="10" height="24" rx="5" fill="#171717" fillOpacity="0.22" />
      <rect x="19" y="8" width="10" height="28" rx="5" fill="#171717" />
      <rect x="31" y="15" width="10" height="24" rx="5" fill="#5F7A5A" />
    </svg>
  );
}
