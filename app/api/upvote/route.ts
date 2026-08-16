import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getScheduleInfo } from "@/lib/schedule";

export const dynamic = "force-dynamic";

const LOCK_COOKIE = "dq_upvoted";

/**
 * Upvote with a cookie lock (PRD §3C): one vote per browser per quote within
 * the current refresh window. The cookie expires at the next boundary, when
 * a new quote becomes active anyway.
 */
export async function POST(request: Request) {
  let quoteId: unknown;
  try {
    const body = (await request.json()) as { quoteId?: unknown };
    quoteId = body.quoteId;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (typeof quoteId !== "string" || quoteId.length === 0) {
    return NextResponse.json({ error: "quoteId is required" }, { status: 400 });
  }

  const cookieStore = await cookies();
  if (cookieStore.get(LOCK_COOKIE)?.value === quoteId) {
    return NextResponse.json({ error: "Already upvoted this quote" }, { status: 429 });
  }

  const quote = await db.quote.findUnique({ where: { id: quoteId } });
  if (!quote) {
    return NextResponse.json({ error: "Quote not found" }, { status: 404 });
  }

  const updated = await db.quote.update({
    where: { id: quoteId },
    data: { upvotes: { increment: 1 } },
  });

  const settings = await getSettings();
  const { nextRefreshAt } = getScheduleInfo(settings.adminTimezone, settings.refreshTime);

  const response = NextResponse.json({ upvotes: updated.upvotes });
  response.cookies.set(LOCK_COOKIE, quoteId, {
    expires: new Date(nextRefreshAt),
    path: "/",
    sameSite: "lax",
  });
  return response;
}
