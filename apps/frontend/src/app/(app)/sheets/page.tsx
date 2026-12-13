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
  meta: {
    page: 1,
    pageSize: 25,
    totalItems: 0,
    totalPages: 0,
    totalActive: 0,
  },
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

function parseHasSheetsCredential(body: unknown): boolean {
  if (
    body == null ||
    typeof body !== "object" ||
    !("user" in body) ||
    typeof (body as { user: unknown }).user !== "object" ||
    (body as { user: unknown }).user == null
  ) {
    return false;
  }
  const user = (body as { user: { hasSheetsCredential?: unknown } }).user;
  return typeof user.hasSheetsCredential === "boolean"
    ? user.hasSheetsCredential
    : false;
}

export default async function SheetsPage(): Promise<ReactElement> {
  const jar = await cookies();
  const cookieHeader = cookieHeaderFrom(jar);
  const [result, me] = await Promise.all([
    proxyToApi("/sheets?page=1&pageSize=25", { cookieHeader }),
    proxyToApi("/auth/me", { cookieHeader }),
  ]);
  if (result.status === 401 || result.status >= 400) {
    redirect("/");
  }
  const hasSheetsCredential =
    me.status < 400 ? parseHasSheetsCredential(me.body) : false;

  return (
    <SheetsPanel
      initialSheets={
        result.status < 400 ? asSheetsList(result.body) : EMPTY_SHEETS
      }
      hasSheetsCredential={hasSheetsCredential}
    />
  );
}
