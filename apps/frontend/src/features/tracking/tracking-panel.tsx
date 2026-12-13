"use client";

import { useEffect, useState, type ReactElement } from "react";
import type { DayStatistics, TrackingSession } from "@time-tracking/shared";
import { PageHead } from "@/components/page-head";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DayRibbon } from "@/features/day-feed/day-ribbon";
import { DayFeedList } from "@/features/day-feed/day-feed-list";
import { useDayFeed } from "@/features/day-feed/use-day-feed";
import { DailyStatsBlock } from "@/features/day-stats/daily-stats-block";
import { loadDayStatistics } from "@/features/day-stats/load-day-statistics";
import { formatDuration, segmentLabel } from "@/features/tracking/tracking-format";
import { useTrackingSession } from "@/features/tracking/use-tracking-session";
import type { TrackingProjectOption } from "@/features/tracking/tracking.types";
import { cn } from "@/lib/utils";

const PROJECT_EMPTY = "__none__";
const TASK_EMPTY = "__none__";

function openSegmentFromSession(
  session: TrackingSession | null,
  projectName: string,
): {
  id: string;
  type: "work" | "pause";
  startedAt: Date;
  projectName: string;
} | null {
  if (
    session == null ||
    (session.status !== "running" && session.status !== "paused")
  ) {
    return null;
  }
  const open = [...(session.intervals ?? [])]
    .reverse()
    .find((i) => i.endedAt == null);
  const startedAt =
    open?.startedAt instanceof Date
      ? open.startedAt
      : new Date(open?.startedAt ?? session.startedAt);
  return {
    id: `open-${session.trackingId}`,
    type: session.status === "paused" ? "pause" : "work",
    startedAt,
    projectName,
  };
}

export function TrackingPanel({
  initialProjects,
  initialSession,
}: {
  initialProjects: TrackingProjectOption[];
  initialSession: TrackingSession | null;
}): ReactElement {
  const {
    projects,
    projectId,
    setProjectId,
    taskId,
    setTaskId,
    session,
    displayFormatted,
    selectedProject,
    selectedTasks,
    selectedTask,
    canStart,
    canPause,
    canResume,
    canStop,
    projectLocked,
    showTaskSelect,
    call,
  } = useTrackingSession({
    kind: "provided",
    initialProjects: initialProjects ?? [],
    initialSession,
  });

  const statusText = session?.status ?? "idle";
  const projectLine = selectedProject
    ? selectedTask
      ? `${selectedProject.name} · ${selectedTask.taskName} · status ${statusText}`
      : `${selectedProject.name} · status ${statusText}`
    : `status ${statusText}`;

  const dayFeed = useDayFeed();
  const [dayStats, setDayStats] = useState<DayStatistics | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setStatsLoading(true);
    void (async () => {
      try {
        const next = await loadDayStatistics();
        if (!cancelled) setDayStats(next);
      } catch {
        /* leave last-good */
      } finally {
        if (!cancelled) setStatsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [dayFeed.revision, dayFeed.dayKey]);

  return (
    <div className="w-full">
      <PageHead
        title="Tracking"
        titleClassName="leading-none"
        readouts={[
          {
            label: "Czas pracy dziś",
            value: formatDuration(dayStats?.workDurationMs ?? 0),
          },
          {
            label: "Przerwy dziś",
            value: formatDuration(dayStats?.pauseDurationMs ?? 0),
          },
        ]}
      />

      <div className="mx-auto w-full max-w-[var(--measure)] px-[clamp(1rem,3vw,2.2rem)] pt-6 pb-8">
        <div className="my-2 mb-5 rounded-[var(--radius)] border border-border bg-card px-4 py-6 text-center sm:px-5 sm:py-8">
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
            {displayFormatted}
          </div>
          <div
            data-testid="tracking-context-line"
            className="text-muted-foreground"
          >
            {projectLine}
          </div>
        </div>

        <div
          role="group"
          aria-label="Sterowanie sesją"
          data-testid="tracking-controls"
          className="mt-4 flex w-full border border-border bg-card"
        >
          <Button
            type="button"
            data-testid="tracking-start"
            variant="ghost"
            className={cn(
              "h-11 flex-1 rounded-none border-0 border-r border-border md:h-10",
              canStart &&
              "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground",
            )}
            disabled={!canStart}
            onClick={() => void call("start")}
          >
            Start
          </Button>
          <Button
            type="button"
            data-testid="tracking-pause"
            variant="ghost"
            className="h-11 flex-1 rounded-none border-0 border-r border-border md:h-10"
            disabled={!canPause}
            onClick={() => void call("pause")}
          >
            Pause
          </Button>
          <Button
            type="button"
            data-testid="tracking-resume"
            variant="ghost"
            className="h-11 flex-1 rounded-none border-0 border-r border-border md:h-10"
            disabled={!canResume}
            onClick={() => void call("resume")}
          >
            Resume
          </Button>
          <Button
            type="button"
            data-testid="tracking-stop"
            variant="ghost"
            className="h-11 flex-1 rounded-none border-0 text-destructive hover:bg-destructive/10 md:h-10"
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
            className="flex w-full items-center gap-2 font-heading text-lg font-semibold tracking-tight"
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
              className="flex w-full items-center gap-2 font-heading text-lg font-semibold tracking-tight"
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

        <DayRibbon
          items={dayFeed.items}
          openSegment={openSegmentFromSession(
            session,
            selectedProject?.name ?? "—",
          )}
        />

        <DailyStatsBlock
          visible={!dayFeed.loading && dayFeed.items.length > 0}
          revision={dayFeed.revision}
          dayKey={dayFeed.dayKey}
          stats={dayStats}
          statsLoading={statsLoading}
        />

        <DayFeedList
          items={dayFeed.items}
          loading={dayFeed.loading}
          projects={projects}
        />
      </div>
    </div>
  );
}
