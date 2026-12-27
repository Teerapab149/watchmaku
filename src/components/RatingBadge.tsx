"use client";

import React from "react";
import { MediaItem } from "@/types/media";

export function MetaDivider({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block h-3 w-px shrink-0 bg-white/20 ${className}`}
    />
  );
}

export function getPrimaryRating(item: MediaItem): {
  source: "IMDb" | "MAL" | "TMDB";
  score: string;
  rt?: string;
  accentClass: string;
} {
  if (item.category === "anime") {
    const score = item.malScore ?? item.ratingScore;
    return {
      source: "MAL",
      score: score.toFixed(item.malScore ? 2 : 1),
      accentClass: "text-[#7CB4FF]",
    };
  }
  const score = item.imdbScore ?? item.ratingScore;
  return {
    source: item.imdbScore ? "IMDb" : "IMDb",
    score: score.toFixed(1),
    rt: item.rottenTomatoes ? `${item.rottenTomatoes}%` : undefined,
    accentClass: "text-[#E8C468]",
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
      className={`inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-md tabular-nums ${className}`}
    >
      <span className={`font-semibold ${r.accentClass}`}>{r.source}</span>
      <span className="text-white">{r.score}</span>
      {showRT && r.rt && (
        <>
          <span className="inline-block h-2.5 w-px bg-white/25" />
          <span className="text-white/55">RT</span>
          <span className="text-white">{r.rt}</span>
        </>
      )}
    </div>
  );
}
