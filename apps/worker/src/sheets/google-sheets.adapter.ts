import { Injectable, Logger } from "@nestjs/common";
import { google } from "googleapis";
import { sessionRowValues, SHEET_HEADER_ROW } from "./sheet-display";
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
export class GoogleSheetsAdapter implements SheetsPort {
  private readonly logger = new Logger(GoogleSheetsAdapter.name);

  async appendSessionRow(
    input: AppendSessionRowInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void> {
    const sheets = this.sheetsClient(auth);
    const occupied = await sheets.spreadsheets.values.get({
      spreadsheetId: input.spreadsheetId,
      range: "A:A",
    });
    const nextRow = (occupied.data.values?.length ?? 0) + 1;
    const range = `A${nextRow}:F${nextRow}`;
    this.logger.log(
      `Google appendSessionRow (update) tracking=${input.trackingId} spreadsheetId=${input.spreadsheetId} range=${range}`,
    );
    const response = await sheets.spreadsheets.values.update({
      spreadsheetId: input.spreadsheetId,
      range,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [sessionRowValues({ ...input, trackingId: input.trackingId })],
      },
    });
    this.logger.log(
      `Google appendSessionRow response tracking=${input.trackingId} updatedRange=${response.data.updatedRange ?? "n/a"} updatedRows=${response.data.updatedRows ?? "n/a"}`,
    );
  }

  async updateSessionRow(
    input: UpdateSessionRowInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void> {
    const sheets = this.sheetsClient(auth);
    const rowIndex = await this.findRowIndexByTrackingId(
      sheets,
      input.spreadsheetId,
      input.trackingId,
    );
    if (rowIndex === null) {
      await this.appendSessionRow(input, auth);
      return;
    }
    const range = `A${rowIndex + 1}:F${rowIndex + 1}`;
    this.logger.log(
      `Google updateSessionRow request tracking=${input.trackingId} spreadsheetId=${input.spreadsheetId} range=${range}`,
    );
    await sheets.spreadsheets.values.update({
      spreadsheetId: input.spreadsheetId,
      range,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [sessionRowValues({ ...input, trackingId: input.trackingId })],
      },
    });
  }

  async deleteSessionRow(
    input: DeleteSessionRowInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void> {
    const sheets = this.sheetsClient(auth);
    const rowIndex = await this.findRowIndexByTrackingId(
      sheets,
      input.spreadsheetId,
      input.trackingId,
    );
    if (rowIndex === null) {
      this.logger.log(
        `Google deleteSessionRow skip — tracking=${input.trackingId} not found in spreadsheetId=${input.spreadsheetId}`,
      );
      return;
    }
    const meta = await sheets.spreadsheets.get({
      spreadsheetId: input.spreadsheetId,
      fields: "sheets.properties.sheetId",
    });
    const sheetId = meta.data.sheets?.[0]?.properties?.sheetId ?? 0;
    this.logger.log(
      `Google deleteSessionRow request tracking=${input.trackingId} spreadsheetId=${input.spreadsheetId} rowIndex=${rowIndex} sheetId=${sheetId}`,
    );
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: input.spreadsheetId,
      requestBody: {
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: "ROWS",
                startIndex: rowIndex,
                endIndex: rowIndex + 1,
              },
            },
          },
        ],
      },
    });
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
      range: "A1:F1",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[...SHEET_HEADER_ROW]],
      },
    });
    this.logger.log(
      `Google header update response spreadsheetId=${spreadsheetId} updatedCells=${header.data.updatedCells ?? "n/a"}`,
    );
    const sheetId = created.data.sheets?.[0]?.properties?.sheetId ?? 0;
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            updateDimensionProperties: {
              range: {
                sheetId,
                dimension: "COLUMNS",
                startIndex: 0,
                endIndex: 1,
              },
              properties: { hiddenByUser: true },
              fields: "hiddenByUser",
            },
          },
        ],
      },
    });
    this.logger.log(
      `Google hide Tracking.id column spreadsheetId=${spreadsheetId} sheetId=${sheetId}`,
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

  async updateSpreadsheetTitle(
    input: UpdateSpreadsheetTitleInput,
    auth?: SheetsGoogleAuth,
  ): Promise<void> {
    const sheets = this.sheetsClient(auth);
    this.logger.log(
      `Google updateSpreadsheetTitle request spreadsheetId=${input.spreadsheetId} title=${input.title}`,
    );
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: input.spreadsheetId,
      requestBody: {
        requests: [
          {
            updateSpreadsheetProperties: {
              properties: { title: input.title },
              fields: "title",
            },
          },
        ],
      },
    });
    this.logger.log(
      `Google updateSpreadsheetTitle ok spreadsheetId=${input.spreadsheetId}`,
    );
  }

  private async findRowIndexByTrackingId(
    sheets: ReturnType<GoogleSheetsAdapter["sheetsClient"]>,
    spreadsheetId: string,
    trackingId: string,
  ): Promise<number | null> {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "A:A",
    });
    const rows = res.data.values ?? [];
    for (let i = 1; i < rows.length; i += 1) {
      if (rows[i]?.[0] === trackingId) return i;
    }
    return null;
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
