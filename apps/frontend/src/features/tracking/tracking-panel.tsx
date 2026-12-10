"use client";

import { useEffect, useState, type ReactElement } from "react";
import {
  currentSegmentDurationMs,
  type TrackingSession,
} from "@time-tracking/shared";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DailyStatsBlock } from "@/features/day-stats/daily-stats-block";
import { DayFeedList } from "@/features/day-feed/day-feed-list";
import { useDayFeed } from "@/features/day-feed/use-day-feed";
import { sessionFromBody } from "@/features/tracking/tracking-parse";
import { apiFetch } from "@/lib/api-fetch";
import type {
  TrackingAction,
  TrackingProjectOption,
} from "@/features/tracking/tracking.types";

const PROJECT_EMPTY = "__none__";
const TASK_EMPTY = "__none__";

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

function sessionWithDateIntervals(
  session: TrackingSession,
): TrackingSession {
  const intervals = (session.intervals ?? []).map((i) => ({
    type: i.type,
    startedAt: new Date(i.startedAt),
    endedAt: i.endedAt ? new Date(i.endedAt) : null,
  }));
  if (session.status === "stopped") {
    return {
      ...session,
      startedAt: new Date(session.startedAt),
      stoppedAt: new Date(session.stoppedAt),
      intervals,
    };
  }
  return {
    ...session,
    startedAt: new Date(session.startedAt),
    intervals,
  };
}

function segmentLabel(session: TrackingSession | null): string {
  if (session == null || session.status === "stopped") {
    return "segment · idle";
  }
  if (session.status === "paused") {
    return "segment · pauza";
  }
  return "segment · praca";
}

