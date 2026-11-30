"use client";

import {
  useEffect,
  useState,
  type ReactElement,
} from "react";
import { useRouter } from "next/navigation";
import {
  currentSegmentDurationMs,
  type TrackingSession,
} from "@time-tracking/shared";

type Project = {
  id: string;
  name: string;
  stack: string | null;
  employerName: string;
};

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
  const intervals = session.intervals.map((i) => ({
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

export function TrackingPanel({
  initialProjects,
  initialSession,
}: {
  initialProjects: Project[];
  initialSession: TrackingSession | null;
}): ReactElement {
  const router = useRouter();
  const [projects, setProjects] = useState(initialProjects);
  const [projectId, setProjectId] = useState(
    initialSession?.projectId ?? initialProjects[0]?.id ?? "",
  );
  const [session, setSession] = useState<TrackingSession | null>(initialSession);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    setProjects(initialProjects);
    if (
      initialProjects.length > 0 &&
      !initialProjects.some((p) => p.id === projectId)
    ) {
      setProjectId(initialProjects[0]?.id ?? "");
    }
  }, [initialProjects, projectId]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const mode = session?.status === "paused" ? "pause" : "work";
  const displayMs = currentSegmentDurationMs(
    session == null ? null : sessionWithDateIntervals(session),
    now,
  );

  async function call(
    action: "start" | "pause" | "resume" | "stop",
  ): Promise<void> {
    setError(null);
    const res = await fetch(`/api/tracking/${action}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body:
        action === "start"
          ? JSON.stringify({ projectId })
          : undefined,
    });
    if (res.status === 204) {
      setSession(null);
      return;
    }
    const data = (await res.json().catch(() => null)) as
      | TrackingSession
      | { message?: string }
      | null;
    if (!res.ok) {
      setError(
        data && "message" in data && data.message
          ? data.message
          : `Błąd ${res.status}`,
      );
      return;
    }
    setSession(data as TrackingSession);
  }

  async function logout(): Promise<void> {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Tracking</h1>
        <button
          type="button"
          onClick={() => void logout()}
          className="text-sm text-neutral-600 underline"
        >
          Wyloguj
        </button>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        Projekt
        <select
          className="rounded border border-neutral-300 px-3 py-2"
          value={projectId}
          disabled={session != null && session.status !== "stopped"}
          onChange={(e) => setProjectId(e.target.value)}
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.employerName})
            </option>
          ))}
        </select>
      </label>

      <div className="rounded border border-neutral-200 bg-neutral-50 p-4 text-center">
        <p className="text-xs uppercase tracking-wide text-neutral-500">
          {session == null
            ? "brak sesji"
            : mode === "pause"
              ? "pauza"
              : "praca"}
        </p>
        <p className="mt-2 font-mono text-4xl tabular-nums">
          {formatDuration(displayMs)}
        </p>
        <p className="mt-1 text-xs text-neutral-500">
          status: {session?.status ?? "idle"}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className="rounded bg-emerald-700 px-3 py-2 text-white disabled:opacity-40"
          disabled={!projectId || (session != null && session.status !== "stopped")}
          onClick={() => void call("start")}
        >
          Start
        </button>
        <button
          type="button"
          className="rounded bg-amber-600 px-3 py-2 text-white disabled:opacity-40"
          disabled={session?.status !== "running"}
          onClick={() => void call("pause")}
        >
          Pause
        </button>
        <button
          type="button"
          className="rounded bg-sky-700 px-3 py-2 text-white disabled:opacity-40"
          disabled={session?.status !== "paused"}
          onClick={() => void call("resume")}
        >
          Resume
        </button>
        <button
          type="button"
          className="rounded bg-neutral-900 px-3 py-2 text-white disabled:opacity-40"
          disabled={
            session == null ||
            (session.status !== "running" && session.status !== "paused")
          }
          onClick={() => void call("stop")}
        >
          Stop
        </button>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
