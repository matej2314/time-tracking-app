"use client";

import { useEffect, useState, type ReactElement } from "react";
import type { CatalogSheet } from "@/features/sheets/sheets.types";

export function SheetsPanel({
  initialSheets,
}: {
  initialSheets: CatalogSheet[];
}): ReactElement {
  const [sheets, setSheets] = useState(initialSheets);

  useEffect(() => {
    setSheets(initialSheets);
  }, [initialSheets]);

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
          </li>
        ))}
        {sheets.length === 0 ? (
          <li className="border-b border-border py-3 text-muted-foreground">
            Brak arkuszy
          </li>
        ) : null}
      </ul>
    </div>
  );
}
