"use client";

import { Icon } from "@iconify/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, type ReactElement } from "react";
import { toast } from "sonner";
import { envelopeToastMessage } from "@/lib/envelope-message";
import { Button } from "@/components/ui/button";
import { Collapse } from "@/components/ui/collapse";
import { CONFIRM_TOASTER_ID } from "@/components/ui/sonner";
import { AddIntervalDialog } from "@/features/day-feed/add-interval-dialog";
import type {
  DayFeedListItem,
  DayFeedOpenSegment,
} from "@/features/day-feed/day-feed.types";
import {
  formatHumanDurationI18n,
} from "@/features/tracking/tracking-format";
import type { TrackingProjectOption } from "@/features/tracking/tracking.types";
import { apiFetch } from "@/lib/api-fetch";
import { employerSubtitleLabel } from "@/lib/employer-label";
import { cn } from "@/lib/utils";

export type { DayFeedOpenSegment };

function formatClock(
  isoOrDate: string | Date,
  locale: string,
): string {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  return d.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function subtitleParts(
  taskName: string,
  employerName: string,
  employerIsSystem: boolean,
  ownProject: string,
): string {
  const employer = employerSubtitleLabel(
    employerName,
    employerIsSystem,
    ownProject,
  );
  return [taskName, employer].filter((x) => x.length > 0).join(" · ");
}

function OpenSpineItem({
  segment,
  now,
}: {
  segment: DayFeedOpenSegment;
  now: Date;
}): ReactElement {
  const t = useTranslations("dayFeed");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const durationMs = Math.max(0, now.getTime() - segment.startedAt.getTime());
  const sub = subtitleParts(
    segment.taskName,
    segment.employerName,
    segment.employerIsSystem,
    tCommon("ownProject"),
  );
  return (
    <li
      data-testid="day-feed-item"
      data-type={segment.type}
      data-open="true"
      className={cn(
        "relative grid grid-cols-1 items-center gap-x-4 gap-y-2 border-b border-border py-2.5 pr-2 pl-4 transition-colors hover:bg-secondary sm:grid-cols-[7.5rem_minmax(0,1fr)_auto]",
        "before:absolute before:top-1/2 before:left-[-1px] before:h-0.5 before:w-[1.1rem] before:-translate-y-1/2 before:bg-destructive",
      )}
    >
      <span className="font-heading text-[0.95rem] tabular-nums">
        {t("timeRangeNow", {
          from: formatClock(segment.startedAt, locale),
        })}
      </span>
      <span className="min-w-0">
        <b className="font-semibold">{segment.projectName}</b>
        {sub ? (
          <span className="block text-[0.82rem] text-muted-foreground">
            {sub}
          </span>
        ) : null}
      </span>
      <div className="grid grid-cols-[auto_auto] items-center justify-items-end gap-x-4 gap-y-1.5">
        <span
          className={cn(
            "text-[0.72rem] tracking-[0.1em] uppercase",
            segment.type === "work"
              ? "text-accent-foreground"
              : "text-[color:var(--warn-ink)]",
          )}
        >
          {segment.type === "work" ? t("typeWork") : t("typePause")}
        </span>
        <span className="font-heading tabular-nums">
          {formatHumanDurationI18n(durationMs, tCommon)}
        </span>
        <span className="col-span-full justify-self-end text-[0.8rem] text-muted-foreground">
          {t("openSegment")}
        </span>
      </div>
    </li>
  );
}

function ClosedSpineItem({
  item,
  onConfirmDelete,
}: {
  item: DayFeedListItem;
  onConfirmDelete: (item: DayFeedListItem) => void;
}): ReactElement {
  const t = useTranslations("dayFeed");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const sub = subtitleParts(
    item.taskName ?? "",
    item.employerName,
    item.employerIsSystem,
    tCommon("ownProject"),
  );
  return (
    <li
      data-testid="day-feed-item"
      data-type={item.type}
      data-open="false"
      className={cn(
        "relative grid grid-cols-1 items-center gap-x-4 gap-y-2 border-b border-border py-2.5 pr-2 pl-4 transition-colors hover:bg-secondary sm:grid-cols-[7.5rem_minmax(0,1fr)_auto]",
        "before:absolute before:top-1/2 before:left-[-1px] before:h-0.5 before:-translate-y-1/2",
        item.type === "work"
          ? "before:w-[0.85rem] before:bg-primary"
          : "before:w-2 before:bg-[color:var(--border-strong)]",
      )}
    >
      <span className="font-heading text-[0.95rem] tabular-nums">
        {formatClock(item.startedAt, locale)}–
        {formatClock(item.endedAt, locale)}
      </span>
      <span className="min-w-0">
        <b className="font-semibold">{item.projectName}</b>
        {sub ? (
          <span className="block text-[0.82rem] text-muted-foreground">
            {sub}
          </span>
        ) : (
          <span className="block text-[0.82rem] text-muted-foreground">
            {tCommon("dash")}
          </span>
        )}
      </span>
      <div className="grid grid-cols-[auto_auto] items-center justify-items-end gap-x-4 gap-y-1.5">
        <span
          className={cn(
            "text-[0.72rem] tracking-[0.1em] uppercase",
            item.type === "work"
              ? "text-accent-foreground"
              : "text-[color:var(--warn-ink)]",
          )}
        >
          {item.type === "work" ? t("typeWork") : t("typePause")}
        </span>
        <span className="font-heading tabular-nums">
          {formatHumanDurationI18n(item.durationMs, tCommon)}
        </span>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          className="col-span-full h-7 justify-self-end px-2 text-[0.8rem]"
          data-testid={`day-feed-delete-${item.id}`}
          onClick={() => onConfirmDelete(item)}
        >
          {tCommon("delete")}
        </Button>
      </div>
    </li>
  );
}

export function DayFeedList({
  items,
  loading,
  projects,
  openSegment = null,
}: {
  items: DayFeedListItem[];
  loading: boolean;
  projects: TrackingProjectOption[];
  openSegment?: DayFeedOpenSegment | null;
}): ReactElement {
  const t = useTranslations("dayFeed");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const [open, setOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (openSegment == null) return;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [openSegment]);

  const totalCount = items.length + (openSegment != null ? 1 : 0);

  function confirmDelete(item: DayFeedListItem): void {
    toast(t("deleteIntervalConfirm"), {
      id: `confirm-delete-interval-${item.id}`,
      toasterId: CONFIRM_TOASTER_ID,
      duration: Infinity,
      action: {
        label: tCommon("delete"),
        onClick: () => {
          void (async () => {
            const res = await apiFetch(`/api/intervals/${item.id}`, {
              method: "DELETE",
            });
            if (!res.ok && res.status !== 204) {
              toast.error(
                envelopeToastMessage(
                  tErrors,
                  await res.json().catch(() => null),
                  res.status,
                ),
              );
              return;
            }
            toast.success(t("deleteSuccess"));
          })();
        },
      },
      cancel: { label: tCommon("cancel"), onClick: () => undefined },
    });
  }

  return (
    <section
      data-testid="day-feed"
      className="mt-0 border-t border-border text-left"
      aria-label={t("title")}
    >
      <button
        type="button"
        data-testid="day-feed-toggle"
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
        <span className="ml-auto font-sans text-[0.85rem] font-normal text-muted-foreground tabular-nums">
          {t("segmentCount", { count: totalCount })}
        </span>
      </button>

      <AddIntervalDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        projects={projects}
      />

      <Collapse open={open}>
        <div data-testid="day-feed-body" className="px-1 pt-1 pb-4">
          <div className="mb-2.5 flex justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1 text-[0.875rem]"
              data-testid="day-feed-add"
              disabled={projects.length === 0}
              onClick={() => setAddOpen(true)}
            >
              <Icon icon="mdi:plus" className="size-4" aria-hidden />
              {t("addEntry")}
            </Button>
          </div>

          {loading ? (
            <p
              data-testid="day-feed-loading"
              className="text-sm text-muted-foreground"
            >
              {tCommon("loading")}
            </p>
          ) : totalCount === 0 ? (
            <div
              data-testid="day-feed-empty"
              className="border-t border-border px-2 py-6 text-muted-foreground"
            >
              <strong className="mb-1 block font-heading text-foreground">
                {t("emptyTitle")}
              </strong>
              <p className="text-sm">{t("emptyBody")}</p>
            </div>
          ) : (
            <ul
              className="relative m-0 list-none py-0 pl-[1.1rem] before:absolute before:top-2 before:bottom-2 before:left-0 before:w-px before:bg-[color:var(--border-strong)]"
              data-testid="day-feed-spine"
            >
              {openSegment != null ? (
                <OpenSpineItem segment={openSegment} now={now} />
              ) : null}
              {items.map((item) => (
                <ClosedSpineItem
                  key={item.id}
                  item={item}
                  onConfirmDelete={confirmDelete}
                />
              ))}
            </ul>
          )}
        </div>
      </Collapse>
    </section>
  );
}
