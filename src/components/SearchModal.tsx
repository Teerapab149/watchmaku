"use client";

import React, { useEffect, useRef, useState } from "react";
import { Search, X, Loader2, ArrowUpRight } from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { RatingBadge, MetaDivider } from "@/components/RatingBadge";
import { CATEGORY_LABELS } from "@/lib/i18n";
import { MediaItem } from "@/types/media";

export function SearchModal() {
  const {
    profile,
    showSearchModal,
    setShowSearchModal,
    setSelectedDetailItem,
    addDynamicMediaItem,
  } = useKinora();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const locale = profile.locale;

  useEffect(() => {
    if (showSearchModal) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery("");
      setResults([]);
    }
  }, [showSearchModal]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data.items ?? []);
        }
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [query]);

  if (!showSearchModal) return null;

  const handleSelect = (item: MediaItem) => {
    addDynamicMediaItem(item);
    setShowSearchModal(false);
    setSelectedDetailItem(item);
  };

  return (
    <div
      onClick={() => setShowSearchModal(false)}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-16 backdrop-blur-xl sm:pt-24"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel w-full max-w-2xl overflow-hidden rounded-3xl animate-fade-up"
      >
        {/* Search Input Row */}
        <div className="flex items-center gap-3 border-b border-[#f2efe9]/10 px-5 py-4">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#8fa689]" />
          ) : (
            <Search className="h-4 w-4 text-[#a39e93]" strokeWidth={1.6} />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              locale === "th"
                ? "ค้นหาหนัง ซีรีส์ หรืออนิเมะได้ทั้งโลก (TMDB + AniList)..."
                : "Search any movie, series, or anime worldwide (TMDB + AniList)..."
            }
            className="flex-1 bg-transparent text-[15px] text-[#f2efe9] placeholder-[#a39e93]/65 outline-none"
          />
          <button
            type="button"
            onClick={() => setShowSearchModal(false)}
            className="rounded-full p-1.5 text-[#a39e93] hover:bg-[#f2efe9]/10 hover:text-[#f2efe9]"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[65vh] overflow-y-auto p-3">
          {query.trim().length < 2 ? (
            <div className="px-4 py-10 text-center text-[13px] text-[#a39e93]">
              {locale === "th"
                ? "พิมพ์อย่างน้อย 2 ตัวอักษร เพื่อค้นหาสดจากคลัง TMDB และ AniList ทั่วโลก"
                : "Type at least 2 characters to search live across TMDB & AniList."}
            </div>
          ) : !loading && results.length === 0 ? (
            <div className="px-4 py-10 text-center text-[13px] text-[#a39e93]">
              {locale === "th"
                ? `ไม่พบเรื่องที่ตรงกับ "${query}"`
                : `No titles found for "${query}"`}
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item)}
                  className="flex w-full items-center gap-3.5 rounded-2xl p-2.5 text-left transition hover:bg-[#f2efe9]/[0.07]"
                >
                  <img
                    src={item.posterUrl}
                    alt={item.titleEn}
                    className="h-16 w-11 shrink-0 rounded-lg border border-[#f2efe9]/10 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium text-[#f2efe9]">
                      {locale === "th" ? item.titleTh : item.titleEn}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-[#a39e93] tabular-nums">
                      <span>{CATEGORY_LABELS[item.category][locale]}</span>
                      <MetaDivider className="!h-2.5" />
                      <span>{item.releaseYear}</span>
                      <MetaDivider className="!h-2.5" />
                      <RatingBadge item={item} className="!py-0 !text-[10px]" />
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#a39e93]" strokeWidth={1.6} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
