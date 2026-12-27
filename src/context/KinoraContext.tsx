"use client";

import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { SEED_CATALOG } from "@/data/catalog";
import {
  buildTasteProfile,
  SIGNAL_WEIGHTS,
  TasteProfileSummary,
} from "@/lib/recommender";
import {
  InteractionStatus,
  Locale,
  MediaCategory,
  MediaItem,
  SignalEventType,
  UserMediaInteraction,
  UserProfile,
  UserSignalEvent,
} from "@/types/media";

const STORAGE_KEY = "kinora_state_v1";

interface PersistedState {
  profile: UserProfile;
  interactions: Record<string, UserMediaInteraction>;
  signals: UserSignalEvent[];
  recentSpinIds: string[];
  guestActionCount: number;
}

const DEFAULT_PROFILE: UserProfile = {
  isAuthenticated: false,
  displayName: "Guest",
  avatarInitials: "G",
  countryCode: "TH",
  locale: "th",
  onboardingCompleted: false,
  preferredCategories: ["movie", "series", "anime"],
  preferredGenres: [],
  subscribedProviderIds: ["netflix", "bilibili", "muse"],
  seedFavoriteIds: [],
};

interface KinoraContextValue {
  catalog: MediaItem[];
  profile: UserProfile;
  interactions: Record<string, UserMediaInteraction>;
  signals: UserSignalEvent[];
  recentSpinIds: string[];
  tasteProfile: TasteProfileSummary;
  showOnboarding: boolean;
  setShowOnboarding: (v: boolean) => void;
  showAuthModal: boolean;
  setShowAuthModal: (v: boolean) => void;
  selectedDetailItem: MediaItem | null;
  setSelectedDetailItem: (item: MediaItem | null) => void;
  pendingFeedbackItem: MediaItem | null;
  dismissFeedbackPrompt: () => void;
  setLocale: (locale: Locale) => void;
  completeOnboarding: (data: {
    categories: MediaCategory[];
    genres: string[];
    providerIds: string[];
    seedFavoriteIds: string[];
  }) => void;
  skipOnboarding: () => void;
  toggleSubscription: (providerId: string) => void;
  toggleFavorite: (mediaId: string) => void;
  toggleWatchlist: (mediaId: string) => void;
  markWatched: (mediaId: string) => void;
  markNotInterested: (mediaId: string) => void;
  recordSignal: (mediaId: string, eventType: SignalEventType) => void;
  recordOutboundWatch: (mediaId: string) => void;
  recordSpin: (mediaId: string) => void;
  signInDemo: (name: string, email: string) => void;
  signOutDemo: () => void;
}

const KinoraContext = createContext<KinoraContextValue | null>(null);

