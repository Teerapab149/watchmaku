"use client";

import React, { useState } from "react";
import { X, Sparkles, CheckCircle2 } from "lucide-react";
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-[#141419] p-6 shadow-2xl ring-1 ring-white/12 animate-fade-up">
        <button
          type="button"
          onClick={() => setShowAuthModal(false)}
          className="absolute right-4 top-4 rounded-full p-2 text-zinc-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E5484D] text-white">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-lg font-bold text-white">{t.syncAccountTitle}</h3>
            <p className="text-xs text-zinc-400">{BRAND.name} Account</p>
          </div>
        </div>

        <p className="mb-5 rounded-2xl bg-white/[0.04] p-3.5 text-xs leading-relaxed text-zinc-300 ring-1 ring-white/8">
          <CheckCircle2 className="mr-1.5 inline h-4 w-4 text-emerald-400" />
          {t.syncAccountDesc}
        </p>

        <button
          type="button"
          onClick={() => signInDemo("Maru Cinema", "maru@kinora.app")}
          className="mb-4 flex w-full items-center justify-center gap-2.5 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200"
        >
          {locale === "th" ? "เข้าสู่ระบบด่วนด้วย Google (Demo)" : "Continue with Google (Demo)"}
        </button>

        <div className="my-4 flex items-center gap-3 text-xs text-zinc-500">
          <div className="h-px flex-1 bg-white/10" />
          <span>{locale === "th" ? "หรือใช้อีเมล" : "or email"}</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={locale === "th" ? "ชื่อแสดงผล (เช่น Maru)" : "Display Name"}
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-[#E5484D] py-3 text-sm font-semibold text-white transition hover:bg-[#f2555a]"
          >
            {UI_TEXT[locale].common.signIn}
          </button>
        </form>
      </div>
    </div>
  );
}
