"use client";

import { useState, type FormEvent, type ReactElement } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type AuthTab = "login" | "register";

export function LoginForm(): ReactElement {
  const router = useRouter();
  const [tab, setTab] = useState<AuthTab>("login");
  const [login, setLogin] = useState("demo");
  const [password, setPassword] = useState("demo1234");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ login, password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        setError(data?.message ?? "Logowanie nieudane");
        return;
      }
      router.push("/home");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="w-full">
      <div
        className="mb-5 inline-flex gap-1 rounded-full border border-border bg-card p-[0.2rem]"
        role="tablist"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "login"}
          className={cn(
            "inline-flex min-h-11 items-center rounded-full px-[0.95rem] py-[0.45rem] text-sm text-muted-foreground md:min-h-0",
            tab === "login" && "bg-foreground font-semibold text-background",
          )}
          onClick={() => setTab("login")}
        >
          Logowanie
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "register"}
          className={cn(
            "inline-flex min-h-11 items-center rounded-full px-[0.95rem] py-[0.45rem] text-sm text-muted-foreground md:min-h-0",
            tab === "register" && "bg-foreground font-semibold text-background",
          )}
          onClick={() => setTab("register")}
        >
          Rejestracja
        </button>
      </div>

      {tab === "login" ? (
        <form onSubmit={onSubmit} className="flex w-full flex-col gap-3">
          <div className="flex flex-col gap-[0.35rem]">
            <Label htmlFor="login">Login</Label>
            <Input
              id="login"
              data-testid="login-input"
              className="h-11 rounded-xl px-3 md:h-10"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              autoComplete="username"
              required
            />
          </div>
          <div className="flex flex-col gap-[0.35rem]">
            <Label htmlFor="password">Hasło</Label>
            <Input
              id="password"
              data-testid="login-password"
              type="password"
              className="h-11 rounded-xl px-3 md:h-10"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>
          {error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : null}
          <Button
            type="submit"
            data-testid="login-submit"
            disabled={pending}
            className="mt-1 h-11 rounded-full px-4 md:h-10"
          >
            {pending ? "Logowanie…" : "Zaloguj"}
          </Button>
        </form>
      ) : (
        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex w-full flex-col gap-3"
        >
          <div className="flex flex-col gap-[0.35rem]">
            <Label htmlFor="reg-login">Login</Label>
            <Input
              id="reg-login"
              className="h-11 rounded-xl px-3 md:h-10"
              autoComplete="username"
            />
          </div>
          <div className="flex flex-col gap-[0.35rem]">
            <Label htmlFor="reg-password">Hasło</Label>
            <Input
              id="reg-password"
              type="password"
              className="h-11 rounded-xl px-3 md:h-10"
              autoComplete="new-password"
            />
          </div>
          <div className="flex flex-col gap-[0.35rem]">
            <Label htmlFor="reg-password2">Powtórz hasło</Label>
            <Input
              id="reg-password2"
              type="password"
              className="h-11 rounded-xl px-3 md:h-10"
              autoComplete="new-password"
            />
          </div>
          <Button
            type="submit"
            disabled
            className="mt-1 h-11 rounded-full px-4 md:h-10"
          >
            Utwórz konto
          </Button>
          <p className="text-[0.85rem] text-muted-foreground">
            Rejestracja tylko wizualnie — poza v1 produktu.
          </p>
        </form>
      )}
    </div>
  );
}
