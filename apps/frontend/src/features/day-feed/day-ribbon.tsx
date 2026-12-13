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
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const segments = segmentsFromFeed({ items, now, open: openSegment });
  const nowLeft = clampPos(minutesOfDay(now));

  return (
    <section
      className="mt-6 text-left"
      aria-label="Przebieg dnia"
      data-testid="day-ribbon-section"
    >
      <h2 className="font-heading border-t-2 border-foreground pt-3 text-lg font-semibold tracking-tight">
        Przebieg dnia
      </h2>
      <div className="mt-3" data-testid="day-ribbon">
        <div className="relative h-[1.3rem] border-b border-border" aria-hidden>
          {ribbonTicks().map((m) => (
            <span
              key={m}
              className="absolute bottom-0 -translate-x-1/2 pb-0.5 text-[0.7rem] text-muted-foreground tabular-nums"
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
                  "border-y border-border bg-[repeating-linear-gradient(135deg,var(--border)_0_3px,transparent_3px_7px)]",
                )}
                style={{ left: style.left, width: style.width }}
              >
                <span className="sr-only">{seg.label}</span>
              </span>
            );
          })}
          <span
            className="absolute top-0 bottom-0 w-px bg-foreground"
            style={{ left: `${nowLeft}%` }}
            data-testid="day-ribbon-now"
          >
            <span className="absolute top-full left-1/2 mt-0.5 -translate-x-1/2 text-[0.65rem] text-muted-foreground tabular-nums">
              {formatHm(minutesOfDay(now))}
            </span>
          </span>
        </div>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>praca</span>
          <span>przerwa</span>
          <span>odcinek otwarty</span>
        </p>
      </div>
    </section>
  );
}
