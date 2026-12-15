import { cookies } from "next/headers";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { SheetsPanel } from "@/features/sheets/sheets-panel";
import type { SheetsListResult } from "@/features/sheets/sheets.types";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: localeParam } = await params;
  if (!hasLocale(routing.locales, localeParam)) {
    return {};
  }
  const locale = localeParam as AppLocale;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: { absolute: t("sheets") } };
}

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

export default async function SheetsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<ReactElement> {
  const { locale: localeParam } = await params;
  if (!hasLocale(routing.locales, localeParam)) {
    notFound();
  }
  const locale = localeParam as AppLocale;
  setRequestLocale(locale);

  const jar = await cookies();
  const cookieHeader = cookieHeaderFrom(jar);
  const [result, me] = await Promise.all([
    proxyToApi("/sheets?page=1&pageSize=25", { cookieHeader }),
    proxyToApi("/auth/me", { cookieHeader }),
  ]);
  if (result.status === 401 || result.status >= 400) {
    redirect({ href: "/", locale });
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