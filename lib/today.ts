import { getSettings } from "@/lib/settings";
import { getScheduleInfo } from "@/lib/schedule";
import { resolveQuoteOfDay, resolveBackground, type TodayBackground } from "@/lib/matching";
import { parseTags } from "@/lib/tags";
import { gradientForCycle } from "@/lib/gradients";
import { getWeather, type TodayWeather } from "@/lib/weather";

export type TodayQuote = {
  id: string;
  content: string;
  author: string | null;
  tags: string[];
  upvotes: number;
};

export type TodaySettings = {
  adminTimezone: string;
  refreshTime: string;
  ttsLanguage: string;
  ttsVoice: string | null;
  pillsAutoHideEnabled: boolean;
};

export type TodayPayload = {
  quote: TodayQuote | null;
  background: TodayBackground;
  weather: TodayWeather | null;
  settings: TodaySettings;
  nextRefreshAt: number;
};

/** Shared by the /api/today route and the display page's server render. */
export async function getTodayPayload(): Promise<TodayPayload> {
  const settings = await getSettings();
  const { cycleKey, nextRefreshAt } = getScheduleInfo(
    settings.adminTimezone,
    settings.refreshTime,
  );

  const quote = await resolveQuoteOfDay(cycleKey);
  const [background, weather] = await Promise.all([
    quote
      ? resolveBackground(quote, cycleKey, { picsumEnabled: settings.picsumEnabled })
      : Promise.resolve({ kind: "gradient" as const, gradient: gradientForCycle(cycleKey), credit: null }),
    getWeather(settings),
  ]);

  return {
    quote: quote
      ? {
          id: quote.id,
          content: quote.content,
          author: quote.author,
          tags: parseTags(quote.tags),
          upvotes: quote.upvotes,
        }
      : null,
    background,
    weather,
    settings: {
      adminTimezone: settings.adminTimezone,
      refreshTime: settings.refreshTime,
      ttsLanguage: settings.ttsLanguage,
      ttsVoice: settings.ttsVoice,
      pillsAutoHideEnabled: settings.pillsAutoHideEnabled,
    },
    nextRefreshAt,
  };
}
