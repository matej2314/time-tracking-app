import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { ReactElement, ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { decideUiSession } from "@/lib/ui-session";

export const metadata: Metadata = {
  title: {
    template: "%s - Tracking App",
    default: "Tracking App",
  },
};

export default async function AppLayout({
  children,
}: {
  children: ReactNode;
}): Promise<ReactElement> {
  const jar = await cookies();
  const decision = await decideUiSession(jar);

  if (decision.kind === "anonymous") {
    redirect("/");
  }
  if (decision.kind === "renew") {
    redirect("/api/auth/refresh-redirect?next=%2Fhome");
  }
  if (decision.kind === "dead") {
    redirect("/api/auth/clear-session");
  }

  return <AppShell userLogin={decision.userLogin}>{children}</AppShell>;
}
