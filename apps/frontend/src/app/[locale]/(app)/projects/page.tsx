import { cookies } from "next/headers";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { redirect } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { PageHead } from "@/components/page-head";
import { ProjectsPanel } from "@/features/catalog/projects-panel";
import type {
  CatalogEmployer,
  CatalogProject,
} from "@/features/catalog/catalog.types";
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
  return { title: { absolute: t("projects") } };
}

export default async function ProjectsPage({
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

  const [employersResult, projectsResult] = await Promise.all([
    proxyToApi("/employers", { cookieHeader }),
    proxyToApi("/projects", { cookieHeader }),
  ]);

  if (
    employersResult.status === 401 ||
    employersResult.status >= 400 ||
    projectsResult.status === 401 ||
    projectsResult.status >= 400
  ) {
    redirect({ href: "/", locale });
  }

  const t = await getTranslations({ locale, namespace: "projects" });

  return (
    <>
      <PageHead title={t("pageTitle")} />
      <div className="mx-auto w-full max-w-[var(--measure)] px-[clamp(1rem,3vw,2.2rem)] pt-6">
        <ProjectsPanel
          initialEmployers={employersResult.body as CatalogEmployer[]}
          initialProjects={projectsResult.body as CatalogProject[]}
        />
      </div>
    </>
  );
}