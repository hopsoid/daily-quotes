import { NextResponse } from "next/server";
import { getTodayPayload } from "@/lib/today";

export const dynamic = "force-dynamic";

/** Public payload used by the display page's refresh-boundary swap. */
export async function GET() {
  return NextResponse.json(await getTodayPayload());
}
