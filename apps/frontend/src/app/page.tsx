import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactElement } from "react";
import { LoginForm } from "@/components/login-form";
import { decideUiSession } from "@/lib/ui-session";

export default async function Page(): Promise<ReactElement> {
  const jar = await cookies();
  const decision = await decideUiSession(jar);

  if (decision.kind === "authed") {
    redirect("/home");
  }
  if (decision.kind === "renew") {
    redirect("/api/auth/refresh-redirect?next=%2Fhome");
  }
  if (decision.kind === "dead") {
    redirect("/api/auth/clear-session");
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
