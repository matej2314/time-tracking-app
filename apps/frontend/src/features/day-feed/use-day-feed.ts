"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { isInLocalDay, localDayBounds } from "@/features/day-feed/day-bounds";
import type {
  DayFeedClientEvent,
  DayFeedListItem,
} from "@/features/day-feed/day-feed.types";
import { loadDaySnapshot } from "@/features/day-feed/load-day-snapshot";
import { parseDayFeedItem } from "@/features/day-feed/parse-day-feed-item";
import { refreshSession } from "@/lib/api-fetch";

/** Toast only after sustained disconnect; EventSource reconnects alone. */
const SOFT_FAIL_MS = 8_000;
const DAY_FEED_URL = "/api/events/day-feed";

function mergeUpsert(
  prev: DayFeedListItem[],
  item: DayFeedListItem,
): DayFeedListItem[] {
  const without = prev.filter((x) => x.id !== item.id);
  return [...without, item].sort(
    (a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt),
  );
}

function parseEvent(data: string): DayFeedClientEvent | null {
  try {
    const raw: unknown = JSON.parse(data);
    if (typeof raw !== "object" || raw === null) return null;
    const obj = raw as Record<string, unknown>;
    if (obj.op === "remove") {
      if (typeof obj.intervalId !== "string" || obj.intervalId.length === 0) {
        return null;
      }
      return { op: "remove", intervalId: obj.intervalId };
    }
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
  revision: number;
} {
  const t = useTranslations("dayFeed");
  const [items, setItems] = useState<DayFeedListItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [dayKey, setDayKey] = useState(() => localDayBounds().dayKey);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let source: EventSource | null = null;
    let rolloverTimer: number | undefined;
    let softFailTimer: number | undefined;
    let softFailToasted = false;
    let everOpened = false;
    let authRecoveryAttempted = false;
    let authRecoveryInFlight = false;

    function clearSoftFailTimer(): void {
      if (softFailTimer !== undefined) {
        window.clearTimeout(softFailTimer);
        softFailTimer = undefined;
      }
    }

    async function applySnapshot(): Promise<boolean> {
      try {
        const snap = await loadDaySnapshot();
        if (cancelled) return false;
        setDayKey(snap.dayKey);
        setItems(snap.items);
        setRevision((n) => n + 1);
        return true;
      } catch {
        return false;
      }
    }

    function bindSource(es: EventSource): void {
      es.onopen = () => {
        if (cancelled) return;
        clearSoftFailTimer();
        softFailToasted = false;
        authRecoveryAttempted = false;
        setError(null);
        if (everOpened) {
          void applySnapshot();
        }
        everOpened = true;
      };
      es.addEventListener("day-feed", (ev: MessageEvent<string>) => {
        if (cancelled) return;
        const parsed = parseEvent(ev.data);
        if (parsed == null) return;
        setError(null);
        const bounds = localDayBounds();
        setDayKey(bounds.dayKey);
        if (parsed.op === "remove") {
          setItems((prev) => prev.filter((x) => x.id !== parsed.intervalId));
          setRevision((n) => n + 1);
          return;
        }
        const inDay = isInLocalDay(parsed.interval, bounds);
        setItems((prev) => {
          const kept = prev.filter((x) => isInLocalDay(x, bounds));
          if (!inDay) return kept;
          return mergeUpsert(kept, parsed.interval);
        });
        setRevision((n) => n + 1);
      });
      es.onerror = () => {
        if (cancelled) return;
        if (!authRecoveryAttempted && !authRecoveryInFlight) {
          authRecoveryAttempted = true;
          authRecoveryInFlight = true;
          void (async () => {
            const ok = await refreshSession();
            authRecoveryInFlight = false;
            if (cancelled) return;
            if (!ok) return;
            source?.close();
            source = new EventSource(DAY_FEED_URL);
            bindSource(source);
          })();
          return;
        }
        if (softFailTimer !== undefined || softFailToasted) return;
        softFailTimer = window.setTimeout(() => {
          softFailTimer = undefined;
          if (cancelled) return;
          softFailToasted = true;
          const msg = t("softFail");
          setError(msg);
          toast.error(msg);
        }, SOFT_FAIL_MS);
      };
    }

    async function boot(): Promise<void> {
      setError(null);
      setLoading(true);
      const ok = await applySnapshot();
      if (cancelled) return;
      if (!ok) {
        const msg = t("loadFailed");
        setError(msg);
        toast.error(msg);
      }
      setLoading(false);
      if (cancelled) return;

      source = new EventSource(DAY_FEED_URL);
      bindSource(source);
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
          setRevision((n) => n + 1);
          scheduleRollover();
        },
        Math.max(1000, next.getTime() - now.getTime()),
      );
    };
    scheduleRollover();

    return () => {
      cancelled = true;
      clearSoftFailTimer();
      source?.close();
      if (rolloverTimer !== undefined) window.clearTimeout(rolloverTimer);
    };
  }, [t]);

  return { items, error, loading, dayKey, revision };
}
