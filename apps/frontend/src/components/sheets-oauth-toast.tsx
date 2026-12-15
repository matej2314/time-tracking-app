"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { usePathname, useRouter } from "@/i18n/navigation";

const SHEETS_OAUTH_CODES = [
  "success",
  "denied",
  "google_error",
  "invalid_state",
  "no_refresh_token",
  "config",
  "failed",
] as const;

type SheetsOauthCode = (typeof SHEETS_OAUTH_CODES)[number];

function isSheetsOauthCode(code: string): code is SheetsOauthCode {
  return (SHEETS_OAUTH_CODES as readonly string[]).includes(code);
}

export function SheetsOauthToast(): null {
  const t = useTranslations("sheetsOauth");
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const seen = useRef<string | null>(null);

  useEffect(() => {
    const code = searchParams.get("sheets_oauth");
    if (code == null || code === "") return;
    if (seen.current === code) return;
    seen.current = code;

    const message = isSheetsOauthCode(code) ? t(code) : t("failed");
    if (code === "success") toast.success(message);
    else toast.error(message);

    const next = new URLSearchParams(searchParams.toString());
    next.delete("sheets_oauth");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }, [searchParams, router, pathname, t]);

  return null;
}