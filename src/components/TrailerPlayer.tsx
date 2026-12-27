"use client";

import React, { useEffect, useRef, useState } from "react";
import { Play, Volume2, VolumeX } from "lucide-react";

interface TrailerPlayerProps {
  youtubeId: string;
  backdropUrl: string;
  posterUrl: string;
  title: string;
  accentColor?: string;
  autoPlay?: boolean;
  muted?: boolean;
  onToggleMute?: () => void;
  onHalfWatched?: () => void;
  className?: string;
  aspect?: "video" | "fill";
}

export function TrailerPlayer({
  youtubeId,
  backdropUrl,
  posterUrl,
  title,
  accentColor = "#E5484D",
  autoPlay = false,
  muted = false,
  onToggleMute,
  onHalfWatched,
  className = "",
  aspect = "video",
}: TrailerPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(autoPlay && Boolean(youtubeId));
  const [imgError, setImgError] = useState(false);
  const firedSignalRef = useRef(false);

  useEffect(() => {
    setIsPlaying(autoPlay && Boolean(youtubeId));
    setImgError(false);
    firedSignalRef.current = false;
  }, [youtubeId, autoPlay]);

  // Simulate YouTube-style implicit signal: watching trailer for 10+ seconds
  useEffect(() => {
    if (!isPlaying || !onHalfWatched || firedSignalRef.current) return;
    const timer = setTimeout(() => {
      if (!firedSignalRef.current) {
        firedSignalRef.current = true;
        onHalfWatched();
      }
    }, 10000);
    return () => clearTimeout(timer);
  }, [isPlaying, onHalfWatched]);

  const fallbackImg = imgError
    ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`
    : backdropUrl || posterUrl;

  const containerCls =
    aspect === "fill"
      ? `relative w-full h-full overflow-hidden bg-[#141419] ${className}`
      : `relative w-full aspect-video overflow-hidden rounded-2xl bg-[#141419] ${className}`;

  const embedSrc = youtubeId
    ? `https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=${muted ? 1 : 0}&controls=1&rel=0&modestbranding=1&playsinline=1&loop=1&playlist=${youtubeId}`
    : "";

  return (
    <div className={containerCls}>
      {isPlaying && youtubeId ? (
        <>
          <iframe
            key={`${youtubeId}-${muted ? "m" : "u"}`}
            src={embedSrc}
            title={`${title} Trailer`}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0 object-cover"
          />
          {onToggleMute && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMute();
              }}
              aria-label={muted ? "Unmute" : "Mute"}
              className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-md ring-1 ring-white/20 transition hover:bg-black/85"
            >
              {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
          )}
        </>
      ) : (
        <div
          className="group relative h-full w-full cursor-pointer"
          onClick={() => youtubeId && setIsPlaying(true)}
        >
          {fallbackImg ? (
            <img
              src={fallbackImg}
              alt={title}
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div
              className="h-full w-full"
              style={{
                background: `radial-gradient(circle at 30% 25%, ${accentColor}55, #141419 75%)`,
              }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0e] via-black/30 to-transparent" />
          {youtubeId && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsPlaying(true);
              }}
              className="absolute left-1/2 top-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md ring-1 ring-white/30 transition duration-300 group-hover:scale-110 group-hover:bg-[#E5484D] group-hover:ring-transparent"
            >
              <Play className="ml-1 h-7 w-7 fill-white" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
