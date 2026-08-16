import { NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { normalizeTagInput, tagsToJson } from "@/lib/tags";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
  ["image/avif", ".avif"],
]);
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Background image upload (PRD §2 local storage). Files are stored under
 * public/uploads with random UUID names — the client filename never touches
 * the filesystem path.
 */
export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "file is required" }, { status: 400 });
  }

  const extension = ALLOWED_TYPES.get(file.type);
  if (!extension) {
    return NextResponse.json(
      { error: "Unsupported type — use JPEG, PNG, WebP, or AVIF" },
      { status: 415 },
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "File exceeds the 10 MB limit" }, { status: 413 });
  }

  const tags = tagsToJson(normalizeTagInput(String(form?.get("tags") ?? "")));
  const isFavorite = form?.get("isFavorite") === "on";
  const label = String(form?.get("label") ?? "").trim().slice(0, 80) || null;

  const filename = `${randomUUID()}${extension}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), Buffer.from(await file.arrayBuffer()));

  const background = await db.backgroundImage.create({
    data: {
      source: "CUSTOM_UPLOAD",
      url: `/uploads/${filename}`,
      label,
      tags,
      isFavorite,
      photographerName: String(form?.get("photographerName") ?? "") || null,
    },
  });

  return NextResponse.json({ id: background.id, url: background.url });
}
