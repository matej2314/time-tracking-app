export const THEME_COOKIE = "tt-theme";

export type Theme = "light" | "dark";

/** Brak / nieznana wartość → dark (domyślny motyw). */
export function themeFromCookie(value: string | undefined): Theme {
  return value === "light" ? "light" : "dark";
}

export function writeThemeCookie(theme: Theme): void {
  document.cookie = `${THEME_COOKIE}=${theme}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
