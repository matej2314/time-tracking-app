"use client";

import { useEffect, useState, type ReactElement } from "react";
import type { DayFeedListItem } from "@/features/day-feed/day-feed.types";
import {
  clampPos,
  formatHm,
  minutesOfDay,
  ribbonTicks,
  segmentStyle,
  segmentsFromFeed,
} from "@/features/day-feed/ribbon-segments";
import { cn } from "@/lib/utils";

export function DayRibbon({
  items,
  openSegment,
}: {
  items: readonly DayFeedListItem[];
  openSegment: {
    id: string;
    type: "work" | "pause";
    startedAt: Date;
    projectName: string;
  } | null;
}): ReactElement {
  // null do mountu — unika hydration mismatch (TZ/zegar serwera ≠ klienta)
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const segments = segmentsFromFeed({
    items,
    now: now ?? new Date(0),
    open: now == null ? null : openSegment,
  });

  const dayNote =
    now == null
      ? null
      : `${now.toLocaleDateString("pl-PL", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })} · czas lokalny`;

  return (
    <section
      className="mt-7 text-left"
      aria-label="Przebieg dnia"
      data-testid="day-ribbon-section"
    >
      <div className="border-t-2 border-foreground pt-7">
        <h2 className="font-heading text-lg font-semibold tracking-tight">
          Przebieg dnia
        </h2>
        {dayNote != null ? (
          <p
            className="mt-1 text-[0.8rem] text-muted-foreground"
            data-testid="day-ribbon-note"
          >
            {dayNote}
          </p>
        ) : null}
      </div>
      <div className="mt-3" data-testid="day-ribbon">
        <div className="relative h-[1.3rem] border-b border-border" aria-hidden>
          {ribbonTicks().map((m) => (
            <span
              key={m}
              className="absolute bottom-0 -translate-x-1/2 pb-0.5 text-[0.7rem] text-muted-foreground tabular-nums after:absolute after:bottom-[-1px] after:left-1/2 after:h-[5px] after:w-px after:bg-[color:var(--border-strong)]"
              style={{ left: `${clampPos(m)}%` }}
            >
              {formatHm(m)}
            </span>
          ))}
        </div>
        <div
          className="relative h-14 border border-t-0 border-border bg-secondary"
          role="group"
          aria-label="Przebieg bieżącego dnia, 06:00–22:00"
        >
          {segments.map((seg) => {
            const style = segmentStyle(seg);
            return (
              <span
                key={seg.id}
                title={seg.label}
                data-testid={`day-ribbon-seg-${seg.id}`}
                className={cn(
                  "absolute top-0 bottom-0",
                  seg.open && "border border-dashed border-primary bg-accent",
                  !seg.open && seg.type === "work" && "bg-primary",
                  !seg.open &&
                  seg.type === "pause" &&
                  "border-y border-[color:var(--border-strong)] bg-[repeating-linear-gradient(135deg,var(--border-strong)_0_3px,transparent_3px_7px)]",
                )}
                style={{ left: style.left, width: style.width }}
              >
                <span className="sr-only">{seg.label}</span>
              </span>
            );
          })}
          {now != null ? (
            <span
              className="absolute -top-[1.3rem] bottom-0 w-0.5 bg-destructive"
              style={{ left: `${clampPos(minutesOfDay(now))}%` }}
              data-testid="day-ribbon-now"
            >
              <span className="absolute top-0 left-1 translate-x-0 text-[0.68rem] whitespace-nowrap text-destructive tabular-nums">
                {formatHm(minutesOfDay(now))}
              </span>
            </span>
          ) : null}
        </div>
        <p className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[0.8rem] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <i
              aria-hidden
              className="inline-block h-2.5 w-[18px] shrink-0 border border-[color:var(--border-strong)] bg-primary"
            />
            praca
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i
              aria-hidden
              className="inline-block h-2.5 w-[18px] shrink-0 border border-[color:var(--border-strong)] bg-[repeating-linear-gradient(135deg,var(--border-strong)_0_3px,transparent_3px_7px)]"
            />
            przerwa
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i
              aria-hidden
              className="inline-block h-2.5 w-[18px] shrink-0 border border-dashed border-primary bg-accent"
            />
            odcinek otwarty
          </span>
        </p>
      </div>
    </section>
  );
}
