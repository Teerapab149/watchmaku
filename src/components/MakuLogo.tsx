"use client";

import React from "react";

interface MakuLogoProps {
  className?: string;
}

/**
 * Maku Iconic Brand Mark — "The Chosen Frame" (Concept 03)
 * Inspired by Japanese Sanzon-seki (3 Zen stones) & film frames:
 * picking 1 right title out of many.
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
      <rect x="7" y="13" width="10" height="24" rx="5" fill="#EFECE6" fillOpacity="0.32" />
      <rect x="19" y="8" width="10" height="28" rx="5" fill="#EFECE6" />
      <rect x="31" y="15" width="10" height="24" rx="5" fill="#8FA689" />
    </svg>
  );
}
