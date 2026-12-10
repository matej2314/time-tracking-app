"use client";

import { useEffect, useState, type ReactElement } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CONFIRM_TOASTER_ID } from "@/components/ui/sonner";
import { apiFetch } from "@/lib/api-fetch";
import type { CatalogSheet } from "@/features/sheets/sheets.types";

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

export function SheetsPanel({
  initialSheets,
}: {
  initialSheets: CatalogSheet[];
}): ReactElement {
  const router = useRouter();
  const [sheets, setSheets] = useState(initialSheets);

  useEffect(() => {
    setSheets(initialSheets);
  }, [initialSheets]);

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
            setSheets((prev) => prev.filter((s) => s.id !== id));
            router.refresh();
          })();
        },
      },
      cancel: {
        label: "Anuluj",
        onClick: () => undefined,
      },
    });
  }

  return (
    <div>
      <h1 className="font-(family-name:--font-display) text-2xl font-bold tracking-tight">
        Arkusze
      </h1>
      <ul className="mt-4">
        {sheets.map((sheet) => (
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
        {sheets.length === 0 ? (
          <li className="border-b border-border py-3 text-[1.125rem] text-muted-foreground">
            Brak arkuszy
          </li>
        ) : null}
      </ul>
    </div>
  );
}
