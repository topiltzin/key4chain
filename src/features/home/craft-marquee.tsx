"use client";

import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { LogoMark } from "@/components/logo";

// The list is doubled so the loop has no seam; screen readers get it once.
export function CraftMarquee({
  label,
  pauseLabel,
  playLabel,
  crafts,
}: {
  label: string;
  pauseLabel: string;
  playLabel: string;
  crafts: string[];
}) {
  const [paused, setPaused] = useState(false);
  const half = Array.from({ length: 4 }, () => crafts).flat();
  const Icon = paused ? PlayIcon : PauseIcon;
  return (
    <div className="flex items-center gap-2 border-y border-line py-2">
      <p className="sr-only">
        {label}: {crafts.join(", ")}
      </p>
      <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
        <div
          aria-hidden="true"
          className={`flex w-max animate-marquee ${paused ? "[animation-play-state:paused]" : ""}`}
        >
          {[...half, ...half].map((craft, index) => (
            <span key={index} className="flex items-center gap-6 pr-6 font-display text-2xl italic">
              {craft}
              <LogoMark className="size-5" />
            </span>
          ))}
        </div>
      </div>
      {/* Anything that moves for more than five seconds needs a way to stop it. */}
      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-label={paused ? playLabel : pauseLabel}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-tint motion-reduce:hidden"
      >
        <Icon size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
