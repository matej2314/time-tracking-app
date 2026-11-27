import type { ProjectId, TrackingId } from "./ids";

export type AppendSessionRowInput = {
  trackingId: TrackingId;
  projectId: ProjectId;
  spreadsheetId: string;
  startedAt: string;
  stoppedAt: string;
  workDurationMs: number;
};

/** Port for Sheets adapters — Google implementation comes after PoC. */
export interface SheetsPort {
  appendSessionRow(input: AppendSessionRowInput): Promise<void>;
}

export const SHEETS_SYNC_QUEUE = "sheets.sync-row" as const;

export type SheetsSyncJobPayload = {
  trackingId: string;
};
