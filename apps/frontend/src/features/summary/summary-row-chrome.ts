/**
 * Stała paleta 10 kolorów projektu + odcienie (bez pickera).
 * Hue wyraźnie rozdzielone; bez fioletu „AI” i terracotta jako accentu brandowego.
 */
export type ProjectColorShades = {
  deep: string;
  mid: string;
  soft: string;
};

/** Hue ~co 35–40° + wyższa chroma na `mid`, żeby przy mix 16%/8% sloty nadal się rozróżniały. */
export const PROJECT_PALETTE: readonly ProjectColorShades[] = [
  {
    deep: "oklch(0.48 0.14 25)",
    mid: "oklch(0.62 0.15 25)",
    soft: "oklch(0.86 0.06 25)",
  }, // rose
  {
    deep: "oklch(0.52 0.13 58)",
    mid: "oklch(0.68 0.14 58)",
    soft: "oklch(0.88 0.06 58)",
  }, // gold
  {
    deep: "oklch(0.50 0.12 95)",
    mid: "oklch(0.66 0.13 95)",
    soft: "oklch(0.88 0.05 95)",
  }, // olive
  {
    deep: "oklch(0.48 0.13 135)",
    mid: "oklch(0.64 0.14 135)",
    soft: "oklch(0.86 0.06 135)",
  }, // green
  {
    deep: "oklch(0.46 0.12 172)",
    mid: "oklch(0.62 0.13 172)",
    soft: "oklch(0.86 0.05 172)",
  }, // teal
  {
    deep: "oklch(0.50 0.12 205)",
    mid: "oklch(0.64 0.13 205)",
    soft: "oklch(0.86 0.05 205)",
  }, // sky
  {
    deep: "oklch(0.46 0.13 240)",
    mid: "oklch(0.60 0.14 240)",
    soft: "oklch(0.86 0.05 240)",
  }, // blue
  {
    deep: "oklch(0.48 0.08 268)",
    mid: "oklch(0.62 0.07 268)",
    soft: "oklch(0.86 0.03 268)",
  }, // slate (niska chroma — nie fiolet „AI”)
  {
    deep: "oklch(0.50 0.12 320)",
    mid: "oklch(0.64 0.12 320)",
    soft: "oklch(0.88 0.05 320)",
  }, // pink
  {
    deep: "oklch(0.46 0.11 350)",
    mid: "oklch(0.60 0.12 350)",
    soft: "oklch(0.86 0.05 350)",
  }, // crimson
] as const;

export type PeriodKind = "month" | "week";

export type PeriodBoundary = {
  kind: PeriodKind;
  /** ISO date of the newer neighbor's startedAt (for label). */
  at: Date;
};

function utcYmd(d: Date): { y: number; m: number; day: number } {
  return {
    y: d.getUTCFullYear(),
    m: d.getUTCMonth(),
    day: d.getUTCDate(),
  };
}

/** ISO week number (UTC, Monday-based), year of that week. */
export function isoWeekUtc(d: Date): { week: number; year: number } {
  const tmp = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
  );
  const day = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const week = Math.ceil(
    ((tmp.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
  );
  return { week, year: tmp.getUTCFullYear() };
}

export function periodBoundaryBetween(
  newerStartedAt: Date,
  olderStartedAt: Date,
): PeriodBoundary | null {
  const a = utcYmd(newerStartedAt);
  const b = utcYmd(olderStartedAt);
  if (a.y !== b.y || a.m !== b.m) {
    return { kind: "month", at: newerStartedAt };
  }
  const wa = isoWeekUtc(newerStartedAt);
  const wb = isoWeekUtc(olderStartedAt);
  if (wa.week !== wb.week || wa.year !== wb.year) {
    return { kind: "week", at: newerStartedAt };
  }
  return null;
}

/** FNV-1a na hex UUID (bez `-`) — stabilny indeks 0..9. */
export function hashProjectId(projectId: string): number {
  const s = projectId.replace(/-/g, "").toLowerCase();
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function projectColorIndex(projectId: string): number {
  return hashProjectId(projectId) % PROJECT_PALETTE.length;
}

export function projectColorShades(projectId: string): ProjectColorShades {
  return PROJECT_PALETTE[projectColorIndex(projectId)]!;
}

/** Gradient L→P z odcieni koloru projektu (CSS `background-image`). */
export function projectRowGradientValue(projectId: string): string {
  const { mid, soft } = projectColorShades(projectId);
  return `linear-gradient(to right, color-mix(in oklab, ${mid} 8%, transparent) 0%, color-mix(in oklab, ${soft} 4%, transparent) 45%, transparent 100%)`;
}

export type ProjectRowChromeStyle = {
  backgroundImage?: string;
};

export function projectRowGradientStyle(
  projectId: string,
  enabled: boolean,
): ProjectRowChromeStyle {
  if (!enabled) return {};
  return {
    backgroundImage: projectRowGradientValue(projectId),
  };
}
