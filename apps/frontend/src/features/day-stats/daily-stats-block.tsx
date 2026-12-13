"use client";

import { Icon } from "@iconify/react";
import { useEffect, useState, type ReactElement } from "react";
import type { DayStatistics } from "@time-tracking/shared";
import { Collapse } from "@/components/ui/collapse";
import { loadDayStatistics } from "@/features/day-stats/load-day-statistics";
import { cn } from "@/lib/utils";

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
  stats: statsProp,
  statsLoading: statsLoadingProp,
}: {
  visible: boolean;
  revision: number;
  dayKey: string;
  /** gdy podane z rodzica — bez własnego fetch */
  stats?: DayStatistics | null;
  /** tylko z rodzicem; lokalny fetch ma własne loading */
  statsLoading?: boolean;
}): ReactElement | null {
  const [open, setOpen] = useState(false);
  const [localStats, setLocalStats] = useState<DayStatistics | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible) {
      setLocalStats(null);
      setOpen(false);
      return;
    }
    if (statsProp !== undefined) {
      return;
    }
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const next = await loadDayStatistics();
        if (!cancelled) setLocalStats(next);
      } catch {
        // keep last-good stats on refetch failure
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible, revision, dayKey, statsProp]);

  if (!visible) return null;

  const stats = statsProp !== undefined ? statsProp : localStats;
  const showLoading =
    statsProp !== undefined
      ? Boolean(statsLoadingProp) && stats == null
      : loading && stats == null;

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
        <span className="font-heading text-lg font-semibold tracking-tight">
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
          {showLoading ? (
            <p className="text-muted-foreground">Ładowanie…</p>
          ) : stats == null ? (
            <p className="text-muted-foreground">Nie udało się wczytać</p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-[var(--radius)] border border-border bg-muted/50 px-3 py-3">
                  <div className="text-xs tracking-[0.06em] text-muted-foreground uppercase">
                    Czas pracy
                  </div>
                  <div className="mt-1 font-heading text-lg tabular-nums text-foreground">
                    {formatDuration(stats.workDurationMs)}
                  </div>
                </div>
                <div className="rounded-[var(--radius)] border border-border bg-muted/50 px-3 py-3">
                  <div className="text-xs tracking-[0.06em] text-muted-foreground uppercase">
                    Przerwy
                  </div>
                  <div className="mt-1 font-heading text-lg tabular-nums text-foreground">
                    {formatDuration(stats.pauseDurationMs)}
                  </div>
                </div>
              </div>
              {stats.projects.length > 0 ? (
                <div className="mt-2 rounded-[var(--radius)] border border-border bg-muted/50 px-3 py-3">
                  <div className="text-xs tracking-[0.06em] text-muted-foreground uppercase">
                    Projekty
                  </div>
                  <ul className="mt-2 space-y-3">
                    {(() => {
                      const max = Math.max(
                        ...stats.projects.map((p) => p.workDurationMs),
                        1,
                      );
                      return stats.projects.map((p) => (
                        <li
                          key={p.projectId}
                          data-testid="daily-stats-project"
                          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1"
                        >
                          <span className="min-w-0 truncate text-foreground">
                            {p.projectName}
                          </span>
                          <span className="font-heading shrink-0 tabular-nums text-foreground">
                            {formatDuration(p.workDurationMs)}
                          </span>
                          <span
                            className="col-span-2 h-2 bg-secondary"
                            aria-hidden
                          >
                            <i
                              className="block h-full bg-primary"
                              style={{
                                width: `${Math.max(2, (p.workDurationMs / max) * 100)}%`,
                              }}
                            />
                          </span>
                        </li>
                      ));
                    })()}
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
