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
  LIKE: 3.5,
  OUTBOUND_CLICK: 2.5,
  ADD_WATCHLIST: 2.0,
  TRAILER_WATCH_50: 1.5,
  QUICK_SKIP: -0.5,
  NOT_INTERESTED: -5.0,
};

export type EraBucket = "2020s" | "2010s" | "2000s" | "classic";

export function getEraBucket(year: number): EraBucket {
  if (year >= 2020) return "2020s";
  if (year >= 2010) return "2010s";
  if (year >= 2000) return "2000s";
  return "classic";
}

export function getEraLabel(era: EraBucket, locale: "th" | "en"): string {
  const map: Record<EraBucket, { th: string; en: string }> = {
    "2020s": { th: "ยุค 2020s", en: "2020s" },
    "2010s": { th: "ยุค 2010s", en: "2010s" },
    "2000s": { th: "ยุค 2000s", en: "2000s" },
    classic: { th: "ยุคคลาสสิก", en: "Classic Era" },
  };
  return map[era][locale];
}

export interface TasteProfileSummary {
  genreScores: Record<string, number>;
  directorScores: Record<string, number>;
  castScores: Record<string, number>;
  eraScores: Record<string, number>;
  tagScores: Record<string, number>;
  categoryScores: Record<string, number>;
  moodScores: Record<string, number>;
  topGenres: { genre: string; score: number }[];
  favoriteTitles: MediaItem[];
  isColdStart: boolean;
}

const IMPLICIT_EVENTS = new Set<SignalEventType>([
  "OUTBOUND_CLICK",
  "TRAILER_WATCH_50",
  "QUICK_SKIP",
]);

function accumulateItemTaste(
  item: MediaItem,
  w: number,
  target: {
    genreScores: Record<string, number>;
    directorScores: Record<string, number>;
    castScores: Record<string, number>;
    eraScores: Record<string, number>;
    tagScores: Record<string, number>;
    categoryScores: Record<string, number>;
    moodScores: Record<string, number>;
  }
) {
  target.categoryScores[item.category] =
    (target.categoryScores[item.category] ?? 0) + w * 0.35;

  for (const g of item.genres) {
    target.genreScores[g] = (target.genreScores[g] ?? 0) + w * 1.0;
  }
  for (const d of item.directors ?? []) {
    target.directorScores[d] = (target.directorScores[d] ?? 0) + w * 1.25;
  }
  for (const c of item.cast ?? []) {
    target.castScores[c] = (target.castScores[c] ?? 0) + w * 1.0;
  }
  const era = getEraBucket(item.releaseYear);
  target.eraScores[era] = (target.eraScores[era] ?? 0) + w * 0.65;

  for (const t of item.tags) {
    target.tagScores[t] = (target.tagScores[t] ?? 0) + w * 0.6;
  }
  for (const m of item.moods) {
    target.moodScores[m] = (target.moodScores[m] ?? 0) + w * 0.4;
  }
}

