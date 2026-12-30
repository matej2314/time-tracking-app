"use client";

import { Icon } from "@iconify/react";
import { useTranslations } from "next-intl";
import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { LocaleMenuSwitch } from "@/components/locale-menu-switch";
import { SheetsOauthToast } from "@/components/sheets-oauth-toast";
import { ThemeMenuSwitch } from "@/components/theme-menu-switch";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ApiKeysDialog } from "@/features/api-keys/api-keys-dialog";
import { FloatingIntervalBox } from "@/features/tracking/floating-interval-box";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api-fetch";
import { cn } from "@/lib/utils";

const RAIL_STORAGE_KEY = "tt-rail";
const RAIL_DESKTOP_MQ = "(min-width: 901px)";

const NAV = [
  { href: "/home", labelKey: "home", icon: "mdi:timer-outline" },
  { href: "/employers", labelKey: "employers", icon: "mdi:domain" },
  { href: "/projects", labelKey: "projects", icon: "mdi:folder-outline" },
  { href: "/sheets", labelKey: "sheets", icon: "mdi:file-table-outline" },
  { href: "/stats", labelKey: "stats", icon: "mdi:chart-timeline-variant" },
  { href: "/summary", labelKey: "summary", icon: "mdi:chart-box-outline" },
  { href: "/export", labelKey: "export", icon: "mdi:download-outline" },
] as const;

const ADMIN_NAV = {
  href: "/admin",
  labelKey: "admin",
  icon: "mdi:shield-account-outline",
} as const;

function readRailOpenInitial(): boolean {
  try {
    const stored = window.localStorage.getItem(RAIL_STORAGE_KEY);
    if (stored === "open") return true;
    if (stored === "closed") return false;
  } catch {
    /* private mode */
  }
  return window.matchMedia(RAIL_DESKTOP_MQ).matches;
}

function persistRailOpen(open: boolean): void {
  try {
    window.localStorage.setItem(RAIL_STORAGE_KEY, open ? "open" : "closed");
  } catch {
    /* ignore */
  }
}

