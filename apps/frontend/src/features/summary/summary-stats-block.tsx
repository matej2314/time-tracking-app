"use client";

import { Icon } from "@iconify/react";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactElement } from "react";
import { Collapse } from "@/components/ui/collapse";
import { loadSummaryStatistics } from "@/features/summary/load-summary-statistics";
import { cn } from "@/lib/utils";
import type { SummaryStatistics } from "@time-tracking/shared";

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

function isEmptyAggregate(stats: SummaryStatistics): boolean {
  return (
    stats.workDurationMs === 0 &&
    stats.pauseDurationMs === 0 &&
    stats.projects.length === 0
  );
}

export function SummaryStatsBlock({
  revision,
}: {
  revision: number;
}): ReactElement | null {
  const t = useTranslations("summary");
  const tStats = useTranslations("dayStats");
  const [open, setOpen] = useState(false);
  const [stats, setStats] = useState<SummaryStatistics | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const next = await loadSummaryStatistics();
        if (!cancelled) setStats(next);
      } catch {
        // first load: leave stats null → hide; refetch: keep last-good
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [revision]);

  if (!ready || stats == null || isEmptyAggregate(stats)) return null;

  return (
    <section
      data-testid="summary-stats"
      className="mt-5 text-left"
      aria-label={t("stats")}
    >
      <button
        type="button"
        data-testid="summary-stats-toggle"
        className="flex w-full items-center justify-between gap-2 text-left"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="font-(family-name:--font-display) text-lg font-semibold tracking-tight">
          {t("stats")}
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
        <div data-testid="summary-stats-body" className="mt-3 space-y-2 text-sm">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-[calc(var(--radius)+2px)] border border-border bg-muted/50 px-3 py-3">
              <div className="text-xs tracking-[0.06em] text-muted-foreground uppercase">
                {tStats("workTime")}
              </div>
              <div className="mt-1 font-(family-name:--font-display) text-lg tabular-nums text-foreground">
                {formatDuration(stats.workDurationMs)}
              </div>
            </div>
            <div className="rounded-[calc(var(--radius)+2px)] border border-border bg-muted/50 px-3 py-3">
              <div className="text-xs tracking-[0.06em] text-muted-foreground uppercase">
                {tStats("breaks")}
              </div>
              <div className="mt-1 font-(family-name:--font-display) text-lg tabular-nums text-foreground">
                {formatDuration(stats.pauseDurationMs)}
              </div>
            </div>
          </div>
          {stats.projects.length > 0 ? (
            <div className="mt-2 rounded-[calc(var(--radius)+2px)] border border-border bg-muted/50 px-3 py-3">
              <div className="text-xs tracking-[0.06em] text-muted-foreground uppercase">
                {tStats("projectsSection")}
              </div>
              <ul className="mt-2 divide-y divide-border">
                {stats.projects.map((p) => (
                  <li
                    key={p.projectId}
                    data-testid="summary-stats-project"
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
        </div>
      </Collapse>
    </section>
  );
}
