import type { ProjectId, TrackingId } from "../ids";

export type AppendSessionRowInput = {
  trackingId: TrackingId;
  projectId: ProjectId;
  spreadsheetId: string;
  projectName: string;
  employerName: string;
  /** Empty string when session has no task. */
  taskName: string;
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

/** Title = current project name from DB — not branded ProjectId. */
export type UpdateSpreadsheetTitleInput = {
  spreadsheetId: string;
  title: string;
};

export type SheetsGoogleAuth = {
  refreshToken: string;
};

/** Same row shape as append — lookup by hidden Tracking.id. */
export type UpdateSessionRowInput = AppendSessionRowInput;

export type DeleteSessionRowInput = {
  trackingId: TrackingId;
  spreadsheetId: string;
};

/** Port for Sheets adapters — Google implementation comes after PoC. */
export interface SheetsPort {
  appendSessionRow(
    input: AppendSessionRowInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void>;
  updateSessionRow(
    input: UpdateSessionRowInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void>;
  deleteSessionRow(
    input: DeleteSessionRowInput,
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
  updateSpreadsheetTitle(
    input: UpdateSpreadsheetTitleInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void>;
}

export const SHEETS_SYNC_QUEUE = "sheets.sync-row" as const;
export const SHEETS_CREATE_QUEUE = "sheets.create-spreadsheet" as const;
export const SHEETS_DELETE_QUEUE = "sheets.delete-spreadsheet" as const;
export const SHEETS_UPDATE_QUEUE = "sheets.update-row" as const;
export const SHEETS_DELETE_ROW_QUEUE = "sheets.delete-row" as const;
/** Distinct from SHEETS_UPDATE_QUEUE (session row). */
export const SHEETS_UPDATE_SPREADSHEET_TITLE_QUEUE =
  "sheets.update-spreadsheet-title" as const;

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

export type SheetsUpdateRowJobPayload = {
  trackingId: string;
};

export type SheetsDeleteRowJobPayload = {
  trackingId: string;
  spreadsheetId: string;
};

export type SheetsUpdateSpreadsheetTitleJobPayload = {
  projectId: string;
};
