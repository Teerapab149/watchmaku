export type Locale = "th" | "en";

export type MediaType = "movie" | "series" | "anime_series" | "anime_movie";

export type MediaCategory = "movie" | "series" | "anime";

export interface StreamingProvider {
  id: string;
  name: string;
  shortName: string;
  color: string;
  watchUrl: string;
  monetization: "subscription" | "free" | "rent";
  sourceType: "api_sync" | "community_verified" | "search_fallback";
}

export interface MediaItem {
  id: string;
  mediaType: MediaType;
  category: MediaCategory;
  tmdbId?: number;
  anilistId?: number;
  titleEn: string;
  titleTh: string;
  titleOriginal?: string;
  synopsisTh: string;
  synopsisEn: string;
  releaseYear: number;
  runtimeMinutes?: number;
  episodeCount?: number;
  ratingScore: number; // 0-10 fallback
  imdbScore?: number; // Trusted IMDb score (movies/series)
  rottenTomatoes?: number; // Trusted Rotten Tomatoes % (movies/series)
  malScore?: number; // Trusted MyAnimeList score (anime)
  ratingVotes: number;
  genres: string[];
  directors?: string[]; // Directors or Anime Studios
  cast?: string[]; // Lead Actors or Lead Voice Cast
  tags: string[];
  moods: string[];
  posterUrl: string;
  backdropUrl: string;
  youtubeTrailerId: string;
  accentColor: string;
  providersTH: StreamingProvider[];
  trendingScore?: number; // 0-100
}

export type InteractionStatus =
  | "unseen"
  | "watchlist"
  | "watched"
  | "not_interested";

export interface UserMediaInteraction {
  mediaId: string;
  status: InteractionStatus;
  isFavorite: boolean;
  isLiked: boolean;
  outboundClickedAt?: string;
  feedbackPrompted?: boolean;
  updatedAt: string;
}

export type SignalEventType =
  | "FAVORITE"
  | "LIKE"
  | "OUTBOUND_CLICK"
  | "ADD_WATCHLIST"
  | "TRAILER_WATCH_50"
  | "QUICK_SKIP"
  | "NOT_INTERESTED";

export interface UserSignalEvent {
  id: string;
  mediaId: string;
  eventType: SignalEventType;
  weight: number;
  createdAt: string;
}

export interface RandomizerFilters {
  categories: MediaCategory[]; // empty = all
  genres: string[]; // empty = all
  yearMin?: number;
  yearMax?: number;
  maxRuntimeMinutes?: number;
  maxEpisodes?: number;
  minRating?: number;
  providerIds: string[]; // empty = all
  watchlistOnly?: boolean;
  mood?: string;
}

export interface ScoredMedia {
  item: MediaItem;
  finalScore: number;
  matchPercent: number;
  reasonTh: string;
  reasonEn: string;
  isExploration?: boolean;
}

export interface UserProfile {
  isAuthenticated: boolean;
  displayName: string;
  email?: string;
  avatarInitials: string;
  countryCode: string;
  locale: Locale;
  onboardingCompleted: boolean;
  preferredCategories: MediaCategory[];
  preferredGenres: string[];
  subscribedProviderIds: string[];
  seedFavoriteIds: string[];
}
