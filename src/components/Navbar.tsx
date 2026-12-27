"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Home, Dices, Clapperboard, Bookmark } from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { MakuLogo } from "@/components/MakuLogo";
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
    const onScroll = () => setScrolled(window.scrollY > 12);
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
      {/* Single-Layer Pure White Frosted Glass Navbar — Zero Double-Glass */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-200 ${
          scrolled || isReels
            ? "border-b border-[#171717]/[0.08] bg-white/78 backdrop-blur-2xl"
            : "border-b border-transparent bg-white/55 backdrop-blur-xl"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          {/* Brand */}
          <Link href="/" className="flex w-[124px] items-center gap-2.5">
            <MakuLogo className="h-6 w-6 shrink-0" />
            <span className="text-[16px] font-semibold tracking-tight text-[#171717]">
              {BRAND.name}
            </span>
          </Link>

          {/* Center Nav: Fixed-Width Magnetic Sliding Frosted Pill */}
          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex w-[104px] items-center justify-center rounded-full py-1.5 text-[13px] font-medium transition-colors ${
                    active ? "text-[#171717]" : "text-[#737373] hover:text-[#171717]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="maku-main-nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full border border-[#171717]/[0.08] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.06)]"
                    />
                  )}
                  <span className="relative z-10 whitespace-nowrap">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Tactile TH | EN Switch + Fixed-Width Quiet Sign In */}
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setLocale(locale === "th" ? "en" : "th")}
              aria-label="Toggle language"
              className="relative flex h-8 w-[76px] shrink-0 items-center rounded-full border border-[#171717]/[0.09] bg-[#171717]/[0.05] p-[3px]"
            >
              <motion.span
                layout
                transition={{ type: "spring", stiffness: 500, damping: 34 }}
                className={`absolute bottom-[3px] top-[3px] w-[34px] rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.12)] ${
                  locale === "th" ? "left-[3px]" : "left-[37px]"
                }`}
              />
              <span
                className={`relative z-10 w-1/2 text-center text-[11px] font-semibold transition-colors ${
                  locale === "th" ? "text-[#171717]" : "text-[#737373]"
                }`}
              >
                TH
              </span>
              <span
                className={`relative z-10 w-1/2 text-center text-[11px] font-semibold transition-colors ${
                  locale === "en" ? "text-[#171717]" : "text-[#737373]"
                }`}
              >
                EN
              </span>
            </button>

            {profile.isAuthenticated ? (
              <Link
                href="/library"
                className="flex h-8 w-[108px] shrink-0 items-center justify-center gap-2 rounded-full border border-[#171717]/[0.1] bg-white/80 px-2.5 text-[12px] font-medium text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-white"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#171717] text-[10px] font-semibold text-white">
                  {profile.avatarInitials}
                </span>
                <span className="truncate">{profile.displayName}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="flex h-8 w-[104px] shrink-0 items-center justify-center rounded-full border border-[#171717]/[0.1] bg-white/85 text-[12px] font-medium text-[#171717] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-white"
              >
                {t.common.signIn}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Floating Frosted White Bottom Dock */}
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
                  active ? "text-[#171717]" : "text-[#737373]"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
