import { Logger } from "@nestjs/common";
import type { SheetsPort } from "@time-tracking/shared";
import { GoogleSheetsAdapter } from "./google-sheets.adapter";
import { MockSheetsAdapter } from "./mock-sheets.adapter";

const logger = new Logger("SheetsAdapterFactory");

/** `sheetsAdapter` z ConfigService w useFactory — nie z process.env. */
export function createSheetsAdapter(sheetsAdapter?: string): SheetsPort {
  const mode = (sheetsAdapter ?? "mock").toLowerCase();
  if (mode === "google") {
    logger.log("Using GoogleSheetsAdapter");
    logger.log(
      "GoogleSheetsAdapter ready — refresh tokens resolved per job owner from DB",
    );
    return new GoogleSheetsAdapter();
  }
  if (mode !== "mock") {
    throw new Error(`Invalid SHEETS_ADAPTER=${mode}; expected mock|google`);
  }
  logger.log("Using MockSheetsAdapter");
  return new MockSheetsAdapter();
}
