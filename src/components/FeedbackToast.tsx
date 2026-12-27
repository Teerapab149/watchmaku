"use client";

import React from "react";
import { Heart, ThumbsUp, ThumbsDown, X } from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { UI_TEXT } from "@/lib/i18n";

export function FeedbackToast() {
  const {
    profile,
    pendingFeedbackItem,
    dismissFeedbackPrompt,
    toggleFavorite,
    markWatched,
    markNotInterested,
  } = useKinora();

  if (!pendingFeedbackItem) return null;
  const locale = profile.locale;
  const t = UI_TEXT[locale].feedback;
  const title = locale === "th" ? pendingFeedbackItem.titleTh : pendingFeedbackItem.titleEn;

  return (
    <div className="fixed bottom-20 right-4 z-40 w-[340px] max-w-[calc(100vw-2rem)] rounded-2xl bg-[#181820]/95 p-4 shadow-2xl backdrop-blur-xl ring-1 ring-white/15 md:bottom-6 animate-fade-up">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <img
            src={pendingFeedbackItem.posterUrl}
            alt={title}
            className="h-12 w-9 rounded-lg object-cover ring-1 ring-white/10"
          />
          <div>
            <p className="text-[11px] font-medium text-[#F5B942]">{t.promptTitle}</p>
            <p className="line-clamp-1 text-sm font-bold text-white">{title}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={dismissFeedbackPrompt}
          className="rounded-full p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => {
            toggleFavorite(pendingFeedbackItem.id);
            dismissFeedbackPrompt();
          }}
          className="flex items-center justify-center gap-1 rounded-xl bg-[#E5484D]/20 py-2 text-xs font-semibold text-[#ff7b80] ring-1 ring-[#E5484D]/40 transition hover:bg-[#E5484D] hover:text-white"
        >
          <Heart className="h-3.5 w-3.5" />
          Favorite
        </button>
        <button
          type="button"
          onClick={() => {
            markWatched(pendingFeedbackItem.id);
            dismissFeedbackPrompt();
          }}
          className="flex items-center justify-center gap-1 rounded-xl bg-white/8 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
        >
          <ThumbsUp className="h-3.5 w-3.5" />
          Like
        </button>
        <button
          type="button"
          onClick={() => {
            markNotInterested(pendingFeedbackItem.id);
            dismissFeedbackPrompt();
          }}
          className="flex items-center justify-center gap-1 rounded-xl bg-white/5 py-2 text-xs font-medium text-zinc-400 transition hover:bg-white/10 hover:text-white"
        >
          <ThumbsDown className="h-3.5 w-3.5" />
          Pass
        </button>
      </div>
    </div>
  );
}
