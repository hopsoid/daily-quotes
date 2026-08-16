"use client";

import { useEffect } from "react";

type WakeLockSentinelLike = {
  released: boolean;
  release: () => Promise<void>;
};

type NavigatorWithWakeLock = Navigator & {
  wakeLock?: { request: (type: "screen") => Promise<WakeLockSentinelLike> };
};

/**
 * Keep the screen awake on kiosk hardware (PRD §3C). Re-acquires when the
 * tab becomes visible again — the browser auto-releases on hide. Safe no-op
 * with a console warning where unsupported (needs a secure context).
 */
export function useWakeLock(): void {
  useEffect(() => {
    const nav = navigator as NavigatorWithWakeLock;
    if (!nav.wakeLock?.request) {
      console.warn("Wake Lock API unavailable — screen may dim on this device");
      return;
    }

    let sentinel: WakeLockSentinelLike | null = null;

    const request = async () => {
      if (sentinel && !sentinel.released) return;
      try {
        sentinel = await nav.wakeLock!.request("screen");
      } catch {
        // Denied or document hidden — the visibilitychange listener retries.
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") void request();
    };

    void request();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      void sentinel?.release().catch(() => undefined);
    };
  }, []);
}
