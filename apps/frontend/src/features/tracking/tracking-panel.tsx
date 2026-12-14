"use client";

import { Icon } from "@iconify/react";
import { useEffect, useState, type ReactElement } from "react";
import type { DayStatistics, TrackingSession } from "@time-tracking/shared";
import { PageHead } from "@/components/page-head";
import { Button } from "@/components/ui/button";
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
import {
  formatDuration,
  segmentLabel,
} from "@/features/tracking/tracking-format";
import { useTrackingSession } from "@/features/tracking/use-tracking-session";
import type { TrackingProjectOption } from "@/features/tracking/tracking.types";
import { cn } from "@/lib/utils";

const PROJECT_EMPTY = "__none__";
const TASK_EMPTY = "__none__";

/** Hover kolorów na listwie Start/Pause/Resume/Stop — dłużej + soft ease (nie default 150ms). */
const controlHover =
  "transition-[background-color,color,opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

/** CSS-only tooltip — visible on hover/focus of the info button. */
function FieldLabel({
  htmlFor,
  label,
  info,
  infoId,
}: {
  htmlFor: string;
  label: string;
  info: string;
  infoId: string;
}): ReactElement {
  return (
    <span className="group/info inline-flex items-center gap-1.5">
      <label
        htmlFor={htmlFor}
        className="text-[0.78rem] font-medium tracking-[0.06em] text-muted-foreground uppercase"
      >
        {label}
      </label>
      <span className="relative inline-flex">
        <button
          type="button"
          className="peer inline-flex size-[1.15rem] items-center justify-center border-0 bg-transparent p-0 text-muted-foreground hover:text-accent-foreground focus-visible:text-accent-foreground focus-visible:outline-none"
          aria-describedby={infoId}
          aria-label={`Podpowiedź: ${label}`}
        >
          <Icon icon="mdi:help-circle-outline" className="size-4" aria-hidden />
        </button>
        <span
          id={infoId}
          role="tooltip"
          className="pointer-events-none absolute bottom-[calc(100%+0.45rem)] left-1/2 z-20 w-max max-w-[min(18rem,70vw)] -translate-x-1/2 border border-[color:var(--border-strong)] bg-card px-2.5 py-2 text-left text-[0.78rem] leading-snug font-normal tracking-normal text-muted-foreground normal-case opacity-0 invisible transition-[opacity,visibility] duration-120 peer-hover:opacity-100 peer-hover:visible peer-focus-visible:opacity-100 peer-focus-visible:visible"
        >
          {info}
        </span>
      </span>
    </span>
  );
}

