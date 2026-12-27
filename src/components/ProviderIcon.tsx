"use client";

import React from "react";

interface ProviderIconProps {
  id: string;
  name?: string;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: "h-6 w-6 rounded-md",
  md: "h-8 w-8 rounded-lg",
  lg: "h-9 w-9 rounded-xl",
};

export function ProviderIcon({
  id,
  name,
  size = "md",
  showLabel = false,
  className = "",
}: ProviderIconProps) {
  const boxCls = `${SIZE_MAP[size]} inline-flex shrink-0 items-center justify-center overflow-hidden shadow-sm ring-1 ring-white/15`;

  const renderMark = () => {
    switch (id) {
      case "netflix":
        return (
          <span className={`${boxCls} bg-[#141414]`} title={name || "Netflix"}>
            <svg viewBox="0 0 24 24" className="h-[62%] w-[62%]" fill="none">
              <path d="M6.5 3h3.2l4.8 12.6V3h3v18h-3.1L9.5 8.1V21h-3V3z" fill="#E50914" />
            </svg>
          </span>
        );
      case "disney":
        return (
          <span className={`${boxCls} bg-[#061858]`} title={name || "Disney+ Hotstar"}>
            <svg viewBox="0 0 24 24" className="h-[68%] w-[68%]" fill="none">
              <path d="M5 10.5c3.5-3.2 10.5-3.5 14 0" stroke="#4DA6FF" strokeWidth="1.6" strokeLinecap="round" />
              <text x="5.5" y="17.5" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">D+</text>
            </svg>
          </span>
        );
      case "prime":
        return (
          <span className={`${boxCls} bg-[#00283C]`} title={name || "Prime Video"}>
            <svg viewBox="0 0 24 24" className="h-[72%] w-[72%]" fill="none">
              <text x="3.5" y="13.5" fill="#FFFFFF" fontSize="7.5" fontWeight="700" fontFamily="sans-serif">prime</text>
              <path d="M5 16.5c4.2 2.4 9.8 2.4 13.5 0" stroke="#00A8E1" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M16.8 15.2l2.1 1.2-1.2 2" stroke="#00A8E1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        );
      case "max":
        return (
          <span className={`${boxCls} bg-[#002BE7]`} title={name || "Max"}>
            <svg viewBox="0 0 24 24" className="h-[72%] w-[72%]" fill="none">
              <text x="3.2" y="15.2" fill="#FFFFFF" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">max</text>
            </svg>
          </span>
        );
      case "appletv":
        return (
          <span className={`${boxCls} bg-[#18181B]`} title={name || "Apple TV+"}>
            <svg viewBox="0 0 24 24" className="h-[72%] w-[72%]" fill="none">
              <text x="4.5" y="15.5" fill="#F5F5F7" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">tv+</text>
            </svg>
          </span>
        );
      case "crunchyroll":
        return (
          <span className={`${boxCls} bg-[#F47521]`} title={name || "Crunchyroll"}>
            <svg viewBox="0 0 24 24" className="h-[64%] w-[64%]" fill="none">
              <circle cx="12" cy="12" r="7.5" fill="#FFFFFF" />
              <circle cx="13.8" cy="12" r="4.8" fill="#F47521" />
              <circle cx="15.4" cy="10.2" r="1.5" fill="#FFFFFF" />
            </svg>
          </span>
        );
      case "bilibili":
        return (
          <span className={`${boxCls} bg-[#00A1D6]`} title={name || "Bilibili TH"}>
            <svg viewBox="0 0 24 24" className="h-[68%] w-[68%]" fill="none">
              <path d="M8.5 5.5l2 2.5M15.5 5.5l-2 2.5" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" />
              <rect x="4.5" y="8" width="15" height="10.5" rx="3" stroke="#FFFFFF" strokeWidth="1.7" />
              <circle cx="9.5" cy="13" r="1.1" fill="#FFFFFF" />
              <circle cx="14.5" cy="13" r="1.1" fill="#FFFFFF" />
            </svg>
          </span>
        );
      case "iqiyi":
        return (
          <span className={`${boxCls} bg-[#00BE06]`} title={name || "iQIYI"}>
            <svg viewBox="0 0 24 24" className="h-[70%] w-[70%]" fill="none">
              <text x="5.2" y="15.8" fill="#FFFFFF" fontSize="10" fontWeight="800" fontFamily="sans-serif">iQ</text>
            </svg>
          </span>
        );
      case "muse":
        return (
          <span className={`${boxCls} bg-[#CC0000]`} title={name || "Muse Thailand"}>
            <svg viewBox="0 0 24 24" className="h-[65%] w-[65%]" fill="none">
              <path d="M9.5 7.5v9l7-4.5-7-4.5z" fill="#FFFFFF" />
            </svg>
          </span>
        );
      case "anione":
        return (
          <span className={`${boxCls} bg-[#E11D48]`} title={name || "Ani-One TH"}>
            <svg viewBox="0 0 24 24" className="h-[68%] w-[68%]" fill="none">
              <text x="4.5" y="15.5" fill="#FFFFFF" fontSize="8.8" fontWeight="800" fontFamily="sans-serif">A1</text>
            </svg>
          </span>
        );
      default:
        return (
          <span className={`${boxCls} bg-white/10 text-[10px] font-semibold text-white`} title={name || id}>
            {(name || id).slice(0, 2).toUpperCase()}
          </span>
        );
    }
  };

  if (!showLabel) {
    return <span className={`inline-flex items-center ${className}`}>{renderMark()}</span>;
  }

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {renderMark()}
      <span className="text-[12px] font-medium text-white/90">{name || id}</span>
    </span>
  );
}
