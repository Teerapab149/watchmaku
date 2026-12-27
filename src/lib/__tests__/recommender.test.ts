import { describe, expect, it } from "vitest";
import { SEED_CATALOG } from "@/data/catalog";
import {
  buildTasteProfile,
  filterCatalog,
  injectExplorationPicks,
  pickWeightedRandom,
  scoreCatalogItems,
} from "@/lib/recommender";
import {
  RandomizerFilters,
  UserMediaInteraction,
  UserProfile,
} from "@/types/media";

const BLANK_PROFILE: UserProfile = {
  isAuthenticated: false,
  displayName: "New User",
  avatarInitials: "NU",
  countryCode: "TH",
  locale: "th",
  onboardingCompleted: false,
  preferredCategories: ["movie", "series", "anime"],
  preferredGenres: [],
  subscribedProviderIds: [],
  seedFavoriteIds: [],
};

const EMPTY_FILTERS: RandomizerFilters = {
  categories: [],
  genres: [],
  providerIds: [],
};

describe("Maku Recommendation & Smart Randomizer Engine", () => {
  it("boosts genre score and matching movies after liking a movie of that genre", () => {
    // Baseline before liking anything
    const baselineTaste = buildTasteProfile(SEED_CATALOG, BLANK_PROFILE, {}, []);
    const baselineSciFiScore = baselineTaste.genreScores["SciFi"] ?? 0;

    // User likes Inception (SciFi, Action, Thriller)
    const afterLikeInteractions: Record<string, UserMediaInteraction> = {
      "mov-inception": {
        mediaId: "mov-inception",
        status: "unseen",
        isFavorite: false,
        isLiked: true,
        updatedAt: new Date().toISOString(),
      },
    };

    const likedTaste = buildTasteProfile(
      SEED_CATALOG,
      BLANK_PROFILE,
      afterLikeInteractions,
      []
    );
    const newSciFiScore = likedTaste.genreScores["SciFi"] ?? 0;

    // 1. Sci-Fi genre score strictly increased
    expect(newSciFiScore).toBeGreaterThan(baselineSciFiScore);
    expect(newSciFiScore).toBeGreaterThan(likedTaste.genreScores["Romance"] ?? 0);

    // 2. Another Sci-Fi movie (Dune: Part Two) now scores higher than a Romance/Comedy (About Time)
    const scored = scoreCatalogItems(SEED_CATALOG, likedTaste, BLANK_PROFILE, [], 0);
    const dune = scored.find((s) => s.item.id === "mov-dune-2")!;
    const aboutTime = scored.find((s) => s.item.id === "mov-about-time")!;
    expect(dune.finalScore).toBeGreaterThan(aboutTime.finalScore);
  });

  it("reverses genre score cleanly when a Like or Dislike is undone", () => {
    const dislikedInteractions: Record<string, UserMediaInteraction> = {
      "mov-get-out": {
        mediaId: "mov-get-out",
        status: "not_interested",
        isFavorite: false,
        isLiked: false,
        updatedAt: new Date().toISOString(),
      },
    };

    const dislikedTaste = buildTasteProfile(
      SEED_CATALOG,
      BLANK_PROFILE,
      dislikedInteractions,
      []
    );
    expect(dislikedTaste.genreScores["Horror"]).toBeLessThan(0);

    // Disliked item is excluded from filterCatalog
    const filteredWhileDisliked = filterCatalog(
      SEED_CATALOG,
      EMPTY_FILTERS,
      dislikedInteractions
    );
    expect(filteredWhileDisliked.some((m) => m.id === "mov-get-out")).toBe(false);

    // Undo dislike -> status back to unseen
    const restoredInteractions: Record<string, UserMediaInteraction> = {
      "mov-get-out": {
        mediaId: "mov-get-out",
        status: "unseen",
        isFavorite: false,
        isLiked: false,
        updatedAt: new Date().toISOString(),
      },
    };
    const restoredTaste = buildTasteProfile(
      SEED_CATALOG,
      BLANK_PROFILE,
      restoredInteractions,
      []
    );
    expect(restoredTaste.genreScores["Horror"] ?? 0).toBe(0);

    const filteredAfterUndo = filterCatalog(
      SEED_CATALOG,
      EMPTY_FILTERS,
      restoredInteractions
    );
    expect(filteredAfterUndo.some((m) => m.id === "mov-get-out")).toBe(true);
  });

  it("matches by Director, Cast, and Era and provides a clear short reason", () => {
    // User favorites Inception (Christopher Nolan, 2010s)
    const interactions: Record<string, UserMediaInteraction> = {
      "mov-inception": {
        mediaId: "mov-inception",
        status: "watched",
        isFavorite: true,
        isLiked: true,
        updatedAt: new Date().toISOString(),
      },
    };

    const taste = buildTasteProfile(SEED_CATALOG, BLANK_PROFILE, interactions, []);
    expect(taste.directorScores["Christopher Nolan"]).toBeGreaterThan(0);
    expect(taste.eraScores["2010s"]).toBeGreaterThan(0);

    const eligible = filterCatalog(SEED_CATALOG, EMPTY_FILTERS, interactions);
    const scored = scoreCatalogItems(eligible, taste, BLANK_PROFILE, [], 0);

    // Interstellar (same director Christopher Nolan + 2010s + SciFi) should rank #1
    const topPick = scored[0];
    expect(topPick.item.id).toBe("mov-interstellar");
    expect(topPick.reasonTh).toContain("Christopher Nolan");
    expect(topPick.reasonEn).toContain("Christopher Nolan");
  });

  it("never picks the same movie consecutively across 30 spins", () => {
    const taste = buildTasteProfile(SEED_CATALOG, BLANK_PROFILE, {}, []);
    const scored = scoreCatalogItems(SEED_CATALOG, taste, BLANK_PROFILE, [], 0);

    let prevId: string | undefined = undefined;
    for (let i = 0; i < 30; i++) {
      const pick = pickWeightedRandom(scored, { lastSpunId: prevId });
      expect(pick).not.toBeNull();
      if (prevId) {
        expect(pick!.item.id).not.toBe(prevId);
      }
      prevId = pick!.item.id;
    }
  });

  it("strictly enforces pre-spin filters for Genre, Year range, and Runtime", () => {
    const filters: RandomizerFilters = {
      categories: ["movie"],
      genres: ["Comedy"],
      yearMin: 2010,
      yearMax: 2019,
      maxRuntimeMinutes: 125,
      providerIds: [],
    };

    const filtered = filterCatalog(SEED_CATALOG, filters, {});
    expect(filtered.length).toBeGreaterThan(0);
    for (const item of filtered) {
      expect(item.category).toBe("movie");
      expect(item.genres).toContain("Comedy");
      expect(item.releaseYear).toBeGreaterThanOrEqual(2010);
      expect(item.releaseYear).toBeLessThanOrEqual(2019);
      expect(item.runtimeMinutes ?? 0).toBeLessThanOrEqual(125);
    }
  });

  it("gives a brand-new cold-start user acclaimed high-quality picks from the very first spin", () => {
    const coldTaste = buildTasteProfile(SEED_CATALOG, BLANK_PROFILE, {}, []);
    expect(coldTaste.isColdStart).toBe(true);

    const scored = scoreCatalogItems(SEED_CATALOG, coldTaste, BLANK_PROFILE, [], 0);
    // Top 5 starter picks for a brand-new user must all be high-rated (>= 8.4)
    for (const pick of scored.slice(0, 5)) {
      expect(pick.item.ratingScore).toBeGreaterThanOrEqual(8.4);
      expect(pick.reasonTh.length).toBeGreaterThan(5);
    }
  });

  it("injects acclaimed out-of-genre exploration picks so users do not get stuck in one genre", () => {
    const onlySciFi: Record<string, UserMediaInteraction> = {
      "mov-inception": {
        mediaId: "mov-inception",
        status: "watched",
        isFavorite: true,
        isLiked: true,
        updatedAt: new Date().toISOString(),
      },
      "mov-interstellar": {
        mediaId: "mov-interstellar",
        status: "watched",
        isFavorite: true,
        isLiked: true,
        updatedAt: new Date().toISOString(),
      },
    };

    const taste = buildTasteProfile(SEED_CATALOG, BLANK_PROFILE, onlySciFi, []);
    const eligible = filterCatalog(SEED_CATALOG, EMPTY_FILTERS, onlySciFi);
    const scored = scoreCatalogItems(eligible, taste, BLANK_PROFILE, [], 0);
    const diversified = injectExplorationPicks(scored, taste);

    const explorationPicks = diversified.filter((s) => s.isExploration);
    expect(explorationPicks.length).toBeGreaterThan(0);
    for (const exp of explorationPicks) {
      expect(exp.item.ratingScore).toBeGreaterThanOrEqual(8.1);
    }
  });

  it("boosts cast affinity and recognizes shared actors across titles", () => {
    // Construct two synthetic titles sharing an actor ("Mads Mikkelsen") across different genres
    const baseItem = SEED_CATALOG[0];
    const likedMovie = {
      ...baseItem,
      id: "test-actor-1",
      genres: ["Drama"] as typeof baseItem.genres,
      directors: ["Thomas Vinterberg"],
      cast: ["Mads Mikkelsen", "Thomas Bo Larsen"],
      releaseYear: 2020,
    };
    const sameActorMovie = {
      ...baseItem,
      id: "test-actor-2",
      genres: ["Mystery"] as typeof baseItem.genres,
      directors: ["Different Director"],
      cast: ["Mads Mikkelsen", "Other Actor"],
      releaseYear: 2012,
      ratingScore: 8.2,
    };
    const unrelatedMovie = {
      ...baseItem,
      id: "test-actor-3",
      genres: ["Mystery"] as typeof baseItem.genres,
      directors: ["Another Director"],
      cast: ["Unknown Lead"],
      releaseYear: 2012,
      ratingScore: 8.2,
    };

    const miniCatalog = [likedMovie, sameActorMovie, unrelatedMovie];
    const interactions: Record<string, UserMediaInteraction> = {
      "test-actor-1": {
        mediaId: "test-actor-1",
        status: "watched",
        isFavorite: false,
        isLiked: true,
        updatedAt: new Date().toISOString(),
      },
    };

    const taste = buildTasteProfile(miniCatalog, BLANK_PROFILE, interactions, []);
    expect(taste.castScores["Mads Mikkelsen"]).toBeGreaterThan(0);

    const eligible = filterCatalog(miniCatalog, EMPTY_FILTERS, interactions);
    const scored = scoreCatalogItems(eligible, taste, BLANK_PROFILE, [], 0);
    expect(scored[0].item.id).toBe("test-actor-2");
    expect(scored[0].finalScore).toBeGreaterThan(scored[1].finalScore);
    expect(scored[0].reasonTh).toContain("Mads Mikkelsen");
  });
});