export function buildTasteProfile(
  catalog: MediaItem[],
  profile: UserProfile,
  interactions: Record<string, UserMediaInteraction>,
  signals: UserSignalEvent[]
): TasteProfileSummary {
  const catalogMap = new Map(catalog.map((m) => [m.id, m]));
  const acc = {
    genreScores: {} as Record<string, number>,
    directorScores: {} as Record<string, number>,
    castScores: {} as Record<string, number>,
    eraScores: {} as Record<string, number>,
    tagScores: {} as Record<string, number>,
    categoryScores: {} as Record<string, number>,
    moodScores: {} as Record<string, number>,
  };

  let explicitSignalCount = 0;

  // 1. Onboarding explicit genre preferences
  for (const g of profile.preferredGenres) {
    acc.genreScores[g] = (acc.genreScores[g] ?? 0) + 3.0;
    explicitSignalCount += 1;
  }

  // 2. Active reversible user interactions (Favorite, Like, Watchlist, Dislike)
  // Computing from current state guarantees that UNDOING Like/Dislike cleanly reverses its effect!
  const favoriteTitles: MediaItem[] = [];
  for (const inter of Object.values(interactions)) {
    const item = catalogMap.get(inter.mediaId);
    if (!item) continue;

    if (inter.status === "not_interested") {
      accumulateItemTaste(item, SIGNAL_WEIGHTS.NOT_INTERESTED, acc);
      explicitSignalCount += 1;
      continue;
    }

    if (inter.isFavorite) {
      accumulateItemTaste(item, SIGNAL_WEIGHTS.FAVORITE, acc);
      favoriteTitles.push(item);
      explicitSignalCount += 1;
    } else if (inter.isLiked) {
      accumulateItemTaste(item, SIGNAL_WEIGHTS.LIKE, acc);
      favoriteTitles.push(item);
      explicitSignalCount += 1;
    }

    if (inter.status === "watchlist") {
      accumulateItemTaste(item, SIGNAL_WEIGHTS.ADD_WATCHLIST, acc);
      explicitSignalCount += 1;
    }
  }

  // Fallback seed favorites not yet in interactions
  for (const seedId of profile.seedFavoriteIds) {
    if (interactions[seedId]) continue;
    const item = catalogMap.get(seedId);
    if (!item) continue;
    accumulateItemTaste(item, 3.0, acc);
    if (!favoriteTitles.some((f) => f.id === item.id)) {
      favoriteTitles.push(item);
    }
    explicitSignalCount += 1;
  }

  // 3. Implicit YouTube-style behavioral signals (trailer watch, outbound click, quick skip)
  for (const sig of signals) {
    if (!IMPLICIT_EVENTS.has(sig.eventType)) continue;
    const item = catalogMap.get(sig.mediaId);
    if (!item) continue;
    accumulateItemTaste(item, sig.weight, acc);
    explicitSignalCount += 1;
  }

  const topGenres = Object.entries(acc.genreScores)
    .filter(([, s]) => s > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([genre, score]) => ({ genre, score }));

  return {
    ...acc,
    topGenres,
    favoriteTitles,
    isColdStart: explicitSignalCount === 0,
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

function normalizeSigned(raw: number, maxAbs: number): number {
  if (maxAbs <= 0) return 0;
  return Math.max(-1, Math.min(1, raw / maxAbs));
}

function computeBayesianQuality(item: MediaItem): number {
  const score = item.malScore ?? item.imdbScore ?? item.ratingScore;
  const voteFactor = Math.min(1, Math.log10(Math.max(10, item.ratingVotes)) / 4.5);
  const scoreNorm = Math.min(1, Math.max(0, (score - 5.5) / 3.8));
  return scoreNorm * (0.72 + 0.28 * voteFactor);
}

/**
 * Multi-Signal Match & Cold-Start Quality Scoring Engine:
 * - Cold-Start (new user with 0 likes): prioritizes universally acclaimed masterpieces so Pick #1 is always great.
 * - Personalized: combines Genre (42%), Director/Studio (26%), Cast (18%), Era (14%) + Quality + Freshness - RepeatPenalty.
 */
export function scoreCatalogItems(
  items: MediaItem[],
  taste: TasteProfileSummary,
  profile: UserProfile,
  recentSpinIds: string[] = [],
  explorationJitter = 0
): ScoredMedia[] {
  const maxGenre = Math.max(1, ...Object.values(taste.genreScores).map(Math.abs));
  const maxDirector = Math.max(1, ...Object.values(taste.directorScores).map(Math.abs));
  const maxCast = Math.max(1, ...Object.values(taste.castScores).map(Math.abs));
  const maxEra = Math.max(1, ...Object.values(taste.eraScores).map(Math.abs));

  const recentSet = new Set(recentSpinIds.slice(-8));
  const lastSpunId = recentSpinIds[recentSpinIds.length - 1];

  return items
    .map((item) => {
      const quality = computeBayesianQuality(item);
      const recency = Math.min(1, Math.max(0, (item.releaseYear - 2000) / 26));
      const trend = (item.trendingScore ?? 75) / 100;
      const freshness = 0.6 * trend + 0.4 * recency;

      const subBoost =
        profile.subscribedProviderIds.length > 0 &&
        item.providersTH.some((p) => profile.subscribedProviderIds.includes(p.id))
          ? 0.06
          : 0;

      const repeatPenalty =
        item.id === lastSpunId ? 0.85 : recentSet.has(item.id) ? 0.32 : 0;

      const exploration = explorationJitter > 0 ? Math.random() * explorationJitter : 0;

      // Cold-start user (never liked anything yet): guarantee acclaimed, universally loved picks first
      if (taste.isColdStart) {
        const finalScore =
          0.72 * quality + 0.22 * freshness + subBoost + exploration - repeatPenalty;
        const matchPercent = Math.round(76 + Math.min(1, Math.max(0, quality)) * 20);
        const { reasonTh, reasonEn } = buildColdStartReason(item);
        return {
          item,
          finalScore,
          matchPercent,
          reasonTh,
          reasonEn,
          isExploration: false,
        };
      }

      // Personalized 4-axis affinity (Genre + Director + Cast + Era)
      const gAvg =
        item.genres.reduce((acc, g) => acc + (taste.genreScores[g] ?? 0), 0) /
        Math.max(1, item.genres.length);
      const dAvg =
        (item.directors?.length ?? 0) > 0
          ? (item.directors ?? []).reduce(
              (acc, d) => acc + (taste.directorScores[d] ?? 0),
              0
            ) / (item.directors?.length ?? 1)
          : 0;
      const cAvg =
        (item.cast?.length ?? 0) > 0
          ? (item.cast ?? []).reduce((acc, c) => acc + (taste.castScores[c] ?? 0), 0) /
            (item.cast?.length ?? 1)
          : 0;
      const eraRaw = taste.eraScores[getEraBucket(item.releaseYear)] ?? 0;

      const genreNorm = normalizeSigned(gAvg, maxGenre);
      const dirNorm = normalizeSigned(dAvg, maxDirector);
      const castNorm = normalizeSigned(cAvg, maxCast);
      const eraNorm = normalizeSigned(eraRaw, maxEra);

      // Signed affinity in [-1, 1]
      const affinity =
        0.44 * genreNorm + 0.26 * dirNorm + 0.16 * castNorm + 0.14 * eraNorm;

      const finalScore =
        0.55 * affinity +
        0.25 * quality +
        0.12 * freshness +
        subBoost +
        exploration -
        repeatPenalty;

      const displayAffinity = Math.max(0, Math.min(1, (affinity + 0.2) / 1.1));
      const matchPercent = Math.round(
        64 + Math.min(1, Math.max(0, 0.65 * displayAffinity + 0.35 * quality)) * 34
      );

      const { reasonTh, reasonEn } = buildRecommendationReason(item, taste, profile);

      return {
        item,
        finalScore,
        matchPercent,
        reasonTh,
        reasonEn,
        isExploration: false,
      };
    })
    .sort((a, b) => b.finalScore - a.finalScore);
}

/**
 * Prevents echo-chamber loops by weaving high-rated out-of-genre picks
 * into every 4th slot of a personalized feed.
 */
export function injectExplorationPicks(
  scoredList: ScoredMedia[],
  taste: TasteProfileSummary
): ScoredMedia[] {
  if (taste.isColdStart || scoredList.length < 5 || taste.topGenres.length === 0) {
    return scoredList;
  }

  const topGenreSet = new Set(taste.topGenres.slice(0, 2).map((g) => g.genre));
  const outOfGenreGems = scoredList.filter(
    (s) =>
      s.item.ratingScore >= 8.1 &&
      !s.item.genres.some((g) => topGenreSet.has(g))
  );

  if (outOfGenreGems.length === 0) return scoredList;

  const gemIds = new Set<string>();
  const primary = scoredList.filter((s) => !outOfGenreGems.slice(0, 3).some((g) => g.item.id === s.item.id));
  const result: ScoredMedia[] = [];
  let gemIdx = 0;

  for (let i = 0; i < primary.length; i++) {
    // Every 4th slot (index 3, 7, 11...) inject a high-rated out-of-genre discovery
    if (i > 0 && i % 3 === 0 && gemIdx < Math.min(3, outOfGenreGems.length)) {
      const gem = outOfGenreGems[gemIdx++];
      gemIds.add(gem.item.id);
      result.push({
        ...gem,
        isExploration: true,
        reasonTh: `เปิดโลกนอกแนว · คะแนนสูง ${gem.item.ratingScore.toFixed(1)}`,
        reasonEn: `Outside your usual genres · Acclaimed (${gem.item.ratingScore.toFixed(1)})`,
      });
    }
    if (!gemIds.has(primary[i].item.id)) {
      result.push(primary[i]);
    }
  }

  return result;
}

function buildColdStartReason(item: MediaItem): { reasonTh: string; reasonEn: string } {
  const score = (item.malScore ?? item.imdbScore ?? item.ratingScore).toFixed(1);
  if (item.rottenTomatoes && item.rottenTomatoes >= 90) {
    return {
      reasonTh: `คัดสรรสำหรับผู้เริ่มใช้งาน · คะแนนวิจารณ์ ${item.rottenTomatoes}%`,
      reasonEn: `Curated starter pick · ${item.rottenTomatoes}% Rotten Tomatoes`,
    };
  }
  return {
    reasonTh: `เรื่องขึ้นหิ้งคะแนนสูง (${score}/10) เหมาะเริ่มดูทันที`,
    reasonEn: `Acclaimed starter pick (${score}/10)`,
  };
}

function buildRecommendationReason(
  item: MediaItem,
  taste: TasteProfileSummary,
  profile: UserProfile
): { reasonTh: string; reasonEn: string } {
  // 1. Director / Studio match
  const matchedDirector = (item.directors ?? []).find(
    (d) => (taste.directorScores[d] ?? 0) > 0
  );
  if (matchedDirector) {
    const sourceFav = taste.favoriteTitles.find(
      (f) => f.id !== item.id && f.directors?.includes(matchedDirector)
    );
    if (sourceFav) {
      return {
        reasonTh: `ผู้กำกับเดียวกับ "${sourceFav.titleTh}" (${matchedDirector})`,
        reasonEn: `Same director as "${sourceFav.titleEn}" (${matchedDirector})`,
      };
    }
    return {
      reasonTh: `ผลงานจาก ${matchedDirector} ที่คุณชอบ`,
      reasonEn: `Directed by ${matchedDirector} you enjoyed`,
    };
  }

  // 2. Cast match
  const matchedActor = (item.cast ?? []).find((c) => (taste.castScores[c] ?? 0) > 0);
  if (matchedActor) {
    const sourceFav = taste.favoriteTitles.find(
      (f) => f.id !== item.id && f.cast?.includes(matchedActor)
    );
    if (sourceFav) {
      return {
        reasonTh: `นำแสดงโดย ${matchedActor} จากเรื่อง "${sourceFav.titleTh}"`,
        reasonEn: `Stars ${matchedActor} from "${sourceFav.titleEn}"`,
      };
    }
    return {
      reasonTh: `นำแสดงโดย ${matchedActor} ที่คุณชอบ`,
      reasonEn: `Starring ${matchedActor} from your likes`,
    };
  }

  // 3. Genre + Era match
  const topMatchedGenre = taste.topGenres.find((tg) => item.genres.includes(tg.genre));
  const era = getEraBucket(item.releaseYear);
  const eraLiked = (taste.eraScores[era] ?? 0) > 0;
  if (topMatchedGenre) {
    const gTh = GENRE_LABELS[topMatchedGenre.genre]?.th ?? topMatchedGenre.genre;
    const gEn = GENRE_LABELS[topMatchedGenre.genre]?.en ?? topMatchedGenre.genre;
    if (eraLiked) {
      return {
        reasonTh: `แนว${gTh} ${getEraLabel(era, "th")} ที่ตรงใจคุณ`,
        reasonEn: `${gEn} from the ${getEraLabel(era, "en")} you enjoy`,
      };
    }
    return {
      reasonTh: `ตรงกับแนว${gTh}ที่คุณกดชอบ`,
      reasonEn: `Matches your taste for ${gEn}`,
    };
  }

  // 4. Streaming match
  const matchedProvider = item.providersTH.find((p) =>
    profile.subscribedProviderIds.includes(p.id)
  );
  if (matchedProvider) {
    return {
      reasonTh: `คะแนนสูง ${item.ratingScore.toFixed(1)} · ดูได้ทันทีบน ${matchedProvider.name}`,
      reasonEn: `Rated ${item.ratingScore.toFixed(1)} · Stream on ${matchedProvider.name}`,
    };
  }

  return buildColdStartReason(item);
}

/**
 * Picks a weighted random item while GUARANTEEING zero consecutive duplicates (`lastSpunId`)
 * and occasionally surfacing an out-of-genre acclaimed exploration pick.
 */
export function pickWeightedRandom(
  scoredPool: ScoredMedia[],
  options?: { lastSpunId?: string; forceExploration?: boolean }
): ScoredMedia | null {
  if (scoredPool.length === 0) return null;

  const eligible =
    scoredPool.length > 1 && options?.lastSpunId
      ? scoredPool.filter((c) => c.item.id !== options.lastSpunId)
      : scoredPool;

  if (eligible.length === 0) return scoredPool[0];

  if (options?.forceExploration) {
    const gems = eligible.filter((c) => c.item.ratingScore >= 8.0);
    const pool = gems.length > 0 ? gems : eligible;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    return {
      ...pick,
      isExploration: true,
      reasonTh: `เปิดโลกนอกแนว · เรื่องคุณภาพคะแนน ${pick.item.ratingScore.toFixed(1)}`,
      reasonEn: `Wildcard discovery · Rated ${pick.item.ratingScore.toFixed(1)}`,
    };
  }

  const topCandidates = eligible.slice(0, Math.min(14, eligible.length));
  const minScore = Math.min(...topCandidates.map((c) => c.finalScore));
  const weights = topCandidates.map((c) =>
    Math.pow(Math.max(0.05, c.finalScore - minScore + 0.15), 2)
  );
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < topCandidates.length; i++) {
    r -= weights[i];
    if (r <= 0) return topCandidates[i];
  }
  return topCandidates[0];
}
