"use client";

import type { ReactElement } from "react";
import { useDayFeed } from "@/features/day-feed/use-day-feed";

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

function formatClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DayFeedList(): ReactElement {
  const { items, error, loading } = useDayFeed();

  return (
    <section
      data-testid="day-feed"
      className="mt-6 text-left"
      aria-label="Feed dnia"
    >
      <h2 className="font-(family-name:--font-display) text-lg font-semibold tracking-tight">
        Dzisiaj
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Interwały bieżącej doby · wszystkie projekty
      </p>

      {error ? (
        <p
          data-testid="day-feed-error"
          className="mt-3 text-[0.9rem] text-destructive"
        >
          {error}
        </p>
      ) : null}

      {loading ? (
        <p
          data-testid="day-feed-loading"
          className="mt-4 text-sm text-muted-foreground"
        >
          Ładowanie…
        </p>
      ) : !error && items.length === 0 ? (
        <p
          data-testid="day-feed-empty"
          className="mt-4 text-sm text-muted-foreground"
        >
          Brak zakończonych interwałów w tej dobie
        </p>
      ) : items.length > 0 ? (
        <ul className="mt-4 divide-y divide-border border-t border-border">
          {items.map((item) => (
            <li
              key={item.id}
              data-testid="day-feed-item"
              className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:justify-between"
            >
              <div>
                <div className="text-[0.95rem] text-foreground">
                  {item.projectName}
                  <span className="text-muted-foreground">
                    {" "}
                    · {item.employerName}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {item.type === "work" ? "praca" : "pauza"} ·{" "}
                  {formatClock(item.startedAt)}–{formatClock(item.endedAt)}
                </div>
              </div>
              <div className="font-(family-name:--font-display) text-sm tabular-nums text-foreground">
                {formatDuration(item.durationMs)}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
