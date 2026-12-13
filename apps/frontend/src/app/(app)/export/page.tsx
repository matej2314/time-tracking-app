import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import type {
  CatalogEmployer,
  CatalogProject,
} from "@/features/catalog/catalog.types";
import { PageHead } from "@/components/page-head";
import { ExportPanel } from "@/features/export/export-panel";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export const metadata: Metadata = {
  title: "Eksport",
};

export default async function ExportPage(): Promise<ReactElement> {
  const jar = await cookies();
  const cookieHeader = cookieHeaderFrom(jar);

  const [employersResult, projectsResult] = await Promise.all([
    proxyToApi("/employers", { cookieHeader }),
    proxyToApi("/projects", { cookieHeader }),
  ]);

  if (
    employersResult.status === 401 ||
    projectsResult.status === 401 ||
    employersResult.status >= 400 ||
    projectsResult.status >= 400
  ) {
    redirect("/");
  }

  return (
    <>
      <PageHead title="Eksport" />
      <div className="mx-auto w-full max-w-[var(--measure)] px-[clamp(1rem,3vw,2.2rem)] pt-6">
        <ExportPanel
          initialEmployers={employersResult.body as CatalogEmployer[]}
          initialProjects={projectsResult.body as CatalogProject[]}
        />
      </div>
    </>
  );
}
