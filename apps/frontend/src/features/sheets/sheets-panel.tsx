"use client";

import { useEffect, useState, type ReactElement } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CONFIRM_TOASTER_ID } from "@/components/ui/sonner";
import { apiFetch } from "@/lib/api-fetch";
import type { SheetsListResult } from "@/features/sheets/sheets.types";

const PAGE_SIZES = [10, 25, 50, 100] as const;
type PageSize = (typeof PAGE_SIZES)[number];

function errorMessage(body: unknown, status: number): string {
  if (
    body != null &&
    typeof body === "object" &&
    "message" in body &&
    typeof (body as { message: unknown }).message === "string"
  ) {
    return (body as { message: string }).message;
  }
  return `Błąd ${status}`;
}

function parseSheetsList(body: unknown): SheetsListResult | null {
  if (
    body == null ||
    typeof body !== "object" ||
    !("items" in body) ||
    !("meta" in body)
  ) {
    return null;
  }
  return body as SheetsListResult;
}

export function SheetsPanel({
  initialSheets,
}: {
  initialSheets: SheetsListResult;
}): ReactElement {
  const [result, setResult] = useState(initialSheets);
  const [page, setPage] = useState(initialSheets.meta.page);
  const [pageSize, setPageSize] = useState<PageSize>(
    initialSheets.meta.pageSize,
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setResult(initialSheets);
    setPage(initialSheets.meta.page);
    setPageSize(initialSheets.meta.pageSize);
  }, [initialSheets]);

  async function load(nextPage: number, nextSize: PageSize): Promise<SheetsListResult | null> {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(nextPage),
        pageSize: String(nextSize),
      });
      const res = await apiFetch(`/api/sheets?${qs.toString()}`);
      if (!res.ok) {
        toast.error(errorMessage(await res.json().catch(() => null), res.status));
        return null;
      }
      const parsed = parseSheetsList(await res.json());
      if (parsed == null) {
        toast.error("Nieprawidłowa odpowiedź listy arkuszy");
        return null;
      }
      setResult(parsed);
      setPage(parsed.meta.page);
      setPageSize(parsed.meta.pageSize);
      return parsed;
    } finally {
      setLoading(false);
    }
  }

  async function refreshAfterDelete(
    currentPage: number,
    currentSize: PageSize,
  ): Promise<void> {
    const parsed = await load(currentPage, currentSize);
    if (parsed != null && parsed.items.length === 0 && currentPage > 1) {
      await load(currentPage - 1, currentSize);
    }
  }

  function deleteSheet(id: string, projectName: string): void {
    toast(`Czy na pewno chcesz usunąć arkusz dla projektu ${projectName}?`, {
      id: "confirm-delete-sheet",
      toasterId: CONFIRM_TOASTER_ID,
      duration: Infinity,
      action: {
        label: "Usuń",
        onClick: () => {
          void (async () => {
            const res = await apiFetch(`/api/sheets/${id}`, {
              method: "DELETE",
            });
            if (!res.ok && res.status !== 204) {
              toast.error(
                errorMessage(await res.json().catch(() => null), res.status),
              );
              return;
            }
            await refreshAfterDelete(page, pageSize);
          })();
        },
      },
      cancel: {
        label: "Anuluj",
        onClick: () => undefined,
      },
    });
  }

  const totalPagesDisplay = Math.max(1, result.meta.totalPages);

  return (
    <div>
      <h1 className="font-(family-name:--font-display) text-2xl font-bold tracking-tight">
        Arkusze
      </h1>
      <ul className="mt-4">
        {result.items.map((sheet) => (
          <li
            key={sheet.id}
            className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-3"
            data-testid={`sheet-row-${sheet.id}`}
          >
            <div className="min-w-0">
              <a
                href={sheet.spreadsheetUrl}
                className="text-[1.125rem] underline-offset-2 hover:underline"
                target="_blank"
                rel="noreferrer"
              >
                {sheet.projectName ?? "Projekt usunięty"}
              </a>
              <p className="text-[0.85rem] text-muted-foreground">
                status:{" "}
                <span data-testid={`sheet-status-${sheet.id}`}>
                  {sheet.status}
                </span>
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-11 shrink-0 md:h-7 md:text-[0.875rem]"
              data-testid={`sheet-delete-${sheet.id}`}
              disabled={loading}
              onClick={() =>
                void deleteSheet(
                  sheet.id,
                  sheet.projectName ?? "Projekt usunięty",
                )
              }
            >
              Usuń
            </Button>
          </li>
        ))}
        {result.items.length === 0 ? (
          <li className="border-b border-border py-3 text-[1.125rem] text-muted-foreground">
            Brak arkuszy
          </li>
        ) : null}
      </ul>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="sheets-page-size" className="text-[0.875rem]">
            pageSize
          </Label>
          <Select
            value={String(pageSize)}
            onValueChange={(value) => {
              if (typeof value !== "string") return;
              const size = Number(value);
              if ((PAGE_SIZES as readonly number[]).includes(size)) {
                void load(1, size as PageSize);
              }
            }}
            items={PAGE_SIZES.map((size) => ({
              value: String(size),
              label: String(size),
            }))}
            disabled={loading}
          >
            <SelectTrigger
              id="sheets-page-size"
              data-testid="sheets-page-size"
              className="h-11 w-full text-[1rem] md:h-8"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          type="button"
          variant="ghost"
          className="h-11 md:h-8"
          disabled={loading || page <= 1}
          data-testid="sheets-page-prev"
          onClick={() => void load(page - 1, pageSize)}
        >
          Poprzednia
        </Button>
        <span className="text-muted-foreground">
          Strona {page} / {totalPagesDisplay}
        </span>
        <Button
          type="button"
          variant="ghost"
          className="h-11 md:h-8"
          disabled={loading || page >= totalPagesDisplay}
          data-testid="sheets-page-next"
          onClick={() => void load(page + 1, pageSize)}
        >
          Następna
        </Button>
      </div>
    </div>
  );
}
