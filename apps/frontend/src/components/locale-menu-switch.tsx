"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import type { ReactElement } from "react";

export function LocaleMenuSwitch(): ReactElement {
  const t = useTranslations("menu");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  function setLocale(next: AppLocale): void {
    if (next === locale) return;
    router.replace(pathname, { locale: next });
  }

  return (
    <div
      data-testid="user-menu-locale"
      className="flex flex-col items-end gap-1 px-1.5 py-1"
      role="group"
      aria-label={t("language")}
    >
      <div className="flex gap-1">
        {routing.locales.map((code) => (
          <button
            key={code}
            type="button"
            data-testid={`user-menu-locale-${code}`}
            className={
              code === locale
                ? "px-2 py-0.5 text-xs font-semibold text-foreground"
                : "px-2 py-0.5 text-xs text-muted-foreground hover:text-foreground"
            }
            aria-pressed={code === locale}
            onClick={() => setLocale(code)}
          >
            {code === "pl" ? t("langPl") : t("langEn")}
          </button>
        ))}
      </div>
    </div>
  );
}
