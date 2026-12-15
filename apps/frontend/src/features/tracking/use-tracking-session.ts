"use client";

import { useEffect, useState } from "react";
import {
  currentSegmentDurationMs,
  type TrackingSession,
} from "@time-tracking/shared";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { envelopeToastMessage } from "@/lib/envelope-message";
import {
  projectsFromBody,
  sessionFromActive,
  sessionFromBody,
} from "@/features/tracking/tracking-parse";
import {
  formatDuration,
  sessionWithDateIntervals,
} from "@/features/tracking/tracking-format";
import { apiFetch } from "@/lib/api-fetch";
import type {
  TrackingAction,
  TrackingProjectOption,
} from "@/features/tracking/tracking.types";

export type UseTrackingSessionSource =
  | {
      kind: "provided";
      initialProjects: TrackingProjectOption[];
      initialSession: TrackingSession | null;
    }
  | { kind: "fetch" };

export type UseTrackingSessionResult = {
  ready: boolean;
  projects: TrackingProjectOption[];
  projectId: string;
  setProjectId: (id: string) => void;
  taskId: string;
  setTaskId: (id: string) => void;
  session: TrackingSession | null;
  displayMs: number;
  displayFormatted: string;
  selectedProject: TrackingProjectOption | undefined;
  selectedTasks: TrackingProjectOption["tasks"];
  selectedTask: TrackingProjectOption["tasks"][number] | undefined;
  canStart: boolean;
  canPause: boolean;
  canResume: boolean;
  canStop: boolean;
  projectLocked: boolean;
  showTaskSelect: boolean;
  call: (action: TrackingAction) => Promise<void>;
};

export function useTrackingSession(
  source: UseTrackingSessionSource,
): UseTrackingSessionResult {
  const t = useTranslations("tracking");
  const tErrors = useTranslations("errors");
  const provided =
    source.kind === "provided"
      ? source
      : {
          initialProjects: [] as TrackingProjectOption[],
          initialSession: null,
        };

  const [ready, setReady] = useState(source.kind === "provided");
  const [projects, setProjects] = useState(provided.initialProjects);
  const [projectId, setProjectId] = useState(
    provided.initialSession?.projectId ?? provided.initialProjects[0]?.id ?? "",
  );
  const [taskId, setTaskId] = useState("");
  const [session, setSession] = useState<TrackingSession | null>(
    provided.initialSession,
  );
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (source.kind !== "fetch") return;
    let cancelled = false;
    void (async () => {
      const [projectsRes, activeRes] = await Promise.all([
        apiFetch("/api/projects"),
        apiFetch("/api/tracking/active"),
      ]);
      if (cancelled) return;
      const projectsBody: unknown = projectsRes.ok
        ? await projectsRes.json().catch(() => null)
        : null;
      const nextProjects = projectsFromBody(projectsBody);
      let nextSession: TrackingSession | null = null;
      if (activeRes.status === 204) {
        nextSession = null;
      } else if (activeRes.ok) {
        const body: unknown = await activeRes.json().catch(() => null);
        nextSession = sessionFromActive(activeRes.status, body);
      }
      setProjects(nextProjects);
      setSession(nextSession);
      setProjectId(nextSession?.projectId ?? nextProjects[0]?.id ?? "");
      setTaskId("");
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [source.kind]);

  const providedProjects =
    source.kind === "provided" ? source.initialProjects : null;

  useEffect(() => {
    if (providedProjects == null) return;
    const nextProjects = providedProjects ?? [];
    setProjects(nextProjects);
    if (
      nextProjects.length > 0 &&
      !nextProjects.some((p) => p.id === projectId)
    ) {
      setProjectId(nextProjects[0]?.id ?? "");
      setTaskId("");
    }
  }, [providedProjects, projectId]);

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
      const body: unknown = await res.json().catch(() => null);
      toast.error(envelopeToastMessage(tErrors, body, res.status));
      return;
    }
    const data: unknown = await res.json().catch(() => null);
    const next = sessionFromBody(data);
    if (next == null) {
      toast.error(t("invalidSessionBody"));
      return;
    }
    setSession(next);
  }

  const canStart =
    Boolean(projectId) && (session == null || session.status === "stopped");
  const canPause = session?.status === "running";
  const canResume = session?.status === "paused";
  const canStop =
    session != null &&
    (session.status === "running" || session.status === "paused");
  const projectLocked = session != null && session.status !== "stopped";
  const showTaskSelect = canStart && selectedTasks.length > 0;

  return {
    ready,
    projects,
    projectId,
    setProjectId,
    taskId,
    setTaskId,
    session,
    displayMs,
    displayFormatted: formatDuration(displayMs),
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
  };
}
