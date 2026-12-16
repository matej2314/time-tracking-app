"use client";

import { Icon } from "@iconify/react";
import { useTranslations } from "next-intl";
import {
  useEffect,
  useState,
  type CSSProperties,
  type ReactElement,
} from "react";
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
import type { DayFeedOpenSegment } from "@/features/day-feed/day-feed.types";
import { useDayFeed } from "@/features/day-feed/use-day-feed";
import { DailyStatsBlock } from "@/features/day-stats/daily-stats-block";
import { loadDayStatistics } from "@/features/day-stats/load-day-statistics";
import { formatDuration } from "@/features/tracking/tracking-format";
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
  hintAria,
}: {
  htmlFor: string;
  label: string;
  info: string;
  infoId: string;
  hintAria: string;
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
          aria-label={hintAria}
        >
          <Icon icon="mdi:help-circle-outline" className="size-4" aria-hidden />
        </button>
        <span
          id={infoId}
          role="tooltip"
          className="pointer-events-none absolute bottom-[calc(100%+0.45rem)] left-1/2 z-20 w-max max-w-[min(18rem,70vw)] -translate-x-1/2 border border-(--border-strong) bg-card px-2.5 py-2 text-left text-[0.78rem] leading-snug font-normal tracking-normal text-muted-foreground normal-case opacity-0 invisible transition-[opacity,visibility] duration-120 peer-hover:opacity-100 peer-hover:visible peer-focus-visible:opacity-100 peer-focus-visible:visible"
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
  employerIsSystem: boolean,
  taskName: string,
): DayFeedOpenSegment | null {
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
    employerIsSystem,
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
  const t = useTranslations("tracking");
  const tDay = useTranslations("dayFeed");
  const tCommon = useTranslations("common");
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
    ? t("projectUnlockHint")
    : t("projectLocked");
  const taskInfo =
    selectedProject != null && selectedTasks.length === 0
      ? t("noActiveTasks")
      : canStart
        ? t("taskNoPickHint")
        : t("resumeInheritsTask");
  const segmentLabelText =
    session == null || session.status === "stopped"
      ? t("noSegment")
      : session.status === "paused"
        ? t("break")
        : t("workInProgress");
  const showTaskSelect = selectedProject != null && selectedTasks.length > 0;
  const showTaskEmpty = selectedProject != null && selectedTasks.length === 0;

  return (
    <div className="w-full">
      <PageHead
        title={t("pageTitle")}
        titleClassName="text-[16px] leading-none md:text-[1.6rem]"
        readouts={[
          {
            label: t("workToday"),
            value: formatDuration(dayStats?.workDurationMs ?? 0),
          },
          {
            label: t("pauseToday"),
            value: formatDuration(dayStats?.pauseDurationMs ?? 0),
          },
        ]}
      />

      <div className="mx-auto w-full max-w-(--measure) px-[clamp(1rem,3vw,2.2rem)] pt-6 pb-8">
        <section className="w-full min-w-0" aria-label={t("counter")}>
          <div className="border-b border-border pb-5">
            <p
              data-testid="tracking-segment-label"
              className="text-[0.7rem] tracking-[0.14em] text-muted-foreground uppercase"
            >
              {segmentLabelText}
            </p>
            {/* Slot zawsze w DOM — bez skoku wysokości przy starcie sesji */}
            <p
              data-testid="tracking-context-line"
              className={cn(
                "mt-1.5 min-h-[1.4em] text-[0.95rem] leading-[1.4] text-muted-foreground",
                !activeSegment && "invisible",
              )}
              aria-hidden={!activeSegment}
            >
              {activeSegment ? (
                <>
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
                        ? "text-(--warn-ink)"
                        : "text-accent-foreground",
                    )}
                  >
                    status {status}
                  </span>
                </>
              ) : (
                "\u00a0"
              )}
            </p>
            {/* Wspólny wiersz: dolne krawędzie cyfr i boxa kontroli (offset: descent Space Grotesk) */}
            <div
              className="mt-1 flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-8"
              style={
                {
                  "--timer-size": "clamp(3.4rem, 9vw, 5.6rem)",
                } as CSSProperties
              }
            >
              <p
                data-testid="tracking-timer"
                data-state={status}
                className={cn(
                  "font-heading text-(length:--timer-size) leading-none font-semibold tracking-[-0.03em] tabular-nums",
                  status === "paused" && "text-muted-foreground",
                )}
              >
                {displayFormatted}
              </p>
              <div
                role="group"
                aria-label={t("sessionControls")}
                data-testid="tracking-controls"
                className="flex w-fit shrink-0 flex-nowrap self-start border border-(--border-strong) bg-card md:mb-[calc(var(--timer-size)*0.16)] md:self-end"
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
                  {t("start")}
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
                  {t("pause")}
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
                  {t("resume")}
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
                  {t("stop")}
                </Button>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 min-[480px]:grid-cols-2">
            <div className="grid min-w-0 gap-1.5">
              <FieldLabel
                htmlFor="tracking-project"
                label={t("project")}
                info={projectInfo}
                infoId="tracking-project-info"
                hintAria={tCommon("hintAria", { label: t("project") })}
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
                    ? [{ value: PROJECT_EMPTY, label: t("noProjects") }]
                    : [
                      { value: PROJECT_EMPTY, label: t("pickProject") },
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
                  <SelectValue placeholder={t("pickProject")} />
                </SelectTrigger>
                <SelectContent>
                  {projects.length === 0 ? (
                    <SelectItem value={PROJECT_EMPTY}>
                      {t("noProjects")}
                    </SelectItem>
                  ) : (
                    <>
                      <SelectItem value={PROJECT_EMPTY}>
                        {t("pickProject")}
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

            <div className="grid min-w-0 gap-1.5">
              <FieldLabel
                htmlFor="tracking-task"
                label={t("taskOptional")}
                info={taskInfo}
                infoId="tracking-task-info"
                hintAria={tCommon("hintAria", { label: t("taskOptional") })}
              />
              {showTaskSelect ? (
                <Select
                  value={taskId === "" ? TASK_EMPTY : taskId}
                  onValueChange={(value) => {
                    if (typeof value !== "string") return;
                    setTaskId(value === TASK_EMPTY ? "" : value);
                  }}
                  items={[
                    { value: TASK_EMPTY, label: tDay("noTask") },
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
                    <SelectValue placeholder={t("pickTask")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={TASK_EMPTY}>{tDay("noTask")}</SelectItem>
                    {selectedTasks.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.taskName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <p
                  id="tracking-task"
                  data-testid="tracking-task-empty"
                  className="flex h-11 items-center text-base text-muted-foreground"
                  aria-live="polite"
                >
                  {showTaskEmpty
                    ? t("taskNoAssigned")
                    : "\u00a0"}
                </p>
              )}
            </div>
          </div>
        </section>

        <DayRibbon
          items={dayFeed.items}
          openSegment={openSegmentFromSession(
            session,
            selectedProject?.name ?? tCommon("dash"),
            selectedProject?.employerName ?? "",
            selectedProject?.employerIsSystem ?? false,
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
            selectedProject?.name ?? tCommon("dash"),
            selectedProject?.employerName ?? "",
            selectedProject?.employerIsSystem ?? false,
            selectedTask?.taskName ?? "",
          )}
        />
      </div>
    </div>
  );
}
