"use client";

import React, { useMemo, useState } from "react";
import { Check, X, ChevronRight, ChevronLeft } from "lucide-react";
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-2xl">
      <div className="glass-panel relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl animate-fade-up">
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-white/8 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/25 bg-white/10">
              <span className="h-2 w-2 rounded-full bg-white" />
            </span>
            <span className="text-[14px] font-semibold tracking-tight text-white">
              {BRAND.name}
            </span>
            <span className="text-[12px] text-white/40 tabular-nums">
              {step} / 3
            </span>
          </div>
          <button
            type="button"
            onClick={skipOnboarding}
            className="flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-medium text-white/50 transition hover:bg-white/8 hover:text-white"
          >
            {t.skip}
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Hairline Progress Bar */}
        <div className="h-0.5 w-full bg-white/6">
          <div
            className="h-full bg-white transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {step === 1 && (
            <div className="space-y-6 animate-fade-up">
              <div>
                <h2 className="text-xl font-semibold text-white">{t.s1Title}</h2>
                <p className="mt-1 text-[13px] text-white/50">{t.s1Sub}</p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {(["movie", "series", "anime"] as MediaCategory[]).map((cat) => {
                  const active = categories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-4 py-4 text-[13px] font-medium transition ${
                        active
                          ? "border-white/30 bg-white text-black"
                          : "border-white/10 bg-white/[0.04] text-white/70 hover:border-white/20 hover:text-white"
                      }`}
                    >
                      <span>{CATEGORY_LABELS[cat][locale]}</span>
                      {active && <Check className="h-3.5 w-3.5" strokeWidth={2.25} />}
                    </button>
                  );
                })}
              </div>

              <div>
                <p className="mb-3 text-[12px] font-medium text-white/45">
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
                        className={`flex items-center gap-2 rounded-full border px-3.5 py-2 text-[12px] font-medium transition ${
                          active
                            ? "border-white/30 bg-white text-black"
                            : "border-white/10 bg-white/[0.04] text-white/70 hover:border-white/20 hover:text-white"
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
          )}

          {step === 2 && (
            <div className="space-y-5 animate-fade-up">
              <div>
                <h2 className="text-xl font-semibold text-white">{t.s2Title}</h2>
                <p className="mt-1 text-[13px] text-white/50">{t.s2Sub}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(GENRE_LABELS).map(([key, labels]) => {
                  const active = genres.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleGenre(key)}
                      className={`rounded-full border px-4 py-2 text-[13px] font-medium transition ${
                        active
                          ? "border-white bg-white text-black"
                          : "border-white/10 bg-white/[0.04] text-white/75 hover:border-white/25 hover:text-white"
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
                  <h2 className="text-xl font-semibold text-white">{t.s3Title}</h2>
                  <p className="mt-1 text-[13px] text-white/50">{t.s3Sub}</p>
                </div>
                <span className="shrink-0 text-[12px] font-medium text-white/70 tabular-nums">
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
                          ? "border-white ring-1 ring-white"
                          : "border-white/10 hover:border-white/30"
                      }`}
                    >
                      <div className="aspect-[2/3] w-full bg-[#121216]">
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
                        <p className="line-clamp-1 text-[11px] font-medium text-white">
                          {locale === "th" ? item.titleTh : item.titleEn}
                        </p>
                      </div>
                      {active && (
                        <div className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white text-black shadow">
                          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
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
        <div className="flex items-center justify-between border-t border-white/8 bg-black/25 px-6 py-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-medium text-white/65 transition hover:bg-white/8 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
              {t.back}
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              className="glass-btn-primary flex items-center gap-1.5 rounded-full px-6 py-2.5 text-[13px] font-medium"
            >
              {t.next}
              <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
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
              className="glass-btn-primary rounded-full px-6 py-2.5 text-[13px] font-medium"
            >
              {t.finish}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
