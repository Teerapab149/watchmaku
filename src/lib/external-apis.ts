import { MediaItem, StreamingProvider } from "@/types/media";

/**
 * Hydrate exact official cover & banner images for our curated anime IDs via AniList GraphQL (zero key).
 */
export async function fetchAniListImagesByIds(
  ids: number[]
): Promise<Record<number, { posterUrl: string; backdropUrl: string }>> {
  if (ids.length === 0) return {};
  const query = `
    query ($ids: [Int]) {
      Page(page: 1, perPage: 50) {
        media(id_in: $ids, type: ANIME) {
          id
          coverImage { extraLarge large }
          bannerImage
        }
      }
    }
  `;
  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query, variables: { ids } }),
      next: { revalidate: 86400 },
    });
    if (!res.ok) return {};
    const json = await res.json();
    const map: Record<number, { posterUrl: string; backdropUrl: string }> = {};
    for (const m of json?.data?.Page?.media ?? []) {
      const poster = m.coverImage?.extraLarge || m.coverImage?.large || "";
      const banner = m.bannerImage || poster;
      if (m.id && poster) {
        map[m.id] = { posterUrl: poster, backdropUrl: banner };
      }
    }
    return map;
  } catch {
    return {};
  }
}

/**
 * Live AniList GraphQL fetcher (FREE, zero API key required).
 * Fetches trending seasonal anime with YouTube trailer IDs & streaming links.
 */
export async function fetchLiveAniListTrending(limit = 12): Promise<MediaItem[]> {
  const query = `
    query ($perPage: Int) {
      Page(page: 1, perPage: $perPage) {
        media(type: ANIME, sort: TRENDING_DESC, isAdult: false) {
          id
          format
          title { romaji english native }
          description(asHtml: false)
          seasonYear
          episodes
          duration
          averageScore
          popularity
          genres
          tags { name rank }
          coverImage { extraLarge color }
          bannerImage
          trailer { id site }
          externalLinks { site url type }
        }
      }
    }
  `;

  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query, variables: { perPage: limit } }),
      next: { revalidate: 3600 },
    });

    if (!res.ok) return [];
    const json = await res.json();
    const list = json?.data?.Page?.media ?? [];

    return list
      .filter((m: Record<string, unknown>) => m && m.id)
      .map((m: Record<string, any>): MediaItem => {
        const titleEn = m.title?.english || m.title?.romaji || "Untitled Anime";
        const isMovie = m.format === "MOVIE";
        const trailerId = m.trailer?.site === "youtube" ? m.trailer.id : "";
        const rawDesc = (m.description || "")
          .replace(/<[^>]+>/g, "")
          .slice(0, 260);

        const mappedGenres: string[] = (m.genres || []).map((g: string) =>
          g === "Sci-Fi" ? "SciFi" : g === "Slice of Life" ? "SliceOfLife" : g
        );

        const providersTH: StreamingProvider[] = [];
        const links: Array<{ site: string; url: string; type: string }> = m.externalLinks || [];
        for (const l of links) {
          const siteLower = (l.site || "").toLowerCase();
          if (siteLower.includes("netflix")) {
            providersTH.push({ id: "netflix", name: "Netflix", shortName: "NF", color: "#E50914", watchUrl: l.url, monetization: "subscription", sourceType: "api_sync" });
          } else if (siteLower.includes("crunchyroll")) {
            providersTH.push({ id: "crunchyroll", name: "Crunchyroll", shortName: "CR", color: "#F47521", watchUrl: l.url, monetization: "subscription", sourceType: "api_sync" });
          } else if (siteLower.includes("bilibili")) {
            providersTH.push({ id: "bilibili", name: "Bilibili TH", shortName: "BILI", color: "#00A1D6", watchUrl: l.url, monetization: "subscription", sourceType: "api_sync" });
          } else if (siteLower.includes("iqiyi")) {
            providersTH.push({ id: "iqiyi", name: "iQIYI", shortName: "iQ", color: "#00BE06", watchUrl: l.url, monetization: "subscription", sourceType: "api_sync" });
          }
        }
        // Fallback TH anime search link if AniList didn't include SEA providers
        if (providersTH.length === 0) {
          const q = encodeURIComponent(titleEn);
          providersTH.push(
            { id: "bilibili", name: "Bilibili TH", shortName: "BILI", color: "#00A1D6", watchUrl: `https://www.bilibili.tv/th/search-result?q=${q}`, monetization: "subscription", sourceType: "search_fallback" },
            { id: "muse", name: "Muse Thailand", shortName: "MUSE", color: "#CC0000", watchUrl: `https://www.youtube.com/@MuseThailand/search?query=${q}`, monetization: "free", sourceType: "search_fallback" }
          );
        }

        return {
          id: `anilist-${m.id}`,
          mediaType: isMovie ? "anime_movie" : "anime_series",
          category: "anime",
          anilistId: m.id,
          titleEn,
          titleTh: titleEn,
          titleOriginal: m.title?.native,
          synopsisEn: rawDesc || "Trending anime fetched live from AniList.",
          synopsisTh: rawDesc || "อนิเมะมาแรงอัปเดตสดจากฐานข้อมูล AniList",
          releaseYear: m.seasonYear || 2025,
          runtimeMinutes: m.duration || 24,
          episodeCount: m.episodes || undefined,
          ratingScore: m.averageScore ? Number((m.averageScore / 10).toFixed(1)) : 7.8,
          ratingVotes: m.popularity || 5000,
          genres: mappedGenres.slice(0, 4),
          tags: (m.tags || []).slice(0, 5).map((t: { name: string }) => t.name.toLowerCase()),
          moods: mappedGenres.includes("Action") ? ["adrenaline"] : mappedGenres.includes("Comedy") ? ["cozy"] : ["emotional"],
          posterUrl: m.coverImage?.extraLarge || "",
          backdropUrl: m.bannerImage || m.coverImage?.extraLarge || "",
          youtubeTrailerId: trailerId,
          accentColor: m.coverImage?.color || "#E5484D",
          providersTH,
          trendingScore: 93,
        };
      });
  } catch {
    return [];
  }
}

