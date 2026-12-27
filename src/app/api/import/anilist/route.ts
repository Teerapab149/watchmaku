import { NextRequest, NextResponse } from "next/server";
import { MediaItem } from "@/types/media";

/**
 * Live AniList Public List Importer (Zero API key required).
 * Fetches a user's highest-rated / completed anime from AniList to instantly seed their Maku Taste Profile.
 */
export async function GET(req: NextRequest) {
  const username = req.nextUrl.searchParams.get("username")?.trim();
  if (!username) {
    return NextResponse.json({ error: "Username is required" }, { status: 400 });
  }

  const query = `
    query ($userName: String) {
      MediaListCollection(userName: $userName, type: ANIME, status_in: [COMPLETED, CURRENT], sort: SCORE_DESC) {
        lists {
          entries {
            score(format: POINT_10)
            media {
              id
              format
              title { romaji english }
              description(asHtml: false)
              seasonYear
              episodes
              duration
              averageScore
              popularity
              genres
              coverImage { extraLarge }
              bannerImage
              trailer { id site }
            }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query, variables: { userName: username } }),
    });
    if (!res.ok) {
      return NextResponse.json({ error: "AniList user not found or list is private" }, { status: 404 });
    }
    const json = await res.json();
    const lists = json?.data?.MediaListCollection?.lists ?? [];
    const entries: any[] = lists.flatMap((l: any) => l.entries ?? []);
    if (entries.length === 0) {
      return NextResponse.json({ error: "No public completed anime found for this username" }, { status: 404 });
    }

    const seen = new Set<number>();
    const topItems: MediaItem[] = [];

    for (const entry of entries) {
      const m = entry?.media;
      if (!m?.id || seen.has(m.id) || !m.coverImage?.extraLarge) continue;
      seen.add(m.id);
      const titleEn = m.title?.english || m.title?.romaji || "Untitled";
      const enc = encodeURIComponent(titleEn);
      const score = m.averageScore ? Number((m.averageScore / 10).toFixed(1)) : 8.0;

      topItems.push({
        id: `anilist-${m.id}`,
        mediaType: m.format === "MOVIE" ? "anime_movie" : "anime_series",
        category: "anime",
        anilistId: m.id,
        titleEn,
        titleTh: titleEn,
        synopsisEn: (m.description || "").replace(/<[^>]+>/g, "").slice(0, 220),
        synopsisTh: (m.description || "").replace(/<[^>]+>/g, "").slice(0, 220),
        releaseYear: m.seasonYear || 2023,
        runtimeMinutes: m.duration || 24,
        episodeCount: m.episodes || undefined,
        ratingScore: score,
        malScore: score,
        ratingVotes: m.popularity || 5000,
        genres: (m.genres || []).slice(0, 3).map((g: string) =>
          g === "Sci-Fi" ? "SciFi" : g === "Slice of Life" ? "SliceOfLife" : g
        ),
        tags: ["anilist-import"],
        moods: ["emotional"],
        posterUrl: m.coverImage.extraLarge,
        backdropUrl: m.bannerImage || m.coverImage.extraLarge,
        youtubeTrailerId: m.trailer?.site === "youtube" ? m.trailer.id : "",
        accentColor: "#8FA689",
        providersTH: [
          { id: "bilibili", name: "Bilibili TH", shortName: "BILI", color: "#00A1D6", watchUrl: `https://www.bilibili.tv/th/search-result?q=${enc}`, monetization: "subscription", sourceType: "search_fallback" },
          { id: "crunchyroll", name: "Crunchyroll", shortName: "CR", color: "#F47521", watchUrl: `https://www.crunchyroll.com/search?q=${enc}`, monetization: "subscription", sourceType: "search_fallback" },
        ],
      });

      if (topItems.length >= 10) break;
    }

    return NextResponse.json({
      username,
      importedCount: topItems.length,
      items: topItems,
    });
  } catch {
    return NextResponse.json({ error: "Failed to reach AniList" }, { status: 500 });
  }
}
