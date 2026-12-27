"use client";

import React, { useMemo, useState } from "react";
import {
  Heart,
  Bookmark,
  CheckCircle2,
  Sparkles,
  LogOut,
  User,
  RotateCcw,
  Activity,
} from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { PosterCard } from "@/components/PosterCard";
import { STREAMING_CATALOG, UI_TEXT, getGenreLabel } from "@/lib/i18n";

type Tab = "favorites" | "watchlist" | "watched" | "taste";

export default function LibraryPage() {
  const {
    catalog,
    profile,
    interactions,
    signals,
    tasteProfile,
    setShowOnboarding,
    setShowAuthModal,
    toggleSubscription,
    signOutDemo,
  } = useKinora();

  const [tab, setTab] = useState<Tab>("favorites");
  const locale = profile.locale;
  const t = UI_TEXT[locale];

  const catalogMap = useMemo(
    () => new Map(catalog.map((m) => [m.id, m])),
    [catalog]
  );

  const favoriteItems = useMemo(
    () =>
      catalog.filter((item) => interactions[item.id]?.isFavorite),
    [catalog, interactions]
  );

  const watchlistItems = useMemo(
    () =>
      catalog.filter((item) => interactions[item.id]?.status === "watchlist"),
    [catalog, interactions]
  );

  const watchedItems = useMemo(
    () =>
      catalog.filter((item) => interactions[item.id]?.status === "watched"),
    [catalog, interactions]
  );

  const maxGenreScore = Math.max(
    1,
    ...tasteProfile.topGenres.map((g) => g.score)
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-24 sm:px-6 md:pb-16">
      {/* Profile Header Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#141419] p-6 ring-1 ring-white/10">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E5484D] text-xl font-extrabold text-white shadow-lg shadow-[#E5484D]/25">
            {profile.avatarInitials}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-white">{profile.displayName}</h1>
              <span className="rounded-full bg-white/8 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-300">
                {profile.isAuthenticated ? "Synced" : t.common.guest}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-400">
              {profile.email || t.library.syncAccountDesc}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowOnboarding(true)}
            className="flex items-center gap-1.5 rounded-full bg-white/8 px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-white/15"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.library.redoOnboarding}
          </button>

          {profile.isAuthenticated ? (
            <button
              type="button"
              onClick={signOutDemo}
              className="flex items-center gap-1.5 rounded-full bg-white/5 px-4 py-2 text-xs font-semibold text-zinc-400 transition hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-black transition hover:bg-zinc-200"
            >
              <User className="h-3.5 w-3.5" />
              {t.common.signIn}
            </button>
          )}
        </div>
      </div>

      {/* Apple HIG Segmented Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            { id: "favorites", label: t.library.tabFavorites, count: favoriteItems.length, icon: Heart },
            { id: "watchlist", label: t.library.tabWatchlist, count: watchlistItems.length, icon: Bookmark },
            { id: "watched", label: t.library.tabWatched, count: watchedItems.length, icon: CheckCircle2 },
            { id: "taste", label: t.library.tabTaste, count: signals.length, icon: Sparkles },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                active
                  ? "bg-white text-black"
                  : "bg-white/[0.05] text-zinc-300 hover:bg-white/10"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] ${
                  active ? "bg-black/10 text-black" : "bg-white/10 text-zinc-300"
                }`}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {tab === "favorites" && (
          <MediaGrid
            items={favoriteItems}
            emptyText={t.library.emptyFavorites}
          />
        )}
        {tab === "watchlist" && (
          <MediaGrid
            items={watchlistItems}
            emptyText={t.library.emptyWatchlist}
          />
        )}
        {tab === "watched" && (
          <MediaGrid
            items={watchedItems}
            emptyText={t.library.emptyWatched}
          />
        )}

        {tab === "taste" && (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Top Genres Bar Visualization */}
            <div className="rounded-3xl bg-[#141419] p-6 ring-1 ring-white/10">
              <h2 className="text-base font-bold text-white">
                {t.library.topGenres}
              </h2>
              <div className="mt-5 space-y-3.5">
                {tasteProfile.topGenres.length === 0 ? (
                  <p className="text-xs text-zinc-400">
                    {locale === "th"
                      ? "ลองกดหัวใจ เก็บ Watchlist หรือสุ่มดูตัวอย่าง เพื่อให้ระบบวิเคราะห์แนวที่คุณชอบ"
                      : "Heart titles, save to Watchlist, or watch trailers to build your genre profile."}
                  </p>
                ) : (
                  tasteProfile.topGenres.map(({ genre, score }) => (
                    <div key={genre}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-semibold text-zinc-200">
                          {getGenreLabel(genre, locale)}
                        </span>
                        <span className="font-mono text-zinc-400">
                          +{score.toFixed(1)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/8">
                        <div
                          className="h-full rounded-full bg-[#E5484D]"
                          style={{
                            width: `${Math.max(12, (score / maxGenreScore) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Streaming Subscriptions */}
              <div className="mt-8 border-t border-white/8 pt-6">
                <h3 className="mb-3 text-sm font-bold text-white">
                  {t.library.myApps}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {STREAMING_CATALOG.map((app) => {
                    const active = profile.subscribedProviderIds.includes(app.id);
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => toggleSubscription(app.id)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? "text-white ring-1 ring-white/30"
                            : "bg-white/[0.04] text-zinc-400 hover:text-white"
                        }`}
                        style={active ? { backgroundColor: app.color } : undefined}
                      >
                        {app.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Behavioral Signal Log (YouTube-style Engine Feed) */}
            <div className="rounded-3xl bg-[#141419] p-6 ring-1 ring-white/10">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#F5B942]" />
                <h2 className="text-base font-bold text-white">
                  {t.library.recentSignals}
                </h2>
              </div>
              <div className="mt-4 max-h-[380px] space-y-2.5 overflow-y-auto pr-1">
                {signals.length === 0 ? (
                  <p className="text-xs text-zinc-400">
                    {locale === "th"
                      ? "ยังไม่มีประวัติพฤติกรรม ลองกดสุ่มหรือดูตัวอย่างหนังได้เลย"
                      : "No behavioral signals yet. Spin or watch trailers to see live taste updates."}
                  </p>
                ) : (
                  signals.slice(0, 20).map((sig) => {
                    const m = catalogMap.get(sig.mediaId);
                    const positive = sig.weight > 0;
                    return (
                      <div
                        key={sig.id}
                        className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3.5 py-2.5 text-xs ring-1 ring-white/6"
                      >
                        <div className="min-w-0 pr-3">
                          <p className="truncate font-semibold text-white">
                            {m
                              ? locale === "th"
                                ? m.titleTh
                                : m.titleEn
                              : sig.mediaId}
                          </p>
                          <p className="text-[11px] text-zinc-400">{sig.eventType}</p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                            positive
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-red-500/15 text-red-400"
                          }`}
                        >
                          {positive ? `+${sig.weight}` : sig.weight}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MediaGrid({
  items,
  emptyText,
}: {
  items: ReturnType<typeof useKinora>["catalog"];
  emptyText: string;
}) {
  if (items.length === 0) {
    return (
      <div className="rounded-3xl bg-[#141419] px-6 py-16 text-center text-sm text-zinc-400 ring-1 ring-white/8">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-5">
      {items.map((item) => (
        <PosterCard key={item.id} item={item} />
      ))}
    </div>
  );
}
