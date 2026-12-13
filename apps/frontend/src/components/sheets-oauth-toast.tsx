"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

const MESSAGES: Record<string, { kind: "success" | "error"; text: string }> = {
  success: { kind: "success", text: "Połączono z Google Sheets." },
  denied: { kind: "error", text: "Odrzucono zgodę Google Sheets." },
  google_error: { kind: "error", text: "Błąd Google przy łączeniu Sheets." },
  invalid_state: { kind: "error", text: "Nieprawidłowy stan OAuth Sheets." },
  no_refresh_token: {
    kind: "error",
    text: "Brak refresh tokena Sheets — spróbuj ponownie.",
  },
  config: { kind: "error", text: "Sheets OAuth niedostępne (konfiguracja)." },
  failed: { kind: "error", text: "Nie udało się połączyć z Sheets." },
};

export function SheetsOauthToast(): null {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const seen = useRef<string | null>(null);

  useEffect(() => {
    const code = searchParams.get("sheets_oauth");
    if (code == null || code === "") return;
    if (seen.current === code) return;
    seen.current = code;

    const msg = MESSAGES[code] ?? MESSAGES.failed;
    if (msg.kind === "success") toast.success(msg.text);
    else toast.error(msg.text);

    const next = new URLSearchParams(searchParams.toString());
    next.delete("sheets_oauth");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }, [searchParams, router, pathname]);

  return null;
}
