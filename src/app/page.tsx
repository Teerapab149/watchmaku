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
    <div className="min-h-screen bg-transparent pb-28 md:pb-20">
      {/* Full-Bleed Clean Cinema Hero (No stacked promo boxes) */}
      {heroPick && !searchResults && (
        <section className="relative flex min-h-[72vh] w-full items-end overflow-hidden sm:min-h-[78vh]">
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
            <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-[#060608]/45 to-[#060608]/25" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#060608]/92 via-[#060608]/45 to-transparent" />
          </div>

          <div className="relative mx-auto flex w-full max-w-7xl flex-col justify-between gap-8 px-5 pb-12 pt-28 sm:px-8 lg:flex-row lg:items-end">
            {/* Left: Crisp Editorial Typography with Pipe Dividers & Trusted Ratings */}
            <div key={heroPick.item.id} className="max-w-xl space-y-4 animate-shutter">
              <div className="flex flex-wrap items-center gap-3 text-[13px] text-white/65 tabular-nums">
                <span className="font-medium text-white">
                  {heroPick.matchPercent}% {t.common.match}
                </span>
                <MetaDivider />
                {heroRating && (
                  <span className="inline-flex items-center gap-1">
                    <span className={`font-semibold ${heroRating.accentClass}`}>
                      {heroRating.source}
                    </span>
                    <span className="font-medium text-white">{heroRating.score}</span>
                  </span>
                )}
                {heroRating?.rt && (
                  <>
                    <MetaDivider />
                    <span className="inline-flex items-center gap-1">
                      <span className="text-white/50">RT</span>
                      <span className="font-medium text-white">{heroRating.rt}</span>
                    </span>
                  </>
                )}
                <MetaDivider />
                <span>{CATEGORY_LABELS[heroPick.item.category][locale]}</span>
                <MetaDivider />
                <span>{heroPick.item.releaseYear}</span>
              </div>

              <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl">
                {locale === "th" ? heroPick.item.titleTh : heroPick.item.titleEn}
              </h1>

              <div className="flex flex-wrap items-center gap-2.5 text-[13px] font-medium text-white/60">
                <span>{locale === "th" ? heroPick.reasonTh : heroPick.reasonEn}</span>
                <MetaDivider />
                <span>
                  {heroPick.item.genres
                    .slice(0, 3)
                    .map((g) => getGenreLabel(g, locale))
                    .join(", ")}
                </span>
              </div>

              <p className="line-clamp-3 max-w-lg text-[14px] leading-relaxed text-white/75">
                {locale === "th"
                  ? heroPick.item.synopsisTh
                  : heroPick.item.synopsisEn}
              </p>

              {/* 1 Primary + 1 App-Icon Watch Button */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedDetailItem(heroPick.item)}
                  className="glass-btn-primary flex min-w-[144px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-[13px] font-medium"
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
                        className="glass-pill group flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 text-[12px] font-medium text-white"
                      >
                        <ProviderIcon id={p.id} name={p.name} size="sm" />
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-white/55 transition group-hover:text-white"
                          strokeWidth={1.75}
                        />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Minimal Spotlight Counter & Switcher */}
            <div className="flex flex-col items-start gap-2.5 lg:items-end">
              <span className="text-[11px] font-medium tracking-wider text-white/40 tabular-nums">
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
                        ? "w-8 bg-white"
                        : "w-2.5 bg-white/25 hover:bg-white/55"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Unified Command Strip (Single-Layer Glass: Magnetic Sliding Filter + Search + Quick Launch) */}
      <div className="mx-auto max-w-7xl px-5 pt-4 sm:px-8">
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
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/40"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={locale === "th" ? "ค้นหา" : "Search"}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-1.5 pl-9 pr-8 text-[13px] text-white placeholder-white/40 outline-none transition focus:border-white/25 focus:bg-white/[0.08]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/50 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <MetaDivider className="hidden h-5 sm:inline-block" />

            <Link
              href="/spin"
              className="flex min-w-[104px] items-center justify-center gap-1.5 rounded-xl bg-white/[0.08] px-3.5 py-1.5 text-[12px] font-medium text-white transition hover:bg-white/15"
            >
              <Dices className="h-3.5 w-3.5 text-white/80" strokeWidth={1.75} />
              <span className="whitespace-nowrap">{t.nav.spin}</span>
            </Link>

            <Link
              href="/reels"
              className="flex min-w-[92px] items-center justify-center gap-1.5 rounded-xl bg-white/[0.05] px-3.5 py-1.5 text-[12px] font-medium text-white/80 transition hover:bg-white/12 hover:text-white"
            >
              <Clapperboard className="h-3.5 w-3.5 text-white/75" strokeWidth={1.75} />
              <span className="whitespace-nowrap">Reels</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Discovery Content */}
      <div className="mx-auto max-w-7xl space-y-14 px-5 pt-10 sm:px-8">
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
            {/* Row 1: Editorial 16:9 Glass Cards */}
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

            {/* Row 2: Trending (Mixed Movies, Series & Anime) */}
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

        {/* Trusted Rating Badge (IMDb / RT / MAL) on top-left */}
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

        {/* Frosted glass caption strip */}
        <div className="absolute inset-x-3 bottom-3 rounded-xl border border-white/12 bg-black/50 px-3.5 py-2.5 backdrop-blur-xl">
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
      <div className="no-scrollbar -mx-5 flex gap-5 overflow-x-auto px-5 pb-3 pt-1 sm:-mx-8 sm:px-8">
        {children}
      </div>
    </section>
  );
}
