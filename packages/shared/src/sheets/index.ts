import type { ProjectId, TrackingId } from "../ids";

export type AppendSessionRowInput = {
  trackingId: TrackingId;
  projectId: ProjectId;
  spreadsheetId: string;
  projectName: string;
  employerName: string;
  startedAt: string;
  stoppedAt: string;
  workDurationMs: number;
};

export type CreateSpreadsheetInput = {
  projectId: ProjectId;
  projectName: string;
};

export type CreateSpreadsheetResult = {
  spreadsheetId: string;
  spreadsheetUrl: string;
};

export type DeleteSpreadsheetInput = {
  spreadsheetId: string;
  /** Optional — diagnostics only when sheet was active. */
  projectId?: ProjectId;
};

export type SheetsGoogleAuth = {
  refreshToken: string;
};

/** Port for Sheets adapters — Google implementation comes after PoC. */
export interface SheetsPort {
  appendSessionRow(
    input: AppendSessionRowInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void>;
  createSpreadsheet(
    input: CreateSpreadsheetInput,
    auth?: SheetsGoogleAuth,
  ): Promise<CreateSpreadsheetResult>;
  deleteSpreadsheet(
    input: DeleteSpreadsheetInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void>;
}

export const SHEETS_SYNC_QUEUE = "sheets.sync-row" as const;
export const SHEETS_CREATE_QUEUE = "sheets.create-spreadsheet" as const;
export const SHEETS_DELETE_QUEUE = "sheets.delete-spreadsheet" as const;

/** PoC defaults for pg-boss create/delete/sync jobs. */
export const SHEETS_JOB_RETRY = {
  retryLimit: 3,
  retryDelay: 2,
  retryBackoff: true,
} as const;

export type SheetsSyncJobPayload = {
  trackingId: string;
};

export type SheetsCreateJobPayload = {
  projectId: string;
};

export type SheetsDeleteJobPayload = {
  sheetId: string;
  spreadsheetId: string;
  userId: string;
  projectId?: string;
};
