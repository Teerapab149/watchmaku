"use client";

import React, { useState } from "react";
import { X, Check } from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { BRAND } from "@/lib/brand";
import { UI_TEXT } from "@/lib/i18n";

export function AuthModal() {
  const { profile, showAuthModal, setShowAuthModal, signInDemo } = useKinora();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const locale = profile.locale;
  const t = UI_TEXT[locale].library;

  if (!showAuthModal) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    signInDemo(name || email.split("@")[0], email.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-2xl">
      <div className="glass-panel relative w-full max-w-md overflow-hidden rounded-3xl p-6 animate-fade-up">
        <button
          type="button"
          onClick={() => setShowAuthModal(false)}
          className="absolute right-4 top-4 rounded-full p-2 text-white/50 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>

        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10">
            <span className="h-2.5 w-2.5 rounded-full bg-white" />
          </span>
          <div>
            <h3 className="text-base font-semibold text-white">{t.syncAccountTitle}</h3>
            <p className="text-[12px] text-white/45">{BRAND.name}</p>
          </div>
        </div>

        <p className="mb-5 flex items-start gap-2 rounded-2xl border border-white/8 bg-white/[0.03] p-3.5 text-[12px] leading-relaxed text-white/65">
          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white/80" strokeWidth={2} />
          <span>{t.syncAccountDesc}</span>
        </p>

        <button
          type="button"
          onClick={() => signInDemo("Megu", "megu@watchmaku.app")}
          className="glass-btn-primary mb-4 flex w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-[13px] font-medium"
        >
          {locale === "th" ? "เข้าสู่ระบบด่วนด้วย Google" : "Continue with Google"}
        </button>

        <div className="my-4 flex items-center gap-3 text-[11px] text-white/35">
          <div className="h-px flex-1 bg-white/10" />
          <span>{locale === "th" ? "หรือใช้อีเมล" : "or email"}</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={locale === "th" ? "ชื่อแสดงผล" : "Display Name"}
            className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-[13px] text-white placeholder-white/35 outline-none focus:border-white/30"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-[13px] text-white placeholder-white/35 outline-none focus:border-white/30"
          />
          <button
            type="submit"
            className="glass-pill w-full rounded-full py-2.5 text-[13px] font-medium text-white"
          >
            {UI_TEXT[locale].common.signIn}
          </button>
        </form>
      </div>
    </div>
  );
}
