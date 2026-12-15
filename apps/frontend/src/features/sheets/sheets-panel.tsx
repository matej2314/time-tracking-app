"use client";

import { useEffect, useState, type ReactElement } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { envelopeToastMessage } from "@/lib/envelope-message";
import { PageHead } from "@/components/page-head";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CONFIRM_TOASTER_ID } from "@/components/ui/sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiFetch } from "@/lib/api-fetch";
import { cn } from "@/lib/utils";
import type { SheetsListResult } from "@/features/sheets/sheets.types";

const PAGE_SIZES = [10, 25, 50, 100] as const;
type PageSize = (typeof PAGE_SIZES)[number];

function parseSheetsList(body: unknown): SheetsListResult | null {
  if (
    body == null ||
    typeof body !== "object" ||
    !("items" in body) ||
    !("meta" in body)
  ) {
    return null;
  }
  return body as SheetsListResult;
}

function formatCreatedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  // fixed YYYY-MM-DD — locale toLocaleDateString breaks SSR hydration
  return d.toISOString().slice(0, 10);
}

function spreadsheetLabel(spreadsheetId: string): string {
  if (spreadsheetId.length <= 12) return spreadsheetId;
  return `${spreadsheetId.slice(0, 8)}…`;
}

export function SheetsPanel({
  initialSheets,
  hasSheetsCredential,
}: {
  initialSheets: SheetsListResult;
  hasSheetsCredential: boolean;
}): ReactElement {
  const t = useTranslations("sheets");
  const tMenu = useTranslations("menu");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const [result, setResult] = useState(initialSheets);
  const [page, setPage] = useState(initialSheets.meta.page);
  const [pageSize, setPageSize] = useState<PageSize>(
    initialSheets.meta.pageSize,
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setResult(initialSheets);
    setPage(initialSheets.meta.page);
    setPageSize(initialSheets.meta.pageSize);
  }, [initialSheets]);

  async function load(
    nextPage: number,
    nextSize: PageSize,
  ): Promise<SheetsListResult | null> {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(nextPage),
        pageSize: String(nextSize),
      });
      const res = await apiFetch(`/api/sheets?${qs.toString()}`);
      if (!res.ok) {
        toast.error(
          envelopeToastMessage(
            tErrors,
            await res.json().catch(() => null),
            res.status,
          ),
        );
        return null;
      }
      const parsed = parseSheetsList(await res.json());
      if (parsed == null) {
        toast.error(t("invalidList"));
        return null;
      }
      setResult(parsed);
      setPage(parsed.meta.page);
      setPageSize(parsed.meta.pageSize);
      return parsed;
    } finally {
      setLoading(false);
    }
  }

  async function refreshAfterDelete(
    currentPage: number,
    currentSize: PageSize,
  ): Promise<void> {
    const parsed = await load(currentPage, currentSize);
    if (parsed != null && parsed.items.length === 0 && currentPage > 1) {
      await load(currentPage - 1, currentSize);
    }
  }

  function deleteSheet(id: string, projectName: string): void {
    toast(t("deleteConfirm", { project: projectName }), {
      id: "confirm-delete-sheet",
      toasterId: CONFIRM_TOASTER_ID,
      duration: Infinity,
      action: {
        label: tCommon("delete"),
        onClick: () => {
          void (async () => {
            const res = await apiFetch(`/api/sheets/${id}`, {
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
            await refreshAfterDelete(page, pageSize);
          })();
        },
      },
      cancel: {
        label: tCommon("cancel"),
        onClick: () => undefined,
      },
    });
  }

  const totalPagesDisplay = Math.max(1, result.meta.totalPages);
  const isEmpty = result.meta.totalItems === 0;

  return (
    <div>
      <PageHead
        title={t("pageTitle")}
        readouts={[
          { label: t("active"), value: result.meta.totalActive },
          { label: t("all"), value: result.meta.totalItems },
        ]}
      />

      <div className="mx-auto w-full max-w-[var(--measure)] px-[clamp(1rem,3vw,2.2rem)] pt-6">
        {isEmpty ? (
          <div
            className="border-b border-border py-6"
            data-testid="sheets-empty"
          >
            <p className="text-[1.125rem]">{t("emptyNoCredentialTitle")}</p>
            {!hasSheetsCredential ? (
              <>
                <p className="mt-2 max-w-[52ch] text-muted-foreground">
                  {t("emptyNoCredentialBody")}
                </p>
                <a
                  href="/api/integrations/sheets/start"
                  className={cn(buttonVariants(), "mt-4")}
                  data-testid="sheets-connect-cta"
                >
                  {tMenu("connectSheets")}
                </a>
              </>
            ) : null}
          </div>
        ) : (
          <>
            <Table data-testid="sheets-table">
              <TableHeader>
                <TableRow>
                  <TableHead>{t("colSheet")}</TableHead>
                  <TableHead>{t("colProject")}</TableHead>
                  <TableHead>{t("colStatus")}</TableHead>
                  <TableHead>{t("colRows")}</TableHead>
                  <TableHead>{t("colCreated")}</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.items.map((sheet) => (
                  <TableRow
                    key={sheet.id}
                    data-testid={`sheet-row-${sheet.id}`}
                  >
                    <TableCell>
                      <a
                        href={sheet.spreadsheetUrl}
                        className="underline-offset-2 hover:underline"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {spreadsheetLabel(sheet.spreadsheetId)}
                      </a>
                    </TableCell>
                    <TableCell>
                      {sheet.projectName ?? tCommon("dash")}
                    </TableCell>
                    <TableCell>
                      <span data-testid={`sheet-status-${sheet.id}`}>
                        {sheet.status === "active"
                          ? t("statusActive")
                          : t("statusArchived")}
                      </span>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {sheet.syncedSessionCount == null
                        ? tCommon("dash")
                        : String(sheet.syncedSessionCount)}
                    </TableCell>
                    <TableCell>{formatCreatedAt(sheet.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="h-11 shrink-0 md:h-7 md:text-[0.875rem]"
                        data-testid={`sheet-delete-${sheet.id}`}
                        disabled={loading}
                        onClick={() =>
                          void deleteSheet(
                            sheet.id,
                            sheet.projectName ?? t("projectDeleted"),
                          )
                        }
                      >
                        {tCommon("delete")}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="sheets-page-size" className="text-[0.875rem]">
                  {tCommon("pageSize")}
                </Label>
                <Select
                  value={String(pageSize)}
                  onValueChange={(value) => {
                    if (typeof value !== "string") return;
                    const size = Number(value);
                    if ((PAGE_SIZES as readonly number[]).includes(size)) {
                      void load(1, size as PageSize);
                    }
                  }}
                  items={PAGE_SIZES.map((size) => ({
                    value: String(size),
                    label: String(size),
                  }))}
                  disabled={loading}
                >
                  <SelectTrigger
                    id="sheets-page-size"
                    data-testid="sheets-page-size"
                    className="h-11 w-full text-[1rem] md:h-8"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAGE_SIZES.map((size) => (
                      <SelectItem key={size} value={String(size)}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="button"
                variant="ghost"
                className="h-11 md:h-8"
                disabled={loading || page <= 1}
                data-testid="sheets-page-prev"
                onClick={() => void load(page - 1, pageSize)}
              >
                {tCommon("prevPage")}
              </Button>
              <span className="text-muted-foreground">
                {tCommon("pageOf", {
                  page,
                  total: totalPagesDisplay,
                })}
              </span>
              <Button
                type="button"
                variant="ghost"
                className="h-11 md:h-8"
                disabled={loading || page >= totalPagesDisplay}
                data-testid="sheets-page-next"
                onClick={() => void load(page + 1, pageSize)}
              >
                {tCommon("nextPage")}
              </Button>
              <form
                className="flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const raw = new FormData(e.currentTarget).get("page");
                  const n =
                    typeof raw === "string" ? Number.parseInt(raw, 10) : NaN;
                  if (
                    !Number.isFinite(n) ||
                    n < 1 ||
                    n > totalPagesDisplay
                  ) {
                    toast.error(tCommon("invalidPage"));
                    return;
                  }
                  void load(n, pageSize);
                }}
              >
                <Label htmlFor="sheets-jump-page" className="sr-only">
                  {tCommon("pageJump")}
                </Label>
                <input
                  id="sheets-jump-page"
                  name="page"
                  type="number"
                  min={1}
                  max={totalPagesDisplay}
                  defaultValue={page}
                  key={page}
                  className="h-8 w-16 border border-border bg-background px-2 text-sm tabular-nums"
                  data-testid="sheets-jump-page"
                  disabled={loading || totalPagesDisplay <= 1}
                />
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  data-testid="sheets-jump-submit"
                  disabled={loading || totalPagesDisplay <= 1}
                >
                  {tCommon("pageJump")}
                </Button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
