"use client";

import React from "react";
import { motion } from "framer-motion";

export interface SlidingTabItem<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
  count?: number;
}

interface SlidingTabsProps<T extends string> {
  items: SlidingTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  layoutId: string;
  itemMinWidthClass?: string;
  className?: string;
}

export function SlidingTabs<T extends string>({
  items,
  activeId,
  onChange,
  layoutId,
  itemMinWidthClass = "min-w-[84px]",
  className = "",
}: SlidingTabsProps<T>) {
  return (
    <div
      className={`inline-flex items-center gap-0.5 rounded-full border border-[#171717]/[0.08] bg-[#171717]/[0.04] p-1 ${className}`}
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={`relative flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors ${itemMinWidthClass} ${
              active ? "text-[#171717]" : "text-[#737373] hover:text-[#171717]"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full border border-[#171717]/[0.08] bg-white/95 shadow-[0_2px_8px_rgba(0,0,0,0.06)]"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5 whitespace-nowrap">
              {item.icon}
              <span>{item.label}</span>
              {typeof item.count === "number" && (
                <span className="text-[11px] text-[#737373] tabular-nums">
                  {item.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
