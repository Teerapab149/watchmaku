"use client";

import React, { useMemo, useState } from "react";
import { Check, Sparkles, X, ChevronRight, ChevronLeft } from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import {
  CATEGORY_LABELS,
  GENRE_LABELS,
  STREAMING_CATALOG,
  UI_TEXT,
} from "@/lib/i18n";
import { BRAND } from "@/lib/brand";
import { MediaCategory } from "@/types/media";

export function OnboardingModal() {
  const { catalog, profile, showOnboarding, completeOnboarding, skipOnboarding } =
    useKinora();
  const locale = profile.locale;
  const t = UI_TEXT[locale].onboarding;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [categories, setCategories] = useState<MediaCategory[]>(
    profile.preferredCategories.length
      ? profile.preferredCategories
      : ["movie", "series", "anime"]
  );
  const [providerIds, setProviderIds] = useState<string[]>(
    profile.subscribedProviderIds.length
      ? profile.subscribedProviderIds
      : ["netflix", "bilibili", "muse"]
  );
  const [genres, setGenres] = useState<string[]>(
    profile.preferredGenres.length ? profile.preferredGenres : ["SciFi", "Action", "Fantasy"]
  );
  const [seedFavs, setSeedFavs] = useState<string[]>(profile.seedFavoriteIds);

  const candidatePosters = useMemo(() => {
    const filtered = catalog.filter(
      (item) =>
        (categories.length === 0 || categories.includes(item.category)) &&
        (genres.length === 0 || item.genres.some((g) => genres.includes(g)))
    );
    return (filtered.length >= 8 ? filtered : catalog).slice(0, 12);
  }, [catalog, categories, genres]);

  if (!showOnboarding) return null;

  const toggleCategory = (cat: MediaCategory) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleProvider = (id: string) => {
    setProviderIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const toggleGenre = (g: string) => {
    setGenres((prev) =>
      prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]
    );
  };

  const toggleSeedFav = (id: string) => {
    setSeedFavs((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl">
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-[#141419] shadow-2xl ring-1 ring-white/12">
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-white/8 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E5484D] text-white">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-white">
              {BRAND.name}
            </span>
            <span className="rounded-full bg-white/8 px-2.5 py-0.5 text-xs text-zinc-300">
              {t.step} {step} / 3
            </span>
          </div>
          <button
            type="button"
            onClick={skipOnboarding}
            className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:bg-white/8 hover:text-white"
          >
            {t.skip}
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1 w-full bg-white/5">
          <div
            className="h-full bg-[#E5484D] transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {step === 1 && (
            <div className="space-y-6 animate-fade-up">
              <div>
                <h2 className="text-xl font-bold text-white sm:text-2xl">{t.s1Title}</h2>
                <p className="mt-1 text-sm text-zinc-400">{t.s1Sub}</p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {(["movie", "series", "anime"] as MediaCategory[]).map((cat) => {
                  const active = categories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`flex flex-col items-center justify-center gap-2 rounded-2xl border px-4 py-4 text-sm font-semibold transition ${
                        active
                          ? "border-[#E5484D] bg-[#E5484D]/15 text-white"
                          : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-white"
                      }`}
                    >
                      <span>{CATEGORY_LABELS[cat][locale]}</span>
                      {active && <Check className="h-4 w-4 text-[#E5484D]" />}
                    </button>
                  );
                })}
              </div>

              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  {UI_TEXT[locale].spin.appsLabel}
                </p>
                <div className="flex flex-wrap gap-2">
                  {STREAMING_CATALOG.map((app) => {
                    const active = providerIds.includes(app.id);
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => toggleProvider(app.id)}
                        className={`flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition ${
                          active
                            ? "border-white/30 bg-white/15 text-white"
                            : "border-white/8 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: app.color }}
                        />
                        {app.name}
                        {active && <Check className="h-3.5 w-3.5 text-[#F5B942]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5 animate-fade-up">
              <div>
                <h2 className="text-xl font-bold text-white sm:text-2xl">{t.s2Title}</h2>
                <p className="mt-1 text-sm text-zinc-400">{t.s2Sub}</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {Object.entries(GENRE_LABELS).map(([key, labels]) => {
                  const active = genres.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleGenre(key)}
                      className={`rounded-full border px-4 py-2.5 text-sm font-medium transition ${
                        active
                          ? "border-[#E5484D] bg-[#E5484D] text-white shadow-lg shadow-[#E5484D]/25"
                          : "border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:text-white"
                      }`}
                    >
                      {labels[locale]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-fade-up">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-white sm:text-2xl">{t.s3Title}</h2>
                  <p className="mt-1 text-sm text-zinc-400">{t.s3Sub}</p>
                </div>
                <span className="shrink-0 rounded-full bg-[#F5B942]/15 px-3 py-1 text-xs font-semibold text-[#F5B942]">
                  {t.selectedCount}: {seedFavs.length}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {candidatePosters.map((item) => {
                  const active = seedFavs.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleSeedFav(item.id)}
                      className={`group relative overflow-hidden rounded-xl border text-left transition ${
                        active
                          ? "border-[#F5B942] ring-2 ring-[#F5B942]/60"
                          : "border-white/10 hover:border-white/30"
                      }`}
                    >
                      <div className="aspect-[2/3] w-full bg-zinc-900">
                        <img
                          src={item.posterUrl}
                          alt={item.titleEn}
                          onError={(e) => {
                            if (item.youtubeTrailerId) {
                              e.currentTarget.src = `https://i.ytimg.com/vi/${item.youtubeTrailerId}/hqdefault.jpg`;
                            }
                          }}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-2 pt-6">
                        <p className="line-clamp-1 text-xs font-semibold text-white">
                          {locale === "th" ? item.titleTh : item.titleEn}
                        </p>
                      </div>
                      {active && (
                        <div className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#F5B942] text-black shadow">
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/8 bg-[#101014] px-6 py-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/8 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
              {t.back}
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              className="flex items-center gap-1.5 rounded-full bg-[#E5484D] px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E5484D]/25 transition hover:bg-[#f2555a]"
            >
              {t.next}
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                completeOnboarding({
                  categories,
                  genres,
                  providerIds,
                  seedFavoriteIds: seedFavs,
                })
              }
              className="flex items-center gap-2 rounded-full bg-[#E5484D] px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E5484D]/30 transition hover:bg-[#f2555a]"
            >
              <Sparkles className="h-4 w-4" />
              {t.finish}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
