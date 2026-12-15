import { cookies } from "next/headers";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { TrackingPanel } from "@/features/tracking/tracking-panel";
import {
  projectsFromBody,
  sessionFromActive,
} from "@/features/tracking/tracking-parse";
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
  return { title: { absolute: t("home") } };
}

export default async function HomePage({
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

  const [projectsResult, activeResult] = await Promise.all([
    proxyToApi("/projects", { cookieHeader }),
    proxyToApi("/tracking/active", { cookieHeader }),
  ]);

  if (
    projectsResult.status === 401 ||
    projectsResult.status >= 400 ||
    activeResult.status === 401
  ) {
    redirect({ href: "/", locale });
  }

  const projects = projectsFromBody(projectsResult.body);
  const session = sessionFromActive(activeResult.status, activeResult.body);

  return (
    <TrackingPanel initialProjects={projects} initialSession={session} />
  );
}