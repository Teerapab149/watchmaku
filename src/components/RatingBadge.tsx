"use client";

import React from "react";
import { MediaItem } from "@/types/media";

export function MetaDivider({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block h-3 w-px shrink-0 bg-[#f2efe9]/20 ${className}`}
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
      accentClass: "text-[#8BB8E8]",
    };
  }
  const score = item.imdbScore ?? item.ratingScore;
  return {
    source: "IMDb",
    score: score.toFixed(1),
    rt: item.rottenTomatoes ? `${item.rottenTomatoes}%` : undefined,
    accentClass: "text-[#D4B475]",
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
      className={`inline-flex items-center gap-1.5 rounded-full border border-[#f2efe9]/15 bg-[#0a0a09]/70 px-2.5 py-0.5 text-[11px] font-medium text-[#f2efe9] backdrop-blur-md tabular-nums ${className}`}
    >
      <span className={`font-semibold ${r.accentClass}`}>{r.source}</span>
      <span>{r.score}</span>
      {showRT && r.rt && (
        <>
          <span className="inline-block h-2.5 w-px bg-[#f2efe9]/20" />
          <span className="text-[#a39e93]">RT</span>
          <span>{r.rt}</span>
        </>
      )}
    </div>
  );
}
