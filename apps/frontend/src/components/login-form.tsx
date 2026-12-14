"use client";

import {
  useEffect,
  useState,
  type FormEvent,
  type ReactElement,
} from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import { meetsRegisterPasswordPolicy } from "@time-tracking/shared";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type AuthTab = "login" | "register";

type LoginFormProps = {
  registrationEnabled: boolean;
  googleLoginEnabled: boolean;
};

const fieldLabelClass =
  "text-[0.78rem] font-medium tracking-[0.06em] text-muted-foreground uppercase";

const fieldInputClass =
  "h-auto rounded-none border-[color:var(--border-strong)] bg-card px-[0.6rem] py-[0.5rem] text-[0.9375rem] md:text-[0.9375rem] dark:bg-card";

function PasswordToggle({
  shown,
  onToggle,
  labelShow,
  labelHide,
  disabled,
}: {
  shown: boolean;
  onToggle: () => void;
  labelShow: string;
  labelHide: string;
  disabled?: boolean;
}): ReactElement {
  return (
    <button
      type="button"
      disabled={disabled}
      className="absolute top-px right-px bottom-px flex w-[2.4rem] items-center justify-center border-0 border-l border-border bg-secondary text-muted-foreground hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
      aria-label={shown ? labelHide : labelShow}
      aria-pressed={shown}
      onClick={onToggle}
    >
      <Icon
        icon={shown ? "mdi:eye-off-outline" : "mdi:eye-outline"}
        className="size-[1.1rem]"
        aria-hidden
      />
    </button>
  );
}

