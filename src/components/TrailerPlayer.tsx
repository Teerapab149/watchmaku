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
      ? `relative w-full h-full overflow-hidden bg-[#f4f4f5] ${className}`
      : `relative w-full aspect-video overflow-hidden rounded-2xl bg-[#f4f4f5] ${className}`;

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
              className="glass-pill absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full text-[#171717]"
            >
              {muted ? (
                <VolumeX className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <Volume2 className="h-4 w-4" strokeWidth={1.6} />
              )}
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
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="h-full w-full bg-[#f4f4f5]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
          {youtubeId && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsPlaying(true);
              }}
              aria-label="Play trailer"
              className="absolute left-1/2 top-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-white/88 text-[#171717] shadow-lg backdrop-blur-xl transition duration-300 group-hover:scale-105 group-hover:bg-white"
            >
              <Play className="ml-0.5 h-6 w-6 fill-current" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
