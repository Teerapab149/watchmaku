"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Dices,
  Clapperboard,
  Search,
  Play,
  ArrowUpRight,
  Heart,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { injectExplorationPicks, scoreCatalogItems } from "@/lib/recommender";
import { PosterCard } from "@/components/PosterCard";
import { SlidingTabs } from "@/components/SlidingTabs";
import {
  MetaDivider,
  RatingBadge,
  getPrimaryRating,
} from "@/components/RatingBadge";
import { ProviderIcon } from "@/components/ProviderIcon";
import {
  CATEGORY_LABELS,
  MOOD_LABELS,
  UI_TEXT,
  getGenreLabel,
} from "@/lib/i18n";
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
    setShowSearchModal,
    toggleFavorite,
    toggleWatchlist,
    recordOutboundWatch,
  } = useKinora();

  const [activeCategory, setActiveCategory] = useState<"all" | MediaCategory>("all");
  const [activeMood, setActiveMood] = useState<string | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);
  const [ritualSeed, setRitualSeed] = useState(0);

  const locale = profile.locale;
  const t = UI_TEXT[locale];

  const rankedForYou = useMemo(() => {
    const visible = catalog.filter(
      (item) => interactions[item.id]?.status !== "not_interested"
    );
    const scored = scoreCatalogItems(visible, tasteProfile, profile, recentSpinIds, 0);
    const withExploration = injectExplorationPicks(scored, tasteProfile);
    return interleaveByCategory(withExploration, (s) => s.item.category);
  }, [catalog, interactions, tasteProfile, profile, recentSpinIds]);

  const heroCandidates = useMemo(() => rankedForYou.slice(0, 4), [rankedForYou]);
  const heroPick = heroCandidates[heroIndex] ?? rankedForYou[0];

  const filteredCatalog = useMemo(() => {
    return catalog.filter((m) => {
      if (activeCategory !== "all" && m.category !== activeCategory) return false;
      if (activeMood && !m.moods.includes(activeMood)) return false;
      return true;
    });
  }, [catalog, activeCategory, activeMood]);

  const forYouFiltered = useMemo(() => {
    return rankedForYou.filter((s) => {
      if (activeCategory !== "all" && s.item.category !== activeCategory) return false;
      if (activeMood && !s.item.moods.includes(activeMood)) return false;
      return true;
    });
  }, [rankedForYou, activeCategory, activeMood]);

  const trendingItems = useMemo(() => {
    const sorted = [...filteredCatalog].sort(
      (a, b) => (b.trendingScore ?? 0) - (a.trendingScore ?? 0)
    );
    const mixed =
      activeCategory === "all"
        ? interleaveByCategory(sorted, (m) => m.category)
        : sorted;
    return mixed.slice(0, 16);
  }, [filteredCatalog, activeCategory]);

  const animeItems = useMemo(
    () =>
      catalog.filter(
        (m) => m.category === "anime" && (!activeMood || m.moods.includes(activeMood))
      ),
    [catalog, activeMood]
  );

  const movieItems = useMemo(
    () =>
      catalog.filter(
        (m) => m.category === "movie" && (!activeMood || m.moods.includes(activeMood))
      ),
    [catalog, activeMood]
  );

  const seriesItems = useMemo(
    () =>
      catalog.filter(
        (m) => m.category === "series" && (!activeMood || m.moods.includes(activeMood))
      ),
    [catalog, activeMood]
  );

  const heroRating = heroPick ? getPrimaryRating(heroPick.item) : null;

  // Maku Signature: Tonight's 3-Pick Zen Ritual (Safe Bet | Hidden Gem | Wildcard)
  const tonightRitual = useMemo(() => {
    const pool = forYouFiltered.length >= 6 ? forYouFiltered : rankedForYou;
    if (pool.length < 3) return [];
    const safeIdx = (1 + ritualSeed) % Math.max(1, Math.min(6, pool.length));
    const safeBet = pool[safeIdx];
    const hiddenPool = pool.filter(
      (s) => s.item.id !== safeBet.item.id && s.item.ratingScore >= 8.2
    );
    const hiddenGem =
      hiddenPool[(Math.floor(hiddenPool.length / 2) + ritualSeed) % Math.max(1, hiddenPool.length)] ??
      pool[2];
    const wildPool = pool.filter(
      (s) => s.item.id !== safeBet.item.id && s.item.id !== hiddenGem.item.id
    );
    const wildcard =
      wildPool[(wildPool.length - 1 - (ritualSeed % Math.max(1, wildPool.length))) % Math.max(1, wildPool.length)] ??
      pool[pool.length - 1];

    return [
      {
        roleTh: "ตรงใจชัวร์ · Safe Bet",
        roleEn: "Safe Bet",
        scored: safeBet,
      },
      {
        roleTh: "ของดีซ่อนอยู่ · Hidden Gem",
        roleEn: "Hidden Gem",
        scored: hiddenGem,
      },
      {
        roleTh: "เปิดโลกคืนนี้ · Wildcard",
        roleEn: "Wildcard",
        scored: wildcard,
      },
    ];
  }, [forYouFiltered, rankedForYou, ritualSeed]);

  return (
    <div className="min-h-screen w-full bg-transparent pb-28 md:pb-20">
      {/* 1. FULL-VIEWPORT EDGE-TO-EDGE CINEMA HERO (60% Yin Obsidian / 30% Stone / 10% Ivory+Moss) */}
      {heroPick && (
        <section className="relative flex min-h-[72vh] w-full items-end overflow-hidden sm:min-h-[80vh]">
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
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a09] via-[#0a0a09]/45 to-[#0a0a09]/25" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a09]/95 via-[#0a0a09]/50 to-transparent" />
          </div>

          <div className="relative flex w-full flex-col justify-between gap-8 px-4 pb-12 pt-28 sm:px-6 lg:flex-row lg:items-end lg:px-10 xl:px-14">
            <div key={heroPick.item.id} className="max-w-2xl space-y-4 animate-shutter">
              <div className="flex flex-wrap items-center gap-2.5 text-[12px] text-[#a39e93] sm:text-[13px] tabular-nums">
                <span className="font-medium text-[#8fa689]">
                  {heroPick.matchPercent}% {t.common.match}
                </span>
                <MetaDivider />
                {heroRating && (
                  <span className="inline-flex items-center gap-1">
                    <span className={`font-semibold ${heroRating.accentClass}`}>
                      {heroRating.source}
                    </span>
                    <span className="font-medium text-[#f2efe9]">
                      {heroRating.score}
                    </span>
                  </span>
                )}
                {heroRating?.rt && (
                  <>
                    <MetaDivider />
                    <span className="inline-flex items-center gap-1">
                      <span className="text-[#a39e93]">RT</span>
                      <span className="font-medium text-[#f2efe9]">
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

              <h1 className="text-3xl font-medium leading-[1.08] tracking-[-0.02em] text-[#f2efe9] sm:text-5xl xl:text-6xl">
                {locale === "th" ? heroPick.item.titleTh : heroPick.item.titleEn}
              </h1>

              <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-[#a39e93]">
                <span>{locale === "th" ? heroPick.reasonTh : heroPick.reasonEn}</span>
                <MetaDivider />
                <span>
                  {heroPick.item.genres
                    .slice(0, 3)
                    .map((g) => getGenreLabel(g, locale))
                    .join(", ")}
                </span>
              </div>

              <p className="line-clamp-3 max-w-xl text-[14px] leading-relaxed text-[#f2efe9]/75 sm:text-[15px]">
                {locale === "th"
                  ? heroPick.item.synopsisTh
                  : heroPick.item.synopsisEn}
              </p>

              {/* Primary Yang Ivory CTA + Crisp Streaming App Icons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedDetailItem(heroPick.item)}
                  className="glass-btn-primary flex min-w-[144px] items-center justify-center gap-2 rounded-full px-6 py-3 text-[13px] font-medium"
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
                        className="glass-pill group flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 text-[12px] font-medium text-[#f2efe9]"
                      >
                        <ProviderIcon id={p.id} name={p.name} size="sm" />
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-[#a39e93] transition group-hover:text-[#f2efe9]"
                          strokeWidth={1.6}
                        />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Spotlight Counter & Selector */}
            <div className="flex flex-col items-start gap-2.5 lg:items-end">
              <span className="text-[11px] font-medium tracking-wider text-[#a39e93] tabular-nums">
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
                        ? "w-8 bg-[#f2efe9]"
                        : "w-2.5 bg-[#f2efe9]/25 hover:bg-[#f2efe9]/55"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 2. FULL-WIDTH UNIFIED COMMAND & MOOD STRIP */}
      <div className="w-full px-4 pt-4 sm:px-6 lg:px-10 xl:px-14">
        <div className="glass-surface flex flex-col gap-3 rounded-2xl p-2.5 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
            <div className="shrink-0 overflow-x-auto no-scrollbar">
              <SlidingTabs
                layoutId="home-category-filter"
                activeId={activeCategory}
                onChange={setActiveCategory}
                itemMinWidthClass="min-w-[82px]"
                className="border-0 bg-transparent p-0.5"
                items={[
                  { id: "all", label: t.common.all },
                  { id: "movie", label: CATEGORY_LABELS.movie[locale] },
                  { id: "series", label: CATEGORY_LABELS.series[locale] },
                  { id: "anime", label: CATEGORY_LABELS.anime[locale] },
                ]}
              />
            </div>

            <MetaDivider className="hidden h-5 md:inline-block" />

            {/* Zen Mood Quick-Filter Pills */}
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-0.5">
              {Object.entries(MOOD_LABELS).map(([key, labels]) => {
                const active = activeMood === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveMood((m) => (m === key ? null : key))}
                    className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-medium transition ${
                      active
                        ? "bg-[#8fa689] text-[#0a0a09]"
                        : "border border-[#f2efe9]/[0.08] bg-[#f2efe9]/[0.03] text-[#a39e93] hover:text-[#f2efe9]"
                    }`}
                  >
                    {labels[locale]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 px-1 lg:px-0">
            <button
              type="button"
              onClick={() => setShowSearchModal(true)}
              className="flex flex-1 items-center gap-2 rounded-xl border border-[#f2efe9]/10 bg-[#f2efe9]/[0.04] px-3 py-1.5 text-[12px] text-[#a39e93] transition hover:border-[#f2efe9]/25 hover:text-[#f2efe9] lg:w-48 lg:flex-none"
            >
              <Search className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{locale === "th" ? "ค้นหาทั้งโลก..." : "Global search..."}</span>
            </button>

            <Link
              href="/spin"
              className="glass-btn-primary flex min-w-[98px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[12px] font-medium"
            >
              <Dices className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="whitespace-nowrap">{t.nav.spin}</span>
            </Link>

            <Link
              href="/reels"
              className="glass-pill flex min-w-[84px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[12px] font-medium text-[#f2efe9]"
            >
              <Clapperboard className="h-3.5 w-3.5 text-[#a39e93]" strokeWidth={1.6} />
              <span className="whitespace-nowrap">Reels</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 3. FULL-VIEWPORT DISCOVERY CAROUSEL ROWS */}
      <div className="w-full space-y-12 px-4 pt-10 sm:px-6 lg:px-10 xl:px-14">
        {/* Maku Signature: Tonight's 3-Pick Zen Ritual */}
        {tonightRitual.length === 3 && (
          <section>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-[19px] font-medium tracking-tight text-[#f2efe9] sm:text-[21px]">
                  {locale === "th"
                    ? "3 เรื่องคัดพิเศษสำหรับคืนนี้"
                    : "Tonight's 3-Pick Ritual"}
                </h2>
                <p className="mt-0.5 text-[12px] text-[#a39e93]">
                  {locale === "th"
                    ? "เลือก 1 จาก 3 สไตล์: ตรงใจชัวร์ | ของดีนอกกระแส | เปิดโลกแนวใหม่"
                    : "One calm choice across three moods: Safe Bet | Hidden Gem | Wildcard"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRitualSeed((s) => s + 1)}
                className="glass-pill flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium text-[#f2efe9]"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#8fa689]" strokeWidth={1.6} />
                <span>{locale === "th" ? "จัดชุดใหม่" : "Refresh Ritual"}</span>
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {tonightRitual.map(({ roleTh, roleEn, scored }) => {
                const it = scored.item;
                return (
                  <div
                    key={`${roleEn}-${it.id}`}
                    onClick={() => setSelectedDetailItem(it)}
                    className="apple-card group glass-surface flex cursor-pointer items-center gap-4 overflow-hidden rounded-2xl p-3.5"
                  >
                    <img
                      src={it.posterUrl}
                      alt={it.titleEn}
                      className="h-28 w-20 shrink-0 rounded-xl border border-[#f2efe9]/10 object-cover"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <span className="text-[11px] font-medium text-[#8fa689]">
                        {locale === "th" ? roleTh : roleEn}
                      </span>
                      <h3 className="truncate text-[15px] font-medium text-[#f2efe9]">
                        {locale === "th" ? it.titleTh : it.titleEn}
                      </h3>
                      <div className="flex items-center gap-2 text-[11px] text-[#a39e93] tabular-nums">
                        <RatingBadge item={it} className="!px-2 !py-0 !text-[10px]" />
                        <MetaDivider className="!h-2.5" />
                        <span>{it.releaseYear}</span>
                      </div>
                      <p className="line-clamp-1 text-[11px] text-[#a39e93]">
                        {locale === "th" ? scored.reasonTh : scored.reasonEn}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Row 1: Editorial 16:9 Featured Cards */}
        <CarouselRow
          title={t.home.forYouTitle}
          subtitle={t.home.forYouSubtitle}
          rightLink={{ href: "/spin", label: `${t.nav.spin} →` }}
        >
          {forYouFiltered.length === 0 ? (
            <p className="py-8 text-[13px] text-[#a39e93]">{t.common.noResults}</p>
          ) : (
            forYouFiltered.slice(0, 10).map((scored) => (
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
            ))
          )}
        </CarouselRow>

        {/* Row 2: Trending (Mixed Movies, Series, Anime) */}
        {trendingItems.length > 0 && (
          <CarouselRow title={t.home.trendingTitle}>
            {trendingItems.map((item: MediaItem) => (
              <PosterCard key={item.id} item={item} />
            ))}
          </CarouselRow>
        )}

        {(activeCategory === "all" || activeCategory === "anime") && animeItems.length > 0 && (
          <CarouselRow title={t.home.animeTitle}>
            {animeItems.map((item: MediaItem) => (
              <PosterCard key={item.id} item={item} />
            ))}
          </CarouselRow>
        )}

        {(activeCategory === "all" || activeCategory === "movie") && movieItems.length > 0 && (
          <CarouselRow title={t.home.moviesTitle}>
            {movieItems.map((item: MediaItem) => (
              <PosterCard key={item.id} item={item} />
            ))}
          </CarouselRow>
        )}

        {(activeCategory === "all" || activeCategory === "series") && seriesItems.length > 0 && (
          <CarouselRow title={t.home.seriesTitle}>
            {seriesItems.map((item: MediaItem) => (
              <PosterCard key={item.id} item={item} />
            ))}
          </CarouselRow>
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
      className="apple-card group relative w-[280px] shrink-0 cursor-pointer overflow-hidden rounded-2xl border border-[#f2efe9]/10 bg-[#141412] sm:w-[340px] lg:w-[380px]"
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
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a09] via-[#0a0a09]/25 to-transparent" />

        <div className="absolute left-3 top-3">
          <RatingBadge item={item} showRT />
        </div>

        <div className="absolute right-3 top-3 flex items-center gap-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onFav();
            }}
            aria-label="Favorite"
            className={`glass-pill flex h-8 w-8 items-center justify-center rounded-full ${
              isFav ? "bg-[#f2efe9] text-[#0a0a09]" : "text-[#f2efe9]"
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isFav ? "fill-[#0a0a09]" : ""}`} strokeWidth={1.6} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSave();
            }}
            aria-label="Watchlist"
            className={`glass-pill flex h-8 w-8 items-center justify-center rounded-full ${
              isSaved ? "bg-[#f2efe9] text-[#0a0a09]" : "text-[#f2efe9]"
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-[#0a0a09]" : ""}`} strokeWidth={1.6} />
          </button>
        </div>

        <div className="absolute inset-x-3 bottom-3 rounded-xl border border-[#f2efe9]/12 bg-[#0a0a09]/65 px-3.5 py-2.5 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2">
            <h3 className="line-clamp-1 text-[14px] font-medium text-[#f2efe9]">
              {title}
            </h3>
            <span className="shrink-0 text-[12px] font-medium text-[#8fa689] tabular-nums">
              {scored.matchPercent}%
            </span>
          </div>
          <p className="mt-0.5 line-clamp-1 text-[12px] text-[#a39e93]">{reason}</p>
        </div>
      </div>
    </div>
  );
}

function CarouselRow({
  title,
  subtitle,
  rightLink,
  children,
}: {
  title: string;
  subtitle?: string;
  rightLink?: { href: string; label: string };
  children: React.ReactNode;
}) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const scrollByAmount = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(360, el.clientWidth * 0.72), behavior: "smooth" });
  };

  return (
    <section className="group/row relative">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-[19px] font-medium tracking-tight text-[#f2efe9] sm:text-[21px]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-[12px] text-[#a39e93]">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {rightLink && (
            <Link
              href={rightLink.href}
              className="mr-1 text-[13px] font-medium text-[#a39e93] transition hover:text-[#f2efe9]"
            >
              {rightLink.label}
            </Link>
          )}
          <div className="hidden items-center gap-1.5 md:flex">
            <button
              type="button"
              onClick={() => scrollByAmount(-1)}
              aria-label="Scroll left"
              className="glass-pill flex h-8 w-8 items-center justify-center rounded-full text-[#a39e93] hover:text-[#f2efe9]"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(1)}
              aria-label="Scroll right"
              className="glass-pill flex h-8 w-8 items-center justify-center rounded-full text-[#a39e93] hover:text-[#f2efe9]"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-3 pt-1 sm:-mx-6 sm:gap-5 sm:px-6 lg:-mx-10 lg:px-10 xl:-mx-14 xl:px-14"
      >
        {children}
      </div>
    </section>
  );
}
