"use client";

import { Icon } from "@iconify/react";
import { useTranslations } from "next-intl";
import {
  useEffect,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { intervalTypeLabel } from "@/features/tracking/tracking-format";
import { useTrackingSession } from "@/features/tracking/use-tracking-session";
import { displayEmployerLabel } from "@/lib/employer-label";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "tt-floating-interval-box";
const PROJECT_EMPTY = "__none__";
const TASK_EMPTY = "__none__";
const MD_QUERY = "(min-width: 768px)";

const easeOut =
  "duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

/** Jak `Collapse`, ale 300ms + ten sam easing co shell boxa. */
function BoxCollapse({
  open,
  children,
  className,
}: {
  open: boolean;
  children: ReactNode;
  className?: string;
}): ReactElement {
  return (
    <div
      className={cn(
        "grid transition-[grid-template-rows]",
        easeOut,
        open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
      )}
      aria-hidden={!open}
    >
      <div className="min-h-0 overflow-hidden">
        <div
          className={cn(
            "transition-opacity",
            easeOut,
            open ? "opacity-100" : "opacity-0",
            className,
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

function readExpandedInitial(): boolean {
  if (typeof window === "undefined") {
    return true;
  }
  const stored = window.sessionStorage.getItem(STORAGE_KEY);
  if (stored === "open") return true;
  if (stored === "minimized") return false;
  return window.matchMedia(MD_QUERY).matches;
}

export function FloatingIntervalBox(): ReactElement | null {
  const t = useTranslations("tracking");
  const tFloat = useTranslations("floating");
  const tDay = useTranslations("dayFeed");
  const tCommon = useTranslations("common");
  const tracking = useTrackingSession({ kind: "fetch" });
  // null do pierwszego mounta klienta — unikamy SSR zawsze „open” (md/matchMedia).
  const [expanded, setExpanded] = useState<boolean | null>(null);

  useEffect(() => {
    setExpanded(readExpandedInitial());
  }, []);

  useEffect(() => {
    if (expanded == null) return;
    window.sessionStorage.setItem(
      STORAGE_KEY,
      expanded ? "open" : "minimized",
    );
  }, [expanded]);

  const boxActive = tracking.ready && expanded != null;

  useEffect(() => {
    if (!boxActive) return;

    function onKeyDown(event: KeyboardEvent): void {
      if (event.code !== "Space" || event.repeat) return;
      const target = event.target;
      if (target instanceof Element) {
        if (
          target.closest(
            "input, textarea, select, [contenteditable='true'], [role='textbox'], [role='combobox'], [role='searchbox']",
          )
        ) {
          return;
        }
      }
      event.preventDefault();
      setExpanded((current) => (current == null ? current : !current));
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [boxActive]);

  if (!tracking.ready || expanded == null) {
    return null;
  }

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
  } = tracking;

  const projectName = selectedProject?.name ?? tCommon("dash");
  const typeKey = intervalTypeLabel(session);
  const typeLabel =
    typeKey === "idle"
      ? t("noSegment")
      : typeKey === "pause"
        ? t("break")
        : t("workInProgress");

  function toggleExpanded(): void {
    setExpanded((v) => !v);
  }

  const controlBtnClass = cn(
    "h-7 w-7 shrink-0 rounded-[var(--radius)] p-0",
    // expand + hover kolorów (sam width/height gasił transition tła)
    "transition-[width,height,background-color,color,opacity]",
    easeOut,
    expanded && "md:h-7 md:w-7",
  );

  return (
    <aside
      data-testid="floating-interval-box"
      data-floating-interval-box=""
      data-expanded={expanded ? "true" : "false"}
      className={cn(
        "fixed right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-60 flex flex-col",
        "border border-border bg-card shadow-md",
        "transition-[width,max-width,padding,border-radius,gap]",
        easeOut,
        expanded
          ? "w-[min(100vw-1.5rem,33rem)] gap-2 rounded-(--radius) p-3"
          : "max-w-[min(100vw-1.5rem,33rem)] gap-0 rounded-(--radius) px-2 py-1",
      )}
      aria-label={tFloat("ariaBox")}
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <div className="min-w-0 flex-1">
          <div
            data-testid="floating-interval-project"
            className={cn(
              "truncate font-medium transition-[font-size]",
              easeOut,
              expanded ? "text-sm" : "text-xs",
            )}
          >
            {projectName}
          </div>
          <BoxCollapse open={expanded}>
            {selectedTask ? (
              <div
                data-testid="floating-interval-task"
                className="truncate text-xs text-muted-foreground"
              >
                {selectedTask.taskName}
              </div>
            ) : null}
          </BoxCollapse>
          <div
            className={cn(
              "flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs text-muted-foreground transition-[margin]",
              easeOut,
              expanded ? "mt-0.5" : "mt-0",
            )}
          >
            <span data-testid="floating-interval-type">{typeLabel}</span>
            <span
              data-testid="floating-interval-timer"
              className="font-heading tabular-nums text-foreground"
            >
              {displayFormatted}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            data-testid="floating-tracking-start"
            size="sm"
            className={controlBtnClass}
            disabled={!canStart}
            title={t("start")}
            aria-label={t("start")}
            onClick={() => void call("start")}
          >
            <Icon icon="mdi:play" className="size-4" aria-hidden />
          </Button>
          <Button
            type="button"
            data-testid="floating-tracking-pause"
            size="sm"
            className={controlBtnClass}
            disabled={!canPause}
            title={t("pause")}
            aria-label={t("pause")}
            onClick={() => void call("pause")}
          >
            <Icon icon="mdi:pause" className="size-4" aria-hidden />
          </Button>
          <Button
            type="button"
            data-testid="floating-tracking-resume"
            size="sm"
            className={controlBtnClass}
            disabled={!canResume}
            title={t("resume")}
            aria-label={t("resume")}
            onClick={() => void call("resume")}
          >
            <Icon
              icon="mdi:play-circle-outline"
              className="size-4"
              aria-hidden
            />
          </Button>
          <Button
            type="button"
            data-testid="floating-tracking-stop"
            size="sm"
            variant="destructive"
            className={cn(
              controlBtnClass,
              "bg-destructive/15 hover:bg-destructive/25",
            )}
            disabled={!canStop}
            title={t("stop")}
            aria-label={t("stop")}
            onClick={() => void call("stop")}
          >
            <Icon icon="mdi:stop" className="size-4" aria-hidden />
          </Button>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="floating-interval-toggle"
          className={cn("h-7 shrink-0 px-1.5")}
          aria-expanded={expanded}
          aria-label={expanded ? tFloat("minimize") : tFloat("expand")}
          title={expanded ? tFloat("minimize") : tFloat("expand")}
          onClick={toggleExpanded}
        >
          <Icon
            icon={expanded ? "mdi:chevron-down" : "mdi:chevron-up"}
            className={cn("size-4 transition-transform", easeOut)}
            aria-hidden
          />
        </Button>
      </div>

      <BoxCollapse open={expanded} className="w-full">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
          <div className="min-w-0 flex-1">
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
                  ? [{ value: PROJECT_EMPTY, label: tFloat("noProjects") }]
                  : projects.map((p) => ({
                    value: p.id,
                    label: `${p.name} (${displayEmployerLabel(p.employerName, p.employerIsSystem, tCommon("ownProject"), tCommon("dash"))})`,
                  }))
              }
              disabled={projectLocked || projects.length === 0}
            >
              <SelectTrigger
                data-testid="floating-tracking-project"
                className="h-9 w-full min-w-0 data-[size=default]:h-9 text-sm"
              >
                <SelectValue placeholder={tFloat("project")} />
              </SelectTrigger>
              <SelectContent>
                {projects.length === 0 ? (
                  <SelectItem value={PROJECT_EMPTY}>
                    {tFloat("noProjects")}
                  </SelectItem>
                ) : (
                  projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} (
                      {displayEmployerLabel(
                        p.employerName,
                        p.employerIsSystem,
                        tCommon("ownProject"),
                        tCommon("dash"),
                      )}
                      )
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          {showTaskSelect ? (
            <div className="min-w-0 flex-1">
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
              >
                <SelectTrigger
                  data-testid="floating-tracking-task"
                  className="h-9 w-full min-w-0 data-[size=default]:h-9 text-sm"
                >
                  <SelectValue placeholder={tFloat("task")} />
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
            </div>
          ) : null}
        </div>
      </BoxCollapse>
    </aside>
  );
}
