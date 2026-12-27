"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Dices,
  SlidersHorizontal,
  Heart,
  Bookmark,
  Check,
  ThumbsDown,
  ArrowUpRight,
  Star,
  Clock,
  Tv,
  RotateCcw,
  Shuffle,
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
  const [spinNonce, setSpinNonce] = useState(0);
  const [isShuffling, setIsShuffling] = useState(false);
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
    return scoreCatalogItems(filtered, tasteProfile, profile, recentSpinIds, 0);
  }, [catalog, effectiveFilters, interactions, tasteProfile, profile, recentSpinIds]);

  const spinNext = useCallback(
    (surprise = false) => {
      if (isShuffling) return;
      if (currentPick && Date.now() - pickShownAtRef.current < 3000) {
        recordSignal(currentPick.item.id, "QUICK_SKIP");
      }

      const poolWithoutCurrent =
        candidatePool.length > 1 && currentPick
          ? candidatePool.filter((c) => c.item.id !== currentPick.item.id)
          : candidatePool;

      if (poolWithoutCurrent.length === 0) {
        setCurrentPick(null);
        return;
      }

      // Maku Cinema Shutter micro-shuffle (2 quick flash previews -> settle)
      setIsShuffling(true);
      const flash1 =
        poolWithoutCurrent[Math.floor(Math.random() * poolWithoutCurrent.length)];
      if (flash1) setCurrentPick(flash1);

      setTimeout(() => {
        const chosen = surprise
          ? poolWithoutCurrent[Math.floor(Math.random() * poolWithoutCurrent.length)] ?? null
          : pickWeightedRandom(poolWithoutCurrent);

        if (chosen) {
          setCurrentPick(chosen);
          setSpinNonce((n) => n + 1);
          recordSpin(chosen.item.id);
          pickShownAtRef.current = Date.now();
        }
        setIsShuffling(false);
      }, 170);
    },
    [candidatePool, currentPick, isShuffling, recordSignal, recordSpin]
  );

  // Initial pick
  useEffect(() => {
    if (!currentPick && candidatePool.length > 0) {
      const first = pickWeightedRandom(candidatePool);
      if (first) {
        setCurrentPick(first);
        pickShownAtRef.current = Date.now();
      }
    }
  }, [candidatePool, currentPick]);

  // Keyboard shortcuts: Space = Spin, F = Favorite, W = Watchlist
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        spinNext(false);
      } else if (e.key.toLowerCase() === "f" && currentPick) {
        toggleFavorite(currentPick.item.id);
      } else if (e.key.toLowerCase() === "w" && currentPick) {
        toggleWatchlist(currentPick.item.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [spinNext, currentPick, toggleFavorite, toggleWatchlist]);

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
    <div className="relative min-h-screen overflow-hidden bg-[#060608] px-4 pb-28 pt-24 sm:px-6 md:pb-16">
      {/* Ambient Projector Backdrop (softly shifts with the active film's poster) */}
      {item && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <img
            key={`amb-${item.id}`}
            src={item.backdropUrl || item.posterUrl}
            alt=""
            aria-hidden
            className="h-full w-full scale-125 object-cover opacity-[0.14] blur-[90px] transition-opacity duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#060608]/75 via-[#060608]/60 to-[#060608]" />
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Quiet Header + Segmented Mode Switch */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {t.spin.title}
            </h1>
            <p className="mt-1 text-[13px] text-white/50">{t.spin.subtitle}</p>
          </div>

          <div className="glass-pill inline-flex items-center gap-1 rounded-full p-1">
            <button
              type="button"
              onClick={() => setMode("foryou")}
              className={`rounded-full px-4 py-1.5 text-[13px] font-medium transition ${
                mode === "foryou"
                  ? "bg-white/16 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
                  : "text-white/55 hover:text-white"
              }`}
            >
              {t.spin.modeForYou}
            </button>
            <button
              type="button"
              onClick={() => setMode("filtered")}
              className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-medium transition ${
                mode === "filtered"
                  ? "bg-white/16 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
                  : "text-white/55 hover:text-white"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
              {t.spin.modeFiltered}
            </button>
          </div>
        </div>

        {/* Quiet Quick Toggles Row */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setUseMyApps((v) => !v)}
            className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
              useMyApps
                ? "bg-white text-black"
                : "glass-pill text-white/70 hover:text-white"
            }`}
          >
            {t.spin.appsLabel} ({profile.subscribedProviderIds.length})
          </button>

          <button
            type="button"
            onClick={() =>
              setFilters((prev) => ({ ...prev, watchlistOnly: !prev.watchlistOnly }))
            }
            className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
              filters.watchlistOnly
                ? "bg-white text-black"
                : "glass-pill text-white/70 hover:text-white"
            }`}
          >
            {t.spin.watchlistOnlyLabel}
          </button>

          <span className="ml-auto text-[12px] text-white/45 tabular-nums">
            {candidatePool.length} {t.spin.poolCount}
          </span>
        </div>

        {/* Collapsible Smoked-Glass Filter Panel */}
        {mode === "filtered" && (
          <div className="glass-surface mt-4 space-y-5 rounded-3xl p-5 animate-fade-up">
            <div className="grid gap-5 md:grid-cols-3">
              {/* Format */}
              <div>
                <p className="mb-2.5 text-[12px] font-medium text-white/45">
                  {t.spin.typeLabel}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(["movie", "series", "anime"] as MediaCategory[]).map((cat) => {
                    const active = filters.categories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleCategory(cat)}
                        className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
                          active
                            ? "bg-white text-black"
                            : "bg-white/[0.06] text-white/70 hover:bg-white/12 hover:text-white"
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
                <p className="mb-2.5 text-[12px] font-medium text-white/45">
                  {t.spin.moodLabel}
                </p>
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
                        className={`rounded-full px-3 py-1.5 text-[12px] font-medium transition ${
                          active
                            ? "bg-white text-black"
                            : "bg-white/[0.06] text-white/70 hover:bg-white/12 hover:text-white"
                        }`}
                      >
                        {labels[locale]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Era, Rating, Runtime */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <p className="mb-2 text-[11px] font-medium text-white/45">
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
                    className="w-full rounded-xl border border-white/12 bg-black/40 px-2.5 py-2 text-xs text-white outline-none"
                  >
                    <option value="">{t.common.all}</option>
                    <option value="2022">2022+</option>
                    <option value="2015">2015+</option>
                    <option value="2010">2010+</option>
                  </select>
                </div>
                <div>
                  <p className="mb-2 text-[11px] font-medium text-white/45">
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
                    className="w-full rounded-xl border border-white/12 bg-black/40 px-2.5 py-2 text-xs text-white outline-none"
                  >
                    <option value="">{t.common.all}</option>
                    <option value="7.5">7.5+</option>
                    <option value="8.0">8.0+</option>
                    <option value="8.5">8.5+</option>
                  </select>
                </div>
                <div>
                  <p className="mb-2 text-[11px] font-medium text-white/45">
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
                    className="w-full rounded-xl border border-white/12 bg-black/40 px-2.5 py-2 text-xs text-white outline-none"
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
              <p className="mb-2.5 text-[12px] font-medium text-white/45">
                {t.spin.genreLabel}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(GENRE_LABELS).map(([key, labels]) => {
                  const active = filters.genres.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleGenre(key)}
                      className={`rounded-full px-3 py-1 text-[12px] font-medium transition ${
                        active
                          ? "bg-white text-black"
                          : "bg-white/[0.05] text-white/65 hover:bg-white/12 hover:text-white"
                      }`}
                    >
                      {labels[locale]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Streaming Apps + Reset */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
              <div className="flex flex-wrap gap-1.5">
                {STREAMING_CATALOG.map((p) => {
                  const active = filters.providerIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleProvider(p.id)}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition ${
                        active
                          ? "bg-white text-black"
                          : "bg-white/[0.05] text-white/65 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: p.color }}
                      />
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
                className="flex items-center gap-1.5 text-[12px] font-medium text-white/50 transition hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                {t.common.resetFilters}
              </button>
            </div>
          </div>
        )}

        {/* Spotlight Glass Card with Cinema Shutter Reveal */}
        <div className="mt-6">
          {!item ? (
            <div className="glass-surface flex flex-col items-center justify-center rounded-3xl px-6 py-20 text-center">
              <p className="text-sm font-medium text-white/75">{t.common.noResults}</p>
              <button
                type="button"
                onClick={() => {
                  setFilters(DEFAULT_FILTERS);
                  setUseMyApps(false);
                  setMode("foryou");
                }}
                className="glass-btn-primary mt-5 rounded-full px-5 py-2.5 text-[13px] font-medium"
              >
                {t.common.resetFilters}
              </button>
            </div>
          ) : (
            <div
              key={`${item.id}-${spinNonce}`}
              className={`glass-panel relative overflow-hidden rounded-3xl ${
                isShuffling ? "opacity-60 blur-[2px] transition duration-150" : "animate-shutter"
              }`}
            >
              {/* Specular Light Sweep Gimmick on Reveal */}
              {!isShuffling && (
                <div
                  aria-hidden
                  className="animate-glass-sweep pointer-events-none absolute inset-y-0 left-0 z-20 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent"
                />
              )}

              <div className="grid lg:grid-cols-12">
                {/* Left: Trailer / Backdrop Surface */}
                <div className="relative lg:col-span-7">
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
                    className="h-full min-h-[280px] rounded-none lg:min-h-[460px]"
                    aspect="fill"
                  />
                  {/* Glass Rating Badge on top-left of visual */}
                  <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-1 rounded-full border border-white/15 bg-black/50 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-md tabular-nums">
                    <Star className="h-3 w-3 fill-[#F5B942] text-[#F5B942]" />
                    <span>{item.ratingScore.toFixed(1)}</span>
                  </div>
                </div>

                {/* Right: Quiet Editorial Details + Glass Actions */}
                <div className="flex flex-col justify-between p-6 sm:p-7 lg:col-span-5">
                  <div className="space-y-4">
                    {/* Hairline Metadata Strip */}
                    <div className="flex flex-wrap items-center gap-2.5 text-[12px] text-white/60 tabular-nums">
                      <span className="font-medium text-white">
                        {currentPick.matchPercent}% {t.common.match}
                      </span>
                      <span className="h-3 w-px bg-white/18" />
                      <span>{CATEGORY_LABELS[item.category][locale]}</span>
                      <span className="h-3 w-px bg-white/18" />
                      <span>{item.releaseYear}</span>
                      {item.episodeCount ? (
                        <>
                          <span className="h-3 w-px bg-white/18" />
                          <span className="flex items-center gap-1">
                            <Tv className="h-3 w-3" strokeWidth={1.75} />
                            {item.episodeCount} {t.common.episodes}
                          </span>
                        </>
                      ) : item.runtimeMinutes ? (
                        <>
                          <span className="h-3 w-px bg-white/18" />
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" strokeWidth={1.75} />
                            {item.runtimeMinutes} {t.common.minutes}
                          </span>
                        </>
                      ) : null}
                    </div>

                    <div>
                      <h2 className="text-2xl font-semibold leading-snug tracking-tight text-white">
                        {locale === "th" ? item.titleTh : item.titleEn}
                      </h2>
                      {locale === "th" && item.titleTh !== item.titleEn && (
                        <p className="mt-0.5 text-[12px] text-white/45">{item.titleEn}</p>
                      )}
                      <p className="mt-2 text-[12px] font-medium text-white/65">
                        {locale === "th" ? currentPick.reasonTh : currentPick.reasonEn}
                        {" · "}
                        {item.genres
                          .slice(0, 3)
                          .map((g) => getGenreLabel(g, locale))
                          .join(", ")}
                      </p>
                    </div>

                    <p className="line-clamp-4 text-[14px] leading-relaxed text-white/70">
                      {locale === "th" ? item.synopsisTh : item.synopsisEn}
                    </p>

                    {/* Quiet Monochrome Liquid Glass Provider Links */}
                    <div className="pt-1">
                      <p className="mb-2.5 text-[11px] font-medium text-white/40">
                        {t.common.watchOn}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {item.providersTH.map((p) => (
                          <a
                            key={p.id}
                            href={p.watchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => recordOutboundWatch(item.id)}
                            className="glass-pill flex items-center gap-2 rounded-full px-3.5 py-2 text-[12px] font-medium text-white"
                          >
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: p.color }}
                            />
                            <span>{p.name}</span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-white/50" strokeWidth={1.75} />
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Primary Spin + Feedback Bar */}
                  <div className="mt-6 space-y-3 border-t border-white/8 pt-5">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => spinNext(false)}
                        className="glass-btn-primary flex flex-1 items-center justify-center gap-2.5 rounded-full py-3 text-[14px] font-medium"
                      >
                        <Dices className="h-4 w-4" strokeWidth={1.75} />
                        <span>{t.common.spinAgain}</span>
                        <span className="hidden rounded border border-black/15 bg-black/10 px-1.5 py-0.5 text-[10px] font-medium text-black/60 sm:inline-block">
                          Space
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => spinNext(true)}
                        title={t.common.surpriseMe}
                        className="glass-pill flex items-center gap-1.5 rounded-full px-4 py-3 text-[13px] font-medium text-white/80 hover:text-white"
                      >
                        <Shuffle className="h-4 w-4" strokeWidth={1.75} />
                        <span className="hidden sm:inline">{t.common.surpriseMe}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={() => toggleFavorite(item.id)}
                        title={`${t.common.favorite} (F)`}
                        className={`flex items-center justify-center rounded-xl py-2.5 transition ${
                          isFav
                            ? "bg-white text-black"
                            : "glass-pill text-white/70 hover:text-white"
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${isFav ? "fill-black" : ""}`} strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWatchlist(item.id)}
                        title={`${t.common.watchlist} (W)`}
                        className={`flex items-center justify-center rounded-xl py-2.5 transition ${
                          isSaved
                            ? "bg-white text-black"
                            : "glass-pill text-white/70 hover:text-white"
                        }`}
                      >
                        <Bookmark className={`h-4 w-4 ${isSaved ? "fill-black" : ""}`} strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          markWatched(item.id);
                          spinNext(false);
                        }}
                        title={t.common.watched}
                        className={`flex items-center justify-center rounded-xl py-2.5 transition ${
                          isWatched
                            ? "bg-white/20 text-white"
                            : "glass-pill text-white/70 hover:text-white"
                        }`}
                      >
                        <Check className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          markNotInterested(item.id);
                          spinNext(false);
                        }}
                        title={t.common.notInterested}
                        className="glass-pill flex items-center justify-center rounded-xl py-2.5 text-white/50 hover:text-white"
                      >
                        <ThumbsDown className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
