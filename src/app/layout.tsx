import type { Metadata } from "next";
import "./globals.css";
import { BRAND } from "@/lib/brand";
import { KinoraProvider } from "@/context/KinoraContext";
import { Navbar } from "@/components/Navbar";
import { OnboardingModal } from "@/components/OnboardingModal";
import { AuthModal } from "@/components/AuthModal";
import { MediaDetailSheet } from "@/components/MediaDetailSheet";
import { FeedbackToast } from "@/components/FeedbackToast";

export const metadata: Metadata = {
  title: `${BRAND.name} — Smart Movie & Anime Randomizer`,
  description: BRAND.tagline.th,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className="min-h-screen bg-[#fafafa] text-[#171717] antialiased"
        style={{
          fontFamily: "'Plus Jakarta Sans', 'Noto Sans Thai', -apple-system, BlinkMacSystemFont, sans-serif",
        }}
      >
        {/* Ultra-subtle Karesansui Zen ripples on sunlit white canvas */}
        <svg
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-[0.045]"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <circle cx="1220" cy="200" r="190" stroke="#171717" strokeWidth="1" />
          <circle cx="1220" cy="200" r="255" stroke="#171717" strokeWidth="1" />
          <circle cx="1220" cy="200" r="320" stroke="#171717" strokeWidth="1" />
          <circle cx="160" cy="780" r="220" stroke="#171717" strokeWidth="1" />
          <circle cx="160" cy="780" r="290" stroke="#171717" strokeWidth="1" />
        </svg>

        <KinoraProvider>
          <Navbar />
          <main className="relative z-10 min-h-screen">{children}</main>
          <OnboardingModal />
          <AuthModal />
          <MediaDetailSheet />
          <FeedbackToast />
        </KinoraProvider>
      </body>
    </html>
  );
}
