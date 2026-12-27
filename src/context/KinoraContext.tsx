"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
} from "react";
import { SEED_CATALOG } from "@/data/catalog";
import {
  buildTasteProfile,
  SIGNAL_WEIGHTS,
  TasteProfileSummary,
} from "@/lib/recommender";
import { getSupabaseClient } from "@/lib/supabase";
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

const STORAGE_KEY = "maku_state_v2";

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
  catalogLoading: boolean;
  profile: UserProfile;
  interactions: Record<string, UserMediaInteraction>;
  signals: UserSignalEvent[];
  recentSpinIds: string[];
  tasteProfile: TasteProfileSummary;
  showOnboarding: boolean;
  setShowOnboarding: (v: boolean) => void;
  showAuthModal: boolean;
  setShowAuthModal: (v: boolean) => void;
  showSearchModal: boolean;
  setShowSearchModal: (v: boolean) => void;
  selectedDetailItem: MediaItem | null;
  setSelectedDetailItem: (item: MediaItem | null) => void;
  pendingFeedbackItem: MediaItem | null;
  dismissFeedbackPrompt: () => void;
  addDynamicMediaItem: (item: MediaItem) => void;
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
  toggleLike: (mediaId: string) => void;
  toggleWatchlist: (mediaId: string) => void;
  markWatched: (mediaId: string) => void;
  markNotInterested: (mediaId: string) => void;
  undoNotInterested: (mediaId: string) => void;
  lastDislikedItem: MediaItem | null;
  dismissUndoDislike: () => void;
  recordSignal: (mediaId: string, eventType: SignalEventType) => void;
  recordOutboundWatch: (mediaId: string) => void;
  recordSpin: (mediaId: string) => void;
  signInDemo: (name: string, email: string) => void;
  signInWithSupabaseEmail: (email: string, password: string, isSignUp: boolean, displayName?: string) => Promise<{ error?: string }>;
  signInWithSupabaseGoogle: () => Promise<{ error?: string }>;
  signOutDemo: () => Promise<void>;
  supabaseEnabled: boolean;
}

const KinoraContext = createContext<KinoraContextValue | null>(null);

