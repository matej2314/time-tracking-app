import {
  warsawDayEndUtc,
  warsawDayStartUtc,
  warsawLocalToUtc,
  warsawParts,
} from "./warsaw-calendar";

export type ClippedSpan = {
  startedAt: Date;
  endedAt: Date;
};

export function overlapsRange(
  startedAt: Date,
  endedAt: Date,
  from: Date | undefined,
  to: Date | undefined,
): boolean {
  if (endedAt.getTime() <= startedAt.getTime()) return false;
  if (from !== undefined && endedAt.getTime() < from.getTime()) return false;
  if (to !== undefined && startedAt.getTime() > to.getTime()) return false;
  return true;
}

export function clipSpan(
  startedAt: Date,
  endedAt: Date,
  from: Date | undefined,
  to: Date | undefined,
): ClippedSpan | null {
  const startMs = Math.max(
    startedAt.getTime(),
    from === undefined ? startedAt.getTime() : from.getTime(),
  );
  const endMs = Math.min(
    endedAt.getTime(),
    to === undefined ? endedAt.getTime() : to.getTime(),
  );
  if (endMs <= startMs) return null;
  return { startedAt: new Date(startMs), endedAt: new Date(endMs) };
}

function nextWarsawDayStart(instant: Date): Date {
  const p = warsawParts(instant);
  const next = new Date(Date.UTC(p.year, p.month - 1, p.day + 1, 12, 0, 0));
  return warsawDayStartUtc(
    next.getUTCFullYear(),
    next.getUTCMonth() + 1,
    next.getUTCDate(),
  );
}

function nextWarsawHourStart(instant: Date): Date {
  const p = warsawParts(instant);
  if (p.hour === 23) return nextWarsawDayStart(instant);
  return warsawLocalToUtc(p.year, p.month, p.day, p.hour + 1, 0, 0, 0);
}

function splitByBoundary(
  span: ClippedSpan,
  nextBoundary: (instant: Date) => Date,
): ClippedSpan[] {
  const out: ClippedSpan[] = [];
  let cursor = span.startedAt.getTime();
  const end = span.endedAt.getTime();
  while (cursor < end) {
    const start = new Date(cursor);
    const boundary = nextBoundary(start).getTime();
    const sliceEnd = Math.min(end, boundary > cursor ? boundary : cursor + 1);
    out.push({ startedAt: start, endedAt: new Date(sliceEnd) });
    cursor = sliceEnd;
  }
  return out;
}

export function splitByWarsawMidnight(span: ClippedSpan): ClippedSpan[] {
  return splitByBoundary(span, nextWarsawDayStart);
}

export function splitByWarsawHour(span: ClippedSpan): ClippedSpan[] {
  return splitByBoundary(span, nextWarsawHourStart);
}

export function warsawInclusiveDayCount(from: Date, to: Date): number {
  const a = warsawParts(from);
  const b = warsawParts(to);
  const start = Date.UTC(a.year, a.month - 1, a.day);
  const end = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((end - start) / 86_400_000) + 1;
}

export function previousWarsawPeriodBounds(
  from: Date,
  to: Date,
): { from: Date; to: Date } {
  const days = warsawInclusiveDayCount(from, to);
  const fromParts = warsawParts(from);
  const prevToUtc = new Date(
    Date.UTC(fromParts.year, fromParts.month - 1, fromParts.day - 1, 12, 0, 0),
  );
  const prevTo = warsawDayEndUtc(
    prevToUtc.getUTCFullYear(),
    prevToUtc.getUTCMonth() + 1,
    prevToUtc.getUTCDate(),
  );
  const prevFromUtc = new Date(
    Date.UTC(
      prevToUtc.getUTCFullYear(),
      prevToUtc.getUTCMonth(),
      prevToUtc.getUTCDate() - (days - 1),
      12,
      0,
      0,
    ),
  );
  return {
    from: warsawDayStartUtc(
      prevFromUtc.getUTCFullYear(),
      prevFromUtc.getUTCMonth() + 1,
      prevFromUtc.getUTCDate(),
    ),
    to: prevTo,
  };
}
