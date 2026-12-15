import { cookies } from "next/headers";
import { redirect as nextRedirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { hasLocale } from "next-intl";
import { routing, type AppLocale } from "@/i18n/routing";
import type { ReactElement } from "react";
import { LoginForm } from "@/components/login-form";
import { decideUiSession } from "@/lib/ui-session";
import { notFound } from "next/navigation";

export default async function Page({
  params,
}: {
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

  if (decision.kind === "authed") {
    redirect({ href: "/home", locale });
  }
  if (decision.kind === "renew") {
    nextRedirect("/api/auth/refresh-redirect?next=%2Fhome");
  }
  if (decision.kind === "dead") {
    nextRedirect("/api/auth/clear-session");
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-[clamp(1.5rem,5vw,3.5rem)]">
      <section className="flex w-full justify-center">
        <LoginForm
          registrationEnabled={process.env.NODE_ENV === "production"}
          googleLoginEnabled={process.env.NODE_ENV === "production"}
        />
      </section>
    </main>
  );
}
