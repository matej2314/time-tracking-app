"use client";

import { Icon } from "@iconify/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactElement, type ReactNode } from "react";
import { ThemeMenuSwitch } from "@/components/theme-menu-switch";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ApiKeysDialog } from "@/features/api-keys/api-keys-dialog";
import { FloatingIntervalBox } from "@/features/tracking/floating-interval-box";
import { apiFetch } from "@/lib/api-fetch";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/home", label: "Home" },
  { href: "/employers", label: "Pracodawcy" },
  { href: "/projects", label: "Projekty" },
  { href: "/sheets", label: "Arkusze" },
  { href: "/summary", label: "Podsumowanie" },
  { href: "/export", label: "Eksport" },
] as const;

const edgeX =
  "pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]";

export function AppShell({
  children,
  userLogin,
}: {
  children: ReactNode;
  userLogin: string;
}): ReactElement {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [apiKeysOpen, setApiKeysOpen] = useState(false);
  const onHome = pathname === "/home";

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function onKey(event: KeyboardEvent): void {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  async function logout(): Promise<void> {
    await apiFetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const logo = (
    <>
      <Image
        src="/tracking-logo.png"
        alt="Tracking App Logo"
        width={32}
        height={32}
        className="size-8 dark:hidden"
      />
      <Image
        src="/tracking-logo-light.png"
        alt="Tracking App Logo"
        width={32}
        height={32}
        className="hidden size-8 dark:block"
      />
    </>
  );

  function UserMenu(): ReactElement {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          data-testid="user-menu-trigger"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "inline-flex h-11 items-center gap-2 px-3 md:h-7",
          )}
        >
          <Icon
            icon="mdi:account-circle-outline"
            className="size-4"
            aria-hidden
          />
          <span className="max-w-40 truncate text-sm">{userLogin}</span>
          <Icon
            icon="mdi:chevron-down"
            className="size-4 transition-transform duration-150 in-data-popup-open:rotate-180"
            aria-hidden
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          <ThemeMenuSwitch />
          <DropdownMenuItem
            data-testid="user-menu-api-keys"
            className="justify-end"
            onClick={() => setApiKeysOpen(true)}
          >
            Klucze API
          </DropdownMenuItem>
          <DropdownMenuItem
            data-testid="user-menu-sheets"
            className="justify-end"
            render={<a href="/api/integrations/sheets/start" />}
          >
            Połącz z Sheets
          </DropdownMenuItem>
          <DropdownMenuItem
            data-testid="user-menu-logout"
            className="justify-end"
            variant="destructive"
            onClick={() => void logout()}
          >
            Wyloguj
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <div className="min-h-dvh overflow-x-clip bg-background text-foreground">
      <header className="border-b border-border bg-card pt-[env(safe-area-inset-top)]">
        <div
          className={cn(
            "mx-auto flex w-full max-w-240 flex-wrap items-center gap-x-4 py-[0.55rem]",
            edgeX,
          )}
        >
          {onHome ? (
            <span data-testid="shell-logo" className="inline-flex items-center">
              {logo}
            </span>
          ) : (
            <Link
              href="/home"
              data-testid="shell-logo"
              className="inline-flex items-center"
              aria-label="Home"
            >
              {logo}
            </Link>
          )}
          <div className="ml-auto flex items-center gap-2 md:hidden">
            <UserMenu />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-11 px-3"
              aria-expanded={menuOpen}
              aria-controls="app-nav"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? "Zamknij" : "Menu"}
            </Button>
          </div>
          <nav
            id="app-nav"
            className={cn(
              "basis-full flex-col gap-1 border-t border-border pt-2 text-[0.9rem]",
              menuOpen ? "flex" : "hidden",
              "md:ml-4 md:flex md:basis-auto md:flex-row md:gap-[0.85rem] md:border-0 md:pt-0",
            )}
          >
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                data-testid={`nav-${item.href.slice(1)}`}
                className={cn(
                  "inline-flex min-h-11 items-center text-muted-foreground transition-[color,opacity] duration-150 md:min-h-0",
                  "hover:text-foreground active:opacity-70",
                  pathname === item.href && "font-semibold text-foreground",
                )}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="hidden md:ml-auto md:flex md:items-center md:gap-[0.45rem]">
            <UserMenu />
          </div>
        </div>
      </header>
      <div
        className={cn(
          "mx-auto w-full min-w-0 max-w-240 pt-5 pb-[max(3rem,env(safe-area-inset-bottom))]",
          edgeX,
        )}
      >
        {children}
      </div>
      <ApiKeysDialog open={apiKeysOpen} onOpenChange={setApiKeysOpen} />
      {pathname !== "/home" ? <FloatingIntervalBox /> : null}
    </div>
  );
}
