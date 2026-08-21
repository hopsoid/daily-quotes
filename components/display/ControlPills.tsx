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
import {
  PILL,
  PILL_GAP,
  PILL_ICON,
  CORNER_BOTTOM,
  CORNER_LEFT,
  CORNER_RIGHT,
  CORNER_TOP,
} from "./pill";
import type { TodayQuote, TodaySettings } from "@/lib/today";
import type { TodayWeather, WeatherIconName } from "@/lib/weather";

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
      <span className="text-[0.85em] text-white/60">{date}</span>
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
      <Icon className={PILL_ICON} />
      <span className="font-medium">
        {weather.tempMax}° / {weather.tempMin}°
      </span>
      <span className="text-white/85">{weather.location.split(",")[0]?.trim()}</span>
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
      <div
        className={`absolute ${CORNER_LEFT} ${CORNER_TOP} flex flex-wrap items-center ${PILL_GAP}`}
      >
        <AdminClock timezone={settings.adminTimezone} />
        <WeatherPill weather={weather} />
      </div>

      <div className={`pointer-events-auto absolute ${CORNER_RIGHT} ${CORNER_TOP}`}>
        <FullscreenButton />
      </div>

      {quote && (
        <div
          className={`pointer-events-auto absolute ${CORNER_BOTTOM} ${CORNER_LEFT} flex items-center ${PILL_GAP}`}
        >
          <TtsButton
            text={quote.content}
            language={settings.ttsLanguage}
            voiceName={settings.ttsVoice}
          />
          <UpvoteButton quoteId={quote.id} initialCount={quote.upvotes} />
        </div>
      )}

      <div className={`pointer-events-auto absolute ${CORNER_BOTTOM} ${CORNER_RIGHT}`}>
        <Link href="/admin" className={PILL}>
          <Settings className={PILL_ICON} />
          Admin
        </Link>
      </div>
    </div>
  );
}
