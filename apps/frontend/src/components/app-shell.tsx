"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactElement, ReactNode } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/home", label: "Home" },
  { href: "/employers", label: "Employers" },
  { href: "/projects", label: "Projects" },
  { href: "/summary", label: "Summary" },
] as const;

export function AppShell({ children }: { children: ReactNode }): ReactElement {
  const pathname = usePathname();
  const router = useRouter();

  async function logout(): Promise<void> {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="flex items-center gap-4 border-b border-border bg-card px-4 py-[0.55rem]">
        <div className="font-[family-name:var(--font-display)] text-base font-bold tracking-tight">
          TT
        </div>
        <nav className="ml-4 flex gap-[0.85rem] text-[0.9rem]">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              data-testid={`nav-${item.href.slice(1)}`}
              className={cn(
                "text-muted-foreground",
                pathname === item.href && "font-semibold text-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-[0.45rem]">
          <ThemeToggle />
          <a
            href="/api/integrations/sheets/start"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Połącz Sheets
          </a>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void logout()}
          >
            Wyloguj
          </Button>
        </div>
      </header>
      <div className="mx-auto max-w-[960px] px-4 pb-12 pt-5">{children}</div>
    </div>
  );
}
