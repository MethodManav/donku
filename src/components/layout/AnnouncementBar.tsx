"use client";

import React from "react";
import { ANNOUNCEMENTS as DEFAULT_ANNOUNCEMENTS } from "@/data/collections";

interface AnnouncementBarProps {
  messages?: string[];
}

export function AnnouncementBar({ messages }: AnnouncementBarProps) {
  const list =
    messages && messages.length > 0 ? messages : DEFAULT_ANNOUNCEMENTS;
  const repeated = [...list, ...list];

  return (
    <div
      className="relative z-40 h-8 w-full overflow-hidden bg-neutral-950 text-white border-b border-neutral-800"
      aria-label="Promotions"
    >
      <div className="flex h-full items-center">
        <div className="animate-marquee flex items-center gap-12 whitespace-nowrap">
          {repeated.map((msg, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-12 text-[10px] font-medium uppercase tracking-[0.2em] text-neutral-200"
            >
              <span>{msg}</span>
              <span
                className="h-1 w-1 rounded-full bg-neutral-500"
                aria-hidden="true"
              />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
