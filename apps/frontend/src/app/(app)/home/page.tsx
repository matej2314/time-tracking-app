import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactElement } from "react";
import type { TrackingSession } from "@time-tracking/shared";
import { TrackingPanel } from "@/features/tracking/tracking-panel";
import type { TrackingProjectOption } from "@/features/tracking/tracking.types";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export default async function HomePage(): Promise<ReactElement> {
  const jar = await cookies();
  const cookieHeader = cookieHeaderFrom(jar);

  const [projectsResult, activeResult] = await Promise.all([
    proxyToApi("/projects", { cookieHeader }),
    proxyToApi("/tracking/active", { cookieHeader }),
  ]);

  if (projectsResult.status === 401 || projectsResult.status >= 400) {
    redirect("/");
  }

  const session =
    activeResult.status === 204
      ? null
      : (activeResult.body as TrackingSession);

  const projects = projectsResult.body as TrackingProjectOption[];

  return (
    <TrackingPanel initialProjects={projects} initialSession={session} />
  );
}
