"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState, type ReactElement } from "react";
import { Popover } from "@base-ui/react/popover";
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react";
import { cn } from "cn";
import { Button, buttonVariants } from "@/components/ui/button";

const WEEKDAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

function parseIsoDate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (match == null) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const date = new Date(y, m - 1, d);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return null;
  }
  return date;
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatDisplay(iso: string, locale: string): string {
  const date = parseIsoDate(iso);
  if (date == null) return "";
  return date.toLocaleDateString(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function monthLabel(view: Date, locale: string): string {
  return view.toLocaleDateString(locale, { month: "long", year: "numeric" });
}

function weekdayLabels(locale: string): string[] {
  const monday = new Date(2024, 0, 1);
  const formatter = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const labels: string[] = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    labels.push(formatter.format(d).replace(/\.$/, ""));
  }
  return labels;
}

function buildMonthCells(view: Date): Array<Date | null> {
  const year = view.getFullYear();
  const month = view.getMonth();
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const mondayOffset = (first.getDay() + 6) % 7;
  const cells: Array<Date | null> = [];
  for (let i = 0; i < mondayOffset; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function DatePicker({
  id,
  value,
  onChange,
  disabled = false,
  className,
  "data-testid": testId,
}: {
  id?: string;
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  className?: string;
  "data-testid"?: string;
}): ReactElement {
  const t = useTranslations("datePicker");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const weekdays = useMemo(() => weekdayLabels(locale), [locale]);
  const selected = useMemo(() => parseIsoDate(value), [value]);
  const [view, setView] = useState(() => {
    const base = selected ?? new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const cells = useMemo(() => buildMonthCells(view), [view]);
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, [open]);

  function handleOpenChange(next: boolean): void {
    if (next) {
      const base = selected ?? new Date();
      setView(new Date(base.getFullYear(), base.getMonth(), 1));
    }
    setOpen(next);
  }

  function selectDay(date: Date): void {
    onChange(toIsoDate(date));
    setOpen(false);
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger
        id={id}
        data-testid={testId}
        disabled={disabled}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "h-11 w-full justify-between gap-2 px-2.5 font-normal md:h-8",
          value === "" && "text-muted-foreground",
          className,
        )}
      >
        <span className="truncate">
          {value === "" ? t("placeholder") : formatDisplay(value, locale)}
        </span>
        <CalendarIcon className="size-4 shrink-0 opacity-70" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          className="isolate z-50 outline-none"
          side="bottom"
          align="start"
          sideOffset={4}
        >
          <Popover.Popup
            data-testid={testId == null ? undefined : `${testId}-popup`}
            className={cn(
              "z-50 w-(--anchor-width) origin-(--transform-origin) rounded-lg bg-popover p-2 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none",
              "duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
              "data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            )}
          >
            <div className="mb-2 flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t("prevMonth")}
                onClick={() =>
                  setView(
                    (v) => new Date(v.getFullYear(), v.getMonth() - 1, 1),
                  )
                }
              >
                <ChevronLeftIcon />
              </Button>
              <p className="min-w-0 flex-1 truncate text-center text-sm font-medium capitalize">
                {monthLabel(view, locale)}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t("nextMonth")}
                onClick={() =>
                  setView(
                    (v) => new Date(v.getFullYear(), v.getMonth() + 1, 1),
                  )
                }
              >
                <ChevronRightIcon />
              </Button>
            </div>

            <div className="grid grid-cols-7 gap-0.5 text-center text-[0.7rem] text-muted-foreground">
              {WEEKDAY_KEYS.map((key, index) => (
                <span key={key} className="py-1 font-medium">
                  {weekdays[index]}
                </span>
              ))}
            </div>

            <div className="mt-0.5 grid grid-cols-7 gap-0.5">
              {cells.map((date, index) => {
                if (date == null) {
                  return <span key={`e-${index}`} className="aspect-square" />;
                }
                const isSelected = selected != null && sameDay(date, selected);
                const isToday = sameDay(date, today);
                return (
                  <button
                    key={toIsoDate(date)}
                    type="button"
                    onClick={() => selectDay(date)}
                    className={cn(
                      "aspect-square rounded-md text-sm tabular-nums transition-colors outline-none",
                      "hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50",
                      isSelected &&
                      "bg-primary text-primary-foreground hover:bg-primary/90",
                      !isSelected && isToday && "ring-1 ring-border",
                    )}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>

            <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-2">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                disabled={value === ""}
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
              >
                {tCommon("clear")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => selectDay(today)}
              >
                {tCommon("today")}
              </Button>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
