"use client";

import { useEffect, useState, type ReactElement } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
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
  const [listError, setListError] = useState<string | null>(null);

  useEffect(() => {
    setSheets(initialSheets);
  }, [initialSheets]);

  async function deleteSheet(
    id: string,
    spreadsheetId: string,
  ): Promise<void> {
    if (!window.confirm(`Usunąć arkusz „${spreadsheetId}”?`)) return;
    setListError(null);
    const res = await fetch(`/api/sheets/${id}`, { method: "DELETE" });
    if (!res.ok && res.status !== 204) {
      setListError(errorMessage(await res.json().catch(() => null), res.status));
      return;
    }
    setSheets((prev) => prev.filter((s) => s.id !== id));
    router.refresh();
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
                className="text-[0.95rem] underline-offset-2 hover:underline"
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
              className="h-11 shrink-0 md:h-7"
              data-testid={`sheet-delete-${sheet.id}`}
              onClick={() => void deleteSheet(sheet.id, sheet.spreadsheetId)}
            >
              Usuń
            </Button>
          </li>
        ))}
        {sheets.length === 0 ? (
          <li className="border-b border-border py-3 text-muted-foreground">
            Brak arkuszy
          </li>
        ) : null}
      </ul>
      {listError ? (
        <p className="mt-3 text-[0.9rem] text-destructive">{listError}</p>
      ) : null}
    </div>
  );
}
