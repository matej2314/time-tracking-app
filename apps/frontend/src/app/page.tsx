import type { ReactElement } from "react";
import { LoginForm } from "@/components/login-form";

export default function Page(): ReactElement {
  return (
    <main
      className="grid min-h-dvh place-items-center pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]"
      style={{
        background:
          "radial-gradient(ellipse at top, color-mix(in oklab, var(--primary) 12%, transparent), transparent 55%), var(--background)",
      }}
    >
      <div className="w-full max-w-110 p-2">
        <h1 className="font-heading mb-1 text-[clamp(1.75rem,8vw,2rem)] font-semibold tracking-tight">
          Time Tracking
        </h1>
        <LoginForm
          registrationEnabled={process.env.NODE_ENV === "production"}
          googleLoginEnabled={process.env.NODE_ENV === "production"}
        />
      </div>
    </main>
  );
}
