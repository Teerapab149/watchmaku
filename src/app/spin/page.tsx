"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Dices,
  SlidersHorizontal,
  Sparkles,
  Heart,
  Bookmark,
  CheckCircle2,
  ThumbsDown,
  ExternalLink,
  Star,
  Clock,
  Tv,
  RotateCcw,
} from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import {
  filterCatalog,
  pickWeightedRandom,
  scoreCatalogItems,
} from "@/lib/recommender";
import { TrailerPlayer } from "@/components/TrailerPlayer";
import {
  CATEGORY_LABELS,
  GENRE_LABELS,
  MOOD_LABELS,
  STREAMING_CATALOG,
  UI_TEXT,
  getGenreLabel,
} from "@/lib/i18n";
import { MediaCategory, RandomizerFilters, ScoredMedia } from "@/types/media";

const DEFAULT_FILTERS: RandomizerFilters = {
  categories: [],
  genres: [],
  providerIds: [],
  watchlistOnly: false,
};

export default function SpinPage() {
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
    recordSpin,
  } = useKinora();

  const locale = profile.locale;
  const t = UI_TEXT[locale];

  const [mode, setMode] = useState<"foryou" | "filtered">("foryou");
  const [filters, setFilters] = useState<RandomizerFilters>(DEFAULT_FILTERS);
  const [useMyApps, setUseMyApps] = useState(false);
  const [currentPick, setCurrentPick] = useState<ScoredMedia | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [muted, setMuted] = useState(false);
  const pickShownAtRef = useRef<number>(Date.now());

  const effectiveFilters = useMemo<RandomizerFilters>(() => {
    if (mode === "foryou") {
      return {
        ...DEFAULT_FILTERS,
        providerIds: useMyApps ? profile.subscribedProviderIds : [],
        watchlistOnly: filters.watchlistOnly,
      };
    }
    return {
      ...filters,
      providerIds:
        filters.providerIds.length > 0
          ? filters.providerIds
          : useMyApps
            ? profile.subscribedProviderIds
            : [],
    };
  }, [mode, filters, useMyApps, profile.subscribedProviderIds]);

  const candidatePool = useMemo(() => {
    const filtered = filterCatalog(catalog, effectiveFilters, interactions);
    return scoreCatalogItems(
      filtered,
      tasteProfile,
      profile,
      recentSpinIds,
      0
    );
  }, [catalog, effectiveFilters, interactions, tasteProfile, profile, recentSpinIds, mode]);

  const spinNext = useCallback(
    (surprise = false) => {
      // Log YouTube-style QUICK_SKIP if user spun away within 3 seconds
      if (currentPick && Date.now() - pickShownAtRef.current < 3000) {
        recordSignal(currentPick.item.id, "QUICK_SKIP");
      }

      setIsSpinning(true);
      setTimeout(() => {
        const poolWithoutCurrent =
          candidatePool.length > 1 && currentPick
            ? candidatePool.filter((c) => c.item.id !== currentPick.item.id)
            : candidatePool;

        const chosen = surprise
          ? poolWithoutCurrent[Math.floor(Math.random() * poolWithoutCurrent.length)] ?? null
          : pickWeightedRandom(poolWithoutCurrent);

        if (chosen) {
          setCurrentPick(chosen);
          recordSpin(chosen.item.id);
          pickShownAtRef.current = Date.now();
        } else {
          setCurrentPick(null);
        }
        setIsSpinning(false);
      }, 220);
    },
    [candidatePool, currentPick, recordSignal, recordSpin]
  );

  // Initial pick on first mount
  useEffect(() => {
    if (!currentPick && candidatePool.length > 0) {
      const first = pickWeightedRandom(candidatePool);
      if (first) {
        setCurrentPick(first);
        pickShownAtRef.current = Date.now();
      }
    }
  }, [candidatePool, currentPick]);

  const toggleCategory = (cat: MediaCategory) => {
    setMode("filtered");
    setFilters((prev) => ({
      ...prev,
      categories: prev.categories.includes(cat)
        ? prev.categories.filter((c) => c !== cat)
        : [...prev.categories, cat],
    }));
  };

  const toggleGenre = (g: string) => {
    setMode("filtered");
    setFilters((prev) => ({
      ...prev,
      genres: prev.genres.includes(g)
        ? prev.genres.filter((x) => x !== g)
        : [...prev.genres, g],
    }));
  };

  const toggleProvider = (id: string) => {
    setMode("filtered");
    setFilters((prev) => ({
      ...prev,
      providerIds: prev.providerIds.includes(id)
        ? prev.providerIds.filter((x) => x !== id)
        : [...prev.providerIds, id],
    }));
  };

  const item = currentPick?.item;
  const inter = item ? interactions[item.id] : undefined;
  const isFav = Boolean(inter?.isFavorite);
  const isSaved = inter?.status === "watchlist";
  const isWatched = inter?.status === "watched";

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-24 sm:px-6 md:pb-16">
      {/* Header + Mode Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {t.spin.title}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">{t.spin.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-full bg-white/[0.05] p-1 ring-1 ring-white/10">
            <button
              type="button"
              onClick={() => setMode("foryou")}
              className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                mode === "foryou"
                  ? "bg-[#E5484D] text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t.spin.modeForYou}
            </button>
            <button
              type="button"
              onClick={() => setMode("filtered")}
              className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                mode === "filtered"
                  ? "bg-white text-black"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {t.spin.modeFiltered}
            </button>
          </div>
        </div>
      </div>

      {/* Quick Toggles Bar */}
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => setUseMyApps((v) => !v)}
          className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
            useMyApps
              ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
              : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25"
          }`}
        >
          {t.spin.appsLabel} ({profile.subscribedProviderIds.length})
        </button>

        <button
          type="button"
          onClick={() =>
            setFilters((prev) => ({ ...prev, watchlistOnly: !prev.watchlistOnly }))
          }
          className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
            filters.watchlistOnly
              ? "border-[#F5B942]/60 bg-[#F5B942]/15 text-[#F5B942]"
              : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25"
          }`}
        >
          {t.spin.watchlistOnlyLabel}
        </button>

        <span className="ml-auto text-xs font-medium text-zinc-400">
          {candidatePool.length} {t.spin.poolCount}
        </span>
      </div>

      {/* Filtered Spin Controls */}
      {mode === "filtered" && (
        <div className="mt-4 space-y-4 rounded-3xl bg-[#141419] p-5 ring-1 ring-white/10 animate-fade-up">
          <div className="grid gap-4 md:grid-cols-3">
            {/* Format */}
            <div>
              <p className="mb-2 text-xs font-semibold text-zinc-400">{t.spin.typeLabel}</p>
              <div className="flex flex-wrap gap-1.5">
                {(["movie", "series", "anime"] as MediaCategory[]).map((cat) => {
                  const active = filters.categories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-[#E5484D] text-white"
                          : "bg-white/[0.05] text-zinc-300 hover:bg-white/10"
                      }`}
                    >
                      {CATEGORY_LABELS[cat][locale]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mood */}
            <div>
              <p className="mb-2 text-xs font-semibold text-zinc-400">{t.spin.moodLabel}</p>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(MOOD_LABELS).map(([key, labels]) => {
                  const active = filters.mood === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          mood: prev.mood === key ? undefined : key,
                        }))
                      }
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? "bg-[#F5B942] text-black font-semibold"
                          : "bg-white/[0.05] text-zinc-300 hover:bg-white/10"
                      }`}
                    >
                      {labels[locale]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Era, Rating, Length */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <p className="mb-1.5 text-[11px] font-semibold text-zinc-400">
                  {t.spin.yearLabel}
                </p>
                <select
                  value={filters.yearMin ?? ""}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      yearMin: e.target.value ? Number(e.target.value) : undefined,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#1c1c24] px-2.5 py-2 text-xs text-white outline-none"
                >
                  <option value="">{t.common.all}</option>
                  <option value="2022">2022+</option>
                  <option value="2015">2015+</option>
                  <option value="2010">2010+</option>
                </select>
              </div>
              <div>
                <p className="mb-1.5 text-[11px] font-semibold text-zinc-400">
                  {t.spin.ratingLabel}
                </p>
                <select
                  value={filters.minRating ?? ""}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      minRating: e.target.value ? Number(e.target.value) : undefined,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#1c1c24] px-2.5 py-2 text-xs text-white outline-none"
                >
                  <option value="">{t.common.all}</option>
                  <option value="7.5">7.5+</option>
                  <option value="8.0">8.0+</option>
                  <option value="8.5">8.5+</option>
                </select>
              </div>
              <div>
                <p className="mb-1.5 text-[11px] font-semibold text-zinc-400">
                  {t.spin.runtimeLabel}
                </p>
                <select
                  value={
                    filters.maxRuntimeMinutes
                      ? "2h"
                      : filters.maxEpisodes
                        ? "short"
                        : ""
                  }
                  onChange={(e) => {
                    const v = e.target.value;
                    setFilters((prev) => ({
                      ...prev,
                      maxRuntimeMinutes: v === "2h" ? 125 : undefined,
                      maxEpisodes: v === "short" ? 14 : undefined,
                    }));
                  }}
                  className="w-full rounded-xl border border-white/10 bg-[#1c1c24] px-2.5 py-2 text-xs text-white outline-none"
                >
                  <option value="">{t.spin.anyLength}</option>
                  <option value="2h">{t.spin.under2h}</option>
                  <option value="short">{t.spin.shortAnime}</option>
                </select>
              </div>
            </div>
          </div>

          {/* Genres */}
          <div>
            <p className="mb-2 text-xs font-semibold text-zinc-400">{t.spin.genreLabel}</p>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(GENRE_LABELS).map(([key, labels]) => {
                const active = filters.genres.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleGenre(key)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-white text-black font-semibold"
                        : "bg-white/[0.04] text-zinc-300 hover:bg-white/10"
                    }`}
                  >
                    {labels[locale]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Streaming Providers */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-3">
            <div className="flex flex-wrap gap-1.5">
              {STREAMING_CATALOG.map((p) => {
                const active = filters.providerIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleProvider(p.id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? "text-white ring-1 ring-white/40"
                        : "bg-white/[0.04] text-zinc-400 hover:text-white"
                    }`}
                    style={active ? { backgroundColor: p.color } : undefined}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                setFilters(DEFAULT_FILTERS);
                setUseMyApps(false);
              }}
              className="flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.common.resetFilters}
            </button>
          </div>
        </div>
      )}

      {/* Spotlight Result Card */}
      <div className="mt-6">
        {!item ? (
          <div className="flex flex-col items-center justify-center rounded-3xl bg-[#141419] px-6 py-16 text-center ring-1 ring-white/10">
            <p className="text-base font-semibold text-white">{t.common.noResults}</p>
            <button
              type="button"
              onClick={() => {
                setFilters(DEFAULT_FILTERS);
                setUseMyApps(false);
                setMode("foryou");
              }}
              className="mt-4 rounded-full bg-[#E5484D] px-5 py-2.5 text-sm font-semibold text-white"
            >
              {t.common.resetFilters}
            </button>
          </div>
        ) : (
          <div
            className={`overflow-hidden rounded-3xl bg-[#141419] shadow-2xl ring-1 ring-white/12 transition-opacity duration-200 ${
              isSpinning ? "opacity-50" : "opacity-100"
            }`}
          >
            <div className="grid lg:grid-cols-12">
              {/* Left: Trailer Player */}
              <div className="lg:col-span-7">
                <TrailerPlayer
                  youtubeId={item.youtubeTrailerId}
                  backdropUrl={item.backdropUrl}
                  posterUrl={item.posterUrl}
                  title={locale === "th" ? item.titleTh : item.titleEn}
                  accentColor={item.accentColor}
                  autoPlay={false}
                  muted={muted}
                  onToggleMute={() => setMuted((m) => !m)}
                  onHalfWatched={() => recordSignal(item.id, "TRAILER_WATCH_50")}
                  className="h-full min-h-[260px] rounded-none lg:min-h-[430px]"
                  aspect="fill"
                />
              </div>

              {/* Right: Metadata + Streaming + Actions */}
              <div className="flex flex-col justify-between p-6 lg:col-span-5">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-400 ring-1 ring-emerald-500/30">
                      <Sparkles className="h-3.5 w-3.5" />
                      {currentPick.matchPercent}% {t.common.match}
                    </span>
                    <span className="rounded-full bg-white/8 px-2.5 py-1 text-xs font-medium text-zinc-200">
                      {CATEGORY_LABELS[item.category][locale]}
                    </span>
                    <span className="flex items-center gap-1 text-xs font-bold text-[#F5B942]">
                      <Star className="h-3.5 w-3.5 fill-[#F5B942]" />
                      {item.ratingScore.toFixed(1)}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-2xl font-extrabold text-white">
                      {locale === "th" ? item.titleTh : item.titleEn}
                    </h2>
                    {locale === "th" && item.titleTh !== item.titleEn && (
                      <p className="mt-0.5 text-xs text-zinc-400">{item.titleEn}</p>
                    )}
                    <p className="mt-1.5 text-xs font-medium text-emerald-400">
                      {locale === "th" ? currentPick.reasonTh : currentPick.reasonEn}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                    <span>{item.releaseYear}</span>
                    <span>·</span>
                    {item.episodeCount ? (
                      <span className="flex items-center gap-1">
                        <Tv className="h-3.5 w-3.5" />
                        {item.episodeCount} {t.common.episodes}
                      </span>
                    ) : item.runtimeMinutes ? (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {item.runtimeMinutes} {t.common.minutes}
                      </span>
                    ) : null}
                    <span>·</span>
                    <span>
                      {item.genres
                        .slice(0, 3)
                        .map((g) => getGenreLabel(g, locale))
                        .join(", ")}
                    </span>
                  </div>

                  <p className="line-clamp-4 text-sm leading-relaxed text-zinc-300">
                    {locale === "th" ? item.synopsisTh : item.synopsisEn}
                  </p>

                  {/* Streaming Providers */}
                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      {t.common.watchOn} (TH)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {item.providersTH.map((p) => (
                        <a
                          key={p.id}
                          href={p.watchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => recordOutboundWatch(item.id)}
                          className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white transition hover:brightness-110"
                          style={{ backgroundColor: p.color }}
                        >
                          <span>{p.name}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Primary Spin + Feedback Actions */}
                <div className="mt-6 space-y-3 border-t border-white/8 pt-5">
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => spinNext(false)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#E5484D] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#E5484D]/30 transition hover:bg-[#f2555a] active:scale-[0.98]"
                    >
                      <Dices className="h-5 w-5" />
                      {t.common.spinAgain}
                    </button>
                    <button
                      type="button"
                      onClick={() => spinNext(true)}
                      title={t.common.surpriseMe}
                      className="rounded-full bg-white/8 px-4 py-3.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/15"
                    >
                      {t.common.surpriseMe}
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(item.id)}
                      className={`flex items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-semibold transition ${
                        isFav
                          ? "bg-[#E5484D]/25 text-[#ff7b80] ring-1 ring-[#E5484D]/50"
                          : "bg-white/[0.05] text-zinc-300 hover:bg-white/10"
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWatchlist(item.id)}
                      className={`flex items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-semibold transition ${
                        isSaved
                          ? "bg-[#F5B942] text-black"
                          : "bg-white/[0.05] text-zinc-300 hover:bg-white/10"
                      }`}
                    >
                      <Bookmark className={`h-4 w-4 ${isSaved ? "fill-black" : ""}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        markWatched(item.id);
                        spinNext(false);
                      }}
                      title={t.common.watched}
                      className={`flex items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-semibold transition ${
                        isWatched
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-white/[0.05] text-zinc-300 hover:bg-white/10"
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        markNotInterested(item.id);
                        spinNext(false);
                      }}
                      title={t.common.notInterested}
                      className="flex items-center justify-center gap-1 rounded-xl bg-white/[0.05] py-2.5 text-xs font-semibold text-zinc-400 transition hover:bg-white/10 hover:text-white"
                    >
                      <ThumbsDown className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
