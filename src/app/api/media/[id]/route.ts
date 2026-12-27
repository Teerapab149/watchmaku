import { NextRequest, NextResponse } from "next/server";
import { StreamingProvider } from "@/types/media";

const TMDB_PROVIDER_ID_MAP: Record<
  number,
  { id: string; name: string; shortName: string; color: string; searchBase: string }
> = {
  8: { id: "netflix", name: "Netflix", shortName: "NF", color: "#E50914", searchBase: "https://www.netflix.com/search?q=" },
  122: { id: "disney", name: "Disney+ Hotstar", shortName: "D+", color: "#113CCF", searchBase: "https://www.hotstar.com/th/explore?search_query=" },
  337: { id: "disney", name: "Disney+ Hotstar", shortName: "D+", color: "#113CCF", searchBase: "https://www.hotstar.com/th/explore?search_query=" },
  119: { id: "prime", name: "Prime Video", shortName: "PV", color: "#00A8E1", searchBase: "https://www.primevideo.com/search?phrase=" },
  1899: { id: "max", name: "Max (HBO)", shortName: "MAX", color: "#002BE7", searchBase: "https://www.max.com/th/en" },
  350: { id: "appletv", name: "Apple TV+", shortName: "TV+", color: "#2C2C2E", searchBase: "https://tv.apple.com/th" },
  283: { id: "crunchyroll", name: "Crunchyroll", shortName: "CR", color: "#F47521", searchBase: "https://www.crunchyroll.com/search?q=" },
};

/**
 * On-demand hydrator for ANY TMDB movie/tv item discovered via Global Search (Cmd+K).
 * Returns official YouTube Trailer ID, real TH Watch Providers, runtime/episodes, and OMDb IMDb/RT scores.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ hydrated: false });
  }

  // Expected format: tmdb-movie-12345 or tmdb-tv-12345
  const match = id.match(/^tmdb-(movie|tv)-(\d+)$/);
  if (!match) {
    return NextResponse.json({ hydrated: false });
  }

  const mediaType = match[1];
  const tmdbId = match[2];

  try {
    const res = await fetch(
      `https://api.themoviedb.org/3/${mediaType}/${tmdbId}?api_key=${apiKey}&append_to_response=videos,watch/providers,external_ids`,
      { next: { revalidate: 3600 } }
    );
    if (!res.ok) return NextResponse.json({ hydrated: false });
    const detail = await res.json();

    const titleForSearch = encodeURIComponent(
      detail.original_title || detail.original_name || detail.title || detail.name || ""
    );

    const vids: any[] = detail?.videos?.results ?? [];
    const yt =
      vids.find((v) => v.site === "YouTube" && v.type === "Trailer" && v.official) ||
      vids.find((v) => v.site === "YouTube" && v.type === "Trailer") ||
      vids.find((v) => v.site === "YouTube");

    const thData = detail?.["watch/providers"]?.results?.TH;
    const flatrate: any[] = thData?.flatrate ?? [];
    const providersTH: StreamingProvider[] = [];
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
            ? `${mapped.searchBase}${titleForSearch}`
            : mapped.searchBase,
          monetization: "subscription",
          sourceType: "api_sync",
        });
      }
    }

    let imdbScore: number | undefined;
    let rottenTomatoes: number | undefined;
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
        // ignore
      }
    }

    return NextResponse.json(
      {
        hydrated: true,
        youtubeTrailerId: yt?.key || "",
        runtimeMinutes: mediaType === "movie" ? detail.runtime || undefined : undefined,
        episodeCount: mediaType === "tv" ? detail.number_of_episodes || undefined : undefined,
        synopsisEn: detail.overview || undefined,
        providersTH: providersTH.length > 0 ? providersTH : undefined,
        imdbScore,
        rottenTomatoes,
      },
      { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } }
    );
  } catch {
    return NextResponse.json({ hydrated: false });
  }
}
