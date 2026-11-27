import type { ReactElement } from "react";
import { LoginForm } from "@/components/login-form";

export default function Page(): ReactElement {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-6 px-4">
      <div className="text-center">
        <h1 className="text-2xl font-semibold">Time Tracking</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Zaloguj się kontem seed (demo / demo1234).
        </p>
      </div>
      <LoginForm />
    </main>
  );
}