function openSegmentFromSession(
  session: TrackingSession | null,
  projectName: string,
  employerName: string,
  taskName: string,
): {
  id: string;
  type: "work" | "pause";
  startedAt: Date;
  projectName: string;
  employerName: string;
  taskName: string;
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
    employerName,
    taskName,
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
    call,
  } = useTrackingSession({
    kind: "provided",
    initialProjects: initialProjects ?? [],
    initialSession,
  });

  const status = session?.status ?? "idle";
  const activeSegment = status === "running" || status === "paused";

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

  const projectInfo = canStart
    ? "Wybór projektu odblokowuje Start."
    : "Projekt zablokowany na czas trwania sesji.";
  const taskInfo = canStart
    ? "Brak wyboru nie blokuje startu."
    : "Przy Resume task dziedziczy się po sesji.";
  const showTaskSelect = selectedProject != null && selectedTasks.length > 0;
  const showTaskEmpty = selectedProject != null && selectedTasks.length === 0;

  return (
    <div className="w-full">
      <PageHead
        title="Tracking"
        titleClassName="text-[16px] leading-none md:text-[1.6rem]"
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
        <section className="w-full min-w-0" aria-label="Licznik">
          <div className="grid grid-cols-1 items-end gap-x-8 gap-y-6 border-b border-border pb-5 md:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <p
                data-testid="tracking-segment-label"
                className="text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase"
              >
                {segmentLabel(session)}
              </p>
              <p
                data-testid="tracking-timer"
                data-state={status}
                className={cn(
                  "mt-1 font-heading text-[clamp(3.4rem,9vw,5.6rem)] leading-[0.95] font-semibold tracking-[-0.03em] tabular-nums",
                  status === "paused" && "text-muted-foreground",
                )}
              >
                {displayFormatted}
              </p>
              {activeSegment ? (
                <p
                  data-testid="tracking-context-line"
                  className="mt-2.5 text-[0.95rem] text-muted-foreground"
                >
                  {selectedProject ? (
                    <strong className="font-semibold text-foreground">
                      {selectedProject.name}
                    </strong>
                  ) : null}
                  {selectedTask ? (
                    <>
                      {" · "}
                      {selectedTask.taskName}
                    </>
                  ) : null}
                  {" · "}
                  <span
                    className={cn(
                      "font-semibold",
                      status === "paused"
                        ? "text-[color:var(--warn-ink)]"
                        : "text-accent-foreground",
                    )}
                  >
                    status {status}
                  </span>
                </p>
              ) : null}
            </div>

            <div
              role="group"
              aria-label="Sterowanie sesją"
              data-testid="tracking-controls"
              className="flex w-fit flex-nowrap border border-[color:var(--border-strong)] bg-card md:w-auto md:flex-wrap"
            >
              <Button
                type="button"
                data-testid="tracking-start"
                variant="ghost"
                className={cn(
                  "h-auto gap-1.5 rounded-none border-0 border-r border-border p-[0.6rem] text-[14px] font-medium md:px-[1.05rem] md:py-[0.7rem] md:text-[0.9375rem]",
                  controlHover,
                  canStart &&
                  "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground",
                )}
                disabled={!canStart}
                onClick={() => void call("start")}
              >
                <Icon icon="mdi:play" className="size-4 md:size-6" aria-hidden />
                Start
              </Button>
              <Button
                type="button"
                data-testid="tracking-pause"
                variant="ghost"
                className={cn(
                  "h-auto gap-1.5 rounded-none border-0 border-r border-border p-[0.6rem] text-[14px] font-medium md:px-[1.05rem] md:py-[0.7rem] md:text-[0.9375rem]",
                  controlHover,
                )}
                disabled={!canPause}
                onClick={() => void call("pause")}
              >
                <Icon icon="mdi:pause" className="size-4 md:size-6" aria-hidden />
                Pause
              </Button>
              <Button
                type="button"
                data-testid="tracking-resume"
                variant="ghost"
                className={cn(
                  "h-auto gap-1.5 rounded-none border-0 border-r border-border p-[0.6rem] text-[14px] font-medium md:px-[1.05rem] md:py-[0.7rem] md:text-[0.9375rem]",
                  controlHover,
                )}
                disabled={!canResume}
                onClick={() => void call("resume")}
              >
                <Icon
                  icon="mdi:play-outline"
                  className="size-4 md:size-6"
                  aria-hidden
                />
                Resume
              </Button>
              <Button
                type="button"
                data-testid="tracking-stop"
                variant="ghost"
                className={cn(
                  "h-auto gap-1.5 rounded-none border-0 p-[0.6rem] text-[14px] font-medium text-destructive hover:bg-destructive/10 md:px-[1.05rem] md:py-[0.7rem] md:text-[0.9375rem]",
                  controlHover,
                )}
                disabled={!canStop}
                onClick={() => void call("stop")}
              >
                <Icon icon="mdi:stop" className="size-4 md:size-6" aria-hidden />
                Stop
              </Button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 min-[480px]:grid-cols-2">
            <div className="grid min-w-0 gap-1.5">
              <FieldLabel
                htmlFor="tracking-project"
                label="Projekt"
                info={projectInfo}
                infoId="tracking-project-info"
              />
              <Select
                value={projectId === "" ? PROJECT_EMPTY : projectId}
                onValueChange={(value) => {
                  if (typeof value !== "string") return;
                  if (value === PROJECT_EMPTY) {
                    setProjectId("");
                    setTaskId("");
                    return;
                  }
                  setProjectId(value);
                  setTaskId("");
                }}
                items={
                  projects.length === 0
                    ? [{ value: PROJECT_EMPTY, label: "Brak projektów" }]
                    : [
                      { value: PROJECT_EMPTY, label: "Wybierz projekt" },
                      ...projects.map((p) => ({
                        value: p.id,
                        label: p.name,
                      })),
                    ]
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
                    <>
                      <SelectItem value={PROJECT_EMPTY}>
                        Wybierz projekt
                      </SelectItem>
                      {projects.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>

            {showTaskSelect ? (
              <div className="grid min-w-0 gap-1.5">
                <FieldLabel
                  htmlFor="tracking-task"
                  label="Task (opcjonalnie)"
                  info={taskInfo}
                  infoId="tracking-task-info"
                />
                <Select
                  value={taskId === "" ? TASK_EMPTY : taskId}
                  onValueChange={(value) => {
                    if (typeof value !== "string") return;
                    setTaskId(value === TASK_EMPTY ? "" : value);
                  }}
                  items={[
                    { value: TASK_EMPTY, label: "Bez taska" },
                    ...selectedTasks.map((t) => ({
                      value: t.id,
                      label: t.taskName,
                    })),
                  ]}
                  disabled={projectLocked}
                >
                  <SelectTrigger
                    id="tracking-task"
                    data-testid="tracking-task"
                    className="h-11 w-full min-w-0 data-[size=default]:h-11 text-base"
                  >
                    <SelectValue placeholder="Wybierz task" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={TASK_EMPTY}>Bez taska</SelectItem>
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
              <div className="grid min-w-0 gap-1.5">
                <FieldLabel
                  htmlFor="tracking-task-empty"
                  label="Task"
                  info="Ten projekt nie ma aktywnych zadań."
                  infoId="tracking-task-empty-info"
                />
              </div>
            ) : null}
          </div>
        </section>

        <DayRibbon
          items={dayFeed.items}
          openSegment={openSegmentFromSession(
            session,
            selectedProject?.name ?? "—",
            selectedProject?.employerName ?? "",
            selectedTask?.taskName ?? "",
          )}
        />

        <DailyStatsBlock
          visible={!dayFeed.loading && dayFeed.items.length > 0}
          revision={dayFeed.revision}
          dayKey={dayFeed.dayKey}
          stats={dayStats}
          statsLoading={statsLoading}
          projects={projects}
        />

        <DayFeedList
          items={dayFeed.items}
          loading={dayFeed.loading}
          projects={projects}
          openSegment={openSegmentFromSession(
            session,
            selectedProject?.name ?? "—",
            selectedProject?.employerName ?? "",
            selectedTask?.taskName ?? "",
          )}
        />
      </div>
    </div>
  );
}
