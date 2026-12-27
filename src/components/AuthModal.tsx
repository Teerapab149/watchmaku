"use client";

import React, { useState } from "react";
import { X, Check, Loader2 } from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { MakuLogo } from "@/components/MakuLogo";
import { BRAND } from "@/lib/brand";
import { UI_TEXT } from "@/lib/i18n";

export function AuthModal() {
  const {
    profile,
    showAuthModal,
    setShowAuthModal,
    signInWithSupabaseEmail,
    signInWithSupabaseGoogle,
    supabaseEnabled,
  } = useKinora();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const locale = profile.locale;
  const t = UI_TEXT[locale].library;

  if (!showAuthModal) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    setErrorMsg(null);
    setSubmitting(true);
    const res = await signInWithSupabaseEmail(
      email.trim(),
      password,
      mode === "signup",
      name.trim() || undefined
    );
    setSubmitting(false);
    if (res.error) setErrorMsg(res.error);
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    const res = await signInWithSupabaseGoogle();
    setSubmitting(false);
    if (res.error) setErrorMsg(res.error);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xl">
      <div className="glass-panel relative w-full max-w-md overflow-hidden rounded-3xl p-6 animate-fade-up">
        <button
          type="button"
          onClick={() => setShowAuthModal(false)}
          className="absolute right-4 top-4 rounded-full p-2 text-[#a39e93] transition hover:bg-[#f2efe9]/10 hover:text-[#f2efe9]"
        >
          <X className="h-4 w-4" strokeWidth={1.6} />
        </button>

        <div className="mb-5 flex items-center gap-3">
          <MakuLogo className="h-8 w-8 shrink-0" />
          <div>
            <h3 className="text-base font-medium text-[#f2efe9]">
              {t.syncAccountTitle}
            </h3>
            <p className="text-[12px] text-[#a39e93]">
              {BRAND.name} · {supabaseEnabled ? "Supabase Cloud Auth" : "Local Mode"}
            </p>
          </div>
        </div>

        <p className="mb-5 flex items-start gap-2 rounded-2xl border border-[#f2efe9]/10 bg-[#f2efe9]/[0.03] p-3.5 text-[12px] leading-relaxed text-[#a39e93]">
          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8fa689]" strokeWidth={2} />
          <span>{t.syncAccountDesc}</span>
        </p>

        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogle}
          className="glass-btn-primary mb-4 flex w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-[13px] font-medium disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {locale === "th" ? "เข้าสู่ระบบด้วย Google" : "Continue with Google"}
        </button>

        <div className="my-4 flex items-center gap-3 text-[11px] text-[#a39e93]/70">
          <div className="h-px flex-1 bg-[#f2efe9]/10" />
          <span>{locale === "th" ? "หรือใช้อีเมล" : "or email"}</span>
          <div className="h-px flex-1 bg-[#f2efe9]/10" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === "signup" && (
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={locale === "th" ? "ชื่อแสดงผล" : "Display Name"}
              className="w-full rounded-xl border border-[#f2efe9]/12 bg-[#f2efe9]/[0.04] px-4 py-2.5 text-[13px] text-[#f2efe9] placeholder-[#a39e93]/70 outline-none focus:border-[#f2efe9]/30"
            />
          )}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-[#f2efe9]/12 bg-[#f2efe9]/[0.04] px-4 py-2.5 text-[13px] text-[#f2efe9] placeholder-[#a39e93]/70 outline-none focus:border-[#f2efe9]/30"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={locale === "th" ? "รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)" : "Password (min 6 chars)"}
            className="w-full rounded-xl border border-[#f2efe9]/12 bg-[#f2efe9]/[0.04] px-4 py-2.5 text-[13px] text-[#f2efe9] placeholder-[#a39e93]/70 outline-none focus:border-[#f2efe9]/30"
          />

          {errorMsg && (
            <p className="rounded-xl border border-[#d4b475]/30 bg-[#d4b475]/10 px-3 py-2 text-[12px] text-[#d4b475]">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="glass-pill w-full rounded-full py-2.5 text-[13px] font-medium text-[#f2efe9] disabled:opacity-60"
          >
            {mode === "signin"
              ? UI_TEXT[locale].common.signIn
              : locale === "th"
                ? "สมัครสมาชิก"
                : "Create Account"}
          </button>
        </form>

        <div className="mt-4 text-center text-[12px] text-[#a39e93]">
          <button
            type="button"
            onClick={() => {
              setMode((m) => (m === "signin" ? "signup" : "signin"));
              setErrorMsg(null);
            }}
            className="underline decoration-[#f2efe9]/30 underline-offset-4 hover:text-[#f2efe9]"
          >
            {mode === "signin"
              ? locale === "th"
                ? "ยังไม่มีบัญชี? สมัครสมาชิกใหม่"
                : "New to Maku? Create an account"
              : locale === "th"
                ? "มีบัญชีอยู่แล้ว? เข้าสู่ระบบ"
                : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}
