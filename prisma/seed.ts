/**
 * Idempotent seed: quotes use fixed IDs so re-running never duplicates.
 * Run with: npm run db:seed  (Node 24 executes TypeScript natively)
 */
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import path from "node:path";
import { PrismaClient } from "../generated/prisma/client";

const url = (process.env.DATABASE_URL ?? "file:./prisma/dev.db").replace(/^file:/, "");
const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: path.resolve(url) }),
});

const todayUtcMidnight = (() => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
})();

const quotes: {
  id: string;
  content: string;
  author: string;
  tags: string[];
  isFavorite?: boolean;
  scheduleType?: "RANDOM" | "SPECIFIC_DATE" | "DATE_RANGE";
  scheduledDate?: Date;
  startDate?: Date;
  endDate?: Date;
}[] = [
  {
    id: "b1000000-0000-4000-8000-000000000001",
    content: "The only way to do great work is to love what you do.",
    author: "Steve Jobs",
    tags: ["work", "passion"],
    isFavorite: true,
  },
  {
    id: "b1000000-0000-4000-8000-000000000002",
    content: "In the middle of difficulty lies opportunity.",
    author: "Albert Einstein",
    tags: ["adversity", "wisdom"],
    isFavorite: true,
  },
  {
    id: "b1000000-0000-4000-8000-000000000003",
    content: "Simplicity is the ultimate sophistication.",
    author: "Leonardo da Vinci",
    tags: ["simplicity", "design"],
  },
  {
    id: "b1000000-0000-4000-8000-000000000004",
    content: "It is not the mountain we conquer, but ourselves.",
    author: "Edmund Hillary",
    tags: ["nature", "perseverance"],
  },
  {
    id: "b1000000-0000-4000-8000-000000000005",
    content:
      "The future belongs to those who believe in the beauty of their dreams.",
    author: "Eleanor Roosevelt",
    tags: ["dreams", "hope"],
  },
  {
    id: "b1000000-0000-4000-8000-000000000006",
    content: "Nature does not hurry, yet everything is accomplished.",
    author: "Lao Tzu",
    tags: ["nature", "calm", "wisdom"],
  },
  {
    id: "b1000000-0000-4000-8000-000000000007",
    content: "Creativity is intelligence having fun.",
    author: "Albert Einstein",
    tags: ["creativity", "design"],
  },
  {
    id: "b1000000-0000-4000-8000-000000000008",
    content: "Well done is better than well said.",
    author: "Benjamin Franklin",
    tags: ["work", "action"],
  },
  {
    id: "b1000000-0000-4000-8000-000000000009",
    content: "La vie est une fleur dont l'amour est le miel.",
    author: "Victor Hugo",
    tags: ["french", "love"],
  },
  {
    id: "b1000000-0000-4000-8000-00000000000a",
    content: "Look deep into nature, and then you will understand everything better.",
    author: "Albert Einstein",
    tags: ["nature", "wisdom"],
    // Scheduled for today so the schedule engine is testable right away
    scheduleType: "SPECIFIC_DATE",
    scheduledDate: todayUtcMidnight,
  },
];

async function main() {
  await prisma.systemSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, adminTimezone: "UTC", refreshTime: "00:00", ttsLanguage: "en-US" },
  });

  for (const q of quotes) {
    await prisma.quote.upsert({
      where: { id: q.id },
      update: {
        scheduleType: q.scheduleType ?? "RANDOM",
        scheduledDate: q.scheduledDate ?? null,
        startDate: q.startDate ?? null,
        endDate: q.endDate ?? null,
      },
      create: {
        id: q.id,
        content: q.content,
        author: q.author,
        tags: JSON.stringify(q.tags),
        isFavorite: q.isFavorite ?? false,
        scheduleType: q.scheduleType ?? "RANDOM",
        scheduledDate: q.scheduledDate ?? null,
        startDate: q.startDate ?? null,
        endDate: q.endDate ?? null,
      },
    });
  }

  const [settings, quoteCount] = await Promise.all([
    prisma.systemSettings.findUnique({ where: { id: 1 } }),
    prisma.quote.count(),
  ]);
  console.log(`Seeded: ${quoteCount} quotes, settings timezone=${settings?.adminTimezone}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
