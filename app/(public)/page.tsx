import { getTodayPayload } from "@/lib/today";
import { DisplayClient } from "@/components/display/DisplayClient";

// The quote changes with the DB and admin-timezone schedule — never prerender.
export const dynamic = "force-dynamic";

export default async function DisplayPage() {
  const payload = await getTodayPayload();
  return <DisplayClient initial={payload} />;
}
