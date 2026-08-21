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
  META_GROUP_GAP,
  META_ICON,
  META_ICON_GAP,
  META_SHADOW,
  META_TEXT,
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

/** Live date in the admin's configured timezone (PRD/DESIGN_SPEC top-left). */
function AdminDate({ timezone }: { timezone: string }) {
  // Server snapshot is 0 → renders nothing, avoiding any hydration mismatch;
  // the real date appears on the first client tick.
  const epoch = useSyncExternalStore(subscribeClock, clockSnapshot, () => 0);
  const now = epoch === 0 ? null : new Date(epoch);

  const date = now
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        weekday: "long",
        month: "short",
        day: "numeric",
      }).format(now)
    : null;

  if (!date) return null;
  return <span className="tabular-nums">{date}</span>;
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

/** Sun-toned icons read warm against the white meta line; others stay white. */
const WARM_ICON_TONE: Partial<Record<WeatherIconName, string>> = {
  sun: "text-amber-300",
  "cloud-sun": "text-amber-300",
};

/** Today's temperature beside the date (DESIGN_SPEC §3 "Date / Weather Info"). */
function WeatherMeta({ weather }: { weather: TodayWeather | null }) {
  if (!weather) return null;
  const Icon = WEATHER_ICONS[weather.icon];
  return (
    <span
      className={`flex items-center ${META_ICON_GAP}`}
      title={`Weather for ${weather.location}`}
    >
      <Icon className={`${META_ICON} ${WARM_ICON_TONE[weather.icon] ?? ""}`} />
      <span className="tabular-nums">{weather.tempMax}°</span>
    </span>
  );
}

/**
 * Interactive overlay per DESIGN_SPEC §3: date/weather meta line top-left,
 * fullscreen top-right, Listen/Upvote bottom-left, admin link bottom-right.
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
        className={`absolute ${CORNER_LEFT} ${CORNER_TOP} flex items-center ${META_GROUP_GAP} ${META_TEXT} ${META_SHADOW}`}
      >
        <AdminDate timezone={settings.adminTimezone} />
        <WeatherMeta weather={weather} />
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
