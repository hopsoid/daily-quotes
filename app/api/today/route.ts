import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";
import { getScheduleInfo } from "@/lib/schedule";
import { resolveQuoteOfDay, resolveBackground } from "@/lib/matching";
import { parseTags } from "@/lib/tags";
import { gradientForCycle } from "@/lib/gradients";

export const dynamic = "force-dynamic";

/** Public payload used by the display page and its refresh-boundary swap. */
export async function GET() {
  const settings = await getSettings();
  const { cycleKey, nextRefreshAt } = getScheduleInfo(
    settings.adminTimezone,
    settings.refreshTime,
  );

  const quote = await resolveQuoteOfDay(cycleKey);
  const background = quote
    ? await resolveBackground(quote, cycleKey)
    : { kind: "gradient" as const, gradient: gradientForCycle(cycleKey), credit: null };

  return NextResponse.json({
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
    settings: {
      adminTimezone: settings.adminTimezone,
      refreshTime: settings.refreshTime,
      ttsLanguage: settings.ttsLanguage,
      ttsVoice: settings.ttsVoice,
    },
    nextRefreshAt,
  });
}
