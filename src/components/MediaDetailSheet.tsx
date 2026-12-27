"use client";

import React, { useState } from "react";
import {
  X,
  Heart,
  Bookmark,
  Check,
  ThumbsDown,
  ArrowUpRight,
  Clock,
  Tv,
} from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { TrailerPlayer } from "@/components/TrailerPlayer";
import { ProviderIcon } from "@/components/ProviderIcon";
import { MetaDivider, getPrimaryRating } from "@/components/RatingBadge";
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
  const rating = getPrimaryRating(item);

  const title = locale === "th" ? item.titleTh : item.titleEn;
  const subtitle = locale === "th" && item.titleTh !== item.titleEn ? item.titleEn : "";
  const synopsis = locale === "th" ? item.synopsisTh : item.synopsisEn;

  return (
    <div
      onClick={() => setSelectedDetailItem(null)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-2xl sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl animate-fade-up"
      >
        <button
          type="button"
          onClick={() => setSelectedDetailItem(null)}
          className="glass-pill absolute right-4 top-4 z-30 flex h-9 w-9 items-center justify-center rounded-full text-white"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>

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

        <div className="space-y-5 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2.5 text-[12px] text-white/60 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <span className={`font-semibold ${rating.accentClass}`}>
                    {rating.source}
                  </span>
                  <span className="font-medium text-white">{rating.score}</span>
                </span>
                {rating.rt && (
                  <>
                    <MetaDivider />
                    <span className="inline-flex items-center gap-1">
                      <span className="text-white/50">RT</span>
                      <span className="font-medium text-white">{rating.rt}</span>
                    </span>
                  </>
                )}
                <MetaDivider />
                <span>{CATEGORY_LABELS[item.category][locale]}</span>
                <MetaDivider />
                <span>{item.releaseYear}</span>
                {item.episodeCount ? (
                  <>
                    <MetaDivider />
                    <span className="flex items-center gap-1">
                      <Tv className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {item.episodeCount} {t.episodes}
                    </span>
                  </>
                ) : item.runtimeMinutes ? (
                  <>
                    <MetaDivider />
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {item.runtimeMinutes} {t.minutes}
                    </span>
                  </>
                ) : null}
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {title}
              </h2>
              {subtitle && <p className="mt-0.5 text-[13px] text-white/45">{subtitle}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => toggleFavorite(item.id)}
                className={`flex min-w-[96px] items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-medium transition ${
                  isFav
                    ? "bg-white text-black"
                    : "glass-pill text-white/80 hover:text-white"
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${isFav ? "fill-black" : ""}`} strokeWidth={1.75} />
                {t.favorite}
              </button>
              <button
                type="button"
                onClick={() => toggleWatchlist(item.id)}
                className={`flex min-w-[104px] items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-medium transition ${
                  isSaved
                    ? "bg-white text-black"
                    : "glass-pill text-white/80 hover:text-white"
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-black" : ""}`} strokeWidth={1.75} />
                {isSaved ? t.inWatchlist : t.watchlist}
              </button>
              <button
                type="button"
                onClick={() => markWatched(item.id)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-medium transition ${
                  isWatched
                    ? "bg-white/20 text-white"
                    : "glass-pill text-white/70 hover:text-white"
                }`}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                {t.watched}
              </button>
              <button
                type="button"
                onClick={() => {
                  markNotInterested(item.id);
                  setSelectedDetailItem(null);
                }}
                className="glass-pill flex h-8 w-8 items-center justify-center rounded-full text-white/50 hover:text-white"
                title={t.notInterested}
              >
                <ThumbsDown className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <p className="text-[14px] leading-relaxed text-white/75">{synopsis}</p>

          <div className="flex flex-wrap gap-2">
            {item.genres.map((g) => (
              <span
                key={g}
                className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[12px] text-white/65"
              >
                {getGenreLabel(g, locale)}
              </span>
            ))}
          </div>

          {/* Streaming Apps — Crisp App Icons */}
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
            <p className="mb-3 text-[11px] font-medium text-white/45">
              {t.watchOn} (TH)
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {item.providersTH.map((p) => (
                <a
                  key={p.id}
                  href={p.watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => recordOutboundWatch(item.id)}
                  title={p.name}
                  className="glass-pill group flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 text-[12px] font-medium text-white"
                >
                  <ProviderIcon id={p.id} name={p.name} size="sm" />
                  {p.monetization === "free" && (
                    <span className="text-[10px] text-white/60">Free</span>
                  )}
                  <ArrowUpRight
                    className="h-3.5 w-3.5 text-white/50 transition group-hover:text-white"
                    strokeWidth={1.75}
                  />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
