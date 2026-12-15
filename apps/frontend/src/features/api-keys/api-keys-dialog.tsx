"use client";

import { useEffect, useState, type ReactElement } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { envelopeToastMessage } from "@/lib/envelope-message";
import { Button } from "@/components/ui/button";
import { CONFIRM_TOASTER_ID } from "@/components/ui/sonner";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api-fetch";
import type { ApiKeyCreated, ApiKeyListItem } from "./api-keys.types";

const LIMIT = 3;

type ViewMode = "list" | "create" | "revealed";

function formatCreatedAt(iso: string, locale: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso;
  }
  return d.toLocaleString(locale);
}

export function ApiKeysDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}): ReactElement {
  const t = useTranslations("apiKeys");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const locale = useLocale();
  const [items, setItems] = useState<ApiKeyListItem[]>([]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [revealed, setRevealed] = useState<string | null>(null);
  const [mode, setMode] = useState<ViewMode>("list");
  const atLimit = items.length >= LIMIT;

  useEffect(() => {
    if (!open) {
      return;
    }
    let cancelled = false;
    void (async () => {
      const res = await apiFetch("/api/api-keys");
      const body: unknown = await res.json().catch(() => null);
      if (cancelled) {
        return;
      }
      if (!res.ok) {
        toast.error(envelopeToastMessage(tErrors, body, res.status));
        return;
      }
      setItems(Array.isArray(body) ? (body as ApiKeyListItem[]) : []);
      setRevealed(null);
      setName("");
      setMode("list");
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  async function createKey(): Promise<void> {
    const keyName = name.trim();
    if (!keyName || atLimit || busy) {
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch("/api/api-keys", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ keyName }),
      });
      const body: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(envelopeToastMessage(tErrors, body, res.status));
        return;
      }
      const created = body as ApiKeyCreated;
      setItems((prev) => [
        {
          keyId: created.keyId,
          keyName: created.keyName,
          createdAt: created.createdAt,
        },
        ...prev,
      ]);
      setRevealed(created.plaintext);
      setName("");
      setMode("revealed");
      toast.success(t("created"));
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete(item: ApiKeyListItem): void {
    toast(t("deleteConfirm"), {
      id: `api-key-del-${item.keyId}`,
      toasterId: CONFIRM_TOASTER_ID,
      action: {
        label: tCommon("delete"),
        onClick: () => {
          void deleteKey(item);
        },
      },
      cancel: { label: tCommon("cancel"), onClick: () => undefined },
    });
  }

  async function deleteKey(item: ApiKeyListItem): Promise<void> {
    setBusy(true);
    try {
      const res = await apiFetch(`/api/api-keys/${item.keyId}`, {
        method: "DELETE",
      });
      if (res.status !== 204 && !res.ok) {
        const body: unknown = await res.json().catch(() => null);
        toast.error(envelopeToastMessage(tErrors, body, res.status));
        return;
      }
      setItems((prev) => prev.filter((k) => k.keyId !== item.keyId));
      setRevealed(null);
      setMode("list");
      setName("");
      toast.success(t("deleted"));
    } finally {
      setBusy(false);
    }
  }

  async function copyPlaintext(): Promise<void> {
    if (!revealed) {
      return;
    }
    try {
      await navigator.clipboard.writeText(revealed);
      toast.success(t("copied"));
    } catch {
      toast.error(t("copyFailed"));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="api-keys-dialog" className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>

        {mode === "list" && !atLimit ? (
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="api-key-add"
              disabled={busy}
              onClick={() => {
                setName("");
                setMode("create");
              }}
            >
              {t("add")}
            </Button>
          </div>
        ) : null}

        <ul className="flex max-h-48 flex-col gap-2 overflow-y-auto text-sm">
          {items.length === 0 ? (
            <li className="text-muted-foreground">{t("empty")}</li>
          ) : (
            items.map((item) => (
              <li
                key={item.keyId}
                className="flex items-center justify-between gap-2 border-b border-border py-2"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{item.keyName}</div>
                  <div className="text-muted-foreground">
                    {formatCreatedAt(item.createdAt, locale)}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={busy}
                  onClick={() => confirmDelete(item)}
                >
                  {tCommon("delete")}
                </Button>
              </li>
            ))
          )}
        </ul>

        {mode === "create" ? (
          <Input
            data-testid="api-key-name-input"
            placeholder={t("keyName")}
            value={name}
            disabled={busy}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void createKey();
              }
            }}
          />
        ) : null}

        {mode === "revealed" && revealed ? (
          <div className="space-y-2 rounded-md border border-border p-3 text-sm">
            <p className="text-muted-foreground">
              {t("revealWarning")}
            </p>
            <code
              data-testid="api-key-plaintext"
              className="block break-all text-xs"
            >
              {revealed}
            </code>
            <Button type="button" size="sm" onClick={() => void copyPlaintext()}>
              {t("copyToClipboard")}
            </Button>
          </div>
        ) : null}

        {atLimit && mode === "list" ? (
          <p className="text-sm text-muted-foreground">
            {t("limitReached")}
          </p>
        ) : null}

        <DialogFooter>
          {mode === "list" ? (
            <Button
              type="button"
              data-testid="api-key-close"
              onClick={() => onOpenChange(false)}
            >
              {tCommon("close")}
            </Button>
          ) : null}
          {mode === "create" ? (
            <Button
              type="button"
              data-testid="api-key-generate"
              disabled={busy || name.trim().length === 0}
              onClick={() => void createKey()}
            >
              {t("generate")}
            </Button>
          ) : null}
          {mode === "revealed" ? (
            <Button
              type="button"
              data-testid="api-key-save"
              onClick={() => onOpenChange(false)}
            >
              {tCommon("save")}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
