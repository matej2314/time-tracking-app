import { Injectable, Logger } from "@nestjs/common";
import type {
  AppendSessionRowInput,
  CreateSpreadsheetInput,
  CreateSpreadsheetResult,
  DeleteSpreadsheetInput,
  SheetsGoogleAuth,
  SheetsPort,
} from "@time-tracking/shared";

@Injectable()
export class MockSheetsAdapter implements SheetsPort {
  private readonly logger = new Logger(MockSheetsAdapter.name);
  readonly appended: AppendSessionRowInput[] = [];
  readonly created: CreateSpreadsheetResult[] = [];
  readonly deleted: DeleteSpreadsheetInput[] = [];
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
}
