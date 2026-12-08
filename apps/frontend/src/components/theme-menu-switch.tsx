"use client";

import { useLayoutEffect, useState, type ReactElement } from "react";
import { Switch } from "@/components/ui/switch";
import {
  THEME_COOKIE,
  themeFromCookie,
  writeThemeCookie,
  type Theme,
} from "@/lib/theme";

function readDomTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function readCookieRaw(): string | undefined {
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${THEME_COOKIE}=([^;]*)`),
  );
  return match?.[1] === undefined
    ? undefined
    : decodeURIComponent(match[1]);
}

export function ThemeMenuSwitch(): ReactElement {
  const [theme, setTheme] = useState<Theme>("dark");

  useLayoutEffect(() => {
    const cookieRaw = readCookieRaw();
    if (cookieRaw === "light" || cookieRaw === "dark") {
      setTheme(themeFromCookie(cookieRaw));
      return;
    }

    const fromLs = localStorage.getItem(THEME_COOKIE);
    if (fromLs === "light" || fromLs === "dark") {
      document.documentElement.classList.toggle("dark", fromLs === "dark");
      writeThemeCookie(fromLs);
      localStorage.removeItem(THEME_COOKIE);
      setTheme(fromLs);
      return;
    }

    setTheme(readDomTheme());
  }, []);

  function applyTheme(next: Theme): void {
    document.documentElement.classList.toggle("dark", next === "dark");
    writeThemeCookie(next);
    localStorage.removeItem(THEME_COOKIE);
    setTheme(next);
  }

  return (
    <div
      data-testid="user-menu-theme"
      className="flex flex-col items-end gap-1 px-1.5 py-1"
    >
      <Switch
        data-testid="user-menu-theme-switch"
        checked={theme === "light"}
        onCheckedChange={(checked) => {
          applyTheme(checked ? "light" : "dark");
        }}
        aria-label={theme}
      />
      <span
        data-testid="user-menu-theme-label"
        className="text-xs text-muted-foreground"
      >
        {theme}
      </span>
    </div>
  );
}
