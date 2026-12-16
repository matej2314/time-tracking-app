"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState, type ReactElement } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  DayFeedListItem,
  DayFeedOpenSegment,
} from "@/features/day-feed/day-feed.types";
import {
  clampPos,
  formatHm,
  minutesOfDay,
  ribbonTicks,
  segmentStyle,
  segmentsFromFeed,
} from "@/features/day-feed/ribbon-segments";
import { formatHumanDurationI18n } from "@/features/tracking/tracking-format";
import { displayEmployerLabel } from "@/lib/employer-label";
import { cn } from "@/lib/utils";

type RibbonDetails = {
  type: "work" | "pause";
  open: boolean;
  startedAt: Date;
  endedAt: Date | null;
  durationMs: number;
  projectName: string;
  employerName: string;
  employerIsSystem: boolean;
  taskName: string;
};

function resolveDetails(
  id: string,
  items: readonly DayFeedListItem[],
  open: DayFeedOpenSegment | null,
  now: Date,
): RibbonDetails | null {
  if (open != null && open.id === id) {
    return {
      type: open.type,
      open: true,
      startedAt: open.startedAt,
      endedAt: null,
      durationMs: Math.max(0, now.getTime() - open.startedAt.getTime()),
      projectName: open.projectName,
      employerName: open.employerName,
      employerIsSystem: open.employerIsSystem,
      taskName: open.taskName,
    };
  }
  const item = items.find((i) => i.id === id);
  if (item == null) return null;
  return {
    type: item.type,
    open: false,
    startedAt: new Date(item.startedAt),
    endedAt: new Date(item.endedAt),
    durationMs: item.durationMs,
    projectName: item.projectName,
    employerName: item.employerName,
    employerIsSystem: item.employerIsSystem,
    taskName: item.taskName ?? "",
  };
}

function dash(value: string, empty: string): string {
  return value.trim().length > 0 ? value : empty;
}

