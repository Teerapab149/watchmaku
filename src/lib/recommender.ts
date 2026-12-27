import {
  MediaItem,
  RandomizerFilters,
  ScoredMedia,
  SignalEventType,
  UserMediaInteraction,
  UserProfile,
  UserSignalEvent,
} from "@/types/media";
import { GENRE_LABELS } from "@/lib/i18n";

export const SIGNAL_WEIGHTS: Record<SignalEventType, number> = {
  FAVORITE: 5.0,
  LIKE: 3.0,
  OUTBOUND_CLICK: 2.5,
  ADD_WATCHLIST: 2.0,
  TRAILER_WATCH_50: 1.5,
  QUICK_SKIP: -0.5,
  NOT_INTERESTED: -5.0,
};

export interface TasteProfileSummary {
  genreScores: Record<string, number>;
  tagScores: Record<string, number>;
  categoryScores: Record<string, number>;
  moodScores: Record<string, number>;
  topGenres: { genre: string; score: number }[];
  favoriteTitles: MediaItem[];
}

export function buildTasteProfile(
  catalog: MediaItem[],
  profile: UserProfile,
  interactions: Record<string, UserMediaInteraction>,
  signals: UserSignalEvent[]
): TasteProfileSummary {
  const catalogMap = new Map(catalog.map((m) => [m.id, m]));
  const genreScores: Record<string, number> = {};
  const tagScores: Record<string, number> = {};
  const categoryScores: Record<string, number> = {};
  const moodScores: Record<string, number> = {};

  // 1. Onboarding explicit preferences
  for (const cat of profile.preferredCategories) {
    categoryScores[cat] = (categoryScores[cat] ?? 0) + 3.0;
  }
  for (const g of profile.preferredGenres) {
    genreScores[g] = (genreScores[g] ?? 0) + 3.5;
  }
  for (const seedId of profile.seedFavoriteIds) {
    const item = catalogMap.get(seedId);
    if (!item) continue;
    categoryScores[item.category] = (categoryScores[item.category] ?? 0) + 2.0;
    for (const g of item.genres) genreScores[g] = (genreScores[g] ?? 0) + 2.5;
    for (const t of item.tags) tagScores[t] = (tagScores[t] ?? 0) + 2.0;
    for (const m of item.moods) moodScores[m] = (moodScores[m] ?? 0) + 1.5;
  }

  // 2. Behavioral signals (YouTube-style explicit + implicit)
  for (const sig of signals) {
    const item = catalogMap.get(sig.mediaId);
    if (!item) continue;
    const w = sig.weight;
    categoryScores[item.category] = (categoryScores[item.category] ?? 0) + w * 0.35;
    for (const g of item.genres) genreScores[g] = (genreScores[g] ?? 0) + w * 0.8;
    for (const t of item.tags) tagScores[t] = (tagScores[t] ?? 0) + w * 0.65;
    for (const m of item.moods) moodScores[m] = (moodScores[m] ?? 0) + w * 0.4;
  }

  // 3. Favorite titles list
  const favoriteTitles: MediaItem[] = [];
  for (const inter of Object.values(interactions)) {
    if (inter.isFavorite) {
      const item = catalogMap.get(inter.mediaId);
      if (item) favoriteTitles.push(item);
    }
  }
  for (const seedId of profile.seedFavoriteIds) {
    const item = catalogMap.get(seedId);
    if (item && !favoriteTitles.some((f) => f.id === item.id)) {
      favoriteTitles.push(item);
    }
  }

  const topGenres = Object.entries(genreScores)
    .filter(([, s]) => s > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([genre, score]) => ({ genre, score }));

  return {
    genreScores,
    tagScores,
    categoryScores,
    moodScores,
    topGenres,
    favoriteTitles,
  };
}

export function filterCatalog(
  catalog: MediaItem[],
  filters: RandomizerFilters,
  interactions: Record<string, UserMediaInteraction>,
  options?: { excludeWatched?: boolean; excludeNotInterested?: boolean }
): MediaItem[] {
  const excludeWatched = options?.excludeWatched ?? true;
  const excludeNotInterested = options?.excludeNotInterested ?? true;

  return catalog.filter((item) => {
    const inter = interactions[item.id];
    if (excludeNotInterested && inter?.status === "not_interested") return false;
    if (filters.watchlistOnly) {
      if (inter?.status !== "watchlist") return false;
    } else if (excludeWatched && inter?.status === "watched") {
      return false;
    }

    if (filters.categories.length > 0 && !filters.categories.includes(item.category)) {
      return false;
    }

    if (filters.genres.length > 0) {
      const hasGenre = item.genres.some((g) => filters.genres.includes(g));
      if (!hasGenre) return false;
    }

    if (filters.mood && !item.moods.includes(filters.mood)) {
      return false;
    }

    if (filters.yearMin && item.releaseYear < filters.yearMin) return false;
    if (filters.yearMax && item.releaseYear > filters.yearMax) return false;
    if (filters.minRating && item.ratingScore < filters.minRating) return false;

    if (filters.maxRuntimeMinutes && item.runtimeMinutes) {
      // Only enforce runtime cap on movies (or single episodes if explicitly short)
      if (item.mediaType === "movie" || item.mediaType === "anime_movie") {
        if (item.runtimeMinutes > filters.maxRuntimeMinutes) return false;
      }
    }

    if (filters.maxEpisodes) {
      if (item.episodeCount && item.episodeCount > filters.maxEpisodes) {
        return false;
      }
    }

    if (filters.providerIds.length > 0) {
      const availableOnSelected = item.providersTH.some((p) =>
        filters.providerIds.includes(p.id)
      );
      if (!availableOnSelected) return false;
    }

    return true;
  });
}

