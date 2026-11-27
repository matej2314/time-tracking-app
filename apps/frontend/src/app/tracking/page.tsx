import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactElement } from "react";
import type { TrackingSession } from "@time-tracking/shared";
import { CatalogPanel } from "@/components/catalog-panel";
import { TrackingPanel } from "@/components/tracking-panel";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export default async function TrackingPage(): Promise<ReactElement> {
  const jar = await cookies();
  const cookieHeader = cookieHeaderFrom(jar);

  const [projectsResult, employersResult, activeResult] = await Promise.all([
    proxyToApi("/projects", { cookieHeader }),
    proxyToApi("/employers", { cookieHeader }),
    proxyToApi("/tracking/active", { cookieHeader }),
  ]);

  if (projectsResult.status === 401 || employersResult.status === 401) {
    redirect("/");
  }
  if (projectsResult.status >= 400 || employersResult.status >= 400) {
    redirect("/");
  }

  const session =
    activeResult.status === 204
      ? null
      : (activeResult.body as TrackingSession);

  const projects = projectsResult.body as Array<{
    id: string;
    name: string;
    stack: string | null;
    employerId: string;
    employerName: string;
  }>;

  const employers = employersResult.body as Array<{
    id: string;
    name: string;
  }>;

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-10 px-4 py-10">
      <TrackingPanel initialProjects={projects} initialSession={session} />
      <CatalogPanel initialEmployers={employers} initialProjects={projects} />
    </main>
  );
}