function formatClock(d: Date, locale: string, empty: string): string {
  if (Number.isNaN(d.getTime())) return empty;
  return d.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function DayRibbon({
  items,
  openSegment,
}: {
  items: readonly DayFeedListItem[];
  openSegment: DayFeedOpenSegment | null;
}): ReactElement {
  const t = useTranslations("dayFeed");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  // null do mountu — unika hydration mismatch (TZ/zegar serwera ≠ klienta)
  const [now, setNow] = useState<Date | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const clock = now ?? new Date(0);
  const segmentLabels = useMemo(
    () => ({
      pauseClosed: (from: string, to: string) =>
        t("ribbonPauseClosed", { from, to }),
      workClosed: (project: string, from: string, to: string) =>
        t("ribbonWorkClosed", { project, from, to }),
      pauseOpen: (from: string) => t("ribbonPauseOpen", { from }),
      workOpen: (project: string, from: string) =>
        t("ribbonWorkOpen", { project, from }),
    }),
    [t],
  );
  const segments = segmentsFromFeed({
    items,
    now: clock,
    labels: segmentLabels,
    open: now == null ? null : openSegment,
  });

  const details =
    selectedId == null
      ? null
      : resolveDetails(selectedId, items, openSegment, clock);

  const dayNote =
    now == null
      ? null
      : `${now.toLocaleDateString(locale, {
        day: "numeric",
        month: "long",
        year: "numeric",
      })} · ${t("dayNoteSuffix")}`;

  return (
    <section
      className="mt-7 text-left"
      aria-label={t("ribbonTitle")}
      data-testid="day-ribbon-section"
    >
      <div className="border-t-2 border-foreground pt-7">
        <h2 className="font-heading text-lg font-semibold tracking-tight">
          {t("ribbonTitle")}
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
      <div className="mt-3 pt-5" data-testid="day-ribbon">
        <div className="relative h-[1.3rem] border-b border-border" aria-hidden>
          {ribbonTicks().map((m) => (
            <span
              key={m}
              className="absolute bottom-0 -translate-x-1/2 pb-0.5 text-[0.7rem] text-muted-foreground tabular-nums after:absolute after:-bottom-px after:left-1/2 after:h-1.25 after:w-0.75 after:bg-(--border-strong)"
              style={{ left: `${clampPos(m)}%` }}
            >
              {formatHm(m)}
            </span>
          ))}
        </div>
        <div
          className="relative h-14 border border-t-0 border-border bg-secondary"
          role="group"
          aria-label={t("ribbonLead")}
        >
          {segments.map((seg) => {
            const style = segmentStyle(seg);
            return (
              <button
                key={seg.id}
                type="button"
                title={seg.label}
                aria-label={seg.label}
                data-testid={`day-ribbon-seg-${seg.id}`}
                onClick={() => setSelectedId(seg.id)}
                className={cn(
                  "absolute top-0 bottom-0 cursor-pointer p-0",
                  seg.open && "border border-dashed border-primary bg-accent",
                  !seg.open && seg.type === "work" && "bg-primary",
                  !seg.open &&
                  seg.type === "pause" &&
                  "border-y border-(--border-strong) bg-[repeating-linear-gradient(135deg,var(--border-strong)_0_3px,transparent_3px_7px)]",
                )}
                style={{ left: style.left, width: style.width }}
              >
                <span className="sr-only">{seg.label}</span>
              </button>
            );
          })}
          {now != null ? (
            <span
              className="absolute -top-[calc(1.25rem+1.3rem)] bottom-0 w-0.5 bg-destructive"
              style={{ left: `${clampPos(minutesOfDay(now))}%` }}
              data-testid="day-ribbon-now"
            >
              <span className="absolute top-0 left-1 text-[0.68rem] leading-none whitespace-nowrap text-destructive tabular-nums">
                {formatHm(minutesOfDay(now))}
              </span>
            </span>
          ) : null}
        </div>
        <p className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[0.8rem] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <i
              aria-hidden
              className="inline-block h-2.5 w-4.5 shrink-0 border border-(--border-strong) bg-primary"
            />
            {t("legendWork")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i
              aria-hidden
              className="inline-block h-2.5 w-4.5 shrink-0 border border-(--border-strong) bg-[repeating-linear-gradient(135deg,var(--border-strong)_0_3px,transparent_3px_7px)]"
            />
            {t("legendPause")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i
              aria-hidden
              className="inline-block h-2.5 w-4.5 shrink-0 border border-dashed border-primary bg-accent"
            />
            {t("openSegment")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i
              aria-hidden
              className="inline-block h-2.5 w-0.5 shrink-0 bg-destructive"
            />
            {t("legendNow")}
          </span>
          <span
            className="basis-full text-[0.75rem] text-muted-foreground sm:basis-auto"
            data-testid="day-ribbon-click-hint"
          >
            {t("clickHint")}
          </span>
        </p>
      </div>

      <Dialog
        open={details != null}
        onOpenChange={(next) => {
          if (!next) setSelectedId(null);
        }}
      >
        <DialogContent data-testid="ribbon-segment-dialog">
          {details != null ? (
            <>
              <DialogHeader>
                <DialogTitle>
                  {details.type === "work"
                    ? t("workSegment")
                    : t("breakSegment")}
                </DialogTitle>
              </DialogHeader>
              <p className="mt-2 text-sm text-muted-foreground tabular-nums">
                {formatClock(details.startedAt, locale, tCommon("dash"))}–
                {details.endedAt == null
                  ? t("now")
                  : formatClock(details.endedAt, locale, tCommon("dash"))}{" "}
                · {formatHumanDurationI18n(details.durationMs, tCommon)}
              </p>
              <dl className="mt-4 grid gap-2 text-sm">
                <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2">
                  <dt className="text-muted-foreground">{t("detailProject")}</dt>
                  <dd>
                    {dash(details.projectName, tCommon("dash"))}
                  </dd>
                </div>
                <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2">
                  <dt className="text-muted-foreground">
                    {t("detailEmployer")}
                  </dt>
                  <dd>
                    {displayEmployerLabel(
                      details.employerName,
                      details.employerIsSystem,
                      tCommon("ownProject"),
                      tCommon("dash"),
                    )}
                  </dd>
                </div>
                <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2">
                  <dt className="text-muted-foreground">{t("detailTask")}</dt>
                  <dd>{dash(details.taskName, tCommon("dash"))}</dd>
                </div>
                <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2">
                  <dt className="text-muted-foreground">{t("detailState")}</dt>
                  <dd>
                    {details.open ? t("openSegment") : t("closedSegment")}
                  </dd>
                </div>
              </dl>
              <DialogFooter className="mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedId(null)}
                >
                  {tCommon("close")}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
