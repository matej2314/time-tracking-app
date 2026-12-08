"use client";

import { Icon } from "@iconify/react";
import { useEffect, useState, type ReactElement } from "react";
import { Collapse } from "@/components/ui/collapse";
import { loadDayStatistics } from "@/features/day-stats/load-day-statistics";
import { cn } from "@/lib/utils";
import type { DayStatistics } from "@time-tracking/shared";

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

export function DailyStatsBlock({
  visible,
  revision,
  dayKey,
}: {
  visible: boolean;
  revision: number;
  dayKey: string;
}): ReactElement | null {
  const [open, setOpen] = useState(false);
  const [stats, setStats] = useState<DayStatistics | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible) {
      setStats(null);
      setOpen(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const next = await loadDayStatistics();
        if (!cancelled) setStats(next);
      } catch {
        // keep last-good stats on refetch failure
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible, revision, dayKey]);

  if (!visible) return null;

  return (
    <section
      data-testid="daily-stats"
      className="mt-5 text-left"
      aria-label="Statystyki dzienne"
    >
      <button
        type="button"
        data-testid="daily-stats-toggle"
        className="flex w-full items-center justify-between gap-2 text-left"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="font-(family-name:--font-display) text-lg font-semibold tracking-tight">
          Statystyki dzienne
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
        <div data-testid="daily-stats-body" className="mt-3 space-y-2 text-sm">
          {loading && stats == null ? (
            <p className="text-muted-foreground">Ładowanie…</p>
          ) : stats == null ? (
            <p className="text-muted-foreground">Nie udało się wczytać</p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-[calc(var(--radius)+2px)] border border-border bg-muted/50 px-3 py-3">
                  <div className="text-xs tracking-[0.06em] text-muted-foreground uppercase">
                    Czas pracy
                  </div>
                  <div className="mt-1 font-(family-name:--font-display) text-lg tabular-nums text-foreground">
                    {formatDuration(stats.workDurationMs)}
                  </div>
                </div>
                <div className="rounded-[calc(var(--radius)+2px)] border border-border bg-muted/50 px-3 py-3">
                  <div className="text-xs tracking-[0.06em] text-muted-foreground uppercase">
                    Przerwy
                  </div>
                  <div className="mt-1 font-(family-name:--font-display) text-lg tabular-nums text-foreground">
                    {formatDuration(stats.pauseDurationMs)}
                  </div>
                </div>
              </div>
              {stats.projects.length > 0 ? (
                <div className="mt-2 rounded-[calc(var(--radius)+2px)] border border-border bg-muted/50 px-3 py-3">
                  <div className="text-xs tracking-[0.06em] text-muted-foreground uppercase">
                    Projekty
                  </div>
                  <ul className="mt-2 divide-y divide-border">
                    {stats.projects.map((p) => (
                      <li
                        key={p.projectId}
                        data-testid="daily-stats-project"
                        className="flex justify-between gap-3 py-2 first:pt-0 last:pb-0"
                      >
                        <span className="min-w-0 truncate text-foreground">
                          {p.projectName}
                        </span>
                        <span className="shrink-0 font-(family-name:--font-display) tabular-nums text-foreground">
                          {formatDuration(p.workDurationMs)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          )}
        </div>
      </Collapse>
    </section>
  );
}
