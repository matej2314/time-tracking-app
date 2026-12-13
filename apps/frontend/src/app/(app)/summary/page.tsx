import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import type {
  CatalogEmployer,
  CatalogProject,
} from "@/features/catalog/catalog.types";
import { PageHead } from "@/components/page-head";
import { SummaryPanel } from "@/features/summary/summary-panel";
import type { IntervalsListResult } from "@/features/summary/summary.types";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export const metadata: Metadata = {
  title: "Podsumowanie",
};

const EMPTY_INTERVALS: IntervalsListResult = {
  items: [],
  meta: {
    page: 1,
    pageSize: 25,
    totalItems: 0,
    totalPages: 0,
  },
};

function asIntervals(body: unknown): IntervalsListResult {
  if (
    body != null &&
    typeof body === "object" &&
    "items" in body &&
    "meta" in body
  ) {
    return body as IntervalsListResult;
  }
  return EMPTY_INTERVALS;
}

export default async function SummaryPage(): Promise<ReactElement> {
  const jar = await cookies();
  const cookieHeader = cookieHeaderFrom(jar);

  const [employersResult, projectsResult, intervalsResult] = await Promise.all([
    proxyToApi("/employers", { cookieHeader }),
    proxyToApi("/projects", { cookieHeader }),
    proxyToApi("/intervals?page=1&pageSize=25", { cookieHeader }),
  ]);

  if (
    employersResult.status === 401 ||
    projectsResult.status === 401 ||
    intervalsResult.status === 401 ||
    employersResult.status >= 400 ||
    projectsResult.status >= 400
  ) {
    redirect("/");
  }

  return (
    <>
      <PageHead title="Podsumowanie" />
      <div className="mx-auto w-full max-w-[var(--measure)] px-[clamp(1rem,3vw,2.2rem)] pt-6">
        <SummaryPanel
          initialEmployers={employersResult.body as CatalogEmployer[]}
          initialProjects={projectsResult.body as CatalogProject[]}
          initialIntervals={
            intervalsResult.status < 400
              ? asIntervals(intervalsResult.body)
              : EMPTY_INTERVALS
          }
        />
      </div>
    </>
  );
}