export function LoginForm({
  registrationEnabled,
  googleLoginEnabled,
}: LoginFormProps): ReactElement {
  const router = useRouter();
  const [tab, setTab] = useState<AuthTab>("login");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regPasswordConfirm, setRegPasswordConfirm] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegPasswordConfirm, setShowRegPasswordConfirm] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const status = new URLSearchParams(window.location.search).get(
      "google_auth",
    );
    if (status === "denied") {
      toast.error("Logowanie Google anulowane");
    } else if (status === "error") {
      toast.error("Logowanie Google nieudane");
    }
  }, []);

  async function onSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setPending(true);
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
        toast.error(data?.message ?? "Logowanie nieudane");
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
      toast.error("Hasła muszą być takie same");
      return;
    }
    if (!meetsRegisterPasswordPolicy(regPassword)) {
      toast.error(
        "Hasło: 12–32 znaków, co najmniej 1 cyfra, 1 wielka litera (A–Z) i 1 znak specjalny z listy !@#$%^&*()_+-=[]{}|;:,.<>?",
      );
      return;
    }
    setPending(true);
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
        toast.error(data?.message ?? "Rejestracja nieudana");
        return;
      }
      toast.success("Konto utworzone. Zaloguj się.");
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
    <div className="flex w-full max-w-[27rem] flex-col gap-[1.1rem]">
      <div
        className="flex border-b border-[color:var(--border-strong)]"
        role="tablist"
        aria-label="Logowanie i rejestracja"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "login"}
          disabled={pending}
          className={cn(
            "-mb-px border-b-2 border-transparent px-[0.9rem] py-[0.6rem] text-[0.9375rem] font-medium text-muted-foreground transition-[color,border-color] duration-[120ms] ease-[cubic-bezier(0.4,0,0.3,1)] hover:text-foreground",
            tab === "login" && "border-primary text-foreground",
          )}
          onClick={() => {
            setTab("login");
          }}
        >
          Zaloguj
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "register"}
          disabled={pending}
          className={cn(
            "-mb-px border-b-2 border-transparent px-[0.9rem] py-[0.6rem] text-[0.9375rem] font-medium text-muted-foreground transition-[color,border-color] duration-[120ms] ease-[cubic-bezier(0.4,0,0.3,1)] hover:text-foreground",
            tab === "register" && "border-primary text-foreground",
          )}
          onClick={() => {
            setTab("register");
          }}
        >
          Utwórz konto
        </button>
      </div>

      {tab === "login" ? (
        <form onSubmit={onSubmit} className="grid gap-4">
          <p className="grid gap-[0.3rem]">
            <Label htmlFor="login" className={fieldLabelClass}>
              E-mail
            </Label>
            <Input
              id="login"
              data-testid="login-input"
              type="text"
              inputMode="email"
              className={fieldInputClass}
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              autoComplete="username"
              required
            />
          </p>
          <p className="grid gap-[0.3rem]">
            <Label htmlFor="password" className={fieldLabelClass}>
              Hasło
            </Label>
            <span className="relative flex">
              <Input
                id="password"
                data-testid="login-password"
                type={showLoginPassword ? "text" : "password"}
                className={cn(fieldInputClass, "pr-[2.6rem]")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <PasswordToggle
                shown={showLoginPassword}
                onToggle={() => setShowLoginPassword((v) => !v)}
                labelShow="Pokaż hasło"
                labelHide="Ukryj hasło"
              />
            </span>
          </p>
          <Button
            type="submit"
            data-testid="login-submit"
            disabled={pending}
            className="w-full justify-center rounded-none"
          >
            {pending ? "Logowanie…" : "Zaloguj"}
          </Button>
          {googleLoginEnabled ? (
            <>
              <p className="flex items-center gap-[0.7rem] text-[0.8rem] tracking-[0.1em] text-muted-foreground uppercase before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
                lub
              </p>
              <Button
                type="button"
                variant="outline"
                className="w-full justify-center rounded-none"
                data-testid="google-login"
                disabled={pending}
                onClick={() => {
                  window.location.href = "/api/auth/google";
                }}
              >
                <Icon icon="mdi:google" className="size-4" aria-hidden />
                Zaloguj się przez Google
              </Button>
            </>
          ) : null}
        </form>
      ) : (
        <form onSubmit={onRegisterSubmit} className="grid gap-4">
          <p className="grid gap-[0.3rem]">
            <Label htmlFor="reg-email" className={fieldLabelClass}>
              E-mail
            </Label>
            <Input
              id="reg-email"
              data-testid="register-email"
              type="email"
              className={fieldInputClass}
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              autoComplete="username"
              required
              disabled={!registrationEnabled}
            />
          </p>
          <p className="grid gap-[0.3rem]">
            <span className="inline-flex items-center gap-[0.3rem]">
              <Label htmlFor="reg-password" className={fieldLabelClass}>
                Hasło
              </Label>
              {registrationEnabled ? (
                <button
                  type="button"
                  className="group relative inline-flex size-[1.15rem] items-center justify-center border-0 bg-transparent p-0 text-muted-foreground hover:text-accent-foreground focus-visible:text-accent-foreground"
                  aria-describedby="reg-password-policy"
                  aria-label="Wymagania hasła"
                >
                  <Icon
                    icon="mdi:help-circle-outline"
                    className="size-[1.05rem]"
                    aria-hidden
                  />
                  <span
                    id="reg-password-policy"
                    role="tooltip"
                    className="pointer-events-none invisible absolute bottom-[calc(100%+0.45rem)] left-1/2 z-20 w-max max-w-[min(18rem,70vw)] -translate-x-1/2 border border-[color:var(--border-strong)] bg-card px-[0.65rem] py-[0.55rem] text-left text-[0.78rem] leading-[1.4] font-normal tracking-normal text-muted-foreground normal-case opacity-0 transition-[opacity,visibility] duration-[120ms] ease-[cubic-bezier(0.4,0,0.3,1)] group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100 after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-[5px] after:border-transparent after:border-t-[color:var(--border-strong)]"
                  >
                    12–32 znaki, co najmniej jedna cyfra, jedna wielka litera i
                    jeden znak specjalny z zestawu{" "}
                    <code className="text-[0.72rem] break-all">
                      !@#$%^&*()_+-=[]{ }|;:,.&lt;&gt;?
                    </code>
                  </span>
                </button>
              ) : null}
            </span>
            <span className="relative flex">
              <Input
                id="reg-password"
                data-testid="register-password"
                type={showRegPassword ? "text" : "password"}
                className={cn(fieldInputClass, "pr-[2.6rem]")}
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                autoComplete="new-password"
                required
                disabled={!registrationEnabled}
              />
              <PasswordToggle
                shown={showRegPassword}
                onToggle={() => setShowRegPassword((v) => !v)}
                labelShow="Pokaż hasło"
                labelHide="Ukryj hasło"
                disabled={!registrationEnabled}
              />
            </span>
          </p>
          <p className="grid gap-[0.3rem]">
            <Label htmlFor="reg-password2" className={fieldLabelClass}>
              Powtórz hasło
            </Label>
            <span className="relative flex">
              <Input
                id="reg-password2"
                data-testid="register-password-confirm"
                type={showRegPasswordConfirm ? "text" : "password"}
                className={cn(fieldInputClass, "pr-[2.6rem]")}
                value={regPasswordConfirm}
                onChange={(e) => setRegPasswordConfirm(e.target.value)}
                autoComplete="new-password"
                required
                disabled={!registrationEnabled}
              />
              <PasswordToggle
                shown={showRegPasswordConfirm}
                onToggle={() => setShowRegPasswordConfirm((v) => !v)}
                labelShow="Pokaż powtórzone hasło"
                labelHide="Ukryj powtórzone hasło"
                disabled={!registrationEnabled}
              />
            </span>
          </p>
          <Button
            type="submit"
            data-testid="register-submit"
            disabled={!registrationEnabled || pending}
            className="w-full justify-center rounded-none"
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
