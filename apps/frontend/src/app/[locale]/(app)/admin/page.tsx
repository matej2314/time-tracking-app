import { cookies } from "next/headers";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/page-head";
import { AdminPanel } from "@/features/admin/admin-panel";
import { routing, type AppLocale } from "@/i18n/routing";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";
import { isAdminFromMeBody } from "@/lib/ui-session";
import type { Metadata } from "next";
import type { ReactElement } from "react";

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
  return { title: { absolute: t("admin") } };
}

export default async function AdminPage({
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

  const me = await proxyToApi("/auth/me", {
    cookieHeader: cookieHeaderFrom(await cookies()),
  });
  // Tylko 200 rozstrzyga o 404: przy nawigacji klienckiej layout się nie renderuje, a wygasły access odnawia apiFetch w panelu.
  if (me.status === 200 && !isAdminFromMeBody(me.body)) {
    notFound();
  }
  const t = await getTranslations({ locale, namespace: "admin" });

  return (
    <>
      <PageHead title={t("pageTitle")} />
      <div className="mx-auto w-full max-w-[var(--measure)] px-[clamp(1rem,3vw,2.2rem)] pt-6">
        <AdminPanel />
      </div>
    </>
  );
}
