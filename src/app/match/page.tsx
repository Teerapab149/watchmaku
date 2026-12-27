"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion, useMotionValue, useTransform, PanInfo } from "framer-motion";
import {
  Heart,
  X,
  Share2,
  Check,
  RotateCcw,
  Users,
  ArrowUpRight,
  Play,
} from "lucide-react";
import { useKinora } from "@/context/KinoraContext";
import { scoreCatalogItems } from "@/lib/recommender";
import { SlidingTabs } from "@/components/SlidingTabs";
import { RatingBadge, MetaDivider } from "@/components/RatingBadge";
import { ProviderIcon } from "@/components/ProviderIcon";
import { CATEGORY_LABELS, UI_TEXT, getGenreLabel } from "@/lib/i18n";
import { MediaCategory, MediaItem } from "@/types/media";

function MatchRoomInner() {
  const searchParams = useSearchParams();
  const {
    catalog,
    profile,
    interactions,
    tasteProfile,
    setSelectedDetailItem,
    recordOutboundWatch,
  } = useKinora();

  const locale = profile.locale;
  const t = UI_TEXT[locale];

  const [category, setCategory] = useState<"all" | MediaCategory>("all");
  const [phase, setPhase] = useState<"p1" | "handoff" | "p2" | "result">("p1");
  const [deckIds, setDeckIds] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [p1Likes, setP1Likes] = useState<string[]>([]);
  const [p2Likes, setP2Likes] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  // Check if opened via a shared invite link (?deck=id1,id2&p1=id1)
  useEffect(() => {
    const deckParam = searchParams.get("deck");
    const p1Param = searchParams.get("p1");
    if (deckParam && p1Param) {
      const parsedDeck = deckParam.split(",").filter(Boolean);
      const parsedP1 = p1Param.split(",").filter(Boolean);
      if (parsedDeck.length > 0) {
        setDeckIds(parsedDeck);
        setP1Likes(parsedP1);
        setPhase("p2");
        setIndex(0);
      }
    }
  }, [searchParams]);

  // Build fresh 10-card deck when starting as Player 1
  const generatedDeck = useMemo(() => {
    const filtered = catalog.filter(
      (m) =>
        (category === "all" || m.category === category) &&
        interactions[m.id]?.status !== "not_interested"
    );
    const scored = scoreCatalogItems(filtered, tasteProfile, profile, [], 0);
    return scored.slice(0, 10).map((s) => s.item.id);
  }, [catalog, category, interactions, tasteProfile, profile]);

  const activeDeckIds = deckIds.length > 0 ? deckIds : generatedDeck;
  const catalogMap = useMemo(
    () => new Map(catalog.map((m) => [m.id, m])),
    [catalog]
  );

  const deckItems: MediaItem[] = useMemo(
    () =>
      activeDeckIds
        .map((id) => catalogMap.get(id))
        .filter((m): m is MediaItem => Boolean(m)),
    [activeDeckIds, catalogMap]
  );

  const currentCard = deckItems[index] ?? null;

  const matchedItems = useMemo(() => {
    const p1Set = new Set(p1Likes);
    return p2Likes
      .filter((id) => p1Set.has(id))
      .map((id) => catalogMap.get(id))
      .filter((m): m is MediaItem => Boolean(m));
  }, [p1Likes, p2Likes, catalogMap]);

  const handleSwipe = (dir: "left" | "right") => {
    if (!currentCard) return;
    if (deckIds.length === 0) setDeckIds(activeDeckIds);

    if (dir === "right") {
      if (phase === "p1") {
        setP1Likes((prev) => [...prev, currentCard.id]);
      } else if (phase === "p2") {
        setP2Likes((prev) => [...prev, currentCard.id]);
      }
    }

    if (index + 1 >= deckItems.length) {
      setPhase(phase === "p1" ? "handoff" : "result");
      setIndex(0);
    } else {
      setIndex((i) => i + 1);
    }
  };

  const resetRoom = () => {
    setDeckIds([]);
    setP1Likes([]);
    setP2Likes([]);
    setIndex(0);
    setPhase("p1");
    setCopied(false);
  };

  const shareUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    const d = (deckIds.length ? deckIds : activeDeckIds).join(",");
    const p = p1Likes.join(",");
    return `${window.location.origin}/match?deck=${encodeURIComponent(d)}&p1=${encodeURIComponent(p)}`;
  }, [deckIds, activeDeckIds, p1Likes]);

  const copyShareLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen w-full px-4 pb-28 pt-24 sm:px-6 lg:px-10 xl:px-14 md:pb-16">
      <div className="mx-auto max-w-3xl">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-1 flex items-center gap-2 text-[12px] font-medium text-[#8fa689]">
              <Users className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>
                {locale === "th" ? "ดูด้วยกัน (Match Together)" : "Watch Together"}
              </span>
            </div>
            <h1 className="text-2xl font-medium tracking-tight text-[#f2efe9] sm:text-3xl">
              {locale === "th"
                ? "ปัดเลือกเรื่องที่ใจตรงกัน"
                : "Swipe until you both match"}
            </h1>
            <p className="mt-1 text-[13px] text-[#a39e93]">
              {locale === "th"
                ? "ปัดขวาเรื่องที่อยากดู แล้วส่งลิงก์ให้แฟนหรือเพื่อนปัดชุดเดียวกัน — เรื่องที่ใจตรงกันจะโผล่ทันที"
                : "Swipe right on what you want to watch, then share the link with your partner or friend."}
            </p>
          </div>

          {phase === "p1" && index === 0 && (
            <SlidingTabs
              layoutId="match-cat-tabs"
              activeId={category}
              onChange={(c) => {
                setCategory(c);
                setDeckIds([]);
              }}
              itemMinWidthClass="min-w-[76px]"
              items={[
                { id: "all", label: t.common.all },
                { id: "movie", label: CATEGORY_LABELS.movie[locale] },
                { id: "series", label: CATEGORY_LABELS.series[locale] },
                { id: "anime", label: CATEGORY_LABELS.anime[locale] },
              ]}
            />
          )}
        </div>

        {/* SWIPE STAGE (Player 1 or Player 2) */}
        {(phase === "p1" || phase === "p2") && currentCard && (
          <div className="mt-8 flex flex-col items-center">
            <div className="mb-4 flex w-full max-w-[380px] items-center justify-between text-[12px] text-[#a39e93] tabular-nums">
              <span className="font-medium text-[#f2efe9]">
                {phase === "p1"
                  ? locale === "th"
                    ? "คนที่ 1 กำลังเลือก"
                    : "Player 1 picking"
                  : locale === "th"
                    ? "คนที่ 2 กำลังเลือก"
                    : "Player 2 picking"}
              </span>
              <span>
                {index + 1} / {deckItems.length}
              </span>
            </div>

            <SwipeableCard
              key={`${phase}-${currentCard.id}`}
              item={currentCard}
              locale={locale}
              onSwipe={handleSwipe}
              onOpenDetail={() => setSelectedDetailItem(currentCard)}
            />

            {/* Tactile Action Buttons */}
            <div className="mt-6 flex items-center gap-5">
              <button
                type="button"
                onClick={() => handleSwipe("left")}
                aria-label="Pass"
                className="glass-pill flex h-14 w-14 items-center justify-center rounded-full text-[#a39e93] transition hover:text-[#f2efe9] active:scale-90"
              >
                <X className="h-6 w-6" strokeWidth={1.6} />
              </button>

              <button
                type="button"
                onClick={() => setSelectedDetailItem(currentCard)}
                aria-label="Play trailer"
                className="glass-pill flex h-11 w-11 items-center justify-center rounded-full text-[#f2efe9]"
              >
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={() => handleSwipe("right")}
                aria-label="Like"
                className="glass-btn-primary flex h-14 w-14 items-center justify-center rounded-full transition active:scale-90"
              >
                <Heart className="h-6 w-6 fill-current" strokeWidth={1.6} />
              </button>
            </div>
          </div>
        )}

        {/* HANDOFF SCREEN (Share Link OR Pass Device to Player 2) */}
        {phase === "handoff" && (
          <div className="glass-panel mt-8 space-y-6 rounded-3xl p-7 text-center animate-fade-up">
            <div>
              <p className="text-[12px] font-medium text-[#8fa689]">
                {locale === "th"
                  ? `คนที่ 1 เลือกไว้ ${p1Likes.length} เรื่อง`
                  : `Player 1 liked ${p1Likes.length} titles`}
              </p>
              <h2 className="mt-2 text-2xl font-medium text-[#f2efe9]">
                {locale === "th"
                  ? "ถึงตาแฟนหรือเพื่อนของคุณแล้ว"
                  : "Now it's your partner's turn"}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-[13px] text-[#a39e93]">
                {locale === "th"
                  ? "ส่งลิงก์ด้านล่างให้เพื่อนเปิดบนมือถือของเขา หรือกดส่งต่อเครื่องนี้ให้ปัดต่อได้เลย"
                  : "Send the invite link to their phone, or pass this device to swipe the exact same deck."}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={copyShareLink}
                className="glass-btn-primary flex items-center gap-2 rounded-full px-6 py-3 text-[13px] font-medium"
              >
                {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                <span>
                  {copied
                    ? locale === "th"
                      ? "คัดลอกลิงก์แล้ว!"
                      : "Invite link copied!"
                    : locale === "th"
                      ? "คัดลอกลิงก์ส่งให้เพื่อน"
                      : "Copy invite link"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIndex(0);
                  setPhase("p2");
                }}
                className="glass-pill rounded-full px-6 py-3 text-[13px] font-medium text-[#f2efe9]"
              >
                {locale === "th" ? "ปัดต่อบนเครื่องนี้เลย" : "Pass device to Player 2"}
              </button>
            </div>
          </div>
        )}

        {/* MATCH RESULTS SCREEN */}
        {phase === "result" && (
          <div className="mt-8 space-y-6 animate-fade-up">
            <div className="glass-panel rounded-3xl p-6 text-center">
              <p className="text-[12px] font-medium text-[#8fa689]">
                {matchedItems.length > 0
                  ? locale === "th"
                    ? `ใจตรงกัน ${matchedItems.length} เรื่อง!`
                    : `You matched on ${matchedItems.length} titles!`
                  : locale === "th"
                    ? "รอบนี้ยังไม่ตรงกัน"
                    : "No overlap this round"}
              </p>
              <h2 className="mt-1 text-2xl font-medium text-[#f2efe9]">
                {matchedItems.length > 0
                  ? locale === "th"
                    ? "คืนนี้ดูเรื่องนี้กันเลย"
                    : "Tonight's winning picks"
                  : locale === "th"
                    ? "ลองสุ่มชุดใหม่แล้วปัดกันอีกรอบนะ"
                    : "Try a fresh deck and swipe again"}
              </h2>
              <button
                type="button"
                onClick={resetRoom}
                className="glass-pill mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-medium text-[#f2efe9]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{locale === "th" ? "เริ่มรอบใหม่" : "Start new round"}</span>
              </button>
            </div>

            {matchedItems.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                {matchedItems.map((item) => (
                  <div
                    key={item.id}
                    className="glass-surface flex gap-4 overflow-hidden rounded-2xl p-3.5"
                  >
                    <img
                      src={item.posterUrl}
                      alt={item.titleEn}
                      onClick={() => setSelectedDetailItem(item)}
                      className="h-32 w-22 shrink-0 cursor-pointer rounded-xl object-cover"
                    />
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <RatingBadge item={item} />
                        <h3
                          onClick={() => setSelectedDetailItem(item)}
                          className="mt-2 cursor-pointer truncate text-[15px] font-medium text-[#f2efe9] hover:underline"
                        >
                          {locale === "th" ? item.titleTh : item.titleEn}
                        </h3>
                        <p className="mt-0.5 text-[12px] text-[#a39e93]">
                          {item.releaseYear} · {item.genres.slice(0, 2).map((g) => getGenreLabel(g, locale)).join(", ")}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        {item.providersTH.slice(0, 2).map((p) => (
                          <a
                            key={p.id}
                            href={p.watchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => recordOutboundWatch(item.id)}
                            className="glass-pill inline-flex items-center gap-1 rounded-full py-1 pl-1 pr-2.5 text-[11px] text-[#f2efe9]"
                          >
                            <ProviderIcon id={p.id} name={p.name} size="sm" />
                            <ArrowUpRight className="h-3 w-3 text-[#a39e93]" />
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function SwipeableCard({
  item,
  locale,
  onSwipe,
  onOpenDetail,
}: {
  item: MediaItem;
  locale: "th" | "en";
  onSwipe: (dir: "left" | "right") => void;
  onOpenDetail: () => void;
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-14, 14]);
  const likeOpacity = useTransform(x, [40, 130], [0, 1]);
  const passOpacity = useTransform(x, [-130, -40], [1, 0]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > 100) {
      onSwipe("right");
    } else if (info.offset.x < -100) {
      onSwipe("left");
    }
  };

  return (
    <motion.div
      style={{ x, rotate }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.8}
      onDragEnd={handleDragEnd}
      className="relative aspect-[3/4] w-full max-w-[380px] cursor-grab overflow-hidden rounded-[28px] border border-[#f2efe9]/14 bg-[#141412] shadow-[0_28px_70px_-24px_rgba(0,0,0,0.9)] active:cursor-grabbing"
    >
      <img
        src={item.posterUrl}
        alt={item.titleEn}
        draggable={false}
        className="h-full w-full select-none object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0a09] via-[#0a0a09]/25 to-transparent" />

      {/* Drag Stamp Indicators */}
      <motion.div
        style={{ opacity: likeOpacity }}
        className="pointer-events-none absolute left-5 top-5 rounded-full border border-[#8fa689] bg-[#8fa689]/25 px-4 py-1.5 text-xs font-semibold tracking-wider text-[#f2efe9] backdrop-blur-md"
      >
        WATCH
      </motion.div>
      <motion.div
        style={{ opacity: passOpacity }}
        className="pointer-events-none absolute right-5 top-5 rounded-full border border-[#f2efe9]/30 bg-[#0a0a09]/65 px-4 py-1.5 text-xs font-semibold tracking-wider text-[#a39e93] backdrop-blur-md"
      >
        PASS
      </motion.div>

      <div className="absolute right-4 top-4">
        <RatingBadge item={item} />
      </div>

      <div
        onClick={onOpenDetail}
        className="absolute inset-x-4 bottom-4 cursor-pointer rounded-2xl border border-[#f2efe9]/12 bg-[#0a0a09]/75 p-4 backdrop-blur-xl"
      >
        <div className="flex items-center gap-2 text-[11px] text-[#a39e93] tabular-nums">
          <span>{CATEGORY_LABELS[item.category][locale]}</span>
          <MetaDivider className="!h-2.5" />
          <span>{item.releaseYear}</span>
          <MetaDivider className="!h-2.5" />
          <span className="truncate">
            {item.genres.slice(0, 2).map((g) => getGenreLabel(g, locale)).join(", ")}
          </span>
        </div>
        <h2 className="mt-1 truncate text-lg font-medium text-[#f2efe9]">
          {locale === "th" ? item.titleTh : item.titleEn}
        </h2>
        <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-[#f2efe9]/70">
          {locale === "th" ? item.synopsisTh : item.synopsisEn}
        </p>
      </div>
    </motion.div>
  );
}

export default function MatchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a09]" />}>
      <MatchRoomInner />
    </Suspense>
  );
}
