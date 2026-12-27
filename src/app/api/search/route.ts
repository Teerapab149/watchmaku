import { NextRequest, NextResponse } from "next/server";
import { SEED_CATALOG } from "@/data/catalog";
import { MediaItem, StreamingProvider } from "@/types/media";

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

async function searchTMDB(q: string): Promise<MediaItem[]> {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) return [];
  try {
    const res = await fetch(
      `https://api.themoviedb.org/3/search/multi?api_key=${apiKey}&language=th-TH&query=${encodeURIComponent(q)}&include_adult=false`,
      { next: { revalidate: 300 } }
    );
    if (!res.ok) return [];
    const json = await res.json();
    const list = (json?.results ?? [])
      .filter((r: any) => (r.media_type === "movie" || r.media_type === "tv") && r.poster_path)
      .slice(0, 8);

    return list.map((r: any): MediaItem => {
      const isMovie = r.media_type === "movie";
      const titleTh = isMovie ? r.title : r.name;
      const origTitle = isMovie ? r.original_title : r.original_name;
      const yearStr = (isMovie ? r.release_date : r.first_air_date) || "2024";
      const enc = encodeURIComponent(origTitle || titleTh || "");
      const mappedGenres = Array.from(
        new Set(
          ((r.genre_ids as number[]) || [])
            .map((id) => TMDB_GENRE_MAP[id])
            .filter((g): g is string => Boolean(g))
        )
      );
      const genres = mappedGenres.length > 0 ? mappedGenres.slice(0, 3) : ["Drama"];
      const isAnime = r.original_language === "ja" && genres.includes("Animation");
      const score = Number((r.vote_average || 7.2).toFixed(1));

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
        synopsisTh: r.overview || "ค้นหาสดจากฐานข้อมูล TMDB",
        synopsisEn: r.overview || "Fetched live from TMDB global catalog.",
        releaseYear: Number(yearStr.slice(0, 4)) || 2024,
        runtimeMinutes: isMovie ? 115 : 48,
        ratingScore: score,
        imdbScore: isAnime ? undefined : score,
        malScore: isAnime ? score : undefined,
        ratingVotes: r.vote_count || 500,
        genres,
        tags: ["global-search"],
        moods: ["emotional"],
        posterUrl: `https://image.tmdb.org/t/p/w500${r.poster_path}`,
        backdropUrl: r.backdrop_path
          ? `https://image.tmdb.org/t/p/w1280${r.backdrop_path}`
          : `https://image.tmdb.org/t/p/w500${r.poster_path}`,
        youtubeTrailerId: "",
        accentColor: "#8FA689",
        providersTH: [
          {
            id: "netflix",
            name: "Netflix",
            shortName: "NF",
            color: "#E50914",
            watchUrl: `https://www.netflix.com/search?q=${enc}`,
            monetization: "subscription",
            sourceType: "search_fallback",
          },
          {
            id: "prime",
            name: "Prime Video",
            shortName: "PV",
            color: "#00A8E1",
            watchUrl: `https://www.primevideo.com/search?phrase=${enc}`,
            monetization: "subscription",
            sourceType: "search_fallback",
          },
        ],
      };
    });
  } catch {
    return [];
  }
}

async function searchAniList(q: string): Promise<MediaItem[]> {
  const query = `
    query ($search: String) {
      Page(page: 1, perPage: 6) {
        media(search: $search, type: ANIME, isAdult: false, sort: POPULARITY_DESC) {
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
          coverImage { extraLarge }
          bannerImage
          trailer { id site }
        }
      }
    }
  `;
  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query, variables: { search: q } }),
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    const list = json?.data?.Page?.media ?? [];
    return list
      .filter((m: any) => m?.id && m?.coverImage?.extraLarge)
      .map((m: any): MediaItem => {
        const titleEn = m.title?.english || m.title?.romaji || "Untitled";
        const isMovie = m.format === "MOVIE";
        const enc = encodeURIComponent(titleEn);
        const rawDesc = (m.description || "").replace(/<[^>]+>/g, "").slice(0, 240);
        const score = m.averageScore ? Number((m.averageScore / 10).toFixed(1)) : 7.6;
        const providersTH: StreamingProvider[] = [
          {
            id: "bilibili",
            name: "Bilibili TH",
            shortName: "BILI",
            color: "#00A1D6",
            watchUrl: `https://www.bilibili.tv/th/search-result?q=${enc}`,
            monetization: "subscription",
            sourceType: "search_fallback",
          },
          {
            id: "crunchyroll",
            name: "Crunchyroll",
            shortName: "CR",
            color: "#F47521",
            watchUrl: `https://www.crunchyroll.com/search?q=${enc}`,
            monetization: "subscription",
            sourceType: "search_fallback",
          },
          {
            id: "muse",
            name: "Muse Thailand",
            shortName: "MUSE",
            color: "#CC0000",
            watchUrl: `https://www.youtube.com/@MuseThailand/search?query=${enc}`,
            monetization: "free",
            sourceType: "search_fallback",
          },
        ];

        return {
          id: `anilist-${m.id}`,
          mediaType: isMovie ? "anime_movie" : "anime_series",
          category: "anime",
          anilistId: m.id,
          titleEn,
          titleTh: titleEn,
          synopsisEn: rawDesc || "Fetched live from AniList.",
          synopsisTh: rawDesc || "ค้นหาสดจากฐานข้อมูลอนิเมะ AniList",
          releaseYear: m.seasonYear || 2024,
          runtimeMinutes: m.duration || 24,
          episodeCount: m.episodes || undefined,
          ratingScore: score,
          malScore: score,
          ratingVotes: m.popularity || 1000,
          genres: (m.genres || []).slice(0, 3).map((g: string) =>
            g === "Sci-Fi" ? "SciFi" : g === "Slice of Life" ? "SliceOfLife" : g
          ),
          tags: ["global-search"],
          moods: ["emotional"],
          posterUrl: m.coverImage.extraLarge,
          backdropUrl: m.bannerImage || m.coverImage.extraLarge,
          youtubeTrailerId: m.trailer?.site === "youtube" ? m.trailer.id : "",
          accentColor: "#8FA689",
          providersTH,
        };
      });
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  if (q.length < 2) {
    return NextResponse.json({ items: [] });
  }

  const lower = q.toLowerCase();
  const localMatches = SEED_CATALOG.filter(
    (m) =>
      m.titleEn.toLowerCase().includes(lower) ||
      m.titleTh.toLowerCase().includes(lower) ||
      m.genres.some((g) => g.toLowerCase().includes(lower))
  );

  const [tmdbRes, aniRes] = await Promise.all([
    searchTMDB(q),
    searchAniList(q),
  ]);

  const seenIds = new Set(localMatches.map((m) => m.id));
  const seenTmdb = new Set(localMatches.map((m) => m.tmdbId).filter(Boolean));
  const seenAni = new Set(localMatches.map((m) => m.anilistId).filter(Boolean));

  const merged: MediaItem[] = [...localMatches];
  for (const item of [...tmdbRes, ...aniRes]) {
    if (seenIds.has(item.id)) continue;
    if (item.tmdbId && seenTmdb.has(item.tmdbId)) continue;
    if (item.anilistId && seenAni.has(item.anilistId)) continue;
    seenIds.add(item.id);
    if (item.tmdbId) seenTmdb.add(item.tmdbId);
    if (item.anilistId) seenAni.add(item.anilistId);
    merged.push(item);
  }

  return NextResponse.json(
    { items: merged.slice(0, 16) },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
  );
}