/**
 * Implements SA Document Section 5.2:
 * Score(i) = 0.45 * Sim(u, i) + 0.25 * Quality(i) + 0.15 * Freshness(i) + 0.15 * Exploration(i) - RepeatPenalty(i)
 */
export function scoreCatalogItems(
  items: MediaItem[],
  taste: TasteProfileSummary,
  profile: UserProfile,
  recentSpinIds: string[] = [],
  explorationJitter = 0.15
): ScoredMedia[] {
  const maxGenre = Math.max(1, ...Object.values(taste.genreScores));
  const maxTag = Math.max(1, ...Object.values(taste.tagScores));
  const maxCat = Math.max(1, ...Object.values(taste.categoryScores));

  const recentSet = new Set(recentSpinIds.slice(-8));

  return items
    .map((item) => {
      // 1. Similarity Sim(u, i) in [0, 1]
      const gRaw =
        item.genres.reduce((acc, g) => acc + (taste.genreScores[g] ?? 0), 0) /
        Math.max(1, item.genres.length);
      const tRaw =
        item.tags.reduce((acc, t) => acc + (taste.tagScores[t] ?? 0), 0) /
        Math.max(1, item.tags.length);
      const cRaw = taste.categoryScores[item.category] ?? 0;

      const simNorm = Math.max(
        0,
        Math.min(
          1,
          0.5 * (gRaw / maxGenre) +
            0.3 * (tRaw / maxTag) +
            0.2 * (cRaw / maxCat)
        )
      );

      // Subtle boost if available on user's subscribed providers
      const subBoost =
        profile.subscribedProviderIds.length > 0 &&
        item.providersTH.some((p) => profile.subscribedProviderIds.includes(p.id))
          ? 0.08
          : 0;

      // 2. Quality(i): Bayesian-weighted rating in [0, 1]
      const quality = Math.min(1, Math.max(0, (item.ratingScore - 5.5) / 4.0));

      // 3. Freshness(i): Trending + recency
      const recency = Math.min(1, Math.max(0, (item.releaseYear - 2000) / 26));
      const trend = (item.trendingScore ?? 75) / 100;
      const freshness = 0.6 * trend + 0.4 * recency;

      // 4. Exploration(i): Controlled randomness (deterministic 0 when jitter=0 for SSR hydration safety)
      const exploration = explorationJitter > 0 ? Math.random() : 0;

      // 5. RepeatPenalty(i)
      const repeatPenalty = recentSet.has(item.id) ? 0.35 : 0;

      const finalScore =
        0.45 * Math.min(1, simNorm + subBoost) +
        0.25 * quality +
        0.15 * freshness +
        explorationJitter * exploration -
        repeatPenalty;

      // Convert to clean 68% - 99% Match display
      const deterministicAffinity =
        0.55 * Math.min(1, simNorm + subBoost) + 0.3 * quality + 0.15 * freshness;
      const matchPercent = Math.round(68 + Math.min(1, Math.max(0, deterministicAffinity)) * 30);

      // Build human-readable reason (Netflix-style)
      const { reasonTh, reasonEn } = buildRecommendationReason(item, taste, profile);

      return {
        item,
        finalScore,
        matchPercent,
        reasonTh,
        reasonEn,
      };
    })
    .sort((a, b) => b.finalScore - a.finalScore);
}

function buildRecommendationReason(
  item: MediaItem,
  taste: TasteProfileSummary,
  profile: UserProfile
): { reasonTh: string; reasonEn: string } {
  // Check similarity to a favorite title
  const matchedFav = taste.favoriteTitles.find(
    (fav) =>
      fav.id !== item.id &&
      (fav.genres.filter((g) => item.genres.includes(g)).length >= 2 ||
        fav.tags.some((t) => item.tags.includes(t)))
  );
  if (matchedFav) {
    return {
      reasonTh: `เพราะคุณชอบ "${matchedFav.titleTh}"`,
      reasonEn: `Because you loved "${matchedFav.titleEn}"`,
    };
  }

  // Check top genre match
  const topMatchedGenre = taste.topGenres.find((tg) => item.genres.includes(tg.genre));
  if (topMatchedGenre) {
    const gTh = GENRE_LABELS[topMatchedGenre.genre]?.th ?? topMatchedGenre.genre;
    const gEn = GENRE_LABELS[topMatchedGenre.genre]?.en ?? topMatchedGenre.genre;
    return {
      reasonTh: `ตรงกับแนว${gTh}ที่คุณชอบ`,
      reasonEn: `Matches your love for ${gEn}`,
    };
  }

  // Check streaming subscription match
  const matchedProvider = item.providersTH.find((p) =>
    profile.subscribedProviderIds.includes(p.id)
  );
  if (matchedProvider) {
    return {
      reasonTh: `คะแนนสูง ${item.ratingScore} และดูได้ทันทีบน ${matchedProvider.name}`,
      reasonEn: `Rated ${item.ratingScore} · Ready to stream on ${matchedProvider.name}`,
    };
  }

  return {
    reasonTh: `เรื่องยอดนิยมคะแนนสูง (${item.ratingScore}/10)`,
    reasonEn: `Top-rated pick (${item.ratingScore}/10)`,
  };
}

export function pickWeightedRandom(scoredPool: ScoredMedia[]): ScoredMedia | null {
  if (scoredPool.length === 0) return null;
  const topCandidates = scoredPool.slice(0, Math.min(18, scoredPool.length));
  const minScore = Math.min(...topCandidates.map((c) => c.finalScore));
  const weights = topCandidates.map((c) => Math.pow(Math.max(0.05, c.finalScore - minScore + 0.15), 2));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < topCandidates.length; i++) {
    r -= weights[i];
    if (r <= 0) return topCandidates[i];
  }
  return topCandidates[0];
}
