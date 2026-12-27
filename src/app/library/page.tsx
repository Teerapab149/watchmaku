"use client";

import React, { useMemo, useState } from "react";
import {
  Heart,
  Bookmark,
  Check,
  Activity,
  LogOut,
  User,
  RotateCcw,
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
    () => catalog.filter((item) => interactions[item.id]?.isFavorite),
    [catalog, interactions]
  );

  const watchlistItems = useMemo(
    () => catalog.filter((item) => interactions[item.id]?.status === "watchlist"),
    [catalog, interactions]
  );

  const watchedItems = useMemo(
    () => catalog.filter((item) => interactions[item.id]?.status === "watched"),
    [catalog, interactions]
  );

  const maxGenreScore = Math.max(
    1,
    ...tasteProfile.topGenres.map((g) => g.score)
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-24 sm:px-6 md:pb-16">
      {/* Quiet Liquid Glass Profile Header */}
      <div className="glass-surface flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-base font-semibold text-white">
            {profile.avatarInitials}
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-semibold text-white">
                {profile.displayName}
              </h1>
              <span className="rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-white/65">
                {profile.isAuthenticated ? "Synced" : t.common.guest}
              </span>
            </div>
            <p className="mt-0.5 text-[12px] text-white/45">
              {profile.email || t.library.syncAccountDesc}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowOnboarding(true)}
            className="glass-pill flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-medium text-white/80 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            {t.library.redoOnboarding}
          </button>

          {profile.isAuthenticated ? (
            <button
              type="button"
              onClick={signOutDemo}
              className="glass-pill flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-medium text-white/60 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="glass-btn-primary flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-medium"
            >
              <User className="h-3.5 w-3.5" strokeWidth={1.75} />
              {t.common.signIn}
            </button>
          )}
        </div>
      </div>

      {/* Apple Segmented Glass Tabs */}
      <div className="mt-6">
        <div className="glass-pill inline-flex flex-wrap items-center gap-1 rounded-2xl p-1 sm:rounded-full">
          {(
            [
              { id: "favorites", label: t.library.tabFavorites, count: favoriteItems.length, icon: Heart },
              { id: "watchlist", label: t.library.tabWatchlist, count: watchlistItems.length, icon: Bookmark },
              { id: "watched", label: t.library.tabWatched, count: watchedItems.length, icon: Check },
              { id: "taste", label: t.library.tabTaste, count: signals.length, icon: Activity },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-medium transition ${
                  active
                    ? "bg-white/16 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
                    : "text-white/55 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{item.label}</span>
                <span className="text-[11px] text-white/45 tabular-nums">
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {tab === "favorites" && (
          <MediaGrid items={favoriteItems} emptyText={t.library.emptyFavorites} />
        )}
        {tab === "watchlist" && (
          <MediaGrid items={watchlistItems} emptyText={t.library.emptyWatchlist} />
        )}
        {tab === "watched" && (
          <MediaGrid items={watchedItems} emptyText={t.library.emptyWatched} />
        )}

        {tab === "taste" && (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Top Genres — Monochrome Architectural Bars */}
            <div className="glass-surface rounded-3xl p-6">
              <h2 className="text-[15px] font-medium text-white">
                {t.library.topGenres}
              </h2>
              <div className="mt-5 space-y-4">
                {tasteProfile.topGenres.length === 0 ? (
                  <p className="text-[13px] text-white/45">
                    {locale === "th"
                      ? "ลองกดหัวใจ เก็บ Watchlist หรือสุ่มดูตัวอย่าง เพื่อให้ระบบวิเคราะห์แนวที่คุณชอบ"
                      : "Heart titles, save to Watchlist, or watch trailers to build your genre profile."}
                  </p>
                ) : (
                  tasteProfile.topGenres.map(({ genre, score }) => (
                    <div key={genre}>
                      <div className="mb-1.5 flex items-center justify-between text-[12px]">
                        <span className="font-medium text-white/85">
                          {getGenreLabel(genre, locale)}
                        </span>
                        <span className="font-mono text-white/45 tabular-nums">
                          +{score.toFixed(1)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                        <div
                          className="h-full rounded-full bg-white/85 transition-all duration-500"
                          style={{
                            width: `${Math.max(10, (score / maxGenreScore) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Streaming Subscriptions */}
              <div className="mt-8 border-t border-white/8 pt-6">
                <h3 className="mb-3 text-[13px] font-medium text-white/75">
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
                        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition ${
                          active
                            ? "bg-white text-black"
                            : "bg-white/[0.05] text-white/60 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: app.color }}
                        />
                        {app.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Behavioral Signal Log */}
            <div className="glass-surface rounded-3xl p-6">
              <h2 className="text-[15px] font-medium text-white">
                {t.library.recentSignals}
              </h2>
              <div className="mt-4 max-h-[380px] space-y-2 overflow-y-auto pr-1">
                {signals.length === 0 ? (
                  <p className="text-[13px] text-white/45">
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
                        className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-2.5 text-[12px]"
                      >
                        <div className="min-w-0 pr-3">
                          <p className="truncate font-medium text-white/90">
                            {m
                              ? locale === "th"
                                ? m.titleTh
                                : m.titleEn
                              : sig.mediaId}
                          </p>
                          <p className="text-[11px] text-white/40">{sig.eventType}</p>
                        </div>
                        <span
                          className={`shrink-0 font-mono text-[12px] font-medium tabular-nums ${
                            positive ? "text-white/85" : "text-white/40"
                          }`}
                        >
                          {positive ? `+${sig.weight.toFixed(1)}` : sig.weight.toFixed(1)}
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
      <div className="glass-surface rounded-3xl px-6 py-16 text-center text-[13px] text-white/50">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-6">
      {items.map((item) => (
        <PosterCard key={item.id} item={item} />
      ))}
    </div>
  );
}
