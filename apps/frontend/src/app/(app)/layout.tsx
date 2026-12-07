import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactElement, ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { proxyToApi } from "@/lib/api";
import { cookieHeaderFrom } from "@/lib/cookies";

export const metadata: Metadata = {
  title: {
    template: "%s - Tracking App",
    default: "Tracking App",
  },
};

function loginFromMeBody(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const user = (body as { user?: unknown }).user;
  if (!user || typeof user !== "object") return null;
  const login = (user as { login?: unknown }).login;
  return typeof login === "string" && login.length > 0 ? login : null;
}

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
  const me = await proxyToApi("/auth/me", { cookieHeader });
  if (me.status === 401) {
    if (jar.has("tt_refresh") && !jar.has("tt_refresh_bounce")) {
      redirect("/api/auth/refresh-redirect?next=%2Fhome");
    }
    redirect("/");
  }

  const userLogin = loginFromMeBody(me.body);
  if (!userLogin) {
    redirect("/");
  }

  return <AppShell userLogin={userLogin}>{children}</AppShell>;
}
