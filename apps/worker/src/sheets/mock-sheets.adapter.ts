import { Injectable, Logger } from "@nestjs/common";
import type { AppendSessionRowInput, SheetsPort } from "@time-tracking/shared";

@Injectable()
export class MockSheetsAdapter implements SheetsPort {
  private readonly logger = new Logger(MockSheetsAdapter.name);
  readonly appended: AppendSessionRowInput[] = [];

  async appendSessionRow(input: AppendSessionRowInput): Promise<void> {
    this.appended.push(input);
    this.logger.log(
      `MockSheets append tracking=${input.trackingId} sheet=${input.spreadsheetId} durationMs=${input.workDurationMs}`,
    );
  }
}
