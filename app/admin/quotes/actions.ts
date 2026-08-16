"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import type { ScheduleType } from "@/generated/prisma/client";
import { normalizeTagInput, tagsToJson } from "@/lib/tags";
import { dayToUtcMidnight, isScheduleType } from "@/lib/validation";
import { mapQuoteRows, parseCsv } from "@/lib/csv";

export type ImportResult =
  | { ok: true; imported: number; skipped: number; errors: string[] }
  | { error: string }
  | null;

const MAX_CSV_BYTES = 1_000_000;

export async function importQuotes(
  _prev: ImportResult,
  formData: FormData,
): Promise<ImportResult> {
  await requireAdmin();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a CSV file first." };
  }
  if (file.size > MAX_CSV_BYTES) {
    return { error: "File exceeds the 1 MB limit." };
  }

  const { fatal, results } = mapQuoteRows(parseCsv(await file.text()));
  if (fatal) return { error: fatal };

  const skipDuplicates = formData.get("skipDuplicates") === "on";
  const existingKeys = skipDuplicates
    ? new Set(
        (await db.quote.findMany({ select: { content: true } })).map(
          (q) => q.content.trim().toLowerCase(),
        ),
      )
    : new Set();

  const toCreate: {
    content: string;
    author: string | null;
    tags: string;
    isFavorite: boolean;
  }[] = [];
  const errors: string[] = [];
  let skipped = 0;

  for (const [index, result] of results.entries()) {
    if ("error" in result) {
      errors.push(`Row ${index + 2}: ${result.error}`);
      continue;
    }
    const key = result.row.content.trim().toLowerCase();
    if (skipDuplicates && existingKeys.has(key)) {
      skipped += 1;
      continue;
    }
    existingKeys.add(key); // also dedupes within the file
    toCreate.push({
      content: result.row.content,
      author: result.row.author,
      tags: tagsToJson(result.row.tags),
      isFavorite: result.row.isFavorite,
    });
  }

  if (toCreate.length > 0) {
    await db.quote.createMany({ data: toCreate });
  }

  revalidatePath("/admin/quotes");
  revalidatePath("/");
  return { ok: true, imported: toCreate.length, skipped, errors: errors.slice(0, 5) };
}

export type QuoteFormState = { error: string } | null;

export async function saveQuote(
  _prev: QuoteFormState,
  formData: FormData,
): Promise<QuoteFormState> {
  await requireAdmin();

  const id = formData.get("id");
  const content = String(formData.get("content") ?? "").trim();
  if (content.length < 3) return { error: "Quote content is required." };

  const author = String(formData.get("author") ?? "").trim() || null;
  const tags = tagsToJson(normalizeTagInput(String(formData.get("tags") ?? "")));
  const isFavorite = formData.get("isFavorite") === "on";

  const scheduleTypeRaw = String(formData.get("scheduleType") ?? "RANDOM");
  if (!isScheduleType(scheduleTypeRaw)) return { error: "Invalid schedule type." };
  const scheduleType = scheduleTypeRaw as ScheduleType;

  let scheduledDate: Date | null = null;
  let startDate: Date | null = null;
  let endDate: Date | null = null;

  if (scheduleType === "SPECIFIC_DATE") {
    scheduledDate = dayToUtcMidnight(formData.get("scheduledDate"));
    if (!scheduledDate) return { error: "A valid date is required for specific-date scheduling." };
  }
  if (scheduleType === "DATE_RANGE") {
    startDate = dayToUtcMidnight(formData.get("startDate"));
    endDate = dayToUtcMidnight(formData.get("endDate"));
    if (!startDate || !endDate) return { error: "Both range dates are required." };
    if (startDate > endDate) return { error: "Range start must be on or before the end." };
  }

  const customBackgroundId = String(formData.get("customBackgroundId") ?? "") || null;
  if (customBackgroundId) {
    const background = await db.backgroundImage.findUnique({ where: { id: customBackgroundId } });
    if (!background) return { error: "Selected background no longer exists." };
  }

  const data = {
    content,
    author,
    tags,
    isFavorite,
    scheduleType,
    scheduledDate,
    startDate,
    endDate,
    customBackgroundId,
  };

  if (typeof id === "string" && id) {
    await db.quote.update({ where: { id }, data });
  } else {
    await db.quote.create({ data });
  }

  revalidatePath("/admin/quotes");
  revalidatePath("/");
  return null;
}

export async function deleteQuote(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db.quote.delete({ where: { id } }).catch(() => undefined);
  revalidatePath("/admin/quotes");
  revalidatePath("/");
}
