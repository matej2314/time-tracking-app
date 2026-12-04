"use client";

import { useLayoutEffect, useState, type ReactElement } from "react";
import { Button } from "@/components/ui/button";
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

export function ThemeToggle({
  className,
}: {
  className?: string;
}): ReactElement {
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

  function toggle(): void {
    const next: Theme = readDomTheme() === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    writeThemeCookie(next);
    localStorage.removeItem(THEME_COOKIE);
    setTheme(next);
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={className}
      onClick={toggle}
    >
      {theme === "dark" ? "Light" : "Dark"}
    </Button>
  );
}
