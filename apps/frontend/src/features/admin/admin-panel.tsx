"use client";

import { useEffect, useState, type ReactElement } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  STATS_TIME_ZONE,
  type AdminStatisticsUser,
} from "@time-tracking/shared";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { envelopeToastMessage } from "@/lib/envelope-message";
import {
  loadAdminStatistics,
  type AdminStatisticsResult,
} from "./load-admin-statistics";

export function AdminPanel(): ReactElement {
  const t = useTranslations("admin");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const locale = useLocale();
  const [result, setResult] = useState<AdminStatisticsResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadAdminStatistics().then((next) => {
      if (cancelled) return;
      setResult(next);
      if (!next.ok) {
        toast.error(
          next.status >= 400
            ? envelopeToastMessage(tErrors, next.body, next.status)
            : t("loadFailed"),
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [t, tErrors]);

  if (result === null) {
    return <p role="status">{tCommon("loading")}</p>;
  }
  if (!result.ok) {
    return <p data-testid="admin-load-failed">{t("loadFailed")}</p>;
  }
  if (result.users.length === 0) {
    return <p data-testid="admin-empty">{t("empty")}</p>;
  }

  const hours = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const day = new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: STATS_TIME_ZONE,
  });
  const lastActivity = (user: AdminStatisticsUser): string => {
    if (user.openSessionStartedAt !== null) {
      return t("sessionOpenSince", {
        date: day.format(new Date(user.openSessionStartedAt)),
      });
    }
    return user.lastActivityAt === null
      ? "—"
      : day.format(new Date(user.lastActivityAt));
  };

  return (
    <Table data-testid="admin-table">
      <TableHeader>
        <TableRow>
          <TableHead>{t("colUser")}</TableHead>
          <TableHead>{t("colProjectCount")}</TableHead>
          <TableHead>{t("colHours")}</TableHead>
          <TableHead>{t("colLastActivity")}</TableHead>
          <TableHead>{t("colRegisteredAt")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {result.users.map((user) => (
          <TableRow key={user.userId}>
            <TableCell>{user.email}</TableCell>
            <TableCell className="tabular-nums">{user.projectCount}</TableCell>
            <TableCell className="tabular-nums">
              {hours.format(user.workMs / 3_600_000)}
            </TableCell>
            <TableCell className="tabular-nums">{lastActivity(user)}</TableCell>
            <TableCell className="tabular-nums">
              {day.format(new Date(user.registeredAt))}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
