import { Injectable, Logger } from "@nestjs/common";
import { google } from "googleapis";
import { sessionRowValues, SHEET_HEADER_ROW } from "./sheet-display";
import type {
  AppendSessionRowInput,
  CreateSpreadsheetInput,
  CreateSpreadsheetResult,
  DeleteSpreadsheetInput,
  SheetsGoogleAuth,
  SheetsPort,
} from "@time-tracking/shared";

@Injectable()
export class GoogleSheetsAdapter implements SheetsPort {
  private readonly logger = new Logger(GoogleSheetsAdapter.name);

  async appendSessionRow(
    input: AppendSessionRowInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void> {
    const sheets = this.sheetsClient(auth);
    this.logger.log(
      `Google append request tracking=${input.trackingId} spreadsheetId=${input.spreadsheetId}`,
    );
    const response = await sheets.spreadsheets.values.append({
      spreadsheetId: input.spreadsheetId,
      range: "A:E",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [sessionRowValues(input)],
      },
    });
    this.logger.log(
      `Google append response tracking=${input.trackingId} updatedRange=${response.data.updates?.updatedRange ?? "n/a"} updatedRows=${response.data.updates?.updatedRows ?? "n/a"}`,
    );
  }

  async createSpreadsheet(
    input: CreateSpreadsheetInput,
    auth?: SheetsGoogleAuth,
  ): Promise<CreateSpreadsheetResult> {
    const sheets = this.sheetsClient(auth);
    this.logger.log(
      `Google createSpreadsheet request project=${input.projectId} title=${input.projectName}`,
    );
    const created = await sheets.spreadsheets.create({
      requestBody: {
        properties: { title: input.projectName },
      },
    });
    const spreadsheetId = created.data.spreadsheetId;
    const spreadsheetUrl = created.data.spreadsheetUrl;
    this.logger.log(
      `Google createSpreadsheet response project=${input.projectId} spreadsheetId=${spreadsheetId ?? "null"} url=${spreadsheetUrl ?? "null"}`,
    );
    if (!spreadsheetId || !spreadsheetUrl) {
      throw new Error("Google createSpreadsheet returned empty id/url");
    }
    const header = await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: "A1:E1",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[...SHEET_HEADER_ROW]],
      },
    });
    this.logger.log(
      `Google header update response spreadsheetId=${spreadsheetId} updatedCells=${header.data.updatedCells ?? "n/a"}`,
    );
    return { spreadsheetId, spreadsheetUrl };
  }

  async deleteSpreadsheet(
    input: DeleteSpreadsheetInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void> {
    const drive = this.driveClient(auth);
    this.logger.log(
      `Google deleteSpreadsheet request project=${input.projectId ?? "n/a"} spreadsheetId=${input.spreadsheetId}`,
    );
    try {
      await drive.files.delete({ fileId: input.spreadsheetId });
    } catch (err: unknown) {
      // Already gone — treat as success so retries stay idempotent.
      if (isGoogleNotFoundError(err)) {
        this.logger.log(
          `Google deleteSpreadsheet already absent project=${input.projectId ?? "n/a"} spreadsheetId=${input.spreadsheetId}`,
        );
        return;
      }
      throw err;
    }
    this.logger.log(
      `Google deleteSpreadsheet ok project=${input.projectId ?? "n/a"} spreadsheetId=${input.spreadsheetId}`,
    );
  }

  /** Use googleapis' OAuth2 — matches sheets/drive auth typings (v166). */
  private oauthClient(auth: SheetsGoogleAuth | undefined) {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const refreshToken = auth?.refreshToken;
    if (!clientId || !clientSecret || !refreshToken) {
      const missing = [
        !clientId ? "GOOGLE_CLIENT_ID" : null,
        !clientSecret ? "GOOGLE_CLIENT_SECRET" : null,
        !refreshToken ? "owner googleRefreshToken" : null,
      ].filter(Boolean);
      throw new Error(
        `SHEETS_ADAPTER=google missing credentials: ${missing.join(", ")}`,
      );
    }
    const client = new google.auth.OAuth2(clientId, clientSecret);
    client.setCredentials({ refresh_token: refreshToken });
    return client;
  }

  private sheetsClient(auth?: SheetsGoogleAuth) {
    return google.sheets({ version: "v4", auth: this.oauthClient(auth) });
  }

  private driveClient(auth?: SheetsGoogleAuth) {
    return google.drive({ version: "v3", auth: this.oauthClient(auth) });
  }
}

/** gaxios / googleapis — HTTP 404 on Drive file already deleted. */
function isGoogleNotFoundError(err: unknown): boolean {
  if (err == null || typeof err !== "object") {
    return false;
  }
  const e = err as {
    code?: number | string;
    response?: { status?: number };
  };
  return e.code === 404 || e.code === "404" || e.response?.status === 404;
}
