"use client";

import { useEffect, useMemo, useState, type ReactElement } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { envelopeToastMessage } from "@/lib/envelope-message";
import { TimePicker } from "@/components/time-picker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { localDayBounds } from "@/features/day-feed/day-bounds";
import { apiFetch } from "@/lib/api-fetch";
import type { TrackingProjectOption } from "@/features/tracking/tracking.types";

const SUCCESS_CLOSE_MS = 600;
const TASK_EMPTY = "__none__";

function combineLocalDayTime(dayKey: string, hhmm: string): Date | null {
  const match = /^(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/.exec(hhmm);
  if (match == null) return null;
  const [yh, mh, dh] = dayKey.split("-").map(Number);
  const h = Number(match[1]);
  const m = Number(match[2]);
  if ([yh, mh, dh, h, m].some((n) => Number.isNaN(n))) return null;
  return new Date(yh!, mh! - 1, dh!, h, m, 0, 0);
}

export function AddIntervalDialog({
  open,
  onOpenChange,
  projects,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: TrackingProjectOption[];
}): ReactElement {
  const t = useTranslations("dayFeed");
  const tTracking = useTranslations("tracking");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const bounds = useMemo(() => localDayBounds(), [open]);
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [taskId, setTaskId] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (
      projects.length > 0 &&
      !projects.some((p) => p.id === projectId)
    ) {
      setProjectId(projects[0]?.id ?? "");
      setTaskId("");
    }
  }, [projects, projectId]);

  const selectedTasks =
    projects.find((p) => p.id === projectId)?.tasks ?? [];
  const showTaskSelect = projectId !== "" && selectedTasks.length > 0;
  const showTaskEmpty = projectId !== "" && selectedTasks.length === 0;

  const startedAt = combineLocalDayTime(bounds.dayKey, startTime);
  const stoppedAt = combineLocalDayTime(bounds.dayKey, endTime);
  const previewMs =
    startedAt && stoppedAt && startedAt.getTime() < stoppedAt.getTime()
      ? stoppedAt.getTime() - startedAt.getTime()
      : null;
  const canSubmit =
    Boolean(projectId) &&
    startedAt != null &&
    stoppedAt != null &&
    previewMs != null &&
    !submitting;
  const projectItems = projects.map((p) => ({
    value: p.id,
    label: p.name,
  }));
  const taskItems = [
    { value: TASK_EMPTY, label: t("noTask") },
    ...selectedTasks.map((t) => ({
      value: t.id,
      label: t.taskName,
    })),
  ];

  function handleOpenChange(next: boolean): void {
    onOpenChange(next);
    if (!next) {
      setStartTime("");
      setEndTime("");
      setTaskId("");
    }
  }

  async function onSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!canSubmit || !startedAt || !stoppedAt) return;
    setSubmitting(true);
    try {
      const res = await apiFetch("/api/tracking/manual", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          projectId,
          ...(taskId ? { taskId } : {}),
          startedAt: startedAt.toISOString(),
          stoppedAt: stoppedAt.toISOString(),
          from: bounds.from,
          to: bounds.to,
        }),
      });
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
      toast.success(t("addSuccess"));
      await new Promise<void>((r) => window.setTimeout(r, SUCCESS_CLOSE_MS));
      handleOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent data-testid="add-interval-dialog">
        <form onSubmit={(e) => void onSubmit(e)}>
          <DialogHeader>
            <DialogTitle>{t("manualTitle")}</DialogTitle>
          </DialogHeader>
          <div className="mt-4 flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="manual-project">{t("detailProject")}</Label>
              <Select
                value={projectId}
                onValueChange={(value) => {
                  if (typeof value !== "string") return;
                  setProjectId(value);
                  setTaskId("");
                }}
                items={projectItems}
                disabled={projects.length === 0 || submitting}
              >
                <SelectTrigger
                  id="manual-project"
                  data-testid="manual-project"
                  className="h-11 w-full"
                >
                  <SelectValue placeholder={t("pickProject")} />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {showTaskSelect ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="manual-task">{tTracking("taskOptional")}</Label>
                <Select
                  value={taskId === "" ? TASK_EMPTY : taskId}
                  onValueChange={(value) => {
                    if (typeof value !== "string") return;
                    setTaskId(value === TASK_EMPTY ? "" : value);
                  }}
                  items={taskItems}
                  disabled={submitting}
                >
                  <SelectTrigger
                    id="manual-task"
                    data-testid="manual-task"
                    className="h-11 w-full"
                  >
                    <SelectValue placeholder={t("pickTask")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={TASK_EMPTY}>{t("noTask")}</SelectItem>
                    {selectedTasks.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.taskName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            {showTaskEmpty ? (
              <p className="text-sm text-muted-foreground">
                {tTracking("noActiveTasks")}
              </p>
            ) : null}
            <p className="text-sm text-muted-foreground" data-testid="manual-day">
              {t("dayLabel", { day: bounds.dayKey })}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="manual-start">{t("from")}</Label>
                <TimePicker
                  id="manual-start"
                  data-testid="manual-start"
                  value={startTime}
                  onChange={setStartTime}
                />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="manual-end">{t("to")}</Label>
                <TimePicker
                  id="manual-end"
                  data-testid="manual-end"
                  value={endTime}
                  onChange={setEndTime}
                />
              </div>
            </div>
            <p
              className="text-sm tabular-nums text-muted-foreground"
              data-testid="manual-preview"
            >
              {t("durationLabel", {
                value:
                  previewMs == null
                    ? tCommon("dash")
                    : new Date(previewMs).toISOString().substring(11, 19),
              })}
            </p>
          </div>
          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              {tCommon("cancel")}
            </Button>
            <Button type="submit" disabled={!canSubmit} data-testid="manual-submit">
              {tCommon("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
