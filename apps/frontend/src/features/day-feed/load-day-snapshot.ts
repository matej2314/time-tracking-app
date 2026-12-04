import { isInLocalDay, localDayBounds } from "@/features/day-feed/day-bounds";
import type { DayFeedListItem } from "@/features/day-feed/day-feed.types";
import { parseDayFeedItem } from "@/features/day-feed/parse-day-feed-item";

export async function loadDaySnapshot(
  now: Date = new Date(),
): Promise<{ dayKey: string; items: DayFeedListItem[] }> {
  const bounds = localDayBounds(now);
  // GET /intervals filtruje po startedAt — cofnij from o 1 dzień, żeby overnight
  // (start wczoraj, end dziś) wpadł do odpowiedzi; overlap = isInLocalDay.
  const queryFrom = new Date(bounds.from);
  queryFrom.setDate(queryFrom.getDate() - 1);
  const qs = new URLSearchParams({
    from: queryFrom.toISOString(),
    to: bounds.to,
    page: "1",
    pageSize: "100",
  });
  // shortcut: >100 interwałów / dobę — podnieść pageSize albo dołożyć kolejną stronę
  const res = await fetch(`/api/intervals?${qs.toString()}`);
  if (!res.ok) {
    throw new Error(`snapshot ${res.status}`);
  }
  const body: unknown = await res.json();
  const rawItems =
    typeof body === "object" &&
    body !== null &&
    "items" in body &&
    Array.isArray((body as { items: unknown }).items)
      ? (body as { items: unknown[] }).items
      : [];
  const items = rawItems
    .map(parseDayFeedItem)
    .filter((x): x is DayFeedListItem => x != null)
    .filter((x) => isInLocalDay(x, bounds))
    .sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt));
  return { dayKey: bounds.dayKey, items };
}
