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
        <span className="font-heading text-lg font-semibold tracking-tight">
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
              Nowa doba, pusta taśma
            </p>
          ) : (
            <ul
              className="relative mt-4 space-y-0 border-t border-border pt-2 before:absolute before:top-2 before:bottom-0 before:left-[0.35rem] before:w-px before:bg-border"
              data-testid="day-feed-spine"
            >
              {items.map((item) => (
                <li
                  key={item.id}
                  data-testid="day-feed-item"
                  data-type={item.type}
                  className="relative grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 py-3 pl-5 before:absolute before:top-4 before:left-0 before:size-2 before:rounded-full before:bg-primary data-[type=pause]:before:bg-muted-foreground"
                >
                  <span className="font-heading text-sm tabular-nums text-foreground">
                    {formatClock(item.startedAt)}–{formatClock(item.endedAt)}
                  </span>
                  <span className="font-heading text-sm tabular-nums">
                    {formatDuration(item.durationMs)}
                  </span>
                  <span className="col-span-1 min-w-0 text-[0.95rem]">
                    <span className="font-medium">{item.projectName}</span>
                    <span className="text-muted-foreground">
                      {" "}
                      · {item.type === "work" ? "praca" : "pauza"}
                    </span>
                  </span>
                  <span className="flex items-start justify-end">
                    {item.endedAt ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        data-testid={`day-feed-delete-${item.id}`}
                        onClick={() => confirmDelete(item)}
                      >
                        Usuń
                      </Button>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Collapse>
    </section>
  );
}
