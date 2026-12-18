export const STATS_TIME_ZONE = "Europe/Warsaw";

export type WarsawParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  /** ISO: 1 = poniedziałek … 7 = niedziela */
  isoWeekday: 1 | 2 | 3 | 4 | 5 | 6 | 7;
};

const WEEKDAY_TO_ISO: Record<string, 1 | 2 | 3 | 4 | 5 | 6 | 7> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

export function warsawParts(instant: Date): WarsawParts {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: STATS_TIME_ZONE,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const bag: Record<string, string> = {};
  for (const part of fmt.formatToParts(instant)) {
    if (part.type !== "literal") bag[part.type] = part.value;
  }
  const isoWeekday = WEEKDAY_TO_ISO[bag.weekday ?? ""];
  if (isoWeekday == null) {
    throw new Error("warsawParts: weekday");
  }
  return {
    year: Number(bag.year),
    month: Number(bag.month),
    day: Number(bag.day),
    hour: Number(bag.hour),
    minute: Number(bag.minute),
    second: Number(bag.second),
    isoWeekday,
  };
}

function warsawOffsetMs(instant: Date): number {
  const p = warsawParts(instant);
  const asUtc = Date.UTC(
    p.year,
    p.month - 1,
    p.day,
    p.hour,
    p.minute,
    p.second,
  );
  return asUtc - (instant.getTime() - instant.getMilliseconds());
}

/** Instant UTC odpowiadający lokalnemu czasowi ściennemu w Europe/Warsaw. */
export function warsawLocalToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  ms: number,
): Date {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second, ms);
  const offset = warsawOffsetMs(new Date(utcGuess));
  let instant = utcGuess - offset;
  const offset2 = warsawOffsetMs(new Date(instant));
  if (offset2 !== offset) instant = utcGuess - offset2;
  return new Date(instant);
}

export function warsawDayStartUtc(year: number, month: number, day: number): Date {
  return warsawLocalToUtc(year, month, day, 0, 0, 0, 0);
}

export function warsawDayEndUtc(year: number, month: number, day: number): Date {
  return warsawLocalToUtc(year, month, day, 23, 59, 59, 999);
}

export function warsawYmdKey(instant: Date): string {
  const p = warsawParts(instant);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

export function warsawMonthKey(instant: Date): string {
  const p = warsawParts(instant);
  return `${p.year}-${String(p.month).padStart(2, "0")}`;
}

/** ISO tydzień kalendarzowy daty warszawskiej (start poniedziałek). */
export function warsawIsoWeekKey(instant: Date): string {
  const p = warsawParts(instant);
  const utc = new Date(Date.UTC(p.year, p.month - 1, p.day));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil(
    ((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
  );
  return `${utc.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function currentWarsawMonthBounds(now: Date = new Date()): {
  from: Date;
  to: Date;
} {
  const p = warsawParts(now);
  const lastDay = new Date(Date.UTC(p.year, p.month, 0)).getUTCDate();
  return {
    from: warsawDayStartUtc(p.year, p.month, 1),
    to: warsawDayEndUtc(p.year, p.month, lastDay),
  };
}

export function previousWarsawMonthBounds(now: Date = new Date()): {
  from: Date;
  to: Date;
} {
  const p = warsawParts(now);
  const month = p.month === 1 ? 12 : p.month - 1;
  const year = p.month === 1 ? p.year - 1 : p.year;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    from: warsawDayStartUtc(year, month, 1),
    to: warsawDayEndUtc(year, month, lastDay),
  };
}

export function currentWarsawYearBounds(now: Date = new Date()): {
  from: Date;
  to: Date;
} {
  const p = warsawParts(now);
  return {
    from: warsawDayStartUtc(p.year, 1, 1),
    to: warsawDayEndUtc(p.year, 12, 31),
  };
}
