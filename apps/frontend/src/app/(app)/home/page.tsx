import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { PageHead } from "@/components/page-head";
import { TrackingPanel } from "@/features/tracking/tracking-panel";
import {
  projectsFromBody,
  sessionFromActive,
} from "@/features/tracking/tracking-parse";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export const metadata: Metadata = {
  title: {
    absolute: "Tracking - Tracking App",
  },
};

export default async function HomePage(): Promise<ReactElement> {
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
    redirect("/");
  }

  const projects = projectsFromBody(projectsResult.body);
  const session = sessionFromActive(activeResult.status, activeResult.body);

  return (
    <>
      <PageHead title="Tracking" titleClassName="leading-none" />
      <div className="mx-auto w-full max-w-[var(--measure)] px-[clamp(1rem,3vw,2.2rem)] pt-6">
        <TrackingPanel initialProjects={projects} initialSession={session} />
      </div>
    </>
  );
}