/**
 * Live TMDB Trending fetcher (auto-activates when TMDB_API_KEY is set in .env.local).
 */
export async function fetchLiveTMDBTrending(): Promise<MediaItem[]> {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return [];

  try {
    const res = await fetch(
      `https://api.themoviedb.org/3/trending/all/week?api_key=${apiKey}&language=th-TH`,
      { next: { revalidate: 3600 } }
    );
    if (!res.ok) return [];
    const json = await res.json();
    const results = (json?.results ?? []).slice(0, 12);

    return results
      .filter((r: any) => r.media_type === "movie" || r.media_type === "tv")
      .map((r: any): MediaItem => {
        const isMovie = r.media_type === "movie";
        const title = isMovie ? r.title : r.name;
        const origTitle = isMovie ? r.original_title : r.original_name;
        const yearStr = (isMovie ? r.release_date : r.first_air_date) || "2025";
        const q = encodeURIComponent(origTitle || title);
        return {
          id: `tmdb-${r.media_type}-${r.id}`,
          mediaType: isMovie ? "movie" : "series",
          category: isMovie ? "movie" : "series",
          tmdbId: r.id,
          titleEn: origTitle || title,
          titleTh: title || origTitle,
          synopsisTh: r.overview || "เรื่องยอดนิยมอัปเดตสดจาก TMDB",
          synopsisEn: r.overview || "Trending title fetched live from TMDB.",
          releaseYear: Number(yearStr.slice(0, 4)) || 2025,
          runtimeMinutes: isMovie ? 120 : 48,
          ratingScore: Number((r.vote_average || 7.5).toFixed(1)),
          ratingVotes: r.vote_count || 1000,
          genres: ["Drama", "Action"],
          tags: ["trending", "tmdb-live"],
          moods: ["adrenaline"],
          posterUrl: r.poster_path ? `https://image.tmdb.org/t/p/w500${r.poster_path}` : "",
          backdropUrl: r.backdrop_path ? `https://image.tmdb.org/t/p/w1280${r.backdrop_path}` : "",
          youtubeTrailerId: "",
          accentColor: "#E5484D",
          providersTH: [
            { id: "netflix", name: "Netflix", shortName: "NF", color: "#E50914", watchUrl: `https://www.netflix.com/search?q=${q}`, monetization: "subscription", sourceType: "search_fallback" },
          ],
          trendingScore: 95,
        };
      });
  } catch {
    return [];
  }
}