export function KinoraProvider({ children }: { children: React.ReactNode }) {
  const [catalog, setCatalog] = useState<MediaItem[]>(SEED_CATALOG);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [interactions, setInteractions] = useState<Record<string, UserMediaInteraction>>({});
  const [signals, setSignals] = useState<UserSignalEvent[]>([]);
  const [recentSpinIds, setRecentSpinIds] = useState<string[]>([]);
  const [guestActionCount, setGuestActionCount] = useState(0);
  const [hydrated, setHydrated] = useState(false);

  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [selectedDetailItem, setSelectedDetailItem] = useState<MediaItem | null>(null);
  const [pendingFeedbackMediaId, setPendingFeedbackMediaId] = useState<string | null>(null);

  // Hydrate persisted state from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: PersistedState = JSON.parse(raw);
        if (parsed.profile) setProfile(parsed.profile);
        if (parsed.interactions) setInteractions(parsed.interactions);
        if (parsed.signals) setSignals(parsed.signals);
        if (parsed.recentSpinIds) setRecentSpinIds(parsed.recentSpinIds);
        if (parsed.guestActionCount) setGuestActionCount(parsed.guestActionCount);
        if (!parsed.profile?.onboardingCompleted) {
          setShowOnboarding(true);
        }
      } else {
        setShowOnboarding(true);
      }
    } catch {
      setShowOnboarding(true);
    }
    setHydrated(true);
  }, []);

  // Persist state changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedState = {
        profile,
        interactions,
        signals: signals.slice(0, 120),
        recentSpinIds: recentSpinIds.slice(-30),
        guestActionCount,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, profile, interactions, signals, recentSpinIds, guestActionCount]);

  // Fetch live enriched catalog (AniList GraphQL + optional TMDB)
  useEffect(() => {
    let active = true;
    fetch("/api/catalog")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.items?.length) {
          setCatalog(data.items);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const tasteProfile = useMemo(
    () => buildTasteProfile(catalog, profile, interactions, signals),
    [catalog, profile, interactions, signals]
  );

  const maybePromptGuestLogin = useCallback(
    (nextCount: number) => {
      if (!profile.isAuthenticated && nextCount === 4) {
        setShowAuthModal(true);
      }
    },
    [profile.isAuthenticated]
  );

  const recordSignal = useCallback((mediaId: string, eventType: SignalEventType) => {
    const ev: UserSignalEvent = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      mediaId,
      eventType,
      weight: SIGNAL_WEIGHTS[eventType],
      createdAt: new Date().toISOString(),
    };
    setSignals((prev) => [ev, ...prev].slice(0, 120));
  }, []);

  const updateInteraction = useCallback(
    (
      mediaId: string,
      updater: (prev: UserMediaInteraction) => UserMediaInteraction
    ) => {
      setInteractions((prev) => {
        const current: UserMediaInteraction = prev[mediaId] ?? {
          mediaId,
          status: "unseen",
          isFavorite: false,
          isLiked: false,
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          [mediaId]: { ...updater(current), updatedAt: new Date().toISOString() },
        };
      });
    },
    []
  );

  const toggleFavorite = useCallback(
    (mediaId: string) => {
      const current = interactions[mediaId];
      const nextFav = !current?.isFavorite;
      updateInteraction(mediaId, (prev) => ({
        ...prev,
        isFavorite: nextFav,
        isLiked: nextFav ? true : prev.isLiked,
        status: nextFav && prev.status === "not_interested" ? "watched" : prev.status,
      }));
      if (nextFav) {
        recordSignal(mediaId, "FAVORITE");
        setGuestActionCount((c) => {
          maybePromptGuestLogin(c + 1);
          return c + 1;
        });
      }
    },
    [interactions, updateInteraction, recordSignal, maybePromptGuestLogin]
  );

  const toggleWatchlist = useCallback(
    (mediaId: string) => {
      const current = interactions[mediaId];
      const nextStatus: InteractionStatus =
        current?.status === "watchlist" ? "unseen" : "watchlist";
      updateInteraction(mediaId, (prev) => ({ ...prev, status: nextStatus }));
      if (nextStatus === "watchlist") {
        recordSignal(mediaId, "ADD_WATCHLIST");
        setGuestActionCount((c) => {
          maybePromptGuestLogin(c + 1);
          return c + 1;
        });
      }
    },
    [interactions, updateInteraction, recordSignal, maybePromptGuestLogin]
  );

  const markWatched = useCallback(
    (mediaId: string) => {
      updateInteraction(mediaId, (prev) => ({
        ...prev,
        status: prev.status === "watched" ? "unseen" : "watched",
      }));
      recordSignal(mediaId, "LIKE");
    },
    [updateInteraction, recordSignal]
  );

  const markNotInterested = useCallback(
    (mediaId: string) => {
      updateInteraction(mediaId, (prev) => ({
        ...prev,
        status: "not_interested",
        isFavorite: false,
        isLiked: false,
      }));
      recordSignal(mediaId, "NOT_INTERESTED");
    },
    [updateInteraction, recordSignal]
  );

  const recordOutboundWatch = useCallback(
    (mediaId: string) => {
      recordSignal(mediaId, "OUTBOUND_CLICK");
      updateInteraction(mediaId, (prev) => ({
        ...prev,
        outboundClickedAt: new Date().toISOString(),
        feedbackPrompted: false,
      }));
      // Show the post-watch feedback prompt smoothly after a short delay (simulating return-to-app feedback loop)
      setTimeout(() => {
        setPendingFeedbackMediaId(mediaId);
      }, 3500);
    },
    [recordSignal, updateInteraction]
  );

  const recordSpin = useCallback((mediaId: string) => {
    setRecentSpinIds((prev) => [...prev.filter((id) => id !== mediaId), mediaId].slice(-25));
  }, []);

  const setLocale = useCallback((locale: Locale) => {
    setProfile((prev) => ({ ...prev, locale }));
  }, []);

  const completeOnboarding = useCallback(
    (data: {
      categories: MediaCategory[];
      genres: string[];
      providerIds: string[];
      seedFavoriteIds: string[];
    }) => {
      setProfile((prev) => ({
        ...prev,
        onboardingCompleted: true,
        preferredCategories: data.categories.length ? data.categories : ["movie", "series", "anime"],
        preferredGenres: data.genres,
        subscribedProviderIds: data.providerIds,
        seedFavoriteIds: data.seedFavoriteIds,
      }));
      // Mark seed favorites in interactions too
      for (const id of data.seedFavoriteIds) {
        updateInteraction(id, (prev) => ({
          ...prev,
          isFavorite: true,
          isLiked: true,
          status: "watched",
        }));
        recordSignal(id, "FAVORITE");
      }
      setShowOnboarding(false);
    },
    [updateInteraction, recordSignal]
  );

  const skipOnboarding = useCallback(() => {
    setProfile((prev) => ({ ...prev, onboardingCompleted: true }));
    setShowOnboarding(false);
  }, []);

  const toggleSubscription = useCallback((providerId: string) => {
    setProfile((prev) => {
      const exists = prev.subscribedProviderIds.includes(providerId);
      return {
        ...prev,
        subscribedProviderIds: exists
          ? prev.subscribedProviderIds.filter((id) => id !== providerId)
          : [...prev.subscribedProviderIds, providerId],
      };
    });
  }, []);

  const signInDemo = useCallback((name: string, email: string) => {
    const cleanName = name.trim() || email.split("@")[0] || "Movie Lover";
    setProfile((prev) => ({
      ...prev,
      isAuthenticated: true,
      displayName: cleanName,
      email,
      avatarInitials: cleanName.slice(0, 2).toUpperCase(),
    }));
    setShowAuthModal(false);
  }, []);

  const signOutDemo = useCallback(() => {
    setProfile((prev) => ({
      ...prev,
      isAuthenticated: false,
      displayName: "Guest",
      email: undefined,
      avatarInitials: "G",
    }));
  }, []);

  const pendingFeedbackItem = useMemo(
    () => catalog.find((m) => m.id === pendingFeedbackMediaId) ?? null,
    [catalog, pendingFeedbackMediaId]
  );

  const dismissFeedbackPrompt = useCallback(() => {
    setPendingFeedbackMediaId(null);
  }, []);

  return (
    <KinoraContext.Provider
      value={{
        catalog,
        profile,
        interactions,
        signals,
        recentSpinIds,
        tasteProfile,
        showOnboarding,
        setShowOnboarding,
        showAuthModal,
        setShowAuthModal,
        selectedDetailItem,
        setSelectedDetailItem,
        pendingFeedbackItem,
        dismissFeedbackPrompt,
        setLocale,
        completeOnboarding,
        skipOnboarding,
        toggleSubscription,
        toggleFavorite,
        toggleWatchlist,
        markWatched,
        markNotInterested,
        recordSignal,
        recordOutboundWatch,
        recordSpin,
        signInDemo,
        signOutDemo,
      }}
    >
      {children}
    </KinoraContext.Provider>
  );
}

export function useKinora() {
  const ctx = useContext(KinoraContext);
  if (!ctx) throw new Error("useKinora must be used inside KinoraProvider");
  return ctx;
}
