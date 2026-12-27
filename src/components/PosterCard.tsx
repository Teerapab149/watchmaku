"use client";

import React, { useState } from "react";
import { Heart, Bookmark, Play } from "lucide-react";
import { MediaItem } from "@/types/media";
import { useKinora } from "@/context/KinoraContext";
import { getGenreLabel } from "@/lib/i18n";
import { MetaDivider, RatingBadge } from "@/components/RatingBadge";

interface PosterCardProps {
  item: MediaItem;
  matchPercent?: number;
  reason?: string;
}

export function PosterCard({ item }: PosterCardProps) {
  const {
    profile,
    interactions,
    toggleFavorite,
    toggleWatchlist,
    setSelectedDetailItem,
  } = useKinora();
  const [imgErr, setImgErr] = useState(false);

  const locale = profile.locale;
  const inter = interactions[item.id];
  const isFav = Boolean(inter?.isFavorite);
  const isSaved = inter?.status === "watchlist";
  const title = locale === "th" ? item.titleTh : item.titleEn;

  return (
    <div
      onClick={() => setSelectedDetailItem(item)}
      className="group relative flex w-[164px] shrink-0 cursor-pointer flex-col sm:w-[192px]"
    >
      {/* Pure Gallery 2:3 Poster Floating on White Space */}
      <div className="apple-card relative aspect-[2/3] w-full overflow-hidden rounded-2xl border border-[#171717]/[0.08] bg-[#f4f4f5] shadow-[0_6px_18px_-8px_rgba(0,0,0,0.12)]">
        {!imgErr && item.posterUrl ? (
          <img
            src={item.posterUrl}
            alt={title}
            loading="lazy"
            onError={(e) => {
              if (item.youtubeTrailerId && !e.currentTarget.src.includes("ytimg.com")) {
                e.currentTarget.src = `https://i.ytimg.com/vi/${item.youtubeTrailerId}/hqdefault.jpg`;
              } else {
                setImgErr(true);
              }
            }}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-end bg-[#f4f4f5] p-4">
            <span className="text-sm font-medium text-[#525252]">{title}</span>
          </div>
        )}

        {/* Frosted White Rating Badge (IMDb / MAL) */}
        <div className="absolute right-2.5 top-2.5">
          <RatingBadge item={item} />
        </div>

        {/* Frosted White Action Bar revealed only on hover */}
        <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between rounded-xl border border-white/70 bg-white/85 p-1.5 opacity-0 shadow-[0_4px_14px_rgba(0,0,0,0.12)] backdrop-blur-xl transition-opacity duration-200 group-hover:opacity-100">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(item.id);
              }}
              aria-label="Favorite"
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${
                isFav
                  ? "bg-[#171717] text-white"
                  : "text-[#525252] hover:bg-[#171717]/8 hover:text-[#171717]"
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isFav ? "fill-white" : ""}`} strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleWatchlist(item.id);
              }}
              aria-label="Watchlist"
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${
                isSaved
                  ? "bg-[#171717] text-white"
                  : "text-[#525252] hover:bg-[#171717]/8 hover:text-[#171717]"
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-white" : ""}`} strokeWidth={1.6} />
            </button>
          </div>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#171717] text-white">
            <Play className="ml-0.5 h-3 w-3 fill-white" />
          </span>
        </div>
      </div>

      {/* Crisp Editorial Typography Below Poster */}
      <div className="mt-3 space-y-1 px-0.5">
        <h3 className="line-clamp-1 text-[14px] font-medium text-[#171717]">
          {title}
        </h3>
        <div className="flex items-center gap-2 text-[12px] text-[#737373] tabular-nums">
          <span>{item.releaseYear}</span>
          <MetaDivider className="!h-2.5" />
          <span className="line-clamp-1">
            {item.genres[0] ? getGenreLabel(item.genres[0], locale) : ""}
          </span>
        </div>
      </div>
    </div>
  );
}
