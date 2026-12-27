"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Home, Dices, Clapperboard, Bookmark } from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { BRAND } from "@/lib/brand";
import { UI_TEXT } from "@/lib/i18n";

export function Navbar() {
  const pathname = usePathname();
  const { profile, setLocale, setShowAuthModal } = useKinora();
  const [scrolled, setScrolled] = useState(false);

  const locale = profile.locale;
  const t = UI_TEXT[locale];
  const isReels = pathname === "/reels";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navItems = [
    { href: "/", label: t.nav.home, icon: Home },
    { href: "/spin", label: t.nav.spin, icon: Dices },
    { href: "/reels", label: t.nav.reels, icon: Clapperboard },
    { href: "/library", label: t.nav.library, icon: Bookmark },
  ];

  return (
    <>
      {/* Single-Layer Full-Width Frosted Bar — ZERO nested double-glass boxes */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          scrolled && !isReels
            ? "border-b border-white/[0.08] bg-[#060608]/78 backdrop-blur-2xl"
            : "border-b border-transparent bg-gradient-to-b from-[#060608]/75 to-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          {/* Brand Wordmark */}
          <Link href="/" className="flex w-[120px] items-center gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10">
              <span className="h-2 w-2 rounded-full bg-white" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-white">
              {BRAND.name}
            </span>
          </Link>

          {/* Center Nav: Pure Text + Single Magnetic Sliding Indicator (Fixed Widths -> Zero Layout Shift) */}
          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex w-[104px] items-center justify-center rounded-full py-1.5 text-[13px] font-medium transition-colors ${
                    active ? "text-white" : "text-white/55 hover:text-white/85"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="maku-main-nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full border border-white/16 bg-white/[0.12] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                    />
                  )}
                  <span className="relative z-10 whitespace-nowrap">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: Tactile TH | EN Switch + Fixed-Width Sign In */}
          <div className="flex items-center justify-end gap-3">
            {/* Tactile Sliding Language Toggle Switch */}
            <button
              type="button"
              onClick={() => setLocale(locale === "th" ? "en" : "th")}
              aria-label="Toggle language"
              className="relative flex h-8 w-[76px] shrink-0 items-center rounded-full border border-white/14 bg-white/[0.06] p-[3px]"
            >
              <motion.span
                layout
                transition={{ type: "spring", stiffness: 500, damping: 34 }}
                className={`absolute bottom-[3px] top-[3px] w-[34px] rounded-full bg-[#f5f5f7] shadow-sm ${
                  locale === "th" ? "left-[3px]" : "left-[37px]"
                }`}
              />
              <span
                className={`relative z-10 w-1/2 text-center text-[11px] font-semibold transition-colors ${
                  locale === "th" ? "text-[#060608]" : "text-white/55"
                }`}
              >
                TH
              </span>
              <span
                className={`relative z-10 w-1/2 text-center text-[11px] font-semibold transition-colors ${
                  locale === "en" ? "text-[#060608]" : "text-white/55"
                }`}
              >
                EN
              </span>
            </button>

            {profile.isAuthenticated ? (
              <Link
                href="/library"
                className="flex h-8 w-[108px] shrink-0 items-center justify-center gap-2 rounded-full border border-white/14 bg-white/[0.06] px-2.5 text-[12px] font-medium text-white transition hover:bg-white/14"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-[10px] font-semibold">
                  {profile.avatarInitials}
                </span>
                <span className="truncate">{profile.displayName}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="flex h-8 w-[104px] shrink-0 items-center justify-center rounded-full border border-white/14 bg-white/[0.06] text-[12px] font-medium text-white/90 transition hover:bg-white/14"
              >
                {t.common.signIn}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Floating Single-Layer Glass Bottom Dock */}
      <nav className="fixed inset-x-4 bottom-3 z-40 md:hidden">
        <div className="glass-surface grid h-14 grid-cols-4 rounded-2xl px-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium transition ${
                  active ? "text-white" : "text-white/45 hover:text-white/75"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