export function KinoraProvider({ children }: { children: React.ReactNode }) {
  const [catalog, setCatalog] = useState<MediaItem[]>(SEED_CATALOG);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [interactions, setInteractions] = useState<Record<string, UserMediaInteraction>>({});
  const [signals, setSignals] = useState<UserSignalEvent[]>([]);
  const [recentSpinIds, setRecentSpinIds] = useState<string[]>([]);
  const [guestActionCount, setGuestActionCount] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [supabaseUserId, setSupabaseUserId] = useState<string | null>(null);

  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [selectedDetailItem, setSelectedDetailItem] = useState<MediaItem | null>(null);
  const [pendingFeedbackMediaId, setPendingFeedbackMediaId] = useState<string | null>(null);
  const [lastDislikedId, setLastDislikedId] = useState<string | null>(null);

  const supabase = useMemo(() => getSupabaseClient(), []);
  const supabaseEnabled = Boolean(supabase);

  // Hydrate persisted state from localStorage (migrating v1 key if present)
  useEffect(() => {
    try {
      const raw =
        localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem("kinora_state_v1");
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

  // Listen to real Supabase Auth session & sync cloud state
  useEffect(() => {
    if (!supabase) return;
    let active = true;

    const applySession = async (user: { id: string; email?: string; user_metadata?: Record<string, any> } | null) => {
      if (!active) return;
      if (!user) {
        setSupabaseUserId(null);
        return;
      }
      setSupabaseUserId(user.id);
      const displayName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split("@")[0] ||
        "Maku Member";
      setProfile((prev) => ({
        ...prev,
        isAuthenticated: true,
        displayName,
        email: user.email,
        avatarInitials: displayName.slice(0, 2).toUpperCase(),
      }));

      // Pull saved cloud interactions if tables exist
      try {
        const { data: cloudInter } = await supabase
          .from("user_media_interactions")
          .select("*")
          .eq("user_id", user.id);
        if (cloudInter && cloudInter.length > 0 && active) {
          setInteractions((prev) => {
            const merged = { ...prev };
            for (const row of cloudInter) {
              merged[row.media_key] = {
                mediaId: row.media_key,
                status: row.status,
                isFavorite: row.is_favorite,
                isLiked: row.is_liked,
                updatedAt: row.updated_at,
              };
            }
            return merged;
          });
        }
      } catch {
        // Tables not yet provisioned — graceful local fallback
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      applySession(data.session?.user ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      applySession(session?.user ?? null);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase]);

  // Global Cmd+K / Ctrl+K shortcut for Global Live Search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowSearchModal((v) => !v);
      } else if (e.key === "Escape") {
        setShowSearchModal(false);
        setSelectedDetailItem(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Persist local state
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

  // Fetch live enriched catalog (AniList GraphQL + TMDB)
  useEffect(() => {
    let active = true;
    fetch("/api/catalog")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.items?.length) {
          setCatalog(data.items);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCatalogLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const addDynamicMediaItem = useCallback((item: MediaItem) => {
    setCatalog((prev) =>
      prev.some((m) => m.id === item.id) ? prev : [item, ...prev]
    );
  }, []);

  const tasteProfile = useMemo(
    () => buildTasteProfile(catalog, profile, interactions, signals),
    [catalog, profile, interactions, signals]
  );

  const maybePromptGuestLogin = useCallback(
    (nextCount: number) => {
      if (!profile.isAuthenticated && nextCount === 5) {
        setShowAuthModal(true);
      }
    },
    [profile.isAuthenticated]
  );

  const recordSignal = useCallback(
    (mediaId: string, eventType: SignalEventType) => {
      const weight = SIGNAL_WEIGHTS[eventType];
      const ev: UserSignalEvent = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        mediaId,
        eventType,
        weight,
        createdAt: new Date().toISOString(),
      };
      setSignals((prev) => [ev, ...prev].slice(0, 120));

      if (supabase && supabaseUserId) {
        supabase
          .from("user_signal_events")
          .insert({
            user_id: supabaseUserId,
            media_key: mediaId,
            event_type: eventType,
            weight,
          })
          .then(() => {}, () => {});
      }
    },
    [supabase, supabaseUserId]
  );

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
        const next = { ...updater(current), updatedAt: new Date().toISOString() };

        if (supabase && supabaseUserId) {
          supabase
            .from("user_media_interactions")
            .upsert(
              {
                user_id: supabaseUserId,
                media_key: mediaId,
                status: next.status,
                is_favorite: next.isFavorite,
                is_liked: next.isLiked,
                updated_at: next.updatedAt,
              },
              { onConflict: "user_id,media_key" }
            )
            .then(() => {}, () => {});
        }

        return { ...prev, [mediaId]: next };
      });
    },
    [supabase, supabaseUserId]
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

  const toggleLike = useCallback(
    (mediaId: string) => {
      const current = interactions[mediaId];
      const nextLiked = !current?.isLiked;
      updateInteraction(mediaId, (prev) => ({
        ...prev,
        isLiked: nextLiked,
        isFavorite: nextLiked ? prev.isFavorite : false,
        status: nextLiked && prev.status === "not_interested" ? "unseen" : prev.status,
      }));
      if (nextLiked) {
        recordSignal(mediaId, "LIKE");
      }
    },
    [interactions, updateInteraction, recordSignal]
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
    },
    [updateInteraction]
  );

  const markNotInterested = useCallback(
    (mediaId: string) => {
      const current = interactions[mediaId];
      const isAlreadyDisliked = current?.status === "not_interested";
      updateInteraction(mediaId, (prev) => ({
        ...prev,
        status: isAlreadyDisliked ? "unseen" : "not_interested",
        isFavorite: isAlreadyDisliked ? prev.isFavorite : false,
        isLiked: isAlreadyDisliked ? prev.isLiked : false,
      }));
      if (!isAlreadyDisliked) {
        recordSignal(mediaId, "NOT_INTERESTED");
        setLastDislikedId(mediaId);
      } else if (lastDislikedId === mediaId) {
        setLastDislikedId(null);
      }
    },
    [interactions, updateInteraction, recordSignal, lastDislikedId]
  );

  const undoNotInterested = useCallback(
    (mediaId: string) => {
      updateInteraction(mediaId, (prev) => ({
        ...prev,
        status: "unseen",
      }));
      setLastDislikedId(null);
    },
    [updateInteraction]
  );

  const recordOutboundWatch = useCallback(
    (mediaId: string) => {
      recordSignal(mediaId, "OUTBOUND_CLICK");
      updateInteraction(mediaId, (prev) => ({
        ...prev,
        outboundClickedAt: new Date().toISOString(),
        feedbackPrompted: false,
      }));
      setTimeout(() => {
        setPendingFeedbackMediaId(mediaId);
      }, 3500);
    },
    [recordSignal, updateInteraction]
  );

  const recordSpin = useCallback((mediaId: string) => {
    setRecentSpinIds((prev) =>
      [...prev.filter((id) => id !== mediaId), mediaId].slice(-25)
    );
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
        preferredCategories: data.categories.length
          ? data.categories
          : ["movie", "series", "anime"],
        preferredGenres: data.genres,
        subscribedProviderIds: data.providerIds,
        seedFavoriteIds: data.seedFavoriteIds,
      }));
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
    const cleanName = name.trim() || email.split("@")[0] || "Maku Member";
    setProfile((prev) => ({
      ...prev,
      isAuthenticated: true,
      displayName: cleanName,
      email,
      avatarInitials: cleanName.slice(0, 2).toUpperCase(),
    }));
    setShowAuthModal(false);
  }, []);

  const signInWithSupabaseEmail = useCallback(
    async (
      email: string,
      password: string,
      isSignUp: boolean,
      displayName?: string
    ): Promise<{ error?: string }> => {
      if (!supabase) {
        signInDemo(displayName || email.split("@")[0], email);
        return {};
      }
      try {
        if (isSignUp) {
          const { error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: displayName || email.split("@")[0] } },
          });
          if (error) return { error: error.message };
        } else {
          const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (error) return { error: error.message };
        }
        setShowAuthModal(false);
        return {};
      } catch (e: any) {
        return { error: e?.message || "Authentication failed" };
      }
    },
    [supabase, signInDemo]
  );

  const signInWithSupabaseGoogle = useCallback(async (): Promise<{ error?: string }> => {
    if (!supabase) {
      signInDemo("Megu", "megu@watchmaku.app");
      return {};
    }
    try {
      const redirectTo =
        typeof window !== "undefined" ? `${window.location.origin}/library` : undefined;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) return { error: error.message };
      return {};
    } catch (e: any) {
      return { error: e?.message || "Google sign-in failed" };
    }
  }, [supabase, signInDemo]);

  const signOutDemo = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setSupabaseUserId(null);
    setProfile((prev) => ({
      ...prev,
      isAuthenticated: false,
      displayName: "Guest",
      email: undefined,
      avatarInitials: "G",
    }));
  }, [supabase]);

  const pendingFeedbackItem = useMemo(
    () => catalog.find((m) => m.id === pendingFeedbackMediaId) ?? null,
    [catalog, pendingFeedbackMediaId]
  );

  const dismissFeedbackPrompt = useCallback(() => {
    setPendingFeedbackMediaId(null);
  }, []);

  const lastDislikedItem = useMemo(
    () => catalog.find((m) => m.id === lastDislikedId) ?? null,
    [catalog, lastDislikedId]
  );

  const dismissUndoDislike = useCallback(() => {
    setLastDislikedId(null);
  }, []);

  return (
    <KinoraContext.Provider
      value={{
        catalog,
        catalogLoading,
        profile,
        interactions,
        signals,
        recentSpinIds,
        tasteProfile,
        showOnboarding,
        setShowOnboarding,
        showAuthModal,
        setShowAuthModal,
        showSearchModal,
        setShowSearchModal,
        selectedDetailItem,
        setSelectedDetailItem,
        pendingFeedbackItem,
        dismissFeedbackPrompt,
        addDynamicMediaItem,
        setLocale,
        completeOnboarding,
        skipOnboarding,
        toggleSubscription,
        toggleFavorite,
        toggleLike,
        toggleWatchlist,
        markWatched,
        markNotInterested,
        undoNotInterested,
        lastDislikedItem,
        dismissUndoDislike,
        recordSignal,
        recordOutboundWatch,
        recordSpin,
        signInDemo,
        signInWithSupabaseEmail,
        signInWithSupabaseGoogle,
        signOutDemo,
        supabaseEnabled,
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
