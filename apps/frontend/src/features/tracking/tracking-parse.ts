import type { TrackingSession } from "@time-tracking/shared";
import type { TrackingProjectOption } from "@/features/tracking/tracking.types";

function tasksFromProject(raw: unknown): TrackingProjectOption["tasks"] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const out: TrackingProjectOption["tasks"] = [];
  for (const item of raw) {
    if (item == null || typeof item !== "object") continue;
    const row = item as { taskId?: unknown; id?: unknown; taskName?: unknown };
    const id =
      typeof row.taskId === "string"
        ? row.taskId
        : typeof row.id === "string"
          ? row.id
          : null;
    if (id == null || typeof row.taskName !== "string") continue;
    out.push({ id, taskName: row.taskName });
  }
  return out;
}

export function projectsFromBody(body: unknown): TrackingProjectOption[] {
  if (!Array.isArray(body)) {
    return [];
  }
  const out: TrackingProjectOption[] = [];
  for (const item of body) {
    if (item == null || typeof item !== "object") continue;
    const row = item as {
      id?: unknown;
      name?: unknown;
      stack?: unknown;
      employerName?: unknown;
      employerIsSystem?: unknown;
      tasks?: unknown;
    };
    if (typeof row.id !== "string" || typeof row.name !== "string") continue;
    out.push({
      id: row.id,
      name: row.name,
      stack: typeof row.stack === "string" ? row.stack : null,
      employerName:
        typeof row.employerName === "string" ? row.employerName : "",
      employerIsSystem: row.employerIsSystem === true,
      tasks: tasksFromProject(row.tasks),
    });
  }
  return out;
}

export function sessionFromBody(body: unknown): TrackingSession | null {
  if (body == null || typeof body !== "object") {
    return null;
  }
  const candidate = body as { status?: unknown; intervals?: unknown };
  if (
    candidate.status !== "running" &&
    candidate.status !== "paused" &&
    candidate.status !== "stopped"
  ) {
    return null;
  }
  if (!Array.isArray(candidate.intervals)) {
    return null;
  }
  return body as TrackingSession;
}

export function sessionFromActive(
  status: number,
  body: unknown,
): TrackingSession | null {
  if (status === 204 || status !== 200) {
    return null;
  }
  return sessionFromBody(body);
}
