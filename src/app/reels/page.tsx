"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Heart,
  Bookmark,
  CheckCircle2,
  ThumbsDown,
  Volume2,
  VolumeX,
  Play,
  ExternalLink,
  Sparkles,
  Star,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { filterCatalog, scoreCatalogItems } from "@/lib/recommender";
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

  // Build taste-ranked vertical Reels queue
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

  // Detect active snap slide on scroll
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onScroll = () => {
      const idx = Math.round(el.scrollTop / el.clientHeight);
      if (idx !== activeIndex && idx >= 0 && idx < queue.length) {
        // Log quick skip if user swiped away in < 2.5s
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

  // Keyboard ↑ / ↓ support on desktop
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

  // Log TRAILER_WATCH_50 when user watches trailer in Reels for 10s
  useEffect(() => {
    if (playingTrailerIndex === null || !queue[playingTrailerIndex]) return;
    const mediaId = queue[playingTrailerIndex].item.id;
    const timer = setTimeout(() => {
      recordSignal(mediaId, "TRAILER_WATCH_50");
    }, 10000);
    return () => clearTimeout(timer);
  }, [playingTrailerIndex, queue, recordSignal]);

  return (
    <div className="relative h-[calc(100dvh-4rem)] w-full overflow-hidden bg-black md:h-[100dvh]">
      {/* Subtle Top Pill Hint */}
      <div className="pointer-events-none fixed left-1/2 top-[72px] z-30 hidden -translate-x-1/2 items-center gap-2 rounded-full bg-black/55 px-4 py-1.5 text-xs font-medium text-zinc-300 backdrop-blur-md ring-1 ring-white/10 sm:flex">
        <Sparkles className="h-3.5 w-3.5 text-[#F5B942]" />
        <span>{t.reels.poweredBy}</span>
        <span className="text-zinc-500">·</span>
        <span className="text-zinc-400">{t.reels.swipeHint}</span>
      </div>

      {/* Desktop Up/Down Floating Stepper */}
      <div className="fixed right-6 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-2 md:flex">
        <button
          type="button"
          onClick={() => scrollToSlide(activeIndex - 1)}
          disabled={activeIndex === 0}
          aria-label={t.reels.prevPick}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md ring-1 ring-white/15 transition hover:bg-white/20 disabled:opacity-30"
        >
          <ChevronUp className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => scrollToSlide(activeIndex + 1)}
          disabled={activeIndex >= queue.length - 1}
          aria-label={t.reels.nextPick}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md ring-1 ring-white/15 transition hover:bg-white/20 disabled:opacity-30"
        >
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>

      {/* Vertical Snap Container (Instagram Reels / TikTok ergonomics) */}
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
              className="relative flex h-full w-full snap-start items-center justify-center overflow-hidden bg-[#08080a]"
            >
              {/* Ambient Blurred Backdrop on Desktop */}
              <img
                src={item.posterUrl}
                alt=""
                aria-hidden
                className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-3xl"
              />

              {/* 9:16 Vertical Reel Frame on Desktop, Edge-to-Edge Full Screen on Mobile */}
              <div className="relative h-full w-full overflow-hidden bg-[#121217] md:my-auto md:h-[calc(100dvh-6.5rem)] md:mt-16 md:max-w-[460px] md:rounded-3xl md:shadow-2xl md:ring-1 md:ring-white/15">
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
                    className="relative h-full w-full cursor-pointer"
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
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-black/25" />

                    {/* Center Tap-to-Play Trailer Cue */}
                    {item.youtubeTrailerId && (
                      <div className="absolute left-1/2 top-[42%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2">
                        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md ring-1 ring-white/30 transition hover:scale-110 hover:bg-[#E5484D]">
                          <Play className="ml-1 h-7 w-7 fill-white" />
                        </span>
                        <span className="rounded-full bg-black/60 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                          {t.reels.tapTrailer}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Floating Right-Rail Controls (Instagram Reels / Netflix Clips pattern) */}
                <div className="absolute bottom-24 right-3.5 z-20 flex flex-col items-center gap-4">
                  <RailButton
                    active={isFav}
                    activeBg="bg-[#E5484D] text-white"
                    label={t.common.favorite}
                    onClick={() => toggleFavorite(item.id)}
                  >
                    <Heart className={`h-6 w-6 ${isFav ? "fill-white" : ""}`} />
                  </RailButton>

                  <RailButton
                    active={isSaved}
                    activeBg="bg-[#F5B942] text-black"
                    label={t.common.watchlist}
                    onClick={() => toggleWatchlist(item.id)}
                  >
                    <Bookmark className={`h-6 w-6 ${isSaved ? "fill-black" : ""}`} />
                  </RailButton>

                  <RailButton
                    active={isWatched}
                    activeBg="bg-emerald-500 text-white"
                    label={t.common.watched}
                    onClick={() => {
                      markWatched(item.id);
                      scrollToSlide(idx + 1);
                    }}
                  >
                    <CheckCircle2 className="h-6 w-6" />
                  </RailButton>

                  <RailButton
                    active={false}
                    label={t.common.notInterested}
                    onClick={() => {
                      markNotInterested(item.id);
                      scrollToSlide(idx + 1);
                    }}
                  >
                    <ThumbsDown className="h-5 w-5" />
                  </RailButton>

                  {isTrailerActive && (
                    <RailButton
                      active={!muted}
                      label={muted ? t.common.unmute : t.common.mute}
                      onClick={() => setMuted((m) => !m)}
                    >
                      {muted ? (
                        <VolumeX className="h-5 w-5" />
                      ) : (
                        <Volume2 className="h-5 w-5" />
                      )}
                    </RailButton>
                  )}
                </div>

                {/* Bottom-Left Contextual Metadata Overlay */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/95 via-black/75 to-transparent p-5 pr-20 pt-16">
                  <div className="pointer-events-auto space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-500/35 backdrop-blur-md">
                        <Sparkles className="h-3 w-3" />
                        {scored.matchPercent}% {t.common.match}
                      </span>
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
                        {CATEGORY_LABELS[item.category][locale]}
                      </span>
                      <span className="flex items-center gap-1 text-xs font-bold text-[#F5B942]">
                        <Star className="h-3.5 w-3.5 fill-[#F5B942]" />
                        {item.ratingScore.toFixed(1)}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-xl font-extrabold leading-tight text-white">
                        {title}
                      </h2>
                      <p className="mt-0.5 text-xs font-medium text-emerald-400">
                        {locale === "th" ? scored.reasonTh : scored.reasonEn}
                      </p>
                    </div>

                    <p className="line-clamp-2 text-xs leading-relaxed text-zinc-300">
                      {locale === "th" ? item.synopsisTh : item.synopsisEn}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
                      <span>{item.releaseYear}</span>
                      <span>·</span>
                      <span>
                        {item.genres
                          .slice(0, 3)
                          .map((g) => getGenreLabel(g, locale))
                          .join(" · ")}
                      </span>
                    </div>

                    {/* Direct Streaming CTA */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {item.providersTH.slice(0, 2).map((p) => (
                        <a
                          key={p.id}
                          href={p.watchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => recordOutboundWatch(item.id)}
                          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:brightness-110"
                          style={{ backgroundColor: p.color }}
                        >
                          <span>
                            {t.common.watchNow} · {p.name}
                          </span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ))}
                    </div>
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
  activeBg = "bg-white text-black",
  label,
  onClick,
  children,
}: {
  active: boolean;
  activeBg?: string;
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
      className="flex flex-col items-center gap-1"
    >
      <span
        className={`flex h-12 w-12 items-center justify-center rounded-full backdrop-blur-md transition active:scale-90 ${
          active
            ? activeBg
            : "bg-black/55 text-white ring-1 ring-white/20 hover:bg-black/75"
        }`}
      >
        {children}
      </span>
      <span className="max-w-[60px] truncate text-[10px] font-semibold text-white drop-shadow">
        {label}
      </span>
    </button>
  );
}
