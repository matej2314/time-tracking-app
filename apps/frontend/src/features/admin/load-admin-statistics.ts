import { asUserId, type AdminStatisticsUser } from "@time-tracking/shared";
import { apiFetch } from "@/lib/api-fetch";

export type AdminStatisticsResult =
  | { ok: true; users: AdminStatisticsUser[] }
  | { ok: false; status: number; body: unknown };

function isDateOrNull(value: unknown): value is string | null {
  return (
    value === null ||
    (typeof value === "string" && !Number.isNaN(Date.parse(value)))
  );
}

function parseUser(raw: unknown): AdminStatisticsUser | null {
  if (typeof raw !== "object" || raw === null) return null;
  const {
    userId,
    email,
    projectCount,
    workMs,
    lastActivityAt,
    openSessionStartedAt,
    registeredAt,
  } = raw as Record<string, unknown>;
  if (
    typeof userId !== "string" ||
    typeof email !== "string" ||
    typeof projectCount !== "number" ||
    typeof workMs !== "number" ||
    !isDateOrNull(lastActivityAt) ||
    !isDateOrNull(openSessionStartedAt) ||
    typeof registeredAt !== "string" ||
    Number.isNaN(Date.parse(registeredAt))
  ) {
    return null;
  }
  return {
    userId: asUserId(userId),
    email,
    projectCount,
    workMs,
    lastActivityAt,
    openSessionStartedAt,
    registeredAt,
  };
}

export async function loadAdminStatistics(): Promise<AdminStatisticsResult> {
  try {
    const res = await apiFetch("/api/statistics/admin");
    const body: unknown = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, status: res.status, body };
    const raw = (body as { users?: unknown } | null)?.users;
    const users = Array.isArray(raw) ? raw.map(parseUser) : null;
    if (users && users.every((u): u is AdminStatisticsUser => u !== null)) {
      return { ok: true, users };
    }
    return { ok: false, status: 0, body };
  } catch {
    return { ok: false, status: 0, body: null };
  }
}
