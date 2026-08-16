/**
 * Minimal RFC-4180 CSV support for quote import: quoted fields, escaped
 * double quotes (""), commas and newlines inside quotes, CRLF line endings,
 * and a leading UTF-8 BOM (common in Excel exports). No dependencies.
 */

/** Parse CSV text into rows of raw cell values. Blank lines are dropped. */
export function parseCsv(text: string): string[][] {
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = 0;

  const endField = () => {
    row.push(field);
    field = "";
  };
  const endRow = () => {
    endField();
    rows.push(row);
    row = [];
  };

  while (i < src.length) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 2;
        } else {
          inQuotes = false;
          i += 1;
        }
      } else {
        field += ch;
        i += 1;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      i += 1;
    } else if (ch === ",") {
      endField();
      i += 1;
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && src[i + 1] === "\n") i += 1;
      endRow();
      i += 1;
    } else {
      field += ch;
      i += 1;
    }
  }
  if (field.length > 0 || row.length > 0) endRow();

  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ""));
}

export type ParsedQuoteRow = {
  content: string;
  author: string | null;
  tags: string[];
  isFavorite: boolean;
};

export type QuoteRowResult = { row: ParsedQuoteRow } | { error: string };

const MAX_CONTENT = 2_000;
const MAX_AUTHOR = 200;

function normalizeHeader(cell: string): string {
  return cell.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

function parseBoolean(value: string | undefined): boolean {
  return ["true", "1", "yes", "y"].includes((value ?? "").trim().toLowerCase());
}

/**
 * Map parsed CSV rows onto quote fields using the header row. The header
 * must contain a `content` column; `author`, `tags`, and `isFavorite`
 * (also accepts `favorite`) are optional, unknown columns are ignored.
 * `tags` cells may separate tags with commas.
 */
export function mapQuoteRows(rows: string[][]): { fatal?: string; results: QuoteRowResult[] } {
  if (rows.length === 0) return { fatal: "The file is empty.", results: [] };

  const header = rows[0].map(normalizeHeader);
  const indexOf = (...names: string[]) => {
    for (const name of names) {
      const idx = header.indexOf(name);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const contentIdx = indexOf("content", "quote", "text");
  if (contentIdx === -1) {
    return { fatal: "Missing a content column in the header row.", results: [] };
  }
  const authorIdx = indexOf("author");
  const tagsIdx = indexOf("tags");
  const favoriteIdx = indexOf("isfavorite", "favorite");

  const results: QuoteRowResult[] = rows.slice(1).map((cells) => {
    const content = (cells[contentIdx] ?? "").trim();
    if (content.length === 0) return { error: "Missing quote content." };
    if (content.length > MAX_CONTENT) {
      return { error: `Quote longer than ${MAX_CONTENT} characters.` };
    }
    const author = (cells[authorIdx] ?? "").trim().slice(0, MAX_AUTHOR) || null;

    // Tag cells are comma-separated — but tags may also arrive pre-split
    // across duplicate tag columns; keep it simple and split the one cell.
    const tagCell = tagsIdx === -1 ? "" : (cells[tagsIdx] ?? "");
    const tags = [...new Set(
      tagCell
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    )];

    return {
      row: {
        content,
        author,
        tags,
        isFavorite: favoriteIdx === -1 ? false : parseBoolean(cells[favoriteIdx]),
      },
    };
  });

  return { results };
}
