"use client";

import { useState, type FormEvent, type ReactElement } from "react";
import { useRouter } from "next/navigation";
import { meetsRegisterPasswordPolicy } from "@time-tracking/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type AuthTab = "login" | "register";

type LoginFormProps = {
  registrationEnabled: boolean;
};

export function LoginForm({
  registrationEnabled,
}: LoginFormProps): ReactElement {
  const router = useRouter();
  const [tab, setTab] = useState<AuthTab>("login");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regPasswordConfirm, setRegPasswordConfirm] = useState("");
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

  async function onRegisterSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!registrationEnabled) {
      return;
    }
    if (regPassword !== regPasswordConfirm) {
      setError("Hasła muszą być takie same");
      return;
    }
    if (!meetsRegisterPasswordPolicy(regPassword)) {
      setError(
        "Hasło: 12–32 znaków, co najmniej 1 cyfra, 1 wielka litera (A–Z) i 1 znak specjalny z listy !@#$%^&*()_+-=[]{}|;:,.<>?",
      );
      return;
    }
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: regEmail,
          password: regPassword,
          passwordConfirm: regPasswordConfirm,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        setError(data?.message ?? "Rejestracja nieudana");
        return;
      }
      setTab("login");
      setLogin(regEmail);
      setPassword("");
      setRegPassword("");
      setRegPasswordConfirm("");
      router.push("/");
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
          disabled={pending}
          className={cn(
            "inline-flex min-h-11 items-center rounded-full px-[0.95rem] py-[0.45rem] text-sm text-muted-foreground md:min-h-0",
            tab === "login" && "bg-foreground font-semibold text-background",
          )}
          onClick={() => {
            setError(null);
            setTab("login");
          }}
        >
          Logowanie
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "register"}
          disabled={pending}
          className={cn(
            "inline-flex min-h-11 items-center rounded-full px-[0.95rem] py-[0.45rem] text-sm text-muted-foreground md:min-h-0",
            tab === "register" && "bg-foreground font-semibold text-background",
          )}
          onClick={() => {
            setError(null);
            setTab("register");
          }}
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
        <form onSubmit={onRegisterSubmit} className="flex w-full flex-col gap-3">
          <div className="flex flex-col gap-[0.35rem]">
            <Label htmlFor="reg-email">E-mail</Label>
            <Input
              id="reg-email"
              data-testid="register-email"
              type="email"
              className="h-11 rounded-xl px-3 md:h-10"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              autoComplete="username"
              required
              disabled={!registrationEnabled}
            />
          </div>
          <div className="flex flex-col gap-[0.35rem]">
            <Label htmlFor="reg-password">Hasło</Label>
            <Input
              id="reg-password"
              data-testid="register-password"
              type="password"
              className="h-11 rounded-xl px-3 md:h-10"
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              autoComplete="new-password"
              required
              disabled={!registrationEnabled}
            />
            {registrationEnabled ? (
              <p className="text-[0.85rem] text-muted-foreground">
                {`12–32 znaków; cyfra; wielka litera A–Z; znak z !@#$%^&*()_+-=[]{}|;:,.<>?`}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-[0.35rem]">
            <Label htmlFor="reg-password2">Powtórz hasło</Label>
            <Input
              id="reg-password2"
              data-testid="register-password-confirm"
              type="password"
              className="h-11 rounded-xl px-3 md:h-10"
              value={regPasswordConfirm}
              onChange={(e) => setRegPasswordConfirm(e.target.value)}
              autoComplete="new-password"
              required
              disabled={!registrationEnabled}
            />
          </div>
          {error && tab === "register" ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : null}
          <Button
            type="submit"
            data-testid="register-submit"
            disabled={!registrationEnabled || pending}
            className="mt-1 h-11 rounded-full px-4 md:h-10"
          >
            {pending ? "Tworzenie…" : "Utwórz konto"}
          </Button>
          {!registrationEnabled ? (
            <p className="text-[0.85rem] text-muted-foreground">
              Rejestracja dostępna tylko w production.
            </p>
          ) : null}
        </form>
      )}
    </div>
  );
}
