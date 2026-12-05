"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { isInLocalDay, localDayBounds } from "@/features/day-feed/day-bounds";
import type {
  DayFeedListItem,
  DayFeedUpsertEvent,
} from "@/features/day-feed/day-feed.types";
import { loadDaySnapshot } from "@/features/day-feed/load-day-snapshot";
import { parseDayFeedItem } from "@/features/day-feed/parse-day-feed-item";

function mergeUpsert(
  prev: DayFeedListItem[],
  item: DayFeedListItem,
): DayFeedListItem[] {
  const without = prev.filter((x) => x.id !== item.id);
  return [...without, item].sort(
    (a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt),
  );
}

function parseEvent(data: string): DayFeedUpsertEvent | null {
  try {
    const raw: unknown = JSON.parse(data);
    if (typeof raw !== "object" || raw === null) return null;
    const obj = raw as Record<string, unknown>;
    if (obj.op !== "upsert") return null;
    const interval = parseDayFeedItem(obj.interval);
    if (interval == null) return null;
    return { op: "upsert", interval };
  } catch {
    return null;
  }
}

export function useDayFeed(): {
  items: DayFeedListItem[];
  error: string | null;
  loading: boolean;
  dayKey: string;
} {
  const [items, setItems] = useState<DayFeedListItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [dayKey, setDayKey] = useState(() => localDayBounds().dayKey);

  useEffect(() => {
    let cancelled = false;
    let source: EventSource | null = null;
    let rolloverTimer: number | undefined;

    async function boot(): Promise<void> {
      setError(null);
      setLoading(true);
      try {
        const snap = await loadDaySnapshot();
        if (cancelled) return;
        setDayKey(snap.dayKey);
        setItems(snap.items);
      } catch {
        if (!cancelled) {
          const msg = "Nie udało się wczytać feedu dnia";
          setError(msg);
          toast.error(msg);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
      if (cancelled) return;

      source = new EventSource("/api/events/day-feed");
      source.onopen = () => {
        if (!cancelled) setError(null);
      };
      source.addEventListener("day-feed", (ev: MessageEvent<string>) => {
        if (cancelled) return;
        const parsed = parseEvent(ev.data);
        if (parsed == null) return;
        setError(null);
        const bounds = localDayBounds();
        const inDay = isInLocalDay(parsed.interval, bounds);
        setDayKey(bounds.dayKey);
        setItems((prev) => {
          const kept = prev.filter((x) => isInLocalDay(x, bounds));
          if (!inDay) return kept;
          return mergeUpsert(kept, parsed.interval);
        });
      });
      source.onerror = () => {
        if (cancelled) return;
        // EventSource reconnects alone; surface soft error once
        setError((e) => {
          if (e != null) return e;
          const msg = "Połączenie feedu chwilowo niedostępne";
          toast.error(msg);
          return msg;
        });
      };
    }

    void boot();

    const scheduleRollover = (): void => {
      const now = new Date();
      const next = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0,
        0,
        0,
        0,
      );
      rolloverTimer = window.setTimeout(
        () => {
          const bounds = localDayBounds();
          setDayKey(bounds.dayKey);
          setItems([]);
          scheduleRollover();
        },
        Math.max(1000, next.getTime() - now.getTime()),
      );
    };
    scheduleRollover();

    return () => {
      cancelled = true;
      source?.close();
      if (rolloverTimer !== undefined) window.clearTimeout(rolloverTimer);
    };
  }, []);

  return { items, error, loading, dayKey };
}