export function AppShell({
  children,
  userLogin,
  isAdmin,
}: {
  children: ReactNode;
  userLogin: string;
  isAdmin: boolean;
}): ReactElement {
  const navItems = isAdmin ? [...NAV, ADMIN_NAV] : NAV;
  const tNav = useTranslations("nav");
  const tMenu = useTranslations("menu");
  const tBrand = useTranslations("brand");
  const pathname = usePathname();
  const router = useRouter();
  const [railOpen, setRailOpen] = useState(true);
  const [railReady, setRailReady] = useState(false);
  const [apiKeysOpen, setApiKeysOpen] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const onHome = pathname === "/home";

  useLayoutEffect(() => {
    setRailOpen(readRailOpenInitial());
    setNarrow(!window.matchMedia(RAIL_DESKTOP_MQ).matches);
    setRailReady(true);
    const mq = window.matchMedia(RAIL_DESKTOP_MQ);
    function onMq(): void {
      setNarrow(!mq.matches);
    }
    mq.addEventListener("change", onMq);
    return () => mq.removeEventListener("change", onMq);
  }, []);

  function setOpen(next: boolean): void {
    setRailOpen(next);
    persistRailOpen(next);
  }

  useEffect(() => {
    if (!railReady || !railOpen || narrow) return;
    function onPointerDown(event: PointerEvent): void {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest("[data-testid='app-rail']")) return;
      if (
        target.closest(
          "[data-slot='dropdown-menu-content'], [data-slot='dropdown-menu-sub-content'], [data-slot='dialog-content'], [data-slot='dialog-overlay'], [data-slot='select-content']",
        )
      ) {
        return;
      }
      setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [railReady, railOpen, narrow]);

  async function logout(): Promise<void> {
    await apiFetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const brandInner = (
    <>
      <span className="font-heading block text-[0.95rem] leading-tight font-semibold">
        {tBrand("name")}
      </span>
      <span className="block text-[0.7rem] tracking-[0.08em] text-muted-foreground uppercase">
        {tBrand("tagline")}
      </span>
    </>
  );

  const showScrim = railReady && railOpen && narrow;

  return (
    <div
      className="min-h-dvh overflow-x-clip bg-background text-foreground"
      data-rail-open={railReady ? (railOpen ? "true" : "false") : undefined}
    >
      {showScrim ? (
        <button
          type="button"
          className="fixed inset-0 z-45 border-0 bg-[rgba(10,16,15,0.5)] p-0"
          aria-label={tNav("closeRail")}
          data-testid="rail-scrim"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          "fixed top-0 right-0 z-50 flex h-dvh w-[min(var(--rail),88vw)] flex-col border-l border-border bg-card transition-transform duration-340 ease-[cubic-bezier(0.22,1,0.36,1)] md:w-(--rail)",
          railReady && !railOpen && "translate-x-full",
        )}
        aria-label={tNav("ariaRail")}
        data-testid="app-rail"
      >
        <div
          id="app-rail-panel"
          className="flex h-full min-w-0 flex-col"
        >
          <div
            inert={!railOpen ? true : undefined}
            aria-hidden={!railOpen}
          >
            {onHome ? (
              <div
                data-testid="shell-brand"
                className="flex flex-col justify-center gap-0.5 border-b border-border px-[1.1rem] pt-[1.15rem] pb-4"
              >
                {brandInner}
              </div>
            ) : (
              <Link
                href="/home"
                data-testid="shell-brand"
                aria-label={tNav("goTracking")}
                className="flex flex-col justify-center gap-0.5 border-b border-border px-[1.1rem] pt-[1.15rem] pb-4 text-inherit no-underline hover:[&_.font-heading]:text-primary"
              >
                {brandInner}
              </Link>
            )}
          </div>

          <div className="relative border-b border-border p-[0.7rem_0.8rem]">
            <button
              type="button"
              className="absolute top-1/2 left-0 z-2 flex h-[2.35rem] w-[1.55rem] -translate-x-full -translate-y-1/2 items-center justify-center border border-r-0 border-border bg-card text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              aria-expanded={railOpen}
              aria-controls="app-rail-panel"
              aria-label={railOpen ? tNav("closeRail") : tNav("openRail")}
              data-testid="rail-toggle"
              onClick={() => setOpen(!railOpen)}
            >
              <Icon
                icon={railOpen ? "mdi:chevron-right" : "mdi:chevron-left"}
                className="size-4"
                aria-hidden
              />
            </button>
            <div
              inert={!railOpen ? true : undefined}
              aria-hidden={!railOpen}
            >
              <DropdownMenu>
                <DropdownMenuTrigger
                  data-testid="user-menu-trigger"
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "h-auto w-full justify-start gap-2 px-2 py-2",
                  )}
                >
                  <Icon
                    icon="mdi:account-circle-outline"
                    className="size-4 shrink-0"
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1 truncate text-left text-sm">
                    {userLogin}
                  </span>
                  <Icon
                    icon="mdi:chevron-down"
                    className="size-4 shrink-0 transition-transform duration-150 in-data-popup-open:rotate-180"
                    aria-hidden
                  />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  side="bottom"
                  align="end"
                  className="min-w-48"
                >
                  <ThemeMenuSwitch />
                  <LocaleMenuSwitch />
                  <DropdownMenuItem
                    data-testid="user-menu-api-keys"
                    className="justify-end"
                    onClick={() => setApiKeysOpen(true)}
                  >
                    {tMenu("apiKeys")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    data-testid="user-menu-sheets"
                    className="justify-end"
                    render={<a href="/api/integrations/sheets/start" />}
                  >
                    {tMenu("connectSheets")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    data-testid="user-menu-logout"
                    className="justify-end"
                    variant="destructive"
                    onClick={() => void logout()}
                  >
                    {tMenu("logout")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <div className="shrink-0 pt-3">
            <p
              className="px-[1.1rem] pt-1 pb-2 text-[0.68rem] tracking-[0.12em] text-muted-foreground uppercase"
              aria-hidden={!railOpen}
            >
              {tNav("section")}
            </p>
          </div>

          <nav
            className="min-h-0 flex-1 overflow-y-auto pb-3"
            aria-label={tNav("ariaMain")}
            inert={!railOpen ? true : undefined}
            aria-hidden={!railOpen}
          >
            {navItems.map((item) => {
              const current = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-testid={`nav-${item.href.slice(1)}`}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "grid grid-cols-[3px_1.15rem_1fr] items-center gap-2.5 py-[0.55rem] pr-[1.1rem] text-muted-foreground no-underline transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    "hover:bg-secondary hover:text-foreground",
                    current && "bg-accent font-semibold text-foreground",
                  )}
                  onClick={() => {
                    if (narrow) setOpen(false);
                  }}
                >
                  <span
                    className={cn(
                      "h-full bg-transparent",
                      current && "bg-primary",
                    )}
                    aria-hidden
                  />
                  <Icon icon={item.icon} className="size-[1.15rem]" aria-hidden />
                  <span className="text-[0.9rem]">
                    {tNav(item.labelKey)}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      <main className="relative z-1 min-w-0 pb-[max(3rem,env(safe-area-inset-bottom))]">
        {children}
      </main>

      <ApiKeysDialog open={apiKeysOpen} onOpenChange={setApiKeysOpen} />
      {pathname !== "/home" ? <FloatingIntervalBox /> : null}
      <Suspense fallback={null}>
        <SheetsOauthToast />
      </Suspense>
    </div>
  );
}