export function TrackingPanel({
  initialProjects,
  initialSession,
}: {
  initialProjects: TrackingProjectOption[];
  initialSession: TrackingSession | null;
}): ReactElement {
  const safeInitialProjects = initialProjects ?? [];
  const [projects, setProjects] = useState(safeInitialProjects);
  const [projectId, setProjectId] = useState(
    initialSession?.projectId ?? safeInitialProjects[0]?.id ?? "",
  );
  const [taskId, setTaskId] = useState("");
  const [session, setSession] = useState<TrackingSession | null>(
    initialSession,
  );
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const nextProjects = initialProjects ?? [];
    setProjects(nextProjects);
    if (
      nextProjects.length > 0 &&
      !nextProjects.some((p) => p.id === projectId)
    ) {
      setProjectId(nextProjects[0]?.id ?? "");
      setTaskId("");
    }
  }, [initialProjects, projectId]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const displayMs = currentSegmentDurationMs(
    session == null ? null : sessionWithDateIntervals(session),
    now,
  );

  const selectedProject = projects.find((p) => p.id === projectId);
  const selectedTasks = selectedProject?.tasks ?? [];
  const selectedTask = selectedTasks.find((t) => t.id === taskId);
  const statusText = session?.status ?? "idle";
  const projectLine = selectedProject
    ? selectedTask
      ? `${selectedProject.name} · ${selectedTask.taskName} · status ${statusText}`
      : `${selectedProject.name} · status ${statusText}`
    : `status ${statusText}`;

  async function call(action: TrackingAction): Promise<void> {
    const res = await apiFetch(`/api/tracking/${action}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body:
        action === "start"
          ? JSON.stringify({
            projectId,
            ...(taskId ? { taskId } : {}),
          })
          : undefined,
    });
    if (res.status === 204) {
      setSession(null);
      return;
    }
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as {
        message?: string;
        code?: string;
      } | null;
      toast.error(data?.message ?? `Błąd ${res.status}`);
      return;
    }
    const data: unknown = await res.json().catch(() => null);
    const next = sessionFromBody(data);
    if (next == null) {
      toast.error("Nieprawidłowa odpowiedź sesji");
      return;
    }
    setSession(next);
  }

  const canStart =
    Boolean(projectId) &&
    (session == null || session.status === "stopped");
  const canPause = session?.status === "running";
  const canResume = session?.status === "paused";
  const canStop =
    session != null &&
    (session.status === "running" || session.status === "paused");
  const projectLocked =
    session != null && session.status !== "stopped";
  const showTaskSelect = canStart && selectedTasks.length > 0;
  const dayFeed = useDayFeed();

  return (
    <div className="w-full">
      <div className="my-2 mb-5 rounded-[calc(var(--radius)+6px)] border border-border bg-card px-4 py-6 text-center sm:px-5 sm:py-8">
        <div
          data-testid="tracking-segment-label"
          className="text-xs tracking-[0.08em] text-muted-foreground uppercase"
        >
          {segmentLabel(session)}
        </div>
        <div
          data-testid="tracking-timer"
          className="my-2 font-heading text-[clamp(2.25rem,11vw,4rem)] tabular-nums"
        >
          {formatDuration(displayMs)}
        </div>
        <div
          data-testid="tracking-context-line"
          className="text-muted-foreground"
        >
          {projectLine}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Button
          type="button"
          data-testid="tracking-start"
          className="h-11 rounded-full md:h-8"
          disabled={!canStart}
          onClick={() => void call("start")}
        >
          Start
        </Button>
        <Button
          type="button"
          data-testid="tracking-pause"
          className="h-11 rounded-full md:h-8"
          disabled={!canPause}
          onClick={() => void call("pause")}
        >
          Pause
        </Button>
        <Button
          type="button"
          data-testid="tracking-resume"
          className="h-11 rounded-full md:h-8"
          disabled={!canResume}
          onClick={() => void call("resume")}
        >
          Resume
        </Button>
        <Button
          type="button"
          data-testid="tracking-stop"
          variant="destructive"
          className="h-11 rounded-full bg-destructive/15 hover:bg-destructive/25 dark:hover:bg-destructive/35 md:h-8"
          disabled={!canStop}
          onClick={() => void call("stop")}
        >
          Stop
        </Button>
      </div>

      <section
        className="mt-5 w-full min-w-0 text-left"
        aria-label="Wybór projektu"
      >
        <Label
          htmlFor="tracking-project"
          className="flex w-full items-center gap-2 font-(family-name:--font-display) text-lg font-semibold tracking-tight"
        >
          Projekt
        </Label>
        <div className="mt-2 w-full min-w-0">
          <Select
            value={projectId === "" ? PROJECT_EMPTY : projectId}
            onValueChange={(value) => {
              if (typeof value === "string" && value !== PROJECT_EMPTY) {
                setProjectId(value);
                setTaskId("");
              }
            }}
            items={
              projects.length === 0
                ? [{ value: PROJECT_EMPTY, label: "Brak projektów" }]
                : projects.map((p) => ({
                  value: p.id,
                  label: `${p.name} (${p.employerName === "" ? "—" : p.employerName})`,
                }))
            }
            disabled={projectLocked || projects.length === 0}
          >
            <SelectTrigger
              id="tracking-project"
              data-testid="tracking-project"
              className="h-11 w-full min-w-0 data-[size=default]:h-11 text-base"
            >
              <SelectValue placeholder="Wybierz projekt" />
            </SelectTrigger>
            <SelectContent>
              {projects.length === 0 ? (
                <SelectItem value={PROJECT_EMPTY}>Brak projektów</SelectItem>
              ) : (
                projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} ({p.employerName === "" ? "—" : p.employerName})
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>
      </section>

      {showTaskSelect ? (
        <section
          className="mt-3 w-full min-w-0 text-left"
          aria-label="Wybór taska"
        >
          <Label
            htmlFor="tracking-task"
            className="flex w-full items-center gap-2 font-(family-name:--font-display) text-lg font-semibold tracking-tight"
          >
            Task (opcjonalnie)
          </Label>
          <div className="mt-2 w-full min-w-0">
            <Select
              value={taskId === "" ? TASK_EMPTY : taskId}
              onValueChange={(value) => {
                if (typeof value !== "string") return;
                setTaskId(value === TASK_EMPTY ? "" : value);
              }}
              items={[
                { value: TASK_EMPTY, label: "bez taska" },
                ...selectedTasks.map((t) => ({
                  value: t.id,
                  label: t.taskName,
                })),
              ]}
            >
              <SelectTrigger
                id="tracking-task"
                data-testid="tracking-task"
                className="h-11 w-full min-w-0 data-[size=default]:h-11 text-base"
              >
                <SelectValue placeholder="Wybierz task" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TASK_EMPTY}>bez taska</SelectItem>
                {selectedTasks.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.taskName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </section>
      ) : null}

      <DailyStatsBlock
        visible={!dayFeed.loading && dayFeed.items.length > 0}
        revision={dayFeed.revision}
        dayKey={dayFeed.dayKey}
      />

      <DayFeedList
        items={dayFeed.items}
        loading={dayFeed.loading}
        projects={projects}
      />
    </div>
  );
}
