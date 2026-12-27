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
      className="group relative flex w-[144px] shrink-0 cursor-pointer flex-col sm:w-[176px] lg:w-[196px] xl:w-[210px]"
    >
      <div className="apple-card relative aspect-[2/3] w-full overflow-hidden rounded-2xl border border-[#f2efe9]/10 bg-[#141412]">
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
          <div className="flex h-full w-full items-end bg-[#141412] p-4">
            <span className="text-sm font-medium text-[#a39e93]">{title}</span>
          </div>
        )}

        <div className="absolute right-2.5 top-2.5">
          <RatingBadge item={item} />
        </div>

        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-[#0a0a09]/92 via-[#0a0a09]/40 to-transparent p-3 pt-12 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(item.id);
              }}
              aria-label="Favorite"
              className={`glass-pill flex h-8 w-8 items-center justify-center rounded-full ${
                isFav ? "bg-[#f2efe9] text-[#0a0a09]" : "text-[#f2efe9]"
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isFav ? "fill-[#0a0a09]" : ""}`} strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleWatchlist(item.id);
              }}
              aria-label="Watchlist"
              className={`glass-pill flex h-8 w-8 items-center justify-center rounded-full ${
                isSaved ? "bg-[#f2efe9] text-[#0a0a09]" : "text-[#f2efe9]"
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-[#0a0a09]" : ""}`} strokeWidth={1.6} />
            </button>
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f2efe9] text-[#0a0a09]">
            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
          </span>
        </div>
      </div>

      <div className="mt-3 space-y-1 px-0.5">
        <h3 className="line-clamp-1 text-[13px] font-medium text-[#f2efe9] sm:text-[14px]">
          {title}
        </h3>
        <div className="flex items-center gap-2 text-[11px] text-[#a39e93] sm:text-[12px] tabular-nums">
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
