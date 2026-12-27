"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  X,
  ChevronRight,
  ChevronLeft,
  Shuffle,
  Search,
} from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { ProviderIcon } from "@/components/ProviderIcon";
import { SlidingTabs } from "@/components/SlidingTabs";
import { RatingBadge } from "@/components/RatingBadge";
import { MakuLogo } from "@/components/MakuLogo";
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

  const activeStep3Categories: MediaCategory[] =
    categories.length > 0 ? categories : ["movie", "series", "anime"];
  const [subCatIndex, setSubCatIndex] = useState(0);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");

  const currentSubCat: MediaCategory =
    activeStep3Categories[Math.min(subCatIndex, activeStep3Categories.length - 1)] ??
    "movie";

  const countByCategory = useMemo(() => {
    const map: Record<MediaCategory, number> = { movie: 0, series: 0, anime: 0 };
    const catLookup = new Map(catalog.map((m) => [m.id, m.category]));
    for (const id of seedFavs) {
      const c = catLookup.get(id);
      if (c) map[c] += 1;
    }
    return map;
  }, [catalog, seedFavs]);

  const candidatePosters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const inCat = catalog.filter((item) => item.category === currentSubCat);
    const searched = q
      ? inCat.filter(
          (m) =>
            m.titleTh.toLowerCase().includes(q) ||
            m.titleEn.toLowerCase().includes(q) ||
            m.genres.some((g) => g.toLowerCase().includes(q))
        )
      : inCat;

    const list = [...searched];
    if (!q && shuffleSeed > 0 && list.length > 1) {
      const shift = (shuffleSeed * 5) % list.length;
      const rotated = [...list.slice(shift), ...list.slice(0, shift)];
      return rotated.slice(0, 12);
    }

    if (!q && genres.length > 0) {
      list.sort((a, b) => {
        const aMatch = a.genres.filter((g) => genres.includes(g)).length;
        const bMatch = b.genres.filter((g) => genres.includes(g)).length;
        return bMatch - aMatch;
      });
    }
    return list.slice(0, 12);
  }, [catalog, currentSubCat, genres, shuffleSeed, searchQuery]);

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

  const isLastSubCat = subCatIndex >= activeStep3Categories.length - 1;
  const nextSubCat = !isLastSubCat ? activeStep3Categories[subCatIndex + 1] : null;

  const handleStep3Next = () => {
    if (!isLastSubCat) {
      setSubCatIndex((i) => i + 1);
      setSearchQuery("");
      setShuffleSeed(0);
    } else {
      completeOnboarding({
        categories: activeStep3Categories,
        genres,
        providerIds,
        seedFavoriteIds: seedFavs,
      });
    }
  };

  const handleStep3Back = () => {
    if (subCatIndex > 0) {
      setSubCatIndex((i) => i - 1);
      setSearchQuery("");
    } else {
      setStep(2);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xl">
      <div className="glass-panel relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl animate-fade-up">
        <div className="flex items-center justify-between border-b border-[#f2efe9]/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <MakuLogo className="h-6 w-6 shrink-0" />
            <span className="text-[14px] font-medium tracking-[0.02em] text-[#f2efe9]">
              {BRAND.name}
            </span>
            <span className="text-[12px] text-[#a39e93] tabular-nums">
              {step} / 3
            </span>
          </div>
          <button
            type="button"
            onClick={skipOnboarding}
            className="flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-medium text-[#a39e93] transition hover:bg-[#f2efe9]/10 hover:text-[#f2efe9]"
          >
            {t.skip}
            <X className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>

        <div className="h-0.5 w-full bg-[#f2efe9]/10">
          <div
            className="h-full bg-[#8fa689] transition-all duration-300"
            style={{
              width:
                step < 3
                  ? `${(step / 3) * 100}%`
                  : `${((2 + (subCatIndex + 1) / activeStep3Categories.length) / 3) * 100}%`,
            }}
          />
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {step === 1 && (
            <div className="space-y-6 animate-fade-up">
              <div>
                <h2 className="text-xl font-medium text-[#f2efe9]">{t.s1Title}</h2>
                <p className="mt-1 text-[13px] text-[#a39e93]">{t.s1Sub}</p>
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
                          ? "border-[#f2efe9] bg-[#f2efe9] text-[#0a0a09]"
                          : "border-[#f2efe9]/10 bg-[#f2efe9]/[0.04] text-[#a39e93] hover:border-[#f2efe9]/25 hover:text-[#f2efe9]"
                      }`}
                    >
                      <span>{CATEGORY_LABELS[cat][locale]}</span>
                      {active && <Check className="h-3.5 w-3.5" strokeWidth={2} />}
                    </button>
                  );
                })}
              </div>

              <div>
                <p className="mb-3 text-[12px] font-medium text-[#a39e93]">
                  {UI_TEXT[locale].spin.appsLabel}
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {STREAMING_CATALOG.map((app) => {
                    const active = providerIds.includes(app.id);
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => toggleProvider(app.id)}
                        title={app.name}
                        className={`relative flex items-center gap-2 rounded-2xl border p-1.5 pr-3 transition ${
                          active
                            ? "border-[#f2efe9]/40 bg-[#f2efe9]/14 text-[#f2efe9]"
                            : "border-[#f2efe9]/10 bg-[#f2efe9]/[0.03] text-[#a39e93] opacity-65 hover:opacity-100"
                        }`}
                      >
                        <ProviderIcon id={app.id} name={app.name} size="sm" />
                        <span className="text-[12px] font-medium">{app.name}</span>
                        {active && (
                          <Check className="h-3.5 w-3.5 text-[#8fa689]" strokeWidth={2} />
                        )}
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
                <h2 className="text-xl font-medium text-[#f2efe9]">{t.s2Title}</h2>
                <p className="mt-1 text-[13px] text-[#a39e93]">{t.s2Sub}</p>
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
                          ? "border-[#f2efe9] bg-[#f2efe9] text-[#0a0a09]"
                          : "border-[#f2efe9]/12 bg-[#f2efe9]/[0.04] text-[#a39e93] hover:border-[#f2efe9]/25 hover:text-[#f2efe9]"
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-medium text-[#f2efe9]">
                    {locale === "th"
                      ? `เลือก${CATEGORY_LABELS[currentSubCat].th}ที่ชอบ (แนะนำ 3 เรื่อง)`
                      : `Pick ${CATEGORY_LABELS[currentSubCat].en} you love (3 recommended)`}
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[#a39e93]">
                    {locale === "th"
                      ? "ไม่เจอเรื่องที่เคยดู? กดสุ่มชุดใหม่หรือค้นหาชื่อเรื่องได้เลย"
                      : "Don't see a favorite? Shuffle a fresh batch or search below."}
                  </p>
                </div>

                <span className="rounded-full border border-[#f2efe9]/12 bg-[#f2efe9]/[0.06] px-3 py-1 text-[12px] font-medium text-[#8fa689] tabular-nums">
                  {t.selectedCount}: {seedFavs.length}
                </span>
              </div>

              {activeStep3Categories.length > 1 && (
                <div className="overflow-x-auto no-scrollbar">
                  <SlidingTabs
                    layoutId="onboarding-subcat-tabs"
                    activeId={currentSubCat}
                    onChange={(cat) => {
                      const idx = activeStep3Categories.indexOf(cat);
                      if (idx >= 0) {
                        setSubCatIndex(idx);
                        setSearchQuery("");
                      }
                    }}
                    itemMinWidthClass="min-w-[104px]"
                    items={activeStep3Categories.map((cat) => ({
                      id: cat,
                      label: CATEGORY_LABELS[cat][locale],
                      count: countByCategory[cat],
                    }))}
                  />
                </div>
              )}

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#a39e93]"
                    strokeWidth={1.6}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      locale === "th"
                        ? `ค้นหา${CATEGORY_LABELS[currentSubCat].th}`
                        : `Search ${CATEGORY_LABELS[currentSubCat].en}`
                    }
                    className="w-full rounded-xl border border-[#f2efe9]/12 bg-[#f2efe9]/[0.05] py-2 pl-9 pr-3 text-[13px] text-[#f2efe9] placeholder-[#a39e93] outline-none focus:border-[#f2efe9]/30"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShuffleSeed((s) => s + 1)}
                  className="glass-pill flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12px] font-medium text-[#f2efe9]"
                >
                  <Shuffle className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{locale === "th" ? "สุ่มชุดใหม่" : "Shuffle"}</span>
                </button>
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
                          ? "border-[#f2efe9] ring-1 ring-[#f2efe9]"
                          : "border-[#f2efe9]/10 hover:border-[#f2efe9]/30"
                      }`}
                    >
                      <div className="aspect-[2/3] w-full bg-[#141412]">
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
                      <div className="absolute left-1.5 top-1.5">
                        <RatingBadge item={item} className="!px-1.5 !py-0 !text-[10px]" />
                      </div>
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0a0a09]/95 via-[#0a0a09]/60 to-transparent p-2 pt-6">
                        <p className="line-clamp-1 text-[11px] font-medium text-[#f2efe9]">
                          {locale === "th" ? item.titleTh : item.titleEn}
                        </p>
                      </div>
                      {active && (
                        <div className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#8fa689] text-[#0a0a09] shadow">
                          <Check className="h-3 w-3" strokeWidth={2.5} />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#f2efe9]/10 bg-[#0a0a09]/40 px-6 py-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => (step === 3 ? handleStep3Back() : setStep(1))}
              className="flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-medium text-[#a39e93] transition hover:bg-[#f2efe9]/8 hover:text-[#f2efe9]"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
              {t.back}
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => {
                if (step === 2) {
                  setSubCatIndex(0);
                  setSearchQuery("");
                }
                setStep((s) => (s === 1 ? 2 : 3));
              }}
              className="glass-btn-primary flex items-center gap-1.5 rounded-full px-6 py-2.5 text-[13px] font-medium"
            >
              {t.next}
              <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStep3Next}
              className="glass-btn-primary flex items-center gap-1.5 rounded-full px-6 py-2.5 text-[13px] font-medium"
            >
              <span>
                {nextSubCat
                  ? locale === "th"
                    ? `ไปเลือก${CATEGORY_LABELS[nextSubCat].th}ต่อ`
                    : `Next: ${CATEGORY_LABELS[nextSubCat].en}`
                  : t.finish}
              </span>
              {nextSubCat && <ChevronRight className="h-4 w-4" strokeWidth={1.6} />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
