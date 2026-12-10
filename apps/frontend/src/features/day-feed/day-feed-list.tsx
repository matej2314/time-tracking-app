"use client";

import { Icon } from "@iconify/react";
import { useState, type ReactElement } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Collapse } from "@/components/ui/collapse";
import { CONFIRM_TOASTER_ID } from "@/components/ui/sonner";
import { AddIntervalDialog } from "@/features/day-feed/add-interval-dialog";
import type { DayFeedListItem } from "@/features/day-feed/day-feed.types";
import type { TrackingProjectOption } from "@/features/tracking/tracking.types";
import { apiFetch } from "@/lib/api-fetch";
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

function errorMessage(body: unknown, status: number): string {
  if (
    typeof body === "object" &&
    body !== null &&
    "message" in body &&
    typeof (body as { message: unknown }).message === "string"
  ) {
    return (body as { message: string }).message;
  }
  return `Błąd ${status}`;
}

function confirmDelete(item: DayFeedListItem): void {
  toast(`Czy na pewno chcesz usunąć ten interwał?`, {
    id: `confirm-delete-interval-${item.id}`,
    toasterId: CONFIRM_TOASTER_ID,
    duration: Infinity,
    action: {
      label: "Usuń",
      onClick: () => {
        void (async () => {
          const res = await apiFetch(`/api/intervals/${item.id}`, {
            method: "DELETE",
          });
          if (!res.ok && res.status !== 204) {
            toast.error(
              errorMessage(await res.json().catch(() => null), res.status),
            );
            return;
          }
          toast.success("Usunięto interwał.");
        })();
      },
    },
    cancel: { label: "Anuluj", onClick: () => undefined },
  });
}

export function DayFeedList({
  items,
  loading,
  projects,
}: {
  items: DayFeedListItem[];
  loading: boolean;
  projects: TrackingProjectOption[];
}): ReactElement {
  const [open, setOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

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

      <AddIntervalDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        projects={projects}
      />

      <Collapse open={open}>
        <div data-testid="day-feed-body" className="mt-3">
          <p className="text-sm text-muted-foreground">
            Interwały bieżącej doby · wszystkie projekty
          </p>
          <div className="mt-3 flex justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-[0.875rem]"
              data-testid="day-feed-add"
              disabled={projects.length === 0}
              onClick={() => setAddOpen(true)}
            >
              Dodaj
            </Button>
          </div>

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
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="text-[1rem] text-foreground">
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
                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    <div className="font-(family-name:--font-display) text-sm tabular-nums text-foreground">
                      {formatDuration(item.durationMs)}
                    </div>
                    {item.endedAt ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="md:text-[0.875rem]"
                        data-testid={`day-feed-delete-${item.id}`}
                        onClick={() => confirmDelete(item)}
                      >
                        Usuń
                      </Button>
                    ) : null}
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
