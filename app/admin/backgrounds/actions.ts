"use server";

import { unlink } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { normalizeTagInput, tagsToJson } from "@/lib/tags";

export async function updateBackground(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await db.backgroundImage.update({
    where: { id },
    data: {
      label: String(formData.get("label") ?? "").trim().slice(0, 80) || null,
      tags: tagsToJson(normalizeTagInput(String(formData.get("tags") ?? ""))),
      isFavorite: formData.get("isFavorite") === "on",
    },
  });
  revalidatePath("/admin/backgrounds");
  revalidatePath("/");
}

export async function deleteBackground(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const background = await db.backgroundImage.findUnique({ where: { id } });
  if (!background) return;

  // Release any quotes pinned to this image before deleting the row.
  await db.quote.updateMany({
    where: { customBackgroundId: id },
    data: { customBackgroundId: null },
  });
  await db.backgroundImage.delete({ where: { id } });

  // Remove the file, but only for well-formed /uploads/<name> URLs.
  const prefix = "/uploads/";
  if (background.url.startsWith(prefix)) {
    const name = background.url.slice(prefix.length);
    if (name && !name.includes("/")) {
      await unlink(path.join(process.cwd(), "public", "uploads", name)).catch(() => undefined);
    }
  }

  revalidatePath("/admin/backgrounds");
  revalidatePath("/");
}
