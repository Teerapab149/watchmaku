"use client";

import React, { useState } from "react";
import { Heart, Bookmark, Play, Star } from "lucide-react";
import { MediaItem } from "@/types/media";
import { useKinora } from "@/context/KinoraContext";
import { getGenreLabel } from "@/lib/i18n";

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
      {/* Pure Apple TV+ edge-to-edge poster with quiet glass rating badge */}
      <div className="apple-card relative aspect-[2/3] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#121216]">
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
          <div className="flex h-full w-full items-end bg-[#15151b] p-4">
            <span className="text-sm font-medium text-white/80">{title}</span>
          </div>
        )}

        {/* Minimalist Liquid Glass Rating Badge on top-right */}
        <div className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-full border border-white/15 bg-black/50 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-md tabular-nums">
          <Star className="h-2.5 w-2.5 fill-[#F5B942] text-[#F5B942]" />
          <span>{item.ratingScore.toFixed(1)}</span>
        </div>

        {/* Quiet frosted glass action bar revealed only on hover */}
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/85 via-black/35 to-transparent p-3 pt-12 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(item.id);
              }}
              aria-label="Favorite"
              className={`glass-pill flex h-8 w-8 items-center justify-center rounded-full ${
                isFav ? "bg-white text-black" : "text-white"
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isFav ? "fill-black" : ""}`} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleWatchlist(item.id);
              }}
              aria-label="Watchlist"
              className={`glass-pill flex h-8 w-8 items-center justify-center rounded-full ${
                isSaved ? "bg-white text-black" : "text-white"
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-black" : ""}`} strokeWidth={1.75} />
            </button>
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-black">
            <Play className="ml-0.5 h-3.5 w-3.5 fill-black" />
          </span>
        </div>
      </div>

      {/* Quiet, aligned typography below artwork */}
      <div className="mt-3 space-y-0.5 px-0.5">
        <h3 className="line-clamp-1 text-[14px] font-medium text-[#f5f5f7]">
          {title}
        </h3>
        <div className="flex items-center gap-1.5 text-[12px] text-white/45 tabular-nums">
          <span>{item.releaseYear}</span>
          <span>·</span>
          <span className="line-clamp-1">
            {item.genres[0] ? getGenreLabel(item.genres[0], locale) : ""}
          </span>
        </div>
      </div>
    </div>
  );
}
