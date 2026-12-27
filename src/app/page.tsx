"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Dices,
  Clapperboard,
  Search,
  Play,
  ArrowUpRight,
  X,
  Heart,
  Bookmark,
  Star,
} from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { scoreCatalogItems } from "@/lib/recommender";
import { PosterCard } from "@/components/PosterCard";
import { CATEGORY_LABELS, UI_TEXT, getGenreLabel } from "@/lib/i18n";
import { MediaCategory, MediaItem, ScoredMedia } from "@/types/media";

function interleaveByCategory<T>(
  list: T[],
  getCategory: (entry: T) => MediaCategory
): T[] {
  const buckets: Record<MediaCategory, T[]> = {
    movie: [],
    series: [],
    anime: [],
  };
  for (const entry of list) {
    buckets[getCategory(entry)].push(entry);
  }
  const order: MediaCategory[] = ["movie", "anime", "series"];
  const result: T[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const cat of order) {
      const next = buckets[cat].shift();
      if (next !== undefined) {
        result.push(next);
        added = true;
      }
    }
  }
  return result;
}

export default function HomePage() {
  const {
    catalog,
    profile,
    interactions,
    tasteProfile,
    recentSpinIds,
    setSelectedDetailItem,
    toggleFavorite,
    toggleWatchlist,
    recordOutboundWatch,
  } = useKinora();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<"all" | MediaCategory>("all");
  const [heroIndex, setHeroIndex] = useState(0);

  const locale = profile.locale;
  const t = UI_TEXT[locale];

  const rankedForYou = useMemo(() => {
    const visible = catalog.filter(
      (item) => interactions[item.id]?.status !== "not_interested"
    );
    const scored = scoreCatalogItems(visible, tasteProfile, profile, recentSpinIds, 0);
    return interleaveByCategory(scored, (s) => s.item.category);
  }, [catalog, interactions, tasteProfile, profile, recentSpinIds]);

  const heroCandidates = useMemo(() => rankedForYou.slice(0, 4), [rankedForYou]);
  const heroPick = heroCandidates[heroIndex] ?? rankedForYou[0];

  const filteredCatalog = useMemo(() => {
    if (activeCategory === "all") return catalog;
    return catalog.filter((m) => m.category === activeCategory);
  }, [catalog, activeCategory]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    return filteredCatalog.filter(
      (item) =>
        item.titleEn.toLowerCase().includes(q) ||
        item.titleTh.toLowerCase().includes(q) ||
        item.genres.some((g) => g.toLowerCase().includes(q)) ||
        item.tags.some((tag) => tag.toLowerCase().includes(q))
    );
  }, [filteredCatalog, searchQuery]);

  const forYouFiltered = useMemo(() => {
    if (activeCategory === "all") return rankedForYou;
    return rankedForYou.filter((s) => s.item.category === activeCategory);
  }, [rankedForYou, activeCategory]);

  const trendingItems = useMemo(() => {
    const sorted = [...filteredCatalog].sort(
      (a, b) => (b.trendingScore ?? 0) - (a.trendingScore ?? 0)
    );
    const mixed =
      activeCategory === "all"
        ? interleaveByCategory(sorted, (m) => m.category)
        : sorted;
    return mixed.slice(0, 12);
  }, [filteredCatalog, activeCategory]);

  const animeItems = useMemo(
    () => catalog.filter((m) => m.category === "anime"),
    [catalog]
  );

  const movieItems = useMemo(
    () => catalog.filter((m) => m.category === "movie"),
    [catalog]
  );

  const seriesItems = useMemo(
    () => catalog.filter((m) => m.category === "series"),
    [catalog]
  );

  return (
    <div className="min-h-screen bg-[#070709] pb-28 md:pb-20">
      {/* Full-Bleed Atmospheric Cinema Hero (Apple TV+ / VisionOS Glassmorphism) */}
      {heroPick && !searchResults && (
        <section className="relative flex min-h-[76vh] w-full items-end overflow-hidden sm:min-h-[82vh]">
          {/* Edge-to-edge Scene Backdrop */}
          <div className="absolute inset-0">
            <img
              key={heroPick.item.id}
              src={heroPick.item.backdropUrl || heroPick.item.posterUrl}
              alt={heroPick.item.titleEn}
              onError={(e) => {
                if (heroPick.item.youtubeTrailerId) {
                  e.currentTarget.src = `https://i.ytimg.com/vi/${heroPick.item.youtubeTrailerId}/maxresdefault.jpg`;
                }
              }}
              className="h-full w-full object-cover object-center opacity-70 transition-opacity duration-700"
            />
            {/* Calm vignette leaving negative space on left & bottom for typography */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/45 to-[#070709]/25" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#070709]/92 via-[#070709]/45 to-transparent" />
          </div>

          <div className="relative mx-auto flex w-full max-w-7xl flex-col justify-between gap-10 px-6 pb-14 pt-28 lg:flex-row lg:items-end lg:px-8">
            {/* Left: Quiet, High-Craft Editorial Typography */}
            <div className="max-w-xl space-y-5 animate-fade-up">
              <div className="flex flex-wrap items-center gap-3 text-[13px] text-white/65 tabular-nums">
                <span className="font-medium text-white">
                  {heroPick.matchPercent}% {t.common.match}
                </span>
                <span className="h-3 w-px bg-white/20" />
                <span>{CATEGORY_LABELS[heroPick.item.category][locale]}</span>
                <span className="h-3 w-px bg-white/20" />
                <span>{heroPick.item.releaseYear}</span>
                <span className="h-3 w-px bg-white/20" />
                <span>{heroPick.item.ratingScore.toFixed(1)}</span>
              </div>

              <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-6xl">
                {locale === "th" ? heroPick.item.titleTh : heroPick.item.titleEn}
              </h1>

              <p className="text-[13px] font-medium text-white/60">
                {locale === "th" ? heroPick.reasonTh : heroPick.reasonEn}
                {" · "}
                {heroPick.item.genres
                  .slice(0, 3)
                  .map((g) => getGenreLabel(g, locale))
                  .join(", ")}
              </p>

              <p className="line-clamp-3 max-w-lg text-[15px] leading-relaxed text-white/75">
                {locale === "th"
                  ? heroPick.item.synopsisTh
                  : heroPick.item.synopsisEn}
              </p>

              {/* Strictly 1 Primary + 1 Secondary Action (unslop rule) */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedDetailItem(heroPick.item)}
                  className="glass-btn-primary flex items-center gap-2 rounded-full px-6 py-3 text-[14px] font-medium"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{t.common.playTrailer}</span>
                </button>

                {heroPick.item.providersTH[0] && (
                  <a
                    href={heroPick.item.providersTH[0].watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => recordOutboundWatch(heroPick.item.id)}
                    className="glass-pill flex items-center gap-2 rounded-full px-5 py-3 text-[14px] font-medium text-white"
                  >
                    <span>
                      {t.common.watchOn} {heroPick.item.providersTH[0].name}
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-white/60" strokeWidth={1.75} />
                  </a>
                )}
              </div>
            </div>

            {/* Right: Minimalist Liquid Glass Dock (Mode Switch + Spotlight Dots) */}
            <div className="flex flex-col items-start gap-4 lg:items-end">
              <div className="glass-surface flex items-center gap-1.5 rounded-2xl p-1.5">
                <Link
                  href="/spin"
                  className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-white/10"
                >
                  <Dices className="h-4 w-4 text-white/75" strokeWidth={1.75} />
                  <span>{t.nav.spin}</span>
                </Link>
                <span className="h-5 w-px bg-white/12" />
                <Link
                  href="/reels"
                  className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-white/10"
                >
                  <Clapperboard className="h-4 w-4 text-white/75" strokeWidth={1.75} />
                  <span>{t.nav.reels}</span>
                </Link>
              </div>

              {/* Subtle Spotlight Pagination */}
              <div className="flex items-center gap-2 px-1">
                {heroCandidates.map((cand, idx) => (
                  <button
                    key={cand.item.id}
                    type="button"
                    onClick={() => setHeroIndex(idx)}
                    aria-label={`Spotlight ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === heroIndex
                        ? "w-7 bg-white"
                        : "w-1.5 bg-white/30 hover:bg-white/55"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Minimalist Glass Filter & Search Bar */}
      <div className="mx-auto max-w-7xl px-6 pt-8 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Category Glass Segmented Control */}
          <div className="glass-pill inline-flex w-fit items-center gap-1 rounded-full p-1">
            {(["all", "movie", "series", "anime"] as const).map((cat) => {
              const active = activeCategory === cat;
              const label =
                cat === "all" ? t.common.all : CATEGORY_LABELS[cat][locale];
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-full px-4 py-1.5 text-[13px] font-medium transition ${
                    active
                      ? "bg-white/16 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
                      : "text-white/55 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Quiet Glass Search */}
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={locale === "th" ? "ค้นหา" : "Search"}
              className="glass-pill w-full rounded-full py-2 pl-10 pr-9 text-[13px] text-white placeholder-white/40 outline-none focus:border-white/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/50 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Discovery Content */}
      <div className="mx-auto max-w-7xl space-y-14 px-6 pt-10 lg:px-8">
        {searchResults ? (
          <section>
            <div className="mb-6 flex items-baseline justify-between">
              <h2 className="text-lg font-medium text-white">
                {locale === "th" ? "ผลการค้นหา" : "Search results"}
              </h2>
              <span className="text-xs text-white/45 tabular-nums">
                {searchResults.length}
              </span>
            </div>
            {searchResults.length === 0 ? (
              <div className="glass-surface rounded-2xl p-12 text-center text-sm text-white/55">
                {t.common.noResults}
              </div>
            ) : (
              <div className="flex flex-wrap gap-6">
                {searchResults.map((item) => (
                  <PosterCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            {/* Row 1: Editorial 16:9 Featured Glass Cards (Breaks template monotony) */}
            <section>
              <div className="mb-5 flex items-end justify-between">
                <div>
                  <h2 className="text-[20px] font-medium tracking-tight text-white">
                    {t.home.forYouTitle}
                  </h2>
                  <p className="mt-0.5 text-[13px] text-white/45">
                    {t.home.forYouSubtitle}
                  </p>
                </div>
                <Link
                  href="/spin"
                  className="text-[13px] font-medium text-white/55 transition hover:text-white"
                >
                  {t.nav.spin} →
                </Link>
              </div>

              <div className="no-scrollbar -mx-6 flex gap-5 overflow-x-auto px-6 pb-3 pt-1 lg:-mx-8 lg:px-8">
                {forYouFiltered.slice(0, 8).map((scored) => (
                  <FeaturedGlassCard
                    key={scored.item.id}
                    scored={scored}
                    locale={locale}
                    isFav={Boolean(interactions[scored.item.id]?.isFavorite)}
                    isSaved={interactions[scored.item.id]?.status === "watchlist"}
                    onSelect={() => setSelectedDetailItem(scored.item)}
                    onFav={() => toggleFavorite(scored.item.id)}
                    onSave={() => toggleWatchlist(scored.item.id)}
                  />
                ))}
              </div>
            </section>

            {/* Row 2: Trending */}
            <CarouselRow title={t.home.trendingTitle}>
              {trendingItems.map((item: MediaItem) => (
                <PosterCard key={item.id} item={item} />
              ))}
            </CarouselRow>

            {/* Category-specific rows */}
            {(activeCategory === "all" || activeCategory === "anime") && (
              <CarouselRow title={t.home.animeTitle}>
                {animeItems.map((item: MediaItem) => (
                  <PosterCard key={item.id} item={item} />
                ))}
              </CarouselRow>
            )}

            {(activeCategory === "all" || activeCategory === "movie") && (
              <CarouselRow title={t.home.moviesTitle}>
                {movieItems.map((item: MediaItem) => (
                  <PosterCard key={item.id} item={item} />
                ))}
              </CarouselRow>
            )}

            {(activeCategory === "all" || activeCategory === "series") && (
              <CarouselRow title={t.home.seriesTitle}>
                {seriesItems.map((item: MediaItem) => (
                  <PosterCard key={item.id} item={item} />
                ))}
              </CarouselRow>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function FeaturedGlassCard({
  scored,
  locale,
  isFav,
  isSaved,
  onSelect,
  onFav,
  onSave,
}: {
  scored: ScoredMedia;
  locale: "th" | "en";
  isFav: boolean;
  isSaved: boolean;
  onSelect: () => void;
  onFav: () => void;
  onSave: () => void;
}) {
  const { item } = scored;
  const title = locale === "th" ? item.titleTh : item.titleEn;
  const reason = locale === "th" ? scored.reasonTh : scored.reasonEn;

  return (
    <div
      onClick={onSelect}
      className="apple-card group relative w-[300px] shrink-0 cursor-pointer overflow-hidden rounded-2xl border border-white/12 bg-[#111116] sm:w-[360px]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <img
          src={item.backdropUrl || item.posterUrl}
          alt={title}
          loading="lazy"
          onError={(e) => {
            if (item.youtubeTrailerId) {
              e.currentTarget.src = `https://i.ytimg.com/vi/${item.youtubeTrailerId}/hqdefault.jpg`;
            }
          }}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0e] via-[#0b0b0e]/25 to-transparent" />

        {/* Minimalist Glass Rating Badge on top-left */}
        <div className="absolute left-3 top-3 flex items-center gap-1 rounded-full border border-white/15 bg-black/50 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-md tabular-nums">
          <Star className="h-2.5 w-2.5 fill-[#F5B942] text-[#F5B942]" />
          <span>{item.ratingScore.toFixed(1)}</span>
        </div>

        {/* Subtle hover quick actions */}
        <div className="absolute right-3 top-3 flex items-center gap-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onFav();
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
              onSave();
            }}
            aria-label="Watchlist"
            className={`glass-pill flex h-8 w-8 items-center justify-center rounded-full ${
              isSaved ? "bg-white text-black" : "text-white"
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-black" : ""}`} strokeWidth={1.75} />
          </button>
        </div>

        {/* Frosted glass caption strip anchored at bottom */}
        <div className="absolute inset-x-3 bottom-3 rounded-xl border border-white/12 bg-black/45 px-3.5 py-2.5 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2">
            <h3 className="line-clamp-1 text-[14px] font-medium text-white">
              {title}
            </h3>
            <span className="shrink-0 text-[12px] font-medium text-white/75 tabular-nums">
              {scored.matchPercent}%
            </span>
          </div>
          <p className="mt-0.5 line-clamp-1 text-[12px] text-white/55">{reason}</p>
        </div>
      </div>
    </div>
  );
}

function CarouselRow({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-5 text-[20px] font-medium tracking-tight text-white">
        {title}
      </h2>
      <div className="no-scrollbar -mx-6 flex gap-5 overflow-x-auto px-6 pb-3 pt-1 lg:-mx-8 lg:px-8">
        {children}
      </div>
    </section>
  );
}
