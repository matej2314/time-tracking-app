import { Injectable, Logger } from "@nestjs/common";
import type {
  AppendSessionRowInput,
  CreateSpreadsheetInput,
  CreateSpreadsheetResult,
  DeleteSessionRowInput,
  DeleteSpreadsheetInput,
  SheetsGoogleAuth,
  SheetsPort,
  UpdateSessionRowInput,
  UpdateSpreadsheetTitleInput,
} from "@time-tracking/shared";

@Injectable()
export class MockSheetsAdapter implements SheetsPort {
  private readonly logger = new Logger(MockSheetsAdapter.name);
  readonly appended: AppendSessionRowInput[] = [];
  readonly updated: UpdateSessionRowInput[] = [];
  readonly deletedRows: DeleteSessionRowInput[] = [];
  readonly created: CreateSpreadsheetResult[] = [];
  readonly deleted: DeleteSpreadsheetInput[] = [];
  /** spreadsheetId → last title set via updateSpreadsheetTitle */
  readonly titles = new Map<string, string>();
  failCreateTimes = 0;

  async appendSessionRow(
    input: AppendSessionRowInput,
    _auth?: SheetsGoogleAuth,
  ): Promise<void> {
    this.appended.push(input);
    this.logger.log(
      `MockSheets append tracking=${input.trackingId} sheet=${input.spreadsheetId} durationMs=${input.workDurationMs}`,
    );
  }

  async updateSessionRow(
    input: UpdateSessionRowInput,
    _auth?: SheetsGoogleAuth,
  ): Promise<void> {
    const idx = this.appended.findIndex(
      (r) =>
        r.trackingId === input.trackingId &&
        r.spreadsheetId === input.spreadsheetId,
    );
    if (idx >= 0) {
      this.appended[idx] = input;
    } else {
      this.appended.push(input);
    }
    this.updated.push(input);
    this.logger.log(
      `MockSheets update tracking=${input.trackingId} sheet=${input.spreadsheetId}`,
    );
  }

  async deleteSessionRow(
    input: DeleteSessionRowInput,
    _auth?: SheetsGoogleAuth,
  ): Promise<void> {
    const next = this.appended.filter(
      (r) =>
        !(
          r.trackingId === input.trackingId &&
          r.spreadsheetId === input.spreadsheetId
        ),
    );
    this.appended.length = 0;
    this.appended.push(...next);
    this.deletedRows.push(input);
    this.logger.log(
      `MockSheets delete-row tracking=${input.trackingId} sheet=${input.spreadsheetId}`,
    );
  }

  async createSpreadsheet(
    input: CreateSpreadsheetInput,
    _auth?: SheetsGoogleAuth,
  ): Promise<CreateSpreadsheetResult> {
    if (this.failCreateTimes > 0) {
      this.failCreateTimes -= 1;
      throw new Error("MockSheets createSpreadsheet forced failure");
    }
    const spreadsheetId = `mock-sheet-${input.projectId}`;
    const result: CreateSpreadsheetResult = {
      spreadsheetId,
      spreadsheetUrl: `https://example.invalid/sheets/${spreadsheetId}`,
    };
    this.created.push(result);
    this.logger.log(
      `MockSheets create project=${input.projectId} sheet=${spreadsheetId}`,
    );
    return result;
  }

  async deleteSpreadsheet(
    input: DeleteSpreadsheetInput,
    _auth?: SheetsGoogleAuth,
  ): Promise<void> {
    this.deleted.push(input);
    this.logger.log(
      `MockSheets delete project=${input.projectId ?? "n/a"} sheet=${input.spreadsheetId}`,
    );
  }

  async updateSpreadsheetTitle(
    input: UpdateSpreadsheetTitleInput,
    _auth?: SheetsGoogleAuth,
  ): Promise<void> {
    this.titles.set(input.spreadsheetId, input.title);
    this.logger.log(
      `MockSheets updateSpreadsheetTitle sheet=${input.spreadsheetId} title=${input.title}`,
    );
  }
}
