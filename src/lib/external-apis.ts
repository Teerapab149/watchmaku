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

const TMDB_GENRE_MAP: Record<number, string> = {
  28: "Action",
  10759: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  18: "Drama",
  14: "Fantasy",
  10765: "SciFi",
  27: "Horror",
  9648: "Mystery",
  10749: "Romance",
  878: "SciFi",
  53: "Thriller",
};

const TMDB_PROVIDER_ID_MAP: Record<number, { id: string; name: string; shortName: string; color: string; searchBase: string }> = {
  8: { id: "netflix", name: "Netflix", shortName: "NF", color: "#E50914", searchBase: "https://www.netflix.com/search?q=" },
  122: { id: "disney", name: "Disney+ Hotstar", shortName: "D+", color: "#113CCF", searchBase: "https://www.hotstar.com/th/explore?search_query=" },
  337: { id: "disney", name: "Disney+ Hotstar", shortName: "D+", color: "#113CCF", searchBase: "https://www.hotstar.com/th/explore?search_query=" },
  119: { id: "prime", name: "Prime Video", shortName: "PV", color: "#00A8E1", searchBase: "https://www.primevideo.com/search?phrase=" },
  1899: { id: "max", name: "Max (HBO)", shortName: "MAX", color: "#002BE7", searchBase: "https://www.max.com/th/en" },
  350: { id: "appletv", name: "Apple TV+", shortName: "TV+", color: "#2C2C2E", searchBase: "https://tv.apple.com/th" },
  283: { id: "crunchyroll", name: "Crunchyroll", shortName: "CR", color: "#F47521", searchBase: "https://www.crunchyroll.com/search?q=" },
};

