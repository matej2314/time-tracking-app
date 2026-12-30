import { cookies } from "next/headers";
import { notFound, redirect as nextRedirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import { redirect } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import type { ReactElement, ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { decideUiSession } from "@/lib/ui-session";

export default async function AppLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}): Promise<ReactElement> {
  const { locale: localeParam } = await params;
  if (!hasLocale(routing.locales, localeParam)) {
    notFound();
  }
  const locale = localeParam as AppLocale;
  setRequestLocale(locale);

  const jar = await cookies();
  const decision = await decideUiSession(jar);

  if (decision.kind === "anonymous") {
    redirect({ href: "/", locale });
  }
  if (decision.kind === "renew") {
    nextRedirect("/api/auth/refresh-redirect?next=%2Fhome");
  }
  if (decision.kind === "dead") {
    nextRedirect("/api/auth/clear-session");
  }
  if (decision.kind === "authed") {
    return (
      <AppShell userLogin={decision.userLogin} isAdmin={decision.isAdmin}>
        {children}
      </AppShell>
    );
  }

  redirect({ href: "/", locale });
  throw new Error("unreachable: session gate");
}
