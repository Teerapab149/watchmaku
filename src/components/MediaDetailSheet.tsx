"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  Heart,
  Bookmark,
  Check,
  ThumbsUp,
  ThumbsDown,
  ArrowUpRight,
  Clock,
  Tv,
  Plus,
} from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { TrailerPlayer } from "@/components/TrailerPlayer";
import { ProviderIcon } from "@/components/ProviderIcon";
import { MetaDivider, getPrimaryRating } from "@/components/RatingBadge";
import {
  CATEGORY_LABELS,
  STREAMING_CATALOG,
  getGenreLabel,
  UI_TEXT,
} from "@/lib/i18n";

export function MediaDetailSheet() {
  const {
    profile,
    interactions,
    selectedDetailItem,
    setSelectedDetailItem,
    toggleLike,
    toggleFavorite,
    toggleWatchlist,
    markWatched,
    markNotInterested,
    recordSignal,
    recordOutboundWatch,
  } = useKinora();

  const [muted, setMuted] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportProvider, setReportProvider] = useState("Bilibili TH");
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [hydratedPatch, setHydratedPatch] = useState<Partial<typeof selectedDetailItem> | null>(null);

  // On-demand hydration for global-search TMDB items (fetches real YouTube Trailer + TH Watch Providers + IMDb/RT)
  useEffect(() => {
    setHydratedPatch(null);
    if (!selectedDetailItem) return;
    if (!selectedDetailItem.id.startsWith("tmdb-") || selectedDetailItem.youtubeTrailerId) {
      return;
    }
    let active = true;
    fetch(`/api/media/${encodeURIComponent(selectedDetailItem.id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.hydrated) {
          setHydratedPatch(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedDetailItem]);

  if (!selectedDetailItem) return null;

  const item = hydratedPatch
    ? {
        ...selectedDetailItem,
        youtubeTrailerId: hydratedPatch.youtubeTrailerId || selectedDetailItem.youtubeTrailerId,
        runtimeMinutes: hydratedPatch.runtimeMinutes ?? selectedDetailItem.runtimeMinutes,
        episodeCount: hydratedPatch.episodeCount ?? selectedDetailItem.episodeCount,
        providersTH: hydratedPatch.providersTH ?? selectedDetailItem.providersTH,
        imdbScore: hydratedPatch.imdbScore ?? selectedDetailItem.imdbScore,
        rottenTomatoes: hydratedPatch.rottenTomatoes ?? selectedDetailItem.rottenTomatoes,
      }
    : selectedDetailItem;
  const locale = profile.locale;
  const t = UI_TEXT[locale].common;
  const inter = interactions[item.id];
  const isLiked = Boolean(inter?.isLiked);
  const isFav = Boolean(inter?.isFavorite);
  const isSaved = inter?.status === "watchlist";
  const isWatched = inter?.status === "watched";
  const isDisliked = inter?.status === "not_interested";
  const rating = getPrimaryRating(item);

  const title = locale === "th" ? item.titleTh : item.titleEn;
  const subtitle = locale === "th" && item.titleTh !== item.titleEn ? item.titleEn : "";
  const synopsis = locale === "th" ? item.synopsisTh : item.synopsisEn;

  const submitCommunityReport = async () => {
    setReportSubmitted(true);
    fetch("/api/providers/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mediaId: item.id, providerName: reportProvider }),
    }).catch(() => {});
    setTimeout(() => {
      setShowReport(false);
      setReportSubmitted(false);
    }, 1400);
  };

  return (
    <div
      onClick={() => setSelectedDetailItem(null)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-xl sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl animate-fade-up"
      >
        <button
          type="button"
          onClick={() => setSelectedDetailItem(null)}
          className="glass-pill absolute right-4 top-4 z-30 flex h-9 w-9 items-center justify-center rounded-full text-[#f2efe9]"
        >
          <X className="h-4 w-4" strokeWidth={1.6} />
        </button>

        <TrailerPlayer
          youtubeId={item.youtubeTrailerId}
          backdropUrl={item.backdropUrl}
          posterUrl={item.posterUrl}
          title={title}
          accentColor={item.accentColor}
          autoPlay={false}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          onHalfWatched={() => recordSignal(item.id, "TRAILER_WATCH_50")}
          className="rounded-b-none rounded-t-3xl"
        />

        <div className="space-y-5 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2.5 text-[12px] text-[#a39e93] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <span className={`font-semibold ${rating.accentClass}`}>
                    {rating.source}
                  </span>
                  <span className="font-medium text-[#f2efe9]">{rating.score}</span>
                </span>
                {rating.rt && (
                  <>
                    <MetaDivider />
                    <span className="inline-flex items-center gap-1">
                      <span className="text-[#a39e93]">RT</span>
                      <span className="font-medium text-[#f2efe9]">{rating.rt}</span>
                    </span>
                  </>
                )}
                <MetaDivider />
                <span>{CATEGORY_LABELS[item.category][locale]}</span>
                <MetaDivider />
                <span>{item.releaseYear}</span>
                {item.episodeCount ? (
                  <>
                    <MetaDivider />
                    <span className="flex items-center gap-1">
                      <Tv className="h-3.5 w-3.5" strokeWidth={1.6} />
                      {item.episodeCount} {t.episodes}
                    </span>
                  </>
                ) : item.runtimeMinutes ? (
                  <>
                    <MetaDivider />
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" strokeWidth={1.6} />
                      {item.runtimeMinutes} {t.minutes}
                    </span>
                  </>
                ) : null}
              </div>
              <h2 className="text-2xl font-medium tracking-tight text-[#f2efe9] sm:text-3xl">
                {title}
              </h2>
              {subtitle && <p className="mt-0.5 text-[13px] text-[#a39e93]">{subtitle}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => toggleLike(item.id)}
                className={`flex min-w-[88px] items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-medium transition ${
                  isLiked
                    ? "bg-[#8fa689] text-[#0a0a09]"
                    : "glass-pill text-[#f2efe9]"
                }`}
              >
                <ThumbsUp className={`h-3.5 w-3.5 ${isLiked ? "fill-[#0a0a09]" : ""}`} strokeWidth={1.6} />
                {locale === "th" ? "ชอบ" : "Like"}
              </button>
              <button
                type="button"
                onClick={() => toggleFavorite(item.id)}
                className={`flex min-w-[96px] items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-medium transition ${
                  isFav
                    ? "bg-[#f2efe9] text-[#0a0a09]"
                    : "glass-pill text-[#f2efe9]"
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${isFav ? "fill-[#0a0a09]" : ""}`} strokeWidth={1.6} />
                {t.favorite}
              </button>
              <button
                type="button"
                onClick={() => toggleWatchlist(item.id)}
                className={`flex min-w-[104px] items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-medium transition ${
                  isSaved
                    ? "bg-[#f2efe9] text-[#0a0a09]"
                    : "glass-pill text-[#f2efe9]"
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-[#0a0a09]" : ""}`} strokeWidth={1.6} />
                {isSaved ? t.inWatchlist : t.watchlist}
              </button>
              <button
                type="button"
                onClick={() => markWatched(item.id)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-medium transition ${
                  isWatched
                    ? "bg-[#8fa689]/25 text-[#8fa689]"
                    : "glass-pill text-[#a39e93] hover:text-[#f2efe9]"
                }`}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={1.6} />
                {t.watched}
              </button>
              <button
                type="button"
                onClick={() => {
                  markNotInterested(item.id);
                  if (!isDisliked) setSelectedDetailItem(null);
                }}
                className={`glass-pill flex h-8 w-8 items-center justify-center rounded-full transition ${
                  isDisliked
                    ? "bg-[#f2efe9]/20 text-[#f2efe9]"
                    : "text-[#a39e93] hover:text-[#f2efe9]"
                }`}
                title={isDisliked ? (locale === "th" ? "ยกเลิกไม่ชอบ" : "Undo dislike") : t.notInterested}
              >
                <ThumbsDown className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            </div>
          </div>

          <p className="text-[14px] leading-relaxed text-[#f2efe9]/75">{synopsis}</p>

          {(item.directors?.length || item.cast?.length) ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-[#a39e93]">
              {item.directors && item.directors.length > 0 && (
                <span>
                  <span className="text-[#f2efe9]/50">
                    {locale === "th" ? "ผู้กำกับ/สตูดิโอ: " : "Director / Studio: "}
                  </span>
                  <span className="text-[#f2efe9]/85">{item.directors.join(", ")}</span>
                </span>
              )}
              {item.cast && item.cast.length > 0 && (
                <span>
                  <span className="text-[#f2efe9]/50">
                    {locale === "th" ? "นักแสดงนำ: " : "Cast: "}
                  </span>
                  <span className="text-[#f2efe9]/85">{item.cast.slice(0, 3).join(", ")}</span>
                </span>
              )}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {item.genres.map((g) => (
              <span
                key={g}
                className="rounded-full border border-[#f2efe9]/10 bg-[#f2efe9]/[0.04] px-3 py-1 text-[12px] text-[#a39e93]"
              >
                {getGenreLabel(g, locale)}
              </span>
            ))}
          </div>

          {/* Streaming Apps + Community TH Provider Report */}
          <div className="rounded-2xl border border-[#f2efe9]/10 bg-[#f2efe9]/[0.03] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium text-[#a39e93]">
                {t.watchOn} (TH)
              </p>
              <button
                type="button"
                onClick={() => setShowReport((v) => !v)}
                className="flex items-center gap-1 text-[11px] font-medium text-[#a39e93] transition hover:text-[#f2efe9]"
              >
                <Plus className="h-3 w-3" />
                <span>{locale === "th" ? "แจ้งแหล่งดูเพิ่มเติม" : "Report app"}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {item.providersTH.map((p) => (
                <a
                  key={p.id}
                  href={p.watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => recordOutboundWatch(item.id)}
                  title={p.name}
                  className="glass-pill group flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 text-[12px] font-medium text-[#f2efe9]"
                >
                  <ProviderIcon id={p.id} name={p.name} size="sm" />
                  {p.monetization === "free" && (
                    <span className="text-[10px] text-[#8fa689]">Free</span>
                  )}
                  <ArrowUpRight
                    className="h-3.5 w-3.5 text-[#a39e93] transition group-hover:text-[#f2efe9]"
                    strokeWidth={1.6}
                  />
                </a>
              ))}
            </div>

            {showReport && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#f2efe9]/10 pt-3">
                <select
                  value={reportProvider}
                  onChange={(e) => setReportProvider(e.target.value)}
                  className="rounded-xl border border-[#f2efe9]/12 bg-[#141412] px-3 py-1.5 text-xs text-[#f2efe9] outline-none"
                >
                  {STREAMING_CATALOG.map((app) => (
                    <option key={app.id} value={app.name}>
                      {app.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={submitCommunityReport}
                  className="glass-btn-primary rounded-full px-4 py-1.5 text-xs font-medium"
                >
                  {reportSubmitted
                    ? locale === "th"
                      ? "บันทึกแล้ว"
                      : "Saved"
                    : locale === "th"
                      ? "ส่งข้อมูล"
                      : "Submit"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
