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
    <div className="glass-panel fixed bottom-20 right-4 z-40 w-[332px] max-w-[calc(100vw-2rem)] rounded-2xl p-4 md:bottom-6 animate-fade-up">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <img
            src={pendingFeedbackItem.posterUrl}
            alt={title}
            className="h-12 w-9 rounded-lg border border-[#f2efe9]/10 object-cover"
          />
          <div>
            <p className="text-[11px] font-medium text-[#a39e93]">{t.promptTitle}</p>
            <p className="line-clamp-1 text-[13px] font-medium text-[#f2efe9]">{title}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={dismissFeedbackPrompt}
          className="rounded-full p-1 text-[#a39e93] hover:bg-[#f2efe9]/10 hover:text-[#f2efe9]"
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.6} />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => {
            toggleFavorite(pendingFeedbackItem.id);
            dismissFeedbackPrompt();
          }}
          className="glass-btn-primary flex items-center justify-center gap-1 rounded-xl py-2 text-[12px] font-medium"
        >
          <Heart className="h-3.5 w-3.5" strokeWidth={1.6} />
          Favorite
        </button>
        <button
          type="button"
          onClick={() => {
            markWatched(pendingFeedbackItem.id);
            dismissFeedbackPrompt();
          }}
          className="glass-pill flex items-center justify-center gap-1 rounded-xl py-2 text-[12px] font-medium text-[#f2efe9]"
        >
          <ThumbsUp className="h-3.5 w-3.5" strokeWidth={1.6} />
          Like
        </button>
        <button
          type="button"
          onClick={() => {
            markNotInterested(pendingFeedbackItem.id);
            dismissFeedbackPrompt();
          }}
          className="glass-pill flex items-center justify-center gap-1 rounded-xl py-2 text-[12px] font-medium text-[#a39e93] hover:text-[#f2efe9]"
        >
          <ThumbsDown className="h-3.5 w-3.5" strokeWidth={1.6} />
          Pass
        </button>
      </div>
    </div>
  );
}
