import { db } from "@/lib/db";

/** Get-or-create the singleton SystemSettings row (id = 1). */
export async function getSettings() {
  const existing = await db.systemSettings.findUnique({ where: { id: 1 } });
  if (existing) return existing;
  return db.systemSettings.create({ data: { id: 1 } });
}
