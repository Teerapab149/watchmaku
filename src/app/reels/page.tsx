"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Heart,
  Bookmark,
  Check,
  ThumbsDown,
  Volume2,
  VolumeX,
  Play,
  ArrowUpRight,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { filterCatalog, scoreCatalogItems } from "@/lib/recommender";
import { ProviderIcon } from "@/components/ProviderIcon";
import { MetaDivider, RatingBadge } from "@/components/RatingBadge";
import { UI_TEXT, getGenreLabel, CATEGORY_LABELS } from "@/lib/i18n";

export default function ReelsPage() {
  const {
    catalog,
    profile,
    interactions,
    tasteProfile,
    recentSpinIds,
    toggleFavorite,
    toggleWatchlist,
    markWatched,
    markNotInterested,
    recordSignal,
    recordOutboundWatch,
  } = useKinora();

  const locale = profile.locale;
  const t = UI_TEXT[locale];

  const [activeIndex, setActiveIndex] = useState(0);
  const [playingTrailerIndex, setPlayingTrailerIndex] = useState<number | null>(null);
  const [muted, setMuted] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const slideShownAtRef = useRef<number>(Date.now());

  const queue = useMemo(() => {
    const filtered = filterCatalog(
      catalog,
      { categories: [], genres: [], providerIds: [] },
      interactions
    );
    return scoreCatalogItems(filtered, tasteProfile, profile, recentSpinIds, 0);
  }, [catalog, interactions, tasteProfile, profile, recentSpinIds]);

  const scrollToSlide = (idx: number) => {
    const clamped = Math.max(0, Math.min(queue.length - 1, idx));
    const el = containerRef.current;
    if (!el) return;
    el.scrollTo({
      top: clamped * el.clientHeight,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onScroll = () => {
      const idx = Math.round(el.scrollTop / el.clientHeight);
      if (idx !== activeIndex && idx >= 0 && idx < queue.length) {
        if (Date.now() - slideShownAtRef.current < 2500 && queue[activeIndex]) {
          recordSignal(queue[activeIndex].item.id, "QUICK_SKIP");
        }
        setActiveIndex(idx);
        setPlayingTrailerIndex(null);
        slideShownAtRef.current = Date.now();
      }
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [activeIndex, queue, recordSignal]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        scrollToSlide(activeIndex + 1);
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        scrollToSlide(activeIndex - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, queue.length]);

  useEffect(() => {
    if (playingTrailerIndex === null || !queue[playingTrailerIndex]) return;
    const mediaId = queue[playingTrailerIndex].item.id;
    const timer = setTimeout(() => {
      recordSignal(mediaId, "TRAILER_WATCH_50");
    }, 10000);
    return () => clearTimeout(timer);
  }, [playingTrailerIndex, queue, recordSignal]);

  return (
    <div className="relative h-[calc(100dvh-4.75rem)] w-full overflow-hidden bg-[#fafafa] md:h-[100dvh]">
      {/* Quiet Desktop Left-Side Film Counter */}
      <div className="pointer-events-none fixed left-8 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-start gap-2 md:flex">
        <span className="text-[11px] font-medium uppercase tracking-widest text-[#737373]">
          Reel
        </span>
        <span className="text-sm font-medium text-[#171717] tabular-nums">
          {String(activeIndex + 1).padStart(2, "0")}
          <span className="text-[#737373]">
            {" / "}
            {String(queue.length).padStart(2, "0")}
          </span>
        </span>
        <div className="mt-2 flex items-center gap-1.5">
          <span className="keycap">↑</span>
          <span className="keycap">↓</span>
        </div>
      </div>

      {/* Desktop Right-Side Frosted White Stepper */}
      <div className="fixed right-8 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-2 md:flex">
        <button
          type="button"
          onClick={() => scrollToSlide(activeIndex - 1)}
          disabled={activeIndex === 0}
          aria-label={t.reels.prevPick}
          className="glass-pill flex h-11 w-11 items-center justify-center rounded-full text-[#171717] disabled:opacity-30"
        >
          <ChevronUp className="h-5 w-5" strokeWidth={1.6} />
        </button>
        <button
          type="button"
          onClick={() => scrollToSlide(activeIndex + 1)}
          disabled={activeIndex >= queue.length - 1}
          aria-label={t.reels.nextPick}
          className="glass-pill flex h-11 w-11 items-center justify-center rounded-full text-[#171717] disabled:opacity-30"
        >
          <ChevronDown className="h-5 w-5" strokeWidth={1.6} />
        </button>
      </div>

      {/* Vertical Snap Feed */}
      <div
        ref={containerRef}
        className="no-scrollbar h-full w-full snap-y snap-mandatory overflow-y-scroll"
      >
        {queue.map((scored, idx) => {
          const item = scored.item;
          const inter = interactions[item.id];
          const isFav = Boolean(inter?.isFavorite);
          const isSaved = inter?.status === "watchlist";
          const isWatched = inter?.status === "watched";
          const isCurrent = idx === activeIndex;
          const isTrailerActive = playingTrailerIndex === idx && Boolean(item.youtubeTrailerId);
          const title = locale === "th" ? item.titleTh : item.titleEn;

          return (
            <section
              key={item.id}
              className="relative flex h-full w-full snap-start items-center justify-center overflow-hidden bg-[#fafafa]"
            >
              {/* Soft Sunlit Tint Backdrop */}
              <img
                src={item.posterUrl}
                alt=""
                aria-hidden
                className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-[0.14] blur-[90px]"
              />

              {/* 9:16 Vertical Gallery Reel Frame */}
              <div className="relative h-full w-full overflow-hidden bg-[#171717] md:mt-16 md:h-[calc(100dvh-6.25rem)] md:max-w-[440px] md:rounded-3xl md:border md:border-[#171717]/10 md:shadow-[0_24px_64px_-20px_rgba(0,0,0,0.22)]">
                {isTrailerActive && isCurrent ? (
                  <iframe
                    key={`${item.youtubeTrailerId}-${muted ? "m" : "u"}`}
                    src={`https://www.youtube.com/embed/${item.youtubeTrailerId}?autoplay=1&mute=${muted ? 1 : 0}&controls=1&rel=0&modestbranding=1&playsinline=1&loop=1&playlist=${item.youtubeTrailerId}`}
                    title={title}
                    allow="autoplay; encrypted-media; picture-in-picture"
                    className="h-full w-full border-0 object-cover"
                  />
                ) : (
                  <div
                    onClick={() => item.youtubeTrailerId && setPlayingTrailerIndex(idx)}
                    className="group relative h-full w-full cursor-pointer"
                  >
                    <img
                      src={item.posterUrl}
                      alt={title}
                      onError={(e) => {
                        if (item.youtubeTrailerId) {
                          e.currentTarget.src = `https://i.ytimg.com/vi/${item.youtubeTrailerId}/hqdefault.jpg`;
                        }
                      }}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/15" />

                    <div className="absolute left-4 top-4">
                      <RatingBadge item={item} showRT />
                    </div>

                    {item.youtubeTrailerId && (
                      <div className="absolute left-1/2 top-[40%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2">
                        <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/70 bg-white/85 text-[#171717] shadow-lg backdrop-blur-xl transition duration-300 group-hover:scale-105 group-hover:bg-white">
                          <Play className="ml-0.5 h-6 w-6 fill-current" />
                        </span>
                        <span className="rounded-full border border-white/60 bg-white/80 px-3 py-1 text-[11px] font-medium text-[#171717] backdrop-blur-md">
                          {t.reels.tapTrailer}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Frosted White Floating Right-Rail Controls */}
                <div className="absolute bottom-44 right-3.5 z-20 flex flex-col items-center gap-2.5">
                  <RailButton
                    active={isFav}
                    label={t.common.favorite}
                    onClick={() => toggleFavorite(item.id)}
                  >
                    <Heart className={`h-4 w-4 ${isFav ? "fill-white" : ""}`} strokeWidth={1.6} />
                  </RailButton>

                  <RailButton
                    active={isSaved}
                    label={t.common.watchlist}
                    onClick={() => toggleWatchlist(item.id)}
                  >
                    <Bookmark className={`h-4 w-4 ${isSaved ? "fill-white" : ""}`} strokeWidth={1.6} />
                  </RailButton>

                  <RailButton
                    active={isWatched}
                    label={t.common.watched}
                    onClick={() => {
                      markWatched(item.id);
                      scrollToSlide(idx + 1);
                    }}
                  >
                    <Check className="h-4 w-4" strokeWidth={1.6} />
                  </RailButton>

                  <RailButton
                    active={false}
                    label={t.common.notInterested}
                    onClick={() => {
                      markNotInterested(item.id);
                      scrollToSlide(idx + 1);
                    }}
                  >
                    <ThumbsDown className="h-4 w-4" strokeWidth={1.6} />
                  </RailButton>

                  {isTrailerActive && (
                    <RailButton
                      active={!muted}
                      label={muted ? t.common.unmute : t.common.mute}
                      onClick={() => setMuted((m) => !m)}
                    >
                      {muted ? (
                        <VolumeX className="h-4 w-4" strokeWidth={1.6} />
                      ) : (
                        <Volume2 className="h-4 w-4" strokeWidth={1.6} />
                      )}
                    </RailButton>
                  )}
                </div>

                {/* Translucent White Frosted Glass Caption Card at Bottom */}
                <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10">
                  <div className="pointer-events-auto space-y-2 rounded-2xl border border-white/75 bg-white/86 p-4 shadow-[0_12px_32px_rgba(0,0,0,0.16)] backdrop-blur-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#525252] tabular-nums">
                      <span className="font-medium text-[#4d6b48]">
                        {scored.matchPercent}% {t.common.match}
                      </span>
                      <MetaDivider />
                      <span>{CATEGORY_LABELS[item.category][locale]}</span>
                      <MetaDivider />
                      <span>{item.releaseYear}</span>
                      <MetaDivider />
                      <span>
                        {item.genres
                          .slice(0, 2)
                          .map((g) => getGenreLabel(g, locale))
                          .join(", ")}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="truncate text-[17px] font-medium text-[#171717]">
                          {title}
                        </h2>
                        <p className="mt-0.5 truncate text-[12px] text-[#525252]">
                          {locale === "th" ? scored.reasonTh : scored.reasonEn}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {item.providersTH.slice(0, 2).map((p) => (
                          <a
                            key={p.id}
                            href={p.watchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => recordOutboundWatch(item.id)}
                            title={`${t.common.watchOn} ${p.name}`}
                            className="glass-pill group inline-flex items-center gap-1 rounded-full py-1 pl-1 pr-2 text-[#171717]"
                          >
                            <ProviderIcon id={p.id} name={p.name} size="sm" />
                            <ArrowUpRight className="h-3 w-3 text-[#737373] group-hover:text-[#171717]" strokeWidth={1.6} />
                          </a>
                        ))}
                      </div>
                    </div>

                    <p className="line-clamp-2 text-[12px] leading-relaxed text-[#525252]">
                      {locale === "th" ? item.synopsisTh : item.synopsisEn}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function RailButton({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      title={label}
      className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-xl transition active:scale-90 ${
        active
          ? "border-[#171717] bg-[#171717] text-white shadow-md"
          : "border-white/75 bg-white/85 text-[#171717] shadow-sm hover:bg-white"
      }`}
    >
      {children}
    </button>
  );
}
