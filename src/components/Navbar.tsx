"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Home, Dices, Clapperboard, Bookmark, Search, Users } from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { MakuLogo } from "@/components/MakuLogo";
import { BRAND } from "@/lib/brand";
import { UI_TEXT } from "@/lib/i18n";

export function Navbar() {
  const pathname = usePathname();
  const { profile, setLocale, setShowAuthModal, setShowSearchModal } = useKinora();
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
    { href: "/reels", label: locale === "th" ? "Reels" : "Reels", icon: Clapperboard },
    { href: "/match", label: locale === "th" ? "ดูด้วยกัน" : "Match", icon: Users },
    { href: "/library", label: t.nav.library, icon: Bookmark },
  ];

  return (
    <>
      {/* Full-Viewport Single-Layer Yin-Yang Smoked Shoji Navbar */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          scrolled && !isReels
            ? "border-b border-[#f2efe9]/[0.08] bg-[#0a0a09]/82 backdrop-blur-2xl"
            : "border-b border-transparent bg-gradient-to-b from-[#0a0a09]/80 via-[#0a0a09]/35 to-transparent"
        }`}
      >
        <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-10 xl:px-14">
          {/* Left: Maku Iconic Brand */}
          <Link href="/" className="flex w-[124px] items-center gap-2.5">
            <MakuLogo className="h-6 w-6 shrink-0" />
            <span className="text-[16px] font-medium tracking-[0.03em] text-[#f2efe9]">
              {BRAND.name}
            </span>
          </Link>

          {/* Center: Fixed-Width Magnetic Sliding Nav (Zero Layout Shift on TH <-> EN) */}
          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex w-[92px] items-center justify-center rounded-full py-1.5 text-[13px] font-medium transition-colors ${
                    active ? "text-[#0a0a09]" : "text-[#a39e93] hover:text-[#f2efe9]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="maku-main-nav-pill"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#f2efe9] shadow-[0_2px_12px_rgba(0,0,0,0.4)]"
                    />
                  )}
                  <span className="relative z-10 whitespace-nowrap">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Global Search (Cmd+K) + Tactile TH|EN Switch + Fixed Sign In */}
          <div className="flex items-center justify-end gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setShowSearchModal(true)}
              aria-label="Global Search"
              className="flex h-8 items-center gap-2 rounded-full border border-[#f2efe9]/12 bg-[#f2efe9]/[0.05] px-2.5 text-[12px] text-[#a39e93] transition hover:border-[#f2efe9]/25 hover:text-[#f2efe9] sm:px-3"
            >
              <Search className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="hidden lg:inline">
                {locale === "th" ? "ค้นหาทั่วโลก" : "Search"}
              </span>
              <span className="keycap hidden lg:inline-flex">⌘K</span>
            </button>

            {/* Tactile TH | EN Toggle Switch */}
            <button
              type="button"
              onClick={() => setLocale(locale === "th" ? "en" : "th")}
              aria-label="Toggle language"
              className="relative flex h-8 w-[74px] shrink-0 items-center rounded-full border border-[#f2efe9]/12 bg-[#f2efe9]/[0.05] p-[3px]"
            >
              <motion.span
                layout
                transition={{ type: "spring", stiffness: 460, damping: 34 }}
                className={`absolute bottom-[3px] top-[3px] w-[33px] rounded-full bg-[#f2efe9] shadow-sm ${
                  locale === "th" ? "left-[3px]" : "left-[36px]"
                }`}
              />
              <span
                className={`relative z-10 w-1/2 text-center text-[11px] font-semibold transition-colors ${
                  locale === "th" ? "text-[#0a0a09]" : "text-[#a39e93]"
                }`}
              >
                TH
              </span>
              <span
                className={`relative z-10 w-1/2 text-center text-[11px] font-semibold transition-colors ${
                  locale === "en" ? "text-[#0a0a09]" : "text-[#a39e93]"
                }`}
              >
                EN
              </span>
            </button>

            {profile.isAuthenticated ? (
              <Link
                href="/library"
                className="flex h-8 w-[104px] shrink-0 items-center justify-center gap-2 rounded-full border border-[#f2efe9]/12 bg-[#f2efe9]/[0.06] px-2.5 text-[12px] font-medium text-[#f2efe9] transition hover:bg-[#f2efe9]/12"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#8fa689] text-[10px] font-semibold text-[#0a0a09]">
                  {profile.avatarInitials}
                </span>
                <span className="truncate">{profile.displayName}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="flex h-8 w-[96px] shrink-0 items-center justify-center rounded-full border border-[#f2efe9]/14 bg-[#f2efe9]/[0.06] text-[12px] font-medium text-[#f2efe9] transition hover:bg-[#f2efe9]/14"
              >
                {t.common.signIn}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Floating Smoked Shoji Bottom Dock (Safe-Area Responsive) */}
      <nav className="fixed inset-x-3 bottom-3 z-40 pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="glass-surface grid h-14 grid-cols-5 rounded-2xl px-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium transition ${
                  active ? "text-[#f2efe9]" : "text-[#a39e93]"
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] ${active ? "text-[#8fa689]" : ""}`}
                  strokeWidth={1.6}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
