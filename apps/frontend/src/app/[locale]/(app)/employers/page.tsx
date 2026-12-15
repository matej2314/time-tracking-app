import { cookies } from "next/headers";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { PageHead } from "@/components/page-head";
import { EmployersPanel } from "@/features/catalog/employers-panel";
import type { CatalogEmployer } from "@/features/catalog/catalog.types";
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
  return { title: { absolute: t("employers") } };
}

export default async function EmployersPage({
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
  const result = await proxyToApi("/employers", { cookieHeader });

  if (result.status === 401 || result.status >= 400) {
    redirect({ href: "/", locale });
  }

  const t = await getTranslations({ locale, namespace: "employers" });

  return (
    <>
      <PageHead title={t("pageTitle")} />
      <div className="mx-auto w-full max-w-[var(--measure)] px-[clamp(1rem,3vw,2.2rem)] pt-6">
        <EmployersPanel initialEmployers={result.body as CatalogEmployer[]} />
      </div>
    </>
  );
}