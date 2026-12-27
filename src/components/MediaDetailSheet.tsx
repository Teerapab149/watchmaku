"use client";

import React, { useState } from "react";
import {
  X,
  Heart,
  Bookmark,
  CheckCircle2,
  ThumbsDown,
  ExternalLink,
  Star,
  Clock,
  Tv,
} from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { TrailerPlayer } from "@/components/TrailerPlayer";
import { CATEGORY_LABELS, getGenreLabel, UI_TEXT } from "@/lib/i18n";

export function MediaDetailSheet() {
  const {
    profile,
    interactions,
    selectedDetailItem,
    setSelectedDetailItem,
    toggleFavorite,
    toggleWatchlist,
    markWatched,
    markNotInterested,
    recordSignal,
    recordOutboundWatch,
  } = useKinora();

  const [muted, setMuted] = useState(false);

  if (!selectedDetailItem) return null;

  const item = selectedDetailItem;
  const locale = profile.locale;
  const t = UI_TEXT[locale].common;
  const inter = interactions[item.id];
  const isFav = Boolean(inter?.isFavorite);
  const isSaved = inter?.status === "watchlist";
  const isWatched = inter?.status === "watched";

  const title = locale === "th" ? item.titleTh : item.titleEn;
  const subtitle = locale === "th" && item.titleTh !== item.titleEn ? item.titleEn : "";
  const synopsis = locale === "th" ? item.synopsisTh : item.synopsisEn;

  return (
    <div
      onClick={() => setSelectedDetailItem(null)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xl sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-[#141419] shadow-2xl ring-1 ring-white/15 animate-fade-up"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={() => setSelectedDetailItem(null)}
          className="absolute right-4 top-4 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur-md ring-1 ring-white/20 transition hover:bg-black"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Trailer Section */}
        <TrailerPlayer
          youtubeId={item.youtubeTrailerId}
          backdropUrl={item.backdropUrl}
          posterUrl={item.posterUrl}
          title={title}
          accentColor={item.accentColor}
          autoPlay={false}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          onHalfWatched={() => recordSignal(item.id, "TRAILER_WATCH_50")}
          className="rounded-b-none rounded-t-3xl"
        />

        {/* Content Body */}
        <div className="space-y-5 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-400">
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-semibold text-white">
                  {CATEGORY_LABELS[item.category][locale]}
                </span>
                <span>{item.releaseYear}</span>
                {item.episodeCount ? (
                  <span className="flex items-center gap-1">
                    <Tv className="h-3.5 w-3.5" />
                    {item.episodeCount} {t.episodes}
                  </span>
                ) : item.runtimeMinutes ? (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {item.runtimeMinutes} {t.minutes}
                  </span>
                ) : null}
                <span className="flex items-center gap-1 font-bold text-[#F5B942]">
                  <Star className="h-3.5 w-3.5 fill-[#F5B942]" />
                  {item.ratingScore.toFixed(1)}
                </span>
              </div>
              <h2 className="text-2xl font-bold text-white sm:text-3xl">{title}</h2>
              {subtitle && <p className="mt-0.5 text-sm text-zinc-400">{subtitle}</p>}
            </div>

            {/* Action Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => toggleFavorite(item.id)}
                className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  isFav
                    ? "bg-[#E5484D] text-white"
                    : "bg-white/8 text-zinc-200 hover:bg-white/15"
                }`}
              >
                <Heart className={`h-4 w-4 ${isFav ? "fill-white" : ""}`} />
                {t.favorite}
              </button>
              <button
                type="button"
                onClick={() => toggleWatchlist(item.id)}
                className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  isSaved
                    ? "bg-[#F5B942] text-black"
                    : "bg-white/8 text-zinc-200 hover:bg-white/15"
                }`}
              >
                <Bookmark className={`h-4 w-4 ${isSaved ? "fill-black" : ""}`} />
                {isSaved ? t.inWatchlist : t.watchlist}
              </button>
              <button
                type="button"
                onClick={() => markWatched(item.id)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                  isWatched
                    ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                    : "bg-white/8 text-zinc-300 hover:bg-white/15"
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {t.watched}
              </button>
              <button
                type="button"
                onClick={() => {
                  markNotInterested(item.id);
                  setSelectedDetailItem(null);
                }}
                className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-2 text-xs font-medium text-zinc-400 transition hover:bg-white/10 hover:text-white"
                title={t.notInterested}
              >
                <ThumbsDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-zinc-300">{synopsis}</p>

          {/* Genres */}
          <div className="flex flex-wrap gap-2">
            {item.genres.map((g) => (
              <span
                key={g}
                className="rounded-full bg-white/[0.05] px-3 py-1 text-xs font-medium text-zinc-300 ring-1 ring-white/8"
              >
                {getGenreLabel(g, locale)}
              </span>
            ))}
          </div>

          {/* Streaming Providers TH */}
          <div className="rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/8">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              {t.watchOn} (Thailand)
            </p>
            <div className="flex flex-wrap gap-2.5">
              {item.providersTH.map((p) => (
                <a
                  key={p.id}
                  href={p.watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => recordOutboundWatch(item.id)}
                  className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
                  style={{ backgroundColor: p.color }}
                >
                  <span>{p.name}</span>
                  {p.monetization === "free" && (
                    <span className="rounded bg-black/30 px-1.5 py-0.5 text-[10px]">
                      FREE
                    </span>
                  )}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
