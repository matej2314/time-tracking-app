"use client";

import {
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
} from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { envelopeToastMessage } from "@/lib/envelope-message";
import { Button } from "@/components/ui/button";
import { CONFIRM_TOASTER_ID } from "@/components/ui/sonner";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api-fetch";
import type { CatalogEmployer } from "@/features/catalog/catalog.types";

const SUCCESS_CLOSE_MS = 600;

export function EmployersPanel({
  initialEmployers,
}: {
  initialEmployers: CatalogEmployer[];
}): ReactElement {
  const t = useTranslations("employers");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const router = useRouter();
  const [employers, setEmployers] = useState(initialEmployers);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const closeGenerationRef = useRef(0);

  function resetForm(): void {
    setName("");
    setNote("");
    setEditingId(null);
  }

  function handleOpenChange(next: boolean): void {
    setOpen(next);
    if (!next) {
      closeGenerationRef.current += 1;
      resetForm();
    }
  }

  function openCreate(): void {
    resetForm();
    setOpen(true);
  }

  async function refresh(): Promise<void> {
    const res = await apiFetch("/api/employers");
    if (res.ok) {
      setEmployers((await res.json()) as CatalogEmployer[]);
      router.refresh();
    }
  }

  async function submitEmployer(e: FormEvent): Promise<void> {
    e.preventDefault();
    setSubmitting(true);
    const closeGen = closeGenerationRef.current;
    const payload = {
      name,
      note: note.trim() ? note.trim() : null,
    };
    try {
      const isEdit = editingId !== null;
      const res = await apiFetch(
        isEdit ? `/api/employers/${editingId}` : "/api/employers",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (closeGen !== closeGenerationRef.current) {
        return;
      }
      if (!res.ok) {
        toast.error(
          envelopeToastMessage(
            tErrors,
            await res.json().catch(() => null),
            res.status,
          ),
        );
        return;
      }
      toast.success(isEdit ? t("updated") : t("created"));
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, SUCCESS_CLOSE_MS);
      });
      if (closeGen !== closeGenerationRef.current) {
        await refresh();
        return;
      }
      handleOpenChange(false);
      await refresh();
    } finally {
      setSubmitting(false);
    }
  }

  function deleteEmployer(id: string, employerName: string): void {
    toast(t("deleteConfirm", { name: employerName }), {
      id: "confirm-delete-employer",
      toasterId: CONFIRM_TOASTER_ID,
      duration: Infinity,
      action: {
        label: tCommon("delete"),
        onClick: () => {
          void (async () => {
            const res = await apiFetch(`/api/employers/${id}`, {
              method: "DELETE",
            });
            if (!res.ok && res.status !== 204) {
              toast.error(
                envelopeToastMessage(
                  tErrors,
                  await res.json().catch(() => null),
                  res.status,
                ),
              );
              return;
            }
            await refresh();
          })();
        },
      },
      cancel: {
        label: tCommon("cancel"),
        onClick: () => undefined,
      },
    });
  }

  return (
    <div className="w-full">
      <div className="flex justify-end">
        <Button
          type="button"
          className="h-11 rounded-full text-[1rem] md:h-8"
          onClick={openCreate}
        >
          {tCommon("add")}
        </Button>
      </div>

      <ul className="mt-4">
        {employers.map((employer) => (
          <li
            key={employer.id}
            data-testid={`employer-item-${employer.id}`}
            className="flex items-center justify-between gap-3 border-b border-border px-2 py-3 transition-colors duration-[120ms] ease-[cubic-bezier(0.4,0,0.3,1)] hover:bg-secondary"
          >
            <div className="min-w-0 flex-1">
              <div className="wrap-break-word font-semibold text-[1.125rem]">
                {employer.name}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[0.83rem] text-muted-foreground">
                <span data-testid="employer-project-count">
                  {t("projectCount", { count: employer.projectCount ?? 0 })}
                </span>
                {employer.note ? (
                  <span className="wrap-break-word">{employer.note}</span>
                ) : null}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 md:h-7 md:text-[0.875rem]"
                data-testid="employer-edit"
                onClick={() => {
                  setEditingId(employer.id);
                  setName(employer.name);
                  setNote(employer.note ?? "");
                  setOpen(true);
                }}
              >
                {tCommon("edit")}
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="h-11 shrink-0 md:h-7 md:text-[0.875rem]"
                onClick={() => void deleteEmployer(employer.id, employer.name)}
              >
                {tCommon("delete")}
              </Button>
            </div>
          </li>
        ))}
        {employers.length === 0 ? (
          <li className="border-b border-border py-3 text-[1.125rem] text-muted-foreground">
            {t("empty")}
          </li>
        ) : null}
      </ul>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingId ? t("editTitle") : t("createTitle")}
            </DialogTitle>
          </DialogHeader>
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => void submitEmployer(e)}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="employer-name">{t("name")}</Label>
              <Input
                id="employer-name"
                placeholder={t("namePlaceholder")}
                value={name}
                onChange={(ev) => setName(ev.target.value)}
                required
                disabled={submitting}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="employer-note">{tCommon("noteOptional")}</Label>
              <Input
                id="employer-note"
                data-testid="employer-note"
                value={note}
                onChange={(ev) => setNote(ev.target.value)}
                disabled={submitting}
                maxLength={500}
              />
            </div>
            <DialogFooter>
              <DialogClose
                render={
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 rounded-full text-[1rem] md:h-8"
                    disabled={submitting}
                  />
                }
              >
                {tCommon("cancel")}
              </DialogClose>
              <Button
                type="submit"
                className="h-11 rounded-full text-[1rem] md:h-8"
                disabled={submitting}
              >
                {tCommon("save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
