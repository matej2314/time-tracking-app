import type { ReactElement } from "react";
import { LoginForm } from "@/components/login-form";

export default function Page(): ReactElement {
  return (
    <main
      className="grid min-h-screen place-items-center px-6 py-6"
      style={{
        background:
          "radial-gradient(ellipse at top, color-mix(in oklab, var(--primary) 12%, transparent), transparent 55%), var(--background)",
      }}
    >
      <div className="w-full max-w-[440px] p-2">
        <h1 className="font-heading mb-1 text-[2rem] font-semibold tracking-tight">
          Time Tracking
        </h1>
        <LoginForm />
      </div>
    </main>
  );
}