/**
 * Live TMDB Trending fetcher with real TH Watch Providers, Genres, and YouTube Trailers.
 * Auto-activates when TMDB_API_KEY is set in .env.local.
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
    const results = (json?.results ?? [])
      .filter((r: any) => (r.media_type === "movie" || r.media_type === "tv") && r.poster_path)
      .slice(0, 18);

    const enriched = await Promise.all(
      results.map(async (r: any): Promise<MediaItem> => {
        const isMovie = r.media_type === "movie";
        const titleTh = isMovie ? r.title : r.name;
        const origTitle = isMovie ? r.original_title : r.original_name;
        const yearStr = (isMovie ? r.release_date : r.first_air_date) || "2025";
        const q = encodeURIComponent(origTitle || titleTh || "");

        // Fetch details + YouTube trailers + TH Watch Providers + External IDs (IMDb) in one call
        let youtubeTrailerId = "";
        let runtimeMinutes = isMovie ? 120 : 48;
        let episodeCount: number | undefined = undefined;
        let synopsisEn = r.overview || "";
        let imdbScore: number | undefined = undefined;
        let rottenTomatoes: number | undefined = undefined;
        let directors: string[] = [];
        let cast: string[] = [];
        const providersTH: StreamingProvider[] = [];

        try {
          const detailRes = await fetch(
            `https://api.themoviedb.org/3/${r.media_type}/${r.id}?api_key=${apiKey}&append_to_response=videos,watch/providers,external_ids,credits`,
            { next: { revalidate: 3600 } }
          );
          if (detailRes.ok) {
            const detail = await detailRes.json();
            if (detail.overview) synopsisEn = detail.overview;
            if (isMovie && detail.runtime) runtimeMinutes = detail.runtime;
            if (!isMovie && detail.number_of_episodes) episodeCount = detail.number_of_episodes;

            // Extract directors & top lead cast from TMDB credits
            const crew: any[] = detail?.credits?.crew ?? [];
            const castArr: any[] = detail?.credits?.cast ?? [];
            directors = Array.from(
              new Set(
                crew
                  .filter((c) => c.job === "Director" || c.job === "Executive Producer")
                  .slice(0, 2)
                  .map((c) => c.name)
                  .filter(Boolean)
              )
            );
            cast = castArr
              .slice(0, 4)
              .map((c) => c.name)
              .filter(Boolean);

            // Optional OMDb enrichment for authentic IMDb & Rotten Tomatoes scores
            const omdbKey = process.env.OMDB_API_KEY;
            const imdbId = detail?.external_ids?.imdb_id;
            if (omdbKey && imdbId) {
              try {
                const omdbRes = await fetch(
                  `https://www.omdbapi.com/?i=${imdbId}&apikey=${omdbKey}`,
                  { next: { revalidate: 86400 * 7 } }
                );
                if (omdbRes.ok) {
                  const omdb = await omdbRes.json();
                  if (omdb.imdbRating && omdb.imdbRating !== "N/A") {
                    imdbScore = Number(omdb.imdbRating);
                  }
                  const rtEntry = (omdb.Ratings ?? []).find(
                    (x: { Source: string; Value: string }) => x.Source === "Rotten Tomatoes"
                  );
                  if (rtEntry?.Value) {
                    const parsedRt = parseInt(rtEntry.Value.replace("%", ""), 10);
                    if (!Number.isNaN(parsedRt)) rottenTomatoes = parsedRt;
                  }
                }
              } catch {
                // Ignore OMDb network error
              }
            }

            // Pick official YouTube Trailer or Teaser
            const vids: any[] = detail?.videos?.results ?? [];
            const yt =
              vids.find((v) => v.site === "YouTube" && v.type === "Trailer" && v.official) ||
              vids.find((v) => v.site === "YouTube" && v.type === "Trailer") ||
              vids.find((v) => v.site === "YouTube");
            if (yt?.key) youtubeTrailerId = yt.key;

            // Extract real Thailand (TH) streaming providers
            const thData = detail?.["watch/providers"]?.results?.TH;
            const flatrate: any[] = thData?.flatrate ?? [];
            const seen = new Set<string>();
            for (const p of flatrate) {
              const mapped = TMDB_PROVIDER_ID_MAP[p.provider_id];
              if (mapped && !seen.has(mapped.id)) {
                seen.add(mapped.id);
                providersTH.push({
                  id: mapped.id,
                  name: mapped.name,
                  shortName: mapped.shortName,
                  color: mapped.color,
                  watchUrl: mapped.searchBase.endsWith("=")
                    ? `${mapped.searchBase}${q}`
                    : mapped.searchBase,
                  monetization: "subscription",
                  sourceType: "api_sync",
                });
              }
            }
          }
        } catch {
          // Graceful fallback if single detail request fails
        }

        if (providersTH.length === 0) {
          providersTH.push({
            id: "netflix",
            name: "Netflix",
            shortName: "NF",
            color: "#E50914",
            watchUrl: `https://www.netflix.com/search?q=${q}`,
            monetization: "subscription",
            sourceType: "search_fallback",
          });
        }

        const mappedGenres = Array.from(
          new Set(
            ((r.genre_ids as number[]) || [])
              .map((id) => TMDB_GENRE_MAP[id])
              .filter((g): g is string => Boolean(g))
          )
        );
        const genres = mappedGenres.length > 0 ? mappedGenres.slice(0, 4) : ["Drama"];
        const isAnime =
          r.original_language === "ja" && genres.includes("Animation");

        return {
          id: `tmdb-${r.media_type}-${r.id}`,
          mediaType: isAnime
            ? isMovie
              ? "anime_movie"
              : "anime_series"
            : isMovie
              ? "movie"
              : "series",
          category: isAnime ? "anime" : isMovie ? "movie" : "series",
          tmdbId: r.id,
          titleEn: origTitle || titleTh,
          titleTh: titleTh || origTitle,
          synopsisTh: r.overview || synopsisEn || "เรื่องยอดนิยมอัปเดตสดจาก TMDB",
          synopsisEn: synopsisEn || r.overview || "Trending title fetched live from TMDB.",
          releaseYear: Number(yearStr.slice(0, 4)) || 2025,
          runtimeMinutes,
          episodeCount,
          ratingScore: Number((imdbScore ?? r.vote_average ?? 7.5).toFixed(1)),
          imdbScore,
          rottenTomatoes,
          ratingVotes: r.vote_count || 1000,
          genres,
          directors: directors.length > 0 ? directors : undefined,
          cast: cast.length > 0 ? cast : undefined,
          tags: ["trending", "tmdb-live"],
          moods: genres.includes("Action")
            ? ["adrenaline"]
            : genres.includes("Comedy")
              ? ["cozy"]
              : genres.includes("Thriller") || genres.includes("Horror")
                ? ["dark"]
                : ["emotional"],
          posterUrl: `https://image.tmdb.org/t/p/w500${r.poster_path}`,
          backdropUrl: r.backdrop_path
            ? `https://image.tmdb.org/t/p/w1280${r.backdrop_path}`
            : `https://image.tmdb.org/t/p/w500${r.poster_path}`,
          youtubeTrailerId,
          accentColor: "#E5484D",
          providersTH,
          trendingScore: 95,
        };
      })
    );

    return enriched;
  } catch {
    return [];
  }
}
