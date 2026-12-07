import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { SheetsPanel } from "@/features/sheets/sheets-panel";
import type { CatalogSheet } from "@/features/sheets/sheets.types";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export const metadata: Metadata = {
  title: "Arkusze",
};

export default async function SheetsPage(): Promise<ReactElement> {
  const jar = await cookies();
  const result = await proxyToApi("/sheets", {
    cookieHeader: cookieHeaderFrom(jar),
  });
  if (result.status === 401 || result.status >= 400) {
    redirect("/");
  }
  return <SheetsPanel initialSheets={result.body as CatalogSheet[]} />;
}
