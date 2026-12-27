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
import { SlidingTabs } from "@/components/SlidingTabs";
import { ProviderIcon } from "@/components/ProviderIcon";
import { MetaDivider, RatingBadge } from "@/components/RatingBadge";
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
    toggleLike,
    toggleWatchlist,
    markWatched,
    markNotInterested,
    undoNotInterested,
    lastDislikedItem,
    dismissUndoDislike,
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
  const [spinCount, setSpinCount] = useState(0);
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

      setIsShuffling(true);
      const flash1 =
        poolWithoutCurrent[Math.floor(Math.random() * poolWithoutCurrent.length)];
      if (flash1) setCurrentPick(flash1);

      setTimeout(() => {
        const nextCount = spinCount + 1;
        // Every 4th spin in For You mode gently surfaces an acclaimed exploration pick
        const shouldExplore =
          surprise || (mode === "foryou" && !tasteProfile.isColdStart && nextCount % 4 === 0);

        const chosen = pickWeightedRandom(candidatePool, {
          lastSpunId: currentPick?.item.id,
          forceExploration: shouldExplore,
        });

        if (chosen) {
          setCurrentPick(chosen);
          setSpinNonce((n) => n + 1);
          setSpinCount(nextCount);
          recordSpin(chosen.item.id);
          pickShownAtRef.current = Date.now();
        }
        setIsShuffling(false);
      }, 170);
    },
    [candidatePool, currentPick, isShuffling, mode, spinCount, tasteProfile.isColdStart, recordSignal, recordSpin]
  );

  useEffect(() => {
    if (!currentPick && candidatePool.length > 0) {
      const first = pickWeightedRandom(candidatePool);
      if (first) {
        setCurrentPick(first);
        pickShownAtRef.current = Date.now();
      }
    }
  }, [candidatePool, currentPick]);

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
    <div className="relative min-h-screen w-full overflow-hidden bg-transparent px-4 pb-28 pt-24 sm:px-6 lg:px-10 xl:px-14 md:pb-16">
      {item && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <img
            key={`amb-${item.id}`}
            src={item.backdropUrl || item.posterUrl}
            alt=""
            aria-hidden
            className="h-full w-full scale-125 object-cover opacity-[0.13] blur-[95px] transition-opacity duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a09]/70 via-[#0a0a09]/55 to-[#0a0a09]" />
        </div>
      )}

      <div className="relative z-10 w-full">
        {/* Header + Mode Switch */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-[#f2efe9] sm:text-3xl">
              {t.spin.title}
            </h1>
            <p className="mt-1 text-[13px] text-[#a39e93]">{t.spin.subtitle}</p>
          </div>

          <SlidingTabs
            layoutId="spin-mode-tabs"
            activeId={mode}
            onChange={setMode}
            itemMinWidthClass="min-w-[128px]"
            items={[
              { id: "foryou", label: t.spin.modeForYou },
              {
                id: "filtered",
                label: t.spin.modeFiltered,
                icon: <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.6} />,
              },
            ]}
          />
        </div>

        {/* Quick Toggles */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setUseMyApps((v) => !v)}
            className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
              useMyApps
                ? "bg-[#f2efe9] text-[#0a0a09]"
                : "glass-pill text-[#a39e93] hover:text-[#f2efe9]"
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
                ? "bg-[#f2efe9] text-[#0a0a09]"
                : "glass-pill text-[#a39e93] hover:text-[#f2efe9]"
            }`}
          >
            {t.spin.watchlistOnlyLabel}
          </button>

          <span className="ml-auto text-[12px] text-[#a39e93] tabular-nums">
            {candidatePool.length} {t.spin.poolCount}
          </span>
        </div>

        {/* Responsive Filter Panel */}
        {mode === "filtered" && (
          <div className="glass-surface mt-4 space-y-5 rounded-3xl p-5 animate-fade-up">
            <div className="grid gap-5 md:grid-cols-3">
              <div>
                <p className="mb-2.5 text-[12px] font-medium text-[#a39e93]">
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
                            ? "bg-[#f2efe9] text-[#0a0a09]"
                            : "bg-[#f2efe9]/[0.06] text-[#a39e93] hover:text-[#f2efe9]"
                        }`}
                      >
                        {CATEGORY_LABELS[cat][locale]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2.5 text-[12px] font-medium text-[#a39e93]">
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
                            ? "bg-[#8fa689] text-[#0a0a09]"
                            : "bg-[#f2efe9]/[0.06] text-[#a39e93] hover:text-[#f2efe9]"
                        }`}
                      >
                        {labels[locale]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <p className="mb-2 text-[11px] font-medium text-[#a39e93]">
                    {t.spin.yearLabel}
                  </p>
                  <select
                    value={
                      filters.yearMin === 2020
                        ? "2020s"
                        : filters.yearMin === 2010 && filters.yearMax === 2019
                          ? "2010s"
                          : filters.yearMin === 2000 && filters.yearMax === 2009
                            ? "2000s"
                            : filters.yearMax === 1999
                              ? "classic"
                              : ""
                    }
                    onChange={(e) => {
                      const v = e.target.value;
                      setFilters((prev) => ({
                        ...prev,
                        yearMin:
                          v === "2020s"
                            ? 2020
                            : v === "2010s"
                              ? 2010
                              : v === "2000s"
                                ? 2000
                                : undefined,
                        yearMax:
                          v === "2010s"
                            ? 2019
                            : v === "2000s"
                              ? 2009
                              : v === "classic"
                                ? 1999
                                : undefined,
                      }));
                    }}
                    className="w-full rounded-xl border border-[#f2efe9]/12 bg-[#141412] px-2.5 py-2 text-xs text-[#f2efe9] outline-none"
                  >
                    <option value="">{t.common.all}</option>
                    <option value="2020s">2020s (2020+)</option>
                    <option value="2010s">2010s (2010–2019)</option>
                    <option value="2000s">2000s (2000–2009)</option>
                    <option value="classic">Classic (&lt;2000)</option>
                  </select>
                </div>
                <div>
                  <p className="mb-2 text-[11px] font-medium text-[#a39e93]">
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
                    className="w-full rounded-xl border border-[#f2efe9]/12 bg-[#141412] px-2.5 py-2 text-xs text-[#f2efe9] outline-none"
                  >
                    <option value="">{t.common.all}</option>
                    <option value="7.5">7.5+</option>
                    <option value="8.0">8.0+</option>
                    <option value="8.5">8.5+</option>
                  </select>
                </div>
                <div>
                  <p className="mb-2 text-[11px] font-medium text-[#a39e93]">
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
                    className="w-full rounded-xl border border-[#f2efe9]/12 bg-[#141412] px-2.5 py-2 text-xs text-[#f2efe9] outline-none"
                  >
                    <option value="">{t.spin.anyLength}</option>
                    <option value="2h">{t.spin.under2h}</option>
                    <option value="short">{t.spin.shortAnime}</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <p className="mb-2.5 text-[12px] font-medium text-[#a39e93]">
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
                          ? "bg-[#f2efe9] text-[#0a0a09]"
                          : "bg-[#f2efe9]/[0.05] text-[#a39e93] hover:text-[#f2efe9]"
                      }`}
                    >
                      {labels[locale]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f2efe9]/8 pt-4">
              <div className="flex flex-wrap gap-2">
                {STREAMING_CATALOG.map((p) => {
                  const active = filters.providerIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleProvider(p.id)}
                      title={p.name}
                      className={`rounded-xl border p-1 transition ${
                        active
                          ? "border-[#f2efe9]/50 bg-[#f2efe9]/15"
                          : "border-[#f2efe9]/10 bg-[#f2efe9]/[0.03] opacity-60 hover:opacity-100"
                      }`}
                    >
                      <ProviderIcon id={p.id} name={p.name} size="sm" />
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
                className="flex items-center gap-1.5 text-[12px] font-medium text-[#a39e93] hover:text-[#f2efe9]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                {t.common.resetFilters}
              </button>
            </div>
          </div>
        )}

        {/* Undo Dislike Reversible Banner */}
        {lastDislikedItem && (
          <div className="glass-surface mt-4 flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-[12px] animate-fade-up">
            <span className="text-[#a39e93]">
              {locale === "th"
                ? `ซ่อน "${lastDislikedItem.titleTh}" จากการสุ่มแล้ว`
                : `Hidden "${lastDislikedItem.titleEn}" from spins`}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => undoNotInterested(lastDislikedItem.id)}
                className="rounded-full bg-[#f2efe9] px-3 py-1 text-[11px] font-medium text-[#0a0a09]"
              >
                {locale === "th" ? "ยกเลิก" : "Undo"}
              </button>
              <button
                type="button"
                onClick={dismissUndoDislike}
                className="text-[#a39e93] hover:text-[#f2efe9]"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Full-Width Spotlight Glass Stage */}
        <div className="mt-6">
          {!item ? (
            <div className="glass-surface flex flex-col items-center justify-center rounded-3xl px-6 py-20 text-center">
              <p className="text-sm font-medium text-[#a39e93]">{t.common.noResults}</p>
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
              className={`glass-panel relative overflow-hidden rounded-[24px] ${
                isShuffling ? "opacity-60 blur-[2px] transition duration-150" : "animate-shutter"
              }`}
            >
              <div className="grid lg:grid-cols-12">
                <div className="relative lg:col-span-7 xl:col-span-8">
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
                    className="h-full min-h-[260px] rounded-none sm:min-h-[360px] lg:min-h-[500px]"
                    aspect="fill"
                  />
                  <div className="pointer-events-none absolute left-4 top-4 z-10">
                    <RatingBadge item={item} showRT />
                  </div>
                </div>

                <div className="flex flex-col justify-between p-5 sm:p-7 lg:col-span-5 xl:col-span-4">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2.5 text-[12px] text-[#a39e93] tabular-nums">
                      <span className="font-medium text-[#8fa689]">
                        {currentPick.matchPercent}% {t.common.match}
                      </span>
                      <MetaDivider />
                      <span>{CATEGORY_LABELS[item.category][locale]}</span>
                      <MetaDivider />
                      <span>{item.releaseYear}</span>
                      {item.episodeCount ? (
                        <>
                          <MetaDivider />
                          <span className="flex items-center gap-1">
                            <Tv className="h-3 w-3" strokeWidth={1.6} />
                            {item.episodeCount} {t.common.episodes}
                          </span>
                        </>
                      ) : item.runtimeMinutes ? (
                        <>
                          <MetaDivider />
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" strokeWidth={1.6} />
                            {item.runtimeMinutes} {t.common.minutes}
                          </span>
                        </>
                      ) : null}
                    </div>

                    <div>
                      <h2 className="text-2xl font-medium leading-snug tracking-tight text-[#f2efe9]">
                        {locale === "th" ? item.titleTh : item.titleEn}
                      </h2>
                      {locale === "th" && item.titleTh !== item.titleEn && (
                        <p className="mt-0.5 text-[12px] text-[#a39e93]">{item.titleEn}</p>
                      )}
                      <p className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-[#a39e93]">
                        <span>{locale === "th" ? currentPick.reasonTh : currentPick.reasonEn}</span>
                        <MetaDivider />
                        <span>
                          {item.genres
                            .slice(0, 3)
                            .map((g) => getGenreLabel(g, locale))
                            .join(", ")}
                        </span>
                      </p>
                    </div>

                    <p className="line-clamp-4 text-[14px] leading-relaxed text-[#f2efe9]/75">
                      {locale === "th" ? item.synopsisTh : item.synopsisEn}
                    </p>

                    {(item.directors?.length || item.cast?.length) && (
                      <div className="space-y-1 text-[12px] text-[#a39e93]">
                        {item.directors && item.directors.length > 0 && (
                          <p className="truncate">
                            <span className="text-[#f2efe9]/50">
                              {locale === "th" ? "ผู้กำกับ/สตูดิโอ: " : "Director: "}
                            </span>
                            {item.directors.join(", ")}
                          </p>
                        )}
                        {item.cast && item.cast.length > 0 && (
                          <p className="truncate">
                            <span className="text-[#f2efe9]/50">
                              {locale === "th" ? "นักแสดง: " : "Cast: "}
                            </span>
                            {item.cast.slice(0, 3).join(", ")}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="pt-1">
                      <p className="mb-2.5 text-[11px] font-medium text-[#a39e93]">
                        {t.common.watchOn}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        {item.providersTH.map((p) => (
                          <a
                            key={p.id}
                            href={p.watchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => recordOutboundWatch(item.id)}
                            title={p.name}
                            className="glass-pill group flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 text-[12px] font-medium text-[#f2efe9]"
                          >
                            <ProviderIcon id={p.id} name={p.name} size="sm" />
                            <ArrowUpRight className="h-3.5 w-3.5 text-[#a39e93] transition group-hover:text-[#f2efe9]" strokeWidth={1.6} />
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 space-y-3 border-t border-[#f2efe9]/8 pt-5">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => spinNext(false)}
                        className="glass-btn-primary flex flex-1 items-center justify-center gap-2.5 rounded-full py-3 text-[14px] font-medium"
                      >
                        <Dices className="h-4 w-4" strokeWidth={1.6} />
                        <span>{t.common.spinAgain}</span>
                        <span className="hidden rounded border border-black/15 bg-black/10 px-1.5 py-0.5 text-[10px] font-medium text-black/60 sm:inline-block">
                          Space
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => spinNext(true)}
                        title={t.common.surpriseMe}
                        className="glass-pill flex items-center gap-1.5 rounded-full px-4 py-3 text-[13px] font-medium text-[#f2efe9]"
                      >
                        <Shuffle className="h-4 w-4" strokeWidth={1.6} />
                        <span className="hidden sm:inline">{t.common.surpriseMe}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          toggleFavorite(item.id);
                          if (!isFav) toggleLike(item.id);
                        }}
                        title={`${t.common.favorite} (F)`}
                        className={`flex items-center justify-center rounded-xl py-2.5 transition ${
                          isFav || inter?.isLiked
                            ? "bg-[#f2efe9] text-[#0a0a09]"
                            : "glass-pill text-[#a39e93] hover:text-[#f2efe9]"
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${isFav || inter?.isLiked ? "fill-[#0a0a09]" : ""}`} strokeWidth={1.6} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWatchlist(item.id)}
                        title={`${t.common.watchlist} (W)`}
                        className={`flex items-center justify-center rounded-xl py-2.5 transition ${
                          isSaved
                            ? "bg-[#f2efe9] text-[#0a0a09]"
                            : "glass-pill text-[#a39e93] hover:text-[#f2efe9]"
                        }`}
                      >
                        <Bookmark className={`h-4 w-4 ${isSaved ? "fill-[#0a0a09]" : ""}`} strokeWidth={1.6} />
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
                            ? "bg-[#8fa689]/25 text-[#8fa689]"
                            : "glass-pill text-[#a39e93] hover:text-[#f2efe9]"
                        }`}
                      >
                        <Check className="h-4 w-4" strokeWidth={1.6} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          markNotInterested(item.id);
                          spinNext(false);
                        }}
                        title={t.common.notInterested}
                        className="glass-pill flex items-center justify-center rounded-xl py-2.5 text-[#a39e93] hover:text-[#f2efe9]"
                      >
                        <ThumbsDown className="h-4 w-4" strokeWidth={1.6} />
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
