"use client";

import React, { useState } from "react";
import { X, Check } from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { MakuLogo } from "@/components/MakuLogo";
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-md">
      <div className="glass-panel relative w-full max-w-md overflow-hidden rounded-3xl p-6 animate-fade-up">
        <button
          type="button"
          onClick={() => setShowAuthModal(false)}
          className="absolute right-4 top-4 rounded-full p-2 text-[#737373] transition hover:bg-[#171717]/[0.06] hover:text-[#171717]"
        >
          <X className="h-4 w-4" strokeWidth={1.6} />
        </button>

        <div className="mb-5 flex items-center gap-3">
          <MakuLogo className="h-8 w-8 shrink-0" />
          <div>
            <h3 className="text-base font-medium text-[#171717]">{t.syncAccountTitle}</h3>
            <p className="text-[12px] text-[#737373]">{BRAND.name}</p>
          </div>
        </div>

        <p className="mb-5 flex items-start gap-2 rounded-2xl border border-[#171717]/[0.08] bg-[#fafafa] p-3.5 text-[12px] leading-relaxed text-[#525252]">
          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4d6b48]" strokeWidth={2} />
          <span>{t.syncAccountDesc}</span>
        </p>

        <button
          type="button"
          onClick={() => signInDemo("Megu", "megu@watchmaku.app")}
          className="glass-btn-primary mb-4 flex w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-[13px] font-medium"
        >
          {locale === "th" ? "เข้าสู่ระบบด่วนด้วย Google" : "Continue with Google"}
        </button>

        <div className="my-4 flex items-center gap-3 text-[11px] text-[#737373]">
          <div className="h-px flex-1 bg-[#171717]/10" />
          <span>{locale === "th" ? "หรือใช้อีเมล" : "or email"}</span>
          <div className="h-px flex-1 bg-[#171717]/10" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={locale === "th" ? "ชื่อแสดงผล" : "Display Name"}
            className="w-full rounded-xl border border-[#171717]/12 bg-white/85 px-4 py-2.5 text-[13px] text-[#171717] placeholder-[#737373] outline-none focus:border-[#171717]/30"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-[#171717]/12 bg-white/85 px-4 py-2.5 text-[13px] text-[#171717] placeholder-[#737373] outline-none focus:border-[#171717]/30"
          />
          <button
            type="submit"
            className="glass-pill w-full rounded-full py-2.5 text-[13px] font-medium text-[#171717]"
          >
            {UI_TEXT[locale].common.signIn}
          </button>
        </form>
      </div>
    </div>
  );
}
