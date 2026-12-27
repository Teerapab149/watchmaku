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
  Download,
  Loader2,
  ThumbsDown,
} from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { PosterCard } from "@/components/PosterCard";
import { SlidingTabs } from "@/components/SlidingTabs";
import { ProviderIcon } from "@/components/ProviderIcon";
import { STREAMING_CATALOG, UI_TEXT, getGenreLabel } from "@/lib/i18n";

type Tab = "favorites" | "watchlist" | "watched" | "disliked" | "taste";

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
    toggleFavorite,
    undoNotInterested,
    addDynamicMediaItem,
    signOutDemo,
  } = useKinora();

  const [tab, setTab] = useState<Tab>("favorites");
  const [aniUser, setAniUser] = useState("");
  const [aniImporting, setAniImporting] = useState(false);
  const [aniStatus, setAniStatus] = useState<string | null>(null);
  const locale = profile.locale;
  const t = UI_TEXT[locale];

  const handleImportAniList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aniUser.trim()) return;
    setAniImporting(true);
    setAniStatus(null);
    try {
      const res = await fetch(
        `/api/import/anilist?username=${encodeURIComponent(aniUser.trim())}`
      );
      const data = await res.json();
      if (!res.ok || !data?.items?.length) {
        setAniStatus(
          data?.error ||
            (locale === "th"
              ? "ไม่พบผู้ใช้ AniList หรือโปรไฟล์เป็นส่วนตัว"
              : "AniList user not found or list is private")
        );
      } else {
        for (const item of data.items) {
          addDynamicMediaItem(item);
          if (!interactions[item.id]?.isFavorite) {
            toggleFavorite(item.id);
          }
        }
        setAniStatus(
          locale === "th"
            ? `นำเข้าอนิเมะ ${data.items.length} เรื่องจาก AniList สำเร็จแล้ว!`
            : `Imported ${data.items.length} top anime from AniList!`
        );
        setAniUser("");
      }
    } catch {
      setAniStatus(locale === "th" ? "เชื่อมต่อ AniList ไม่สำเร็จ" : "Failed to connect to AniList");
    } finally {
      setAniImporting(false);
    }
  };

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

  const dislikedItems = useMemo(
    () => catalog.filter((item) => interactions[item.id]?.status === "not_interested"),
    [catalog, interactions]
  );

  const maxGenreScore = Math.max(
    1,
    ...tasteProfile.topGenres.map((g) => g.score)
  );

  return (
    <div className="w-full px-4 pb-28 pt-24 sm:px-6 lg:px-10 xl:px-14 md:pb-16">
      {/* Full-Width Smoked Shoji Profile Header */}
      <div className="glass-surface flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f2efe9] text-base font-semibold text-[#0a0a09]">
            {profile.avatarInitials}
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-medium text-[#f2efe9]">
                {profile.displayName}
              </h1>
              <span className="rounded-full border border-[#f2efe9]/12 bg-[#f2efe9]/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-[#8fa689]">
                {profile.isAuthenticated ? "Cloud Synced" : t.common.guest}
              </span>
            </div>
            <p className="mt-0.5 text-[12px] text-[#a39e93]">
              {profile.email || t.library.syncAccountDesc}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowOnboarding(true)}
            className="glass-pill flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-medium text-[#f2efe9]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#a39e93]" strokeWidth={1.6} />
            {t.library.redoOnboarding}
          </button>

          {profile.isAuthenticated ? (
            <button
              type="button"
              onClick={signOutDemo}
              className="glass-pill flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-medium text-[#a39e93] hover:text-[#f2efe9]"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="glass-btn-primary flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-medium"
            >
              <User className="h-3.5 w-3.5" strokeWidth={1.6} />
              {t.common.signIn}
            </button>
          )}
        </div>
      </div>

      {/* Magnetic Sliding Tabs */}
      <div className="mt-6 overflow-x-auto no-scrollbar">
        <SlidingTabs
          layoutId="library-main-tabs"
          activeId={tab}
          onChange={setTab}
          itemMinWidthClass="min-w-[118px]"
          items={[
            {
              id: "favorites",
              label: t.library.tabFavorites,
              count: favoriteItems.length,
              icon: <Heart className="h-3.5 w-3.5" strokeWidth={1.6} />,
            },
            {
              id: "watchlist",
              label: t.library.tabWatchlist,
              count: watchlistItems.length,
              icon: <Bookmark className="h-3.5 w-3.5" strokeWidth={1.6} />,
            },
            {
              id: "watched",
              label: t.library.tabWatched,
              count: watchedItems.length,
              icon: <Check className="h-3.5 w-3.5" strokeWidth={1.6} />,
            },
            {
              id: "disliked",
              label: locale === "th" ? "ไม่สนใจ" : "Disliked",
              count: dislikedItems.length,
              icon: <ThumbsDown className="h-3.5 w-3.5" strokeWidth={1.6} />,
            },
            {
              id: "taste",
              label: t.library.tabTaste,
              count: signals.length,
              icon: <Activity className="h-3.5 w-3.5" strokeWidth={1.6} />,
            },
          ]}
        />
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
        {tab === "disliked" && (
          dislikedItems.length === 0 ? (
            <div className="glass-surface rounded-3xl px-6 py-16 text-center text-[13px] text-[#a39e93]">
              {locale === "th"
                ? "ยังไม่มีเรื่องที่กดไม่สนใจ"
                : "No disliked titles yet."}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {dislikedItems.map((item) => (
                <div
                  key={item.id}
                  className="glass-surface flex items-center justify-between gap-3 rounded-2xl p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={item.posterUrl}
                      alt={item.titleEn}
                      className="h-14 w-10 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-[#f2efe9]">
                        {locale === "th" ? item.titleTh : item.titleEn}
                      </p>
                      <p className="text-[11px] text-[#a39e93]">{item.releaseYear}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => undoNotInterested(item.id)}
                    className="glass-pill shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium text-[#f2efe9]"
                  >
                    {locale === "th" ? "ยกเลิกไม่ชอบ" : "Restore"}
                  </button>
                </div>
              ))}
            </div>
          )
        )}

        {tab === "taste" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass-surface rounded-3xl p-6">
              <h2 className="text-[15px] font-medium text-[#f2efe9]">
                {t.library.topGenres}
              </h2>
              <div className="mt-5 space-y-4">
                {tasteProfile.topGenres.length === 0 ? (
                  <p className="text-[13px] text-[#a39e93]">
                    {locale === "th"
                      ? "ลองกดหัวใจ เก็บ Watchlist หรือสุ่มดูตัวอย่าง เพื่อให้ระบบวิเคราะห์แนวที่คุณชอบ"
                      : "Heart titles, save to Watchlist, or watch trailers to build your genre profile."}
                  </p>
                ) : (
                  tasteProfile.topGenres.map(({ genre, score }) => (
                    <div key={genre}>
                      <div className="mb-1.5 flex items-center justify-between text-[12px]">
                        <span className="font-medium text-[#f2efe9]">
                          {getGenreLabel(genre, locale)}
                        </span>
                        <span className="font-mono text-[#a39e93] tabular-nums">
                          +{score.toFixed(1)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f2efe9]/10">
                        <div
                          className="h-full rounded-full bg-[#8fa689] transition-all duration-500"
                          style={{
                            width: `${Math.max(10, (score / maxGenreScore) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-8 border-t border-[#f2efe9]/8 pt-6">
                <h3 className="mb-3 text-[13px] font-medium text-[#a39e93]">
                  {t.library.myApps}
                </h3>
                <div className="flex flex-wrap gap-2.5">
                  {STREAMING_CATALOG.map((app) => {
                    const active = profile.subscribedProviderIds.includes(app.id);
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => toggleSubscription(app.id)}
                        title={app.name}
                        className={`flex items-center gap-2 rounded-2xl border p-1.5 pr-3 text-[12px] font-medium transition ${
                          active
                            ? "border-[#f2efe9]/35 bg-[#f2efe9]/12 text-[#f2efe9]"
                            : "border-[#f2efe9]/10 bg-[#f2efe9]/[0.03] text-[#a39e93] opacity-60 hover:opacity-100"
                        }`}
                      >
                        <ProviderIcon id={app.id} name={app.name} size="sm" />
                        <span>{app.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live AniList Taste Importer */}
              <div className="mt-8 border-t border-[#f2efe9]/8 pt-6">
                <h3 className="text-[13px] font-medium text-[#f2efe9]">
                  {locale === "th" ? "นำเข้ารสนิยมจาก AniList" : "Import Taste from AniList"}
                </h3>
                <p className="mt-0.5 text-[11px] text-[#a39e93]">
                  {locale === "th"
                    ? "ใส่ชื่อผู้ใช้ AniList (สาธารณะ) เพื่อดึงอนิเมะที่คุณให้คะแนนสูงสุดมาสอนระบบทันที"
                    : "Enter a public AniList username to import your top-rated anime into Favorites."}
                </p>
                <form onSubmit={handleImportAniList} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={aniUser}
                    onChange={(e) => setAniUser(e.target.value)}
                    placeholder="AniList username..."
                    className="flex-1 rounded-xl border border-[#f2efe9]/12 bg-[#f2efe9]/[0.04] px-3.5 py-2 text-[12px] text-[#f2efe9] placeholder-[#a39e93]/60 outline-none focus:border-[#f2efe9]/30"
                  />
                  <button
                    type="submit"
                    disabled={aniImporting}
                    className="glass-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12px] font-medium disabled:opacity-60"
                  >
                    {aniImporting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
                    )}
                    <span>{locale === "th" ? "นำเข้า" : "Import"}</span>
                  </button>
                </form>
                {aniStatus && (
                  <p className="mt-2 text-[12px] text-[#8fa689]">{aniStatus}</p>
                )}
              </div>
            </div>

            <div className="glass-surface rounded-3xl p-6">
              <h2 className="text-[15px] font-medium text-[#f2efe9]">
                {t.library.recentSignals}
              </h2>
              <div className="mt-4 max-h-[380px] space-y-2 overflow-y-auto pr-1">
                {signals.length === 0 ? (
                  <p className="text-[13px] text-[#a39e93]">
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
                        className="flex items-center justify-between rounded-xl border border-[#f2efe9]/[0.06] bg-[#f2efe9]/[0.03] px-3.5 py-2.5 text-[12px]"
                      >
                        <div className="min-w-0 pr-3">
                          <p className="truncate font-medium text-[#f2efe9]">
                            {m
                              ? locale === "th"
                                ? m.titleTh
                                : m.titleEn
                              : sig.mediaId}
                          </p>
                          <p className="text-[11px] text-[#a39e93]">{sig.eventType}</p>
                        </div>
                        <span
                          className={`shrink-0 font-mono text-[12px] font-medium tabular-nums ${
                            positive ? "text-[#8fa689]" : "text-[#a39e93]"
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
      <div className="glass-surface rounded-3xl px-6 py-16 text-center text-[13px] text-[#a39e93]">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-5 sm:gap-6">
      {items.map((item) => (
        <PosterCard key={item.id} item={item} />
      ))}
    </div>
  );
}
