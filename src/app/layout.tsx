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
    <html lang="th" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className="min-h-screen bg-[#0b0b0e] text-[#f5f5f7] antialiased"
        style={{
          fontFamily: "'Plus Jakarta Sans', 'Noto Sans Thai', -apple-system, BlinkMacSystemFont, sans-serif",
        }}
      >
        <KinoraProvider>
          <Navbar />
          <main className="min-h-screen">{children}</main>
          <OnboardingModal />
          <AuthModal />
          <MediaDetailSheet />
          <FeedbackToast />
        </KinoraProvider>
      </body>
    </html>
  );
}
