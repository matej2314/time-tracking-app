"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactElement } from "react";
import { Popover } from "@base-ui/react/popover";
import { ClockIcon } from "lucide-react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

function parseHm(value: string): { hour: number; minute: number } | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (match == null) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (
    Number.isNaN(hour) ||
    Number.isNaN(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }
  return { hour, minute };
}

function formatHm(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function scrollSelectedIntoView(
  list: HTMLElement | null,
  selected: HTMLElement | null,
): void {
  if (list == null || selected == null) return;
  const listRect = list.getBoundingClientRect();
  const itemRect = selected.getBoundingClientRect();
  const offset =
    itemRect.top - listRect.top - listRect.height / 2 + itemRect.height / 2;
  list.scrollTop += offset;
}

export function TimePicker({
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
  const t = useTranslations("timePicker");
  const [open, setOpen] = useState(false);
  const parsed = parseHm(value);
  const [draftHour, setDraftHour] = useState(parsed?.hour ?? 0);
  const [draftMinute, setDraftMinute] = useState(parsed?.minute ?? 0);
  const hoursRef = useRef<HTMLDivElement>(null);
  const minutesRef = useRef<HTMLDivElement>(null);
  const hourBtnRef = useRef<HTMLButtonElement>(null);
  const minuteBtnRef = useRef<HTMLButtonElement>(null);

  function handleOpenChange(next: boolean): void {
    if (next) {
      const current = parseHm(value);
      setDraftHour(current?.hour ?? 0);
      setDraftMinute(current?.minute ?? 0);
    }
    setOpen(next);
  }

  useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(() => {
      scrollSelectedIntoView(hoursRef.current, hourBtnRef.current);
      scrollSelectedIntoView(minutesRef.current, minuteBtnRef.current);
    });
    return () => window.cancelAnimationFrame(id);
  }, [open, draftHour, draftMinute]);

  function selectHour(hour: number): void {
    setDraftHour(hour);
    onChange(formatHm(hour, draftMinute));
  }

  function selectMinute(minute: number): void {
    setDraftMinute(minute);
    onChange(formatHm(draftHour, minute));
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
          "h-11 w-full justify-between gap-2 px-2.5 font-normal",
          value === "" && "text-muted-foreground",
          className,
        )}
      >
        <span className="truncate tabular-nums">
          {value === "" ? t("placeholder") : value}
        </span>
        <ClockIcon className="size-4 shrink-0 opacity-70" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          className="isolate z-60 outline-none"
          side="bottom"
          align="start"
          sideOffset={4}
        >
          <Popover.Popup
            data-testid={testId == null ? undefined : `${testId}-popup`}
            className={cn(
              "z-60 w-(--anchor-width) min-w-40 origin-(--transform-origin) rounded-lg bg-popover p-2 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none",
              "duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
              "data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            )}
          >
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <p className="px-1 text-center text-xs text-muted-foreground">
                  {t("hours")}
                </p>
                <div
                  ref={hoursRef}
                  className="flex max-h-48 flex-col gap-0.5 overflow-y-auto overscroll-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                >
                  {HOURS.map((hour) => {
                    const selected = hour === draftHour;
                    return (
                      <button
                        key={hour}
                        ref={selected ? hourBtnRef : undefined}
                        type="button"
                        onClick={() => selectHour(hour)}
                        className={cn(
                          "rounded-md px-2 py-1.5 text-sm tabular-nums transition-colors outline-none",
                          "hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50",
                          selected &&
                          "bg-primary text-primary-foreground hover:bg-primary/90",
                        )}
                      >
                        {String(hour).padStart(2, "0")}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <p className="px-1 text-center text-xs text-muted-foreground">
                  {t("minutes")}
                </p>
                <div
                  ref={minutesRef}
                  className="flex max-h-48 flex-col gap-0.5 overflow-y-auto overscroll-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                >
                  {MINUTES.map((minute) => {
                    const selected = minute === draftMinute;
                    return (
                      <button
                        key={minute}
                        ref={selected ? minuteBtnRef : undefined}
                        type="button"
                        onClick={() => selectMinute(minute)}
                        className={cn(
                          "rounded-md px-2 py-1.5 text-sm tabular-nums transition-colors outline-none",
                          "hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50",
                          selected &&
                          "bg-primary text-primary-foreground hover:bg-primary/90",
                        )}
                      >
                        {String(minute).padStart(2, "0")}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
