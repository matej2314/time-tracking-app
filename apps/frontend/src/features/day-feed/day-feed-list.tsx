"use client";

import { Icon } from "@iconify/react";
import { useState, type ReactElement } from "react";
import { Collapse } from "@/components/ui/collapse";
import type { DayFeedListItem } from "@/features/day-feed/day-feed.types";
import { cn } from "@/lib/utils";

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

export function DayFeedList({
  items,
  loading,
}: {
  items: DayFeedListItem[];
  loading: boolean;
}): ReactElement {
  const [open, setOpen] = useState(false);

  return (
    <section
      data-testid="day-feed"
      className="mt-6 text-left"
      aria-label="Interwały dobowe"
    >
      <button
        type="button"
        data-testid="day-feed-toggle"
        className="flex w-full items-center justify-between gap-2 text-left"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="font-(family-name:--font-display) text-lg font-semibold tracking-tight">
          Interwały dobowe
        </span>
        <Icon
          icon="lucide:chevron-down"
          className={cn(
            "size-5 shrink-0 text-muted-foreground transition-transform duration-200 ease-out",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>

      <Collapse open={open}>
        <div data-testid="day-feed-body" className="mt-3">
          <p className="text-sm text-muted-foreground">
            Interwały bieżącej doby · wszystkie projekty
          </p>

          {loading ? (
            <p
              data-testid="day-feed-loading"
              className="mt-4 text-sm text-muted-foreground"
            >
              Ładowanie…
            </p>
          ) : items.length === 0 ? (
            <p
              data-testid="day-feed-empty"
              className="mt-4 text-sm text-muted-foreground"
            >
              Brak zakończonych interwałów w tej dobie
            </p>
          ) : (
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
                        · {item.employerName === "" ? "—" : item.employerName}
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
          )}
        </div>
      </Collapse>
    </section>
  );
}
