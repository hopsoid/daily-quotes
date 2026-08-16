"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Settings,
  Sun,
} from "lucide-react";
import { FullscreenButton } from "./FullscreenButton";
import { TtsButton } from "./TtsButton";
import { UpvoteButton } from "./UpvoteButton";
import type { TodayQuote, TodaySettings } from "@/lib/today";
import type { TodayWeather, WeatherIconName } from "@/lib/weather";

const PILL =
  "flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 font-sans text-sm text-white backdrop-blur-md transition-colors hover:bg-white/20";

/* Cache the current second so getSnapshot stays stable between notifies. */
let clockCache: { at: number; value: number } | null = null;
function subscribeClock(onChange: () => void) {
  const timer = setInterval(onChange, 1_000);
  return () => clearInterval(timer);
}
function clockSnapshot(): number {
  const now = Date.now();
  if (!clockCache || now - clockCache.at >= 1_000) clockCache = { at: now, value: now };
  return clockCache.value;
}

/** Live clock in the admin's configured timezone (PRD/DESIGN_SPEC top-left). */
function AdminClock({ timezone }: { timezone: string }) {
  // Server snapshot is 0 → renders the "--:--" placeholder, avoiding any
  // hydration mismatch; the real time appears on the first client tick.
  const epoch = useSyncExternalStore(subscribeClock, clockSnapshot, () => 0);
  const now = epoch === 0 ? null : new Date(epoch);

  const time = now
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }).format(now)
    : "--:--";
  const date = now
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(now)
    : "";

  return (
    <div className={`${PILL} pointer-events-none tabular-nums`} aria-live="off">
      <span className="font-medium">{time}</span>
      <span className="text-white/60">{date}</span>
    </div>
  );
}

const WEATHER_ICONS: Record<WeatherIconName, typeof Sun> = {
  sun: Sun,
  "cloud-sun": CloudSun,
  cloud: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: CloudSnow,
  thunder: CloudLightning,
};

/** Today's high/low beside the clock (DESIGN_SPEC §3 "Time / Weather Info"). */
function WeatherPill({ weather }: { weather: TodayWeather | null }) {
  if (!weather) return null;
  const Icon = WEATHER_ICONS[weather.icon];
  return (
    <div
      className={`${PILL} pointer-events-none`}
      title={`Weather for ${weather.location}`}
    >
      <Icon className="h-4 w-4" />
      <span className="font-medium">
        {weather.tempMax}° / {weather.tempMin}°
      </span>
      <span className="text-white/60">{weather.condition}</span>
    </div>
  );
}

/**
 * Interactive overlay per DESIGN_SPEC §3: time/weather top-left, fullscreen
 * top-right, Listen/Upvote bottom-left, admin link bottom-right.
 */
export function ControlPills({
  quote,
  settings,
  weather,
}: {
  quote: TodayQuote | null;
  settings: TodaySettings;
  weather: TodayWeather | null;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <div className="absolute left-6 top-6 flex flex-wrap items-center gap-3">
        <AdminClock timezone={settings.adminTimezone} />
        <WeatherPill weather={weather} />
      </div>

      <div className="pointer-events-auto absolute right-6 top-6">
        <FullscreenButton />
      </div>

      {quote && (
        <div className="pointer-events-auto absolute bottom-6 left-6 flex items-center gap-3">
          <TtsButton
            text={quote.content}
            language={settings.ttsLanguage}
            voiceName={settings.ttsVoice}
          />
          <UpvoteButton quoteId={quote.id} initialCount={quote.upvotes} />
        </div>
      )}

      <div className="pointer-events-auto absolute bottom-6 right-6">
        <Link href="/admin" className={PILL}>
          <Settings className="h-4 w-4" />
          Admin
        </Link>
      </div>
    </div>
  );
}
