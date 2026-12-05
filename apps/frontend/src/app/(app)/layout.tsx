import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactElement, ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export default async function AppLayout({
  children,
}: {
  children: ReactNode;
}): Promise<ReactElement> {
  const jar = await cookies();
  const hasSession = jar.has("tt_access") || jar.has("tt_refresh");
  if (!hasSession) {
    redirect("/");
  }

  const cookieHeader = cookieHeaderFrom(jar);
  const probe = await proxyToApi("/employers", { cookieHeader });
  if (probe.status === 401) {
    // Access may be expired while refresh still valid — bounce to re-issue cookies.
    if (jar.has("tt_refresh") && !jar.has("tt_refresh_bounce")) {
      redirect("/api/auth/refresh-redirect?next=%2Fhome");
    }
    redirect("/");
  }

  return <AppShell>{children}</AppShell>;
}
