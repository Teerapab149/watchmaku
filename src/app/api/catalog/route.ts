import { NextResponse } from "next/server";
import { SEED_CATALOG } from "@/data/catalog";
import {
  fetchAniListImagesByIds,
  fetchLiveAniListTrending,
  fetchLiveTMDBTrending,
} from "@/lib/external-apis";
import { MediaItem } from "@/types/media";

export async function GET() {
  const seedAniIds = SEED_CATALOG.map((m) => m.anilistId).filter(
    (id): id is number => typeof id === "number"
  );

  const [seedAniImages, liveAnime, liveTmdb] = await Promise.all([
    fetchAniListImagesByIds(seedAniIds),
    fetchLiveAniListTrending(10),
    fetchLiveTMDBTrending(),
  ]);

  // Hydrate curated anime with 100% live-verified AniList cover & banner URLs
  const hydratedSeed: MediaItem[] = SEED_CATALOG.map((item) => {
    if (item.anilistId && seedAniImages[item.anilistId]) {
      return {
        ...item,
        posterUrl: seedAniImages[item.anilistId].posterUrl,
        backdropUrl: seedAniImages[item.anilistId].backdropUrl,
      };
    }
    return item;
  });

  // Deduplicate by anilistId / tmdbId against curated TH seed catalog
  const existingAniIds = new Set(hydratedSeed.map((m) => m.anilistId).filter(Boolean));
  const existingTmdbIds = new Set(hydratedSeed.map((m) => m.tmdbId).filter(Boolean));

  const merged: MediaItem[] = [...hydratedSeed];

  for (const item of liveAnime) {
    if (item.anilistId && !existingAniIds.has(item.anilistId) && item.posterUrl) {
      merged.push(item);
      existingAniIds.add(item.anilistId);
    }
  }

  for (const item of liveTmdb) {
    if (item.tmdbId && !existingTmdbIds.has(item.tmdbId) && item.posterUrl) {
      merged.push(item);
      existingTmdbIds.add(item.tmdbId);
    }
  }

  return NextResponse.json({
    items: merged,
    meta: {
      total: merged.length,
      liveAniListAdded: merged.length - hydratedSeed.length,
      tmdbKeyConfigured: Boolean(process.env.TMDB_API_KEY),
    },
  });
}
