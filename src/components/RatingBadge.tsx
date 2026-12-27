"use client";

import React from "react";
import { MediaItem } from "@/types/media";

export function MetaDivider({
  light = false,
  className = "",
}: {
  light?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`inline-block h-3 w-px shrink-0 ${
        light ? "bg-white/30" : "bg-[#171717]/15"
      } ${className}`}
    />
  );
}

export function getPrimaryRating(item: MediaItem): {
  source: "IMDb" | "MAL";
  score: string;
  rt?: string;
  accentClass: string;
} {
  if (item.category === "anime") {
    const score = item.malScore ?? item.ratingScore;
    return {
      source: "MAL",
      score: score.toFixed(item.malScore ? 2 : 1),
      accentClass: "text-[#2563EB]",
    };
  }
  const score = item.imdbScore ?? item.ratingScore;
  return {
    source: "IMDb",
    score: score.toFixed(1),
    rt: item.rottenTomatoes ? `${item.rottenTomatoes}%` : undefined,
    accentClass: "text-[#9A7420]",
  };
}

export function RatingBadge({
  item,
  showRT = false,
  className = "",
}: {
  item: MediaItem;
  showRT?: boolean;
  className?: string;
}) {
  const r = getPrimaryRating(item);
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/82 px-2.5 py-0.5 text-[11px] font-medium text-[#171717] shadow-[0_2px_10px_rgba(0,0,0,0.12)] backdrop-blur-md tabular-nums ${className}`}
    >
      <span className={`font-semibold ${r.accentClass}`}>{r.source}</span>
      <span>{r.score}</span>
      {showRT && r.rt && (
        <>
          <span className="inline-block h-2.5 w-px bg-[#171717]/15" />
          <span className="text-[#737373]">RT</span>
          <span>{r.rt}</span>
        </>
      )}
    </div>
  );
}
