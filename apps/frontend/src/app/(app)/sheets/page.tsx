import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { SheetsPanel } from "@/features/sheets/sheets-panel";
import type { SheetsListResult } from "@/features/sheets/sheets.types";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export const metadata: Metadata = {
  title: "Arkusze",
};

const EMPTY_SHEETS: SheetsListResult = {
  items: [],
  meta: { page: 1, pageSize: 25, totalItems: 0, totalPages: 0 },
};

function asSheetsList(body: unknown): SheetsListResult {
  if (
    body != null &&
    typeof body === "object" &&
    "items" in body &&
    "meta" in body
  ) {
    return body as SheetsListResult;
  }
  return EMPTY_SHEETS;
}

export default async function SheetsPage(): Promise<ReactElement> {
  const jar = await cookies();
  const result = await proxyToApi("/sheets?page=1&pageSize=25", {
    cookieHeader: cookieHeaderFrom(jar),
  });
  if (result.status === 401 || result.status >= 400) {
    redirect("/");
  }
  return (
    <SheetsPanel
      initialSheets={
        result.status < 400 ? asSheetsList(result.body) : EMPTY_SHEETS
      }
    />
  );
}
