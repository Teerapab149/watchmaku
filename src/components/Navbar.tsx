"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
    const onScroll = () => setScrolled(window.scrollY > 24);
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
      {/* Minimalist Floating Liquid Glass Header */}
      <header className="fixed inset-x-0 top-0 z-40 px-4 pt-3 sm:px-6">
        <div
          className={`mx-auto flex h-14 max-w-7xl items-center justify-between rounded-2xl px-4 transition-all duration-300 sm:px-5 ${
            scrolled && !isReels
              ? "glass-surface"
              : "border border-transparent bg-transparent"
          }`}
        >
          {/* Quiet Brand Wordmark (no sparkle tile) */}
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/25 bg-white/10 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-white" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-white">
              {BRAND.name}
            </span>
          </Link>

          {/* Desktop Center Glass Nav */}
          <nav className="glass-pill hidden items-center gap-1 rounded-full p-1 md:flex">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-4 py-1.5 text-[13px] font-medium transition ${
                    active
                      ? "bg-white/16 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Quiet Right Controls */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLocale(locale === "th" ? "en" : "th")}
              className="rounded-full px-2.5 py-1 text-xs font-medium text-white/65 transition hover:bg-white/10 hover:text-white"
              aria-label="Toggle language"
            >
              {locale === "th" ? "TH / EN" : "EN / TH"}
            </button>

            {profile.isAuthenticated ? (
              <Link
                href="/library"
                className="glass-pill flex items-center gap-2 rounded-full py-1 pl-1.5 pr-3 text-xs font-medium text-white"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-[11px] font-semibold text-white">
                  {profile.avatarInitials}
                </span>
                <span className="hidden sm:inline">{profile.displayName}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="glass-pill rounded-full px-3.5 py-1.5 text-xs font-medium text-white"
              >
                {t.common.signIn}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Floating Glass Bottom Dock */}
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
