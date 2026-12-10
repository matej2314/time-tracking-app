export const SHEETS_DISPLAY_TZ = "Europe/Warsaw" as const;

/** Kolumna A = Tracking.id (ukryta w Google); B–G prezentacja. */
export const SHEET_HEADER_ROW = [
  "Tracking.id",
  "Nazwa projektu",
  "Nazwa pracodawcy",
  "Task",
  "Start",
  "Stop",
  "Czas pracy",
] as const;

export function formatSheetsDateTime(iso: string): string {
  return new Intl.DateTimeFormat("pl-PL", {
    timeZone: SHEETS_DISPLAY_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

export function formatWorkDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function sessionRowValues(input: {
  trackingId: string;
  projectName: string;
  employerName: string;
  taskName: string;
  startedAt: string;
  stoppedAt: string;
  workDurationMs: number;
}): string[] {
  return [
    input.trackingId,
    input.projectName,
    input.employerName,
    input.taskName,
    formatSheetsDateTime(input.startedAt),
    formatSheetsDateTime(input.stoppedAt),
    formatWorkDuration(input.workDurationMs),
  ];
}
