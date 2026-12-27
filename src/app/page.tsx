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
} from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { scoreCatalogItems } from "@/lib/recommender";
import { PosterCard } from "@/components/PosterCard";
import { SlidingTabs } from "@/components/SlidingTabs";
import {
  MetaDivider,
  RatingBadge,
  getPrimaryRating,
} from "@/components/RatingBadge";
import { ProviderIcon } from "@/components/ProviderIcon";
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

  const heroRating = heroPick ? getPrimaryRating(heroPick.item) : null;

  return (
    <div className="min-h-screen bg-transparent pb-28 pt-20 md:pb-20">
      {/* Pure White Translucent Glass Editorial Hero (Asymmetric Split — Zero Clutter) */}
      {heroPick && !searchResults && (
        <section className="relative mx-auto max-w-7xl px-5 pt-4 sm:px-8">
          {/* Soft ambient light tinting the frosted white glass */}
          <div className="pointer-events-none absolute inset-x-10 -top-6 h-[380px] overflow-hidden rounded-full opacity-[0.16] blur-[80px]">
            <img
              key={`ambient-${heroPick.item.id}`}
              src={heroPick.item.backdropUrl || heroPick.item.posterUrl}
              alt=""
              aria-hidden
              className="h-full w-full object-cover"
            />
          </div>

          <div className="glass-surface relative overflow-hidden rounded-[24px] p-5 sm:p-8 lg:p-10">
            <div
              key={heroPick.item.id}
              className="grid items-center gap-8 lg:grid-cols-12 animate-shutter"
            >
              {/* Left: Calm Editorial Typography on Frosted White */}
              <div className="space-y-5 lg:col-span-5">
                <div className="flex flex-wrap items-center gap-2.5 text-[12px] text-[#525252] tabular-nums">
                  <span className="font-medium text-[#4d6b48]">
                    {heroPick.matchPercent}% {t.common.match}
                  </span>
                  <MetaDivider />
                  {heroRating && (
                    <span className="inline-flex items-center gap-1">
                      <span className={`font-semibold ${heroRating.accentClass}`}>
                        {heroRating.source}
                      </span>
                      <span className="font-medium text-[#171717]">
                        {heroRating.score}
                      </span>
                    </span>
                  )}
                  {heroRating?.rt && (
                    <>
                      <MetaDivider />
                      <span className="inline-flex items-center gap-1">
                        <span className="text-[#737373]">RT</span>
                        <span className="font-medium text-[#171717]">
                          {heroRating.rt}
                        </span>
                      </span>
                    </>
                  )}
                  <MetaDivider />
                  <span>{CATEGORY_LABELS[heroPick.item.category][locale]}</span>
                  <MetaDivider />
                  <span>{heroPick.item.releaseYear}</span>
                </div>

                <h1 className="text-3xl font-medium leading-[1.12] tracking-[-0.02em] text-[#171717] sm:text-5xl">
                  {locale === "th" ? heroPick.item.titleTh : heroPick.item.titleEn}
                </h1>

                <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#525252]">
                  <span>{locale === "th" ? heroPick.reasonTh : heroPick.reasonEn}</span>
                  <MetaDivider />
                  <span>
                    {heroPick.item.genres
                      .slice(0, 3)
                      .map((g) => getGenreLabel(g, locale))
                      .join(", ")}
                  </span>
                </div>

                <p className="line-clamp-3 text-[14px] leading-relaxed text-[#525252]">
                  {locale === "th"
                    ? heroPick.item.synopsisTh
                    : heroPick.item.synopsisEn}
                </p>

                {/* Primary Ink CTA + Streaming App Icons */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedDetailItem(heroPick.item)}
                    className="glass-btn-primary flex min-w-[140px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-[13px] font-medium"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>{t.common.playTrailer}</span>
                  </button>

                  {heroPick.item.providersTH.length > 0 && (
                    <div className="flex items-center gap-2">
                      {heroPick.item.providersTH.slice(0, 3).map((p) => (
                        <a
                          key={p.id}
                          href={p.watchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => recordOutboundWatch(heroPick.item.id)}
                          title={`${t.common.watchOn} ${p.name}`}
                          className="glass-pill group flex items-center gap-1.5 rounded-full py-1.5 pl-1.5 pr-3 text-[12px] font-medium text-[#171717]"
                        >
                          <ProviderIcon id={p.id} name={p.name} size="sm" />
                          <ArrowUpRight
                            className="h-3.5 w-3.5 text-[#737373] transition group-hover:text-[#171717]"
                            strokeWidth={1.6}
                          />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Clean 16:10 Cinema Artwork Moment */}
              <div className="space-y-3 lg:col-span-7">
                <div
                  onClick={() => setSelectedDetailItem(heroPick.item)}
                  className="group relative aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-2xl border border-[#171717]/[0.08] bg-[#f4f4f5] shadow-[0_16px_40px_-16px_rgba(0,0,0,0.18)]"
                >
                  <img
                    src={heroPick.item.backdropUrl || heroPick.item.posterUrl}
                    alt={heroPick.item.titleEn}
                    onError={(e) => {
                      if (heroPick.item.youtubeTrailerId) {
                        e.currentTarget.src = `https://i.ytimg.com/vi/${heroPick.item.youtubeTrailerId}/maxresdefault.jpg`;
                      }
                    }}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                  />
                  <div className="absolute left-4 top-4">
                    <RatingBadge item={heroPick.item} showRT />
                  </div>
                </div>

                {/* Minimal Spotlight Pagination */}
                <div className="flex items-center justify-between px-1">
                  <span className="text-[12px] text-[#737373] tabular-nums">
                    0{heroIndex + 1} / 0{heroCandidates.length}
                  </span>
                  <div className="flex items-center gap-2">
                    {heroCandidates.map((cand, idx) => (
                      <button
                        key={cand.item.id}
                        type="button"
                        onClick={() => setHeroIndex(idx)}
                        aria-label={`Spotlight ${idx + 1}`}
                        className={`h-1 rounded-full transition-all duration-300 ${
                          idx === heroIndex
                            ? "w-8 bg-[#171717]"
                            : "w-2.5 bg-[#171717]/20 hover:bg-[#171717]/45"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Unified Frosted White Command Strip */}
      <div className="mx-auto max-w-7xl px-5 pt-5 sm:px-8">
        <div className="glass-surface flex flex-col gap-3 rounded-2xl p-2 lg:flex-row lg:items-center lg:justify-between">
          <div className="overflow-x-auto no-scrollbar">
            <SlidingTabs
              layoutId="home-category-filter"
              activeId={activeCategory}
              onChange={setActiveCategory}
              itemMinWidthClass="min-w-[88px]"
              className="border-0 bg-transparent p-0.5"
              items={[
                { id: "all", label: t.common.all },
                { id: "movie", label: CATEGORY_LABELS.movie[locale] },
                { id: "series", label: CATEGORY_LABELS.series[locale] },
                { id: "anime", label: CATEGORY_LABELS.anime[locale] },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 px-1 lg:px-0">
            <div className="relative flex-1 sm:w-56 sm:flex-none">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#737373]"
                strokeWidth={1.6}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={locale === "th" ? "ค้นหา" : "Search"}
                className="w-full rounded-xl border border-[#171717]/[0.09] bg-white/80 py-1.5 pl-9 pr-8 text-[13px] text-[#171717] placeholder-[#737373] outline-none transition focus:border-[#171717]/25 focus:bg-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#737373] hover:text-[#171717]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <MetaDivider className="hidden h-5 sm:inline-block" />

            <Link
              href="/spin"
              className="flex min-w-[104px] items-center justify-center gap-1.5 rounded-xl bg-[#171717] px-3.5 py-1.5 text-[12px] font-medium text-white transition hover:bg-[#2b2b2b]"
            >
              <Dices className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="whitespace-nowrap">{t.nav.spin}</span>
            </Link>

            <Link
              href="/reels"
              className="glass-pill flex min-w-[92px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[12px] font-medium text-[#171717]"
            >
              <Clapperboard className="h-3.5 w-3.5 text-[#525252]" strokeWidth={1.6} />
              <span className="whitespace-nowrap">Reels</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Discovery Gallery Rows */}
      <div className="mx-auto max-w-7xl space-y-14 px-5 pt-10 sm:px-8">
        {searchResults ? (
          <section>
            <div className="mb-6 flex items-baseline justify-between">
              <h2 className="text-lg font-medium text-[#171717]">
                {locale === "th" ? "ผลการค้นหา" : "Search results"}
              </h2>
              <span className="text-xs text-[#737373] tabular-nums">
                {searchResults.length}
              </span>
            </div>
            {searchResults.length === 0 ? (
              <div className="glass-surface rounded-2xl p-12 text-center text-sm text-[#737373]">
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
            {/* Row 1: Editorial 16:9 Frosted White Cards */}
            <section>
              <div className="mb-5 flex items-end justify-between">
                <div>
                  <h2 className="text-[20px] font-medium tracking-tight text-[#171717]">
                    {t.home.forYouTitle}
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[#737373]">
                    {t.home.forYouSubtitle}
                  </p>
                </div>
                <Link
                  href="/spin"
                  className="text-[13px] font-medium text-[#525252] transition hover:text-[#171717]"
                >
                  {t.nav.spin} →
                </Link>
              </div>

              <div className="no-scrollbar -mx-5 flex gap-5 overflow-x-auto px-5 pb-3 pt-1 sm:-mx-8 sm:px-8">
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

            {/* Row 2: Trending (Mixed) */}
            <CarouselRow title={t.home.trendingTitle}>
              {trendingItems.map((item: MediaItem) => (
                <PosterCard key={item.id} item={item} />
              ))}
            </CarouselRow>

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
      className="apple-card group relative w-[300px] shrink-0 cursor-pointer overflow-hidden rounded-2xl border border-[#171717]/[0.08] bg-white sm:w-[356px]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#f4f4f5]">
        <img
          src={item.backdropUrl || item.posterUrl}
          alt={title}
          loading="lazy"
          onError={(e) => {
            if (item.youtubeTrailerId) {
              e.currentTarget.src = `https://i.ytimg.com/vi/${item.youtubeTrailerId}/hqdefault.jpg`;
            }
          }}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
        />

        {/* Frosted White Rating Pill */}
        <div className="absolute left-3 top-3">
          <RatingBadge item={item} showRT />
        </div>

        {/* Hover Quick Actions */}
        <div className="absolute right-3 top-3 flex items-center gap-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onFav();
            }}
            aria-label="Favorite"
            className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition ${
              isFav
                ? "border-[#171717] bg-[#171717] text-white"
                : "border-white/70 bg-white/85 text-[#171717] hover:bg-white"
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isFav ? "fill-white" : ""}`} strokeWidth={1.6} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSave();
            }}
            aria-label="Watchlist"
            className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition ${
              isSaved
                ? "border-[#171717] bg-[#171717] text-white"
                : "border-white/70 bg-white/85 text-[#171717] hover:bg-white"
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-white" : ""}`} strokeWidth={1.6} />
          </button>
        </div>

        {/* Frosted Translucent White Glass Strip */}
        <div className="absolute inset-x-3 bottom-3 rounded-xl border border-white/70 bg-white/82 px-3.5 py-2.5 shadow-[0_4px_16px_rgba(0,0,0,0.08)] backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2">
            <h3 className="line-clamp-1 text-[14px] font-medium text-[#171717]">
              {title}
            </h3>
            <span className="shrink-0 text-[12px] font-medium text-[#4d6b48] tabular-nums">
              {scored.matchPercent}%
            </span>
          </div>
          <p className="mt-0.5 line-clamp-1 text-[12px] text-[#525252]">{reason}</p>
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
      <h2 className="mb-5 text-[20px] font-medium tracking-tight text-[#171717]">
        {title}
      </h2>
      <div className="no-scrollbar -mx-5 flex gap-5 overflow-x-auto px-5 pb-3 pt-1 sm:-mx-8 sm:px-8">
        {children}
      </div>
    </section>
  );
}
