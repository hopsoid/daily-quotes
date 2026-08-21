"use client";

import { useEffect, useState } from "react";
import { Maximize, Minimize } from "lucide-react";
import { PILL_ICON, PILL_TEXT } from "./pill";

export function FullscreenButton() {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const toggle = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void document.documentElement.requestFullscreen().catch(() => undefined);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
      className={`flex h-[clamp(2.6rem,3.2vw,5rem)] w-[clamp(2.6rem,3.2vw,5rem)] items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20 ${PILL_TEXT}`}
    >
      {isFullscreen ? <Minimize className={PILL_ICON} /> : <Maximize className={PILL_ICON} />}
    </button>
  );
}
