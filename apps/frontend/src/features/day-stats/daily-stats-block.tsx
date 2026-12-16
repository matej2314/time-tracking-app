"use client";

import { Icon } from "@iconify/react";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactElement } from "react";
import type { DayStatistics } from "@time-tracking/shared";
import { Collapse } from "@/components/ui/collapse";
import { loadDayStatistics } from "@/features/day-stats/load-day-statistics";
import { formatHumanDurationI18n } from "@/features/tracking/tracking-format";
import type { TrackingProjectOption } from "@/features/tracking/tracking.types";
import { displayEmployerLabel } from "@/lib/employer-label";
import { cn } from "@/lib/utils";

function pauseShareLabel(
  workMs: number,
  pauseMs: number,
  dash: string,
  formatPercent: (percent: number) => string,
): string {
  const total = workMs + pauseMs;
  if (total <= 0) return dash;
  return formatPercent(Math.round((pauseMs / total) * 100));
}

export function DailyStatsBlock({
  visible,
  revision,
  dayKey,
  stats: statsProp,
  statsLoading: statsLoadingProp,
  projects = [],
}: {
  visible: boolean;
  revision: number;
  dayKey: string;
  /** gdy podane z rodzica — bez własnego fetch */
  stats?: DayStatistics | null;
  /** tylko z rodzicem; lokalny fetch ma własne loading */
  statsLoading?: boolean;
  projects?: readonly TrackingProjectOption[];
}): ReactElement | null {
  const t = useTranslations("dayStats");
  const tCommon = useTranslations("common");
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

  const summary =
    stats == null
      ? ""
      : t("summaryLine", {
        work: formatHumanDurationI18n(stats.workDurationMs, tCommon),
        breaks: formatHumanDurationI18n(stats.pauseDurationMs, tCommon),
      });

  return (
    <section
      data-testid="daily-stats"
      className="mt-5 border-t border-border text-left"
      aria-label={t("title")}
    >
      <button
        type="button"
        data-testid="daily-stats-toggle"
        className="flex w-full items-center gap-2.5 py-3 text-left font-heading text-base font-semibold transition-colors hover:text-primary"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon
          icon="mdi:chevron-right"
          className={cn(
            "size-[1.35rem] shrink-0 text-muted-foreground transition-transform duration-200 ease-out",
            open && "rotate-90",
          )}
          aria-hidden
        />
        {t("title")}
        {summary ? (
          <span className="ml-auto font-sans text-[0.85rem] font-normal text-muted-foreground tabular-nums">
            {summary}
          </span>
        ) : null}
      </button>

      <Collapse open={open}>
        <div
          data-testid="daily-stats-body"
          className="px-1 pt-1 pb-4 text-sm"
        >
          {showLoading ? (
            <p className="text-muted-foreground">{tCommon("loading")}</p>
          ) : stats == null ? (
            <p className="text-muted-foreground">{t("loadFailed")}</p>
          ) : (
            <div className="grid gap-4">
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3.5 border-b border-border pb-3.5 md:grid-cols-[repeat(auto-fit,minmax(170px,1fr))]">
                <div>
                  <dt className="text-[0.68rem] tracking-[0.12em] text-muted-foreground uppercase">
                    {t("total")}
                  </dt>
                  <dd className="mt-0.5 font-heading text-[1.45rem] tabular-nums">
                    {formatHumanDurationI18n(
                      stats.workDurationMs + stats.pauseDurationMs,
                      tCommon,
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.68rem] tracking-[0.12em] text-muted-foreground uppercase">
                    {t("workTime")}
                  </dt>
                  <dd className="mt-0.5 font-heading text-[1.45rem] tabular-nums">
                    {formatHumanDurationI18n(stats.workDurationMs, tCommon)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.68rem] tracking-[0.12em] text-muted-foreground uppercase">
                    {t("breaks")}
                  </dt>
                  <dd className="mt-0.5 font-heading text-[1.45rem] tabular-nums">
                    {formatHumanDurationI18n(stats.pauseDurationMs, tCommon)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.68rem] tracking-[0.12em] text-muted-foreground uppercase">
                    {t("breakShare")}
                  </dt>
                  <dd className="mt-0.5 font-heading text-[1.45rem] tabular-nums">
                    {pauseShareLabel(
                      stats.workDurationMs,
                      stats.pauseDurationMs,
                      tCommon("dash"),
                      (percent) => t("breakSharePercent", { percent }),
                    )}
                  </dd>
                </div>
              </dl>
              <div>
                <p className="mb-2 text-[0.78rem] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                  {t("projectsSection")}
                </p>
                {stats.projects.length === 0 ? (
                  <p className="text-muted-foreground">
                    {t("emptyProjects")}
                  </p>
                ) : (
                  <div className="grid gap-2">
                    {(() => {
                      const max = Math.max(
                        ...stats.projects.map(
                          (p) => p.workDurationMs + p.pauseDurationMs,
                        ),
                        1,
                      );
                      return stats.projects.map((p) => {
                        const project = projects.find(
                          (x) => x.id === p.projectId,
                        );
                        const employer = displayEmployerLabel(
                          project?.employerName ?? "",
                          project?.employerIsSystem ?? false,
                          tCommon("ownProject"),
                          tCommon("dash"),
                        );
                        const totalMs =
                          p.workDurationMs + p.pauseDurationMs;
                        return (
                          <div
                            key={p.projectId}
                            data-testid="daily-stats-project"
                            className="grid grid-cols-1 items-center gap-x-3.5 gap-y-1 text-[0.9rem] sm:grid-cols-[minmax(120px,15rem)_minmax(0,1fr)_auto]"
                          >
                            <span className="min-w-0">
                              {p.projectName}
                              <br />
                              <span className="text-[0.8rem] text-muted-foreground">
                                {employer}
                              </span>
                              <br />
                              <span className="text-[0.75rem] text-muted-foreground">
                                {t("projectWork", {
                                  work: formatHumanDurationI18n(
                                    p.workDurationMs,
                                    tCommon,
                                  ),
                                })}
                                {" · "}
                                {t("projectBreaks", {
                                  breaks: formatHumanDurationI18n(
                                    p.pauseDurationMs,
                                    tCommon,
                                  ),
                                })}
                              </span>
                            </span>
                            <span
                              className="flex h-3.25 overflow-hidden border border-border bg-secondary sm:order-0 order-last"
                              aria-hidden
                            >
                              {p.segments.map((seg, i) => (
                                <i
                                  key={`${p.projectId}-${i}`}
                                  className={
                                    seg.type === "work"
                                      ? "block h-full bg-primary"
                                      : "block h-full bg-[repeating-linear-gradient(135deg,var(--border-strong)_0_3px,transparent_3px_7px)]"
                                  }
                                  style={{
                                    width: `${Math.max(0, (seg.durationMs / max) * 100)}%`,
                                  }}
                                />
                              ))}
                            </span>
                            <span className="font-heading shrink-0 tabular-nums">
                              {formatHumanDurationI18n(totalMs, tCommon)}
                            </span>
                          </div>
                        );
                      });
                    })()}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Collapse>
    </section>
  );
}
