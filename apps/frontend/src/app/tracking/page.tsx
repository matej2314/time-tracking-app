import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactElement } from "react";
import type { TrackingSession } from "@time-tracking/shared";
import { TrackingPanel } from "@/components/tracking-panel";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export default async function TrackingPage(): Promise<ReactElement> {
  const jar = await cookies();
  const cookieHeader = cookieHeaderFrom(jar);

  const projectsResult = await proxyToApi("/projects", { cookieHeader });
  if (projectsResult.status === 401) {
    redirect("/");
  }
  if (projectsResult.status >= 400) {
    redirect("/");
  }

  const activeResult = await proxyToApi("/tracking/active", { cookieHeader });
  const session =
    activeResult.status === 204
      ? null
      : (activeResult.body as TrackingSession);

  const projects = projectsResult.body as Array<{
    id: string;
    name: string;
    stack: string | null;
    employerName: string;
  }>;

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-4">
      <TrackingPanel initialProjects={projects} initialSession={session} />
    </main>
  );
}
