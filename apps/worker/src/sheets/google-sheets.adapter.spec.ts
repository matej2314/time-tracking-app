import { jest } from "@jest/globals";
import { asProjectId, asTrackingId } from "@time-tracking/shared";
import { readGoogleRefreshToken } from "../config/read-google-refresh-token";
import { SHEET_HEADER_ROW } from "./sheet-display";

const appendMock = jest.fn(async () => ({ data: {} }));
const createMock = jest.fn(async () => ({
  data: {
    spreadsheetId: "sheet-created",
    spreadsheetUrl: "https://example.invalid/s/sheet-created",
  },
}));
const updateMock = jest.fn(async () => ({ data: {} }));
const deleteMock = jest.fn(async () => ({ data: {} }));

let lastRefreshToken: string | undefined;

class FakeOAuth2 {
  setCredentials(creds: { refresh_token: string }): void {
    lastRefreshToken = creds.refresh_token;
  }
}

jest.unstable_mockModule("googleapis", () => ({
  google: {
    auth: { OAuth2: FakeOAuth2 },
    sheets: () => ({
      spreadsheets: {
        create: createMock,
        values: {
          append: appendMock,
          update: updateMock,
        },
      },
    }),
    drive: () => ({
      files: {
        delete: deleteMock,
      },
    }),
  },
}));

describe("google_sheets_adapter", () => {
  beforeEach(() => {
    appendMock.mockClear();
    createMock.mockClear();
    updateMock.mockClear();
    deleteMock.mockClear();
    process.env.GOOGLE_CLIENT_ID = "client";
    process.env.GOOGLE_CLIENT_SECRET = "secret";
    process.env.GOOGLE_REFRESH_TOKEN = "refresh";
    lastRefreshToken = undefined;
  });

  it("createSpreadsheet writes header row via values.update", async () => {
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    const result = await adapter.createSpreadsheet({
      projectId: asProjectId("33333333-3333-4333-8333-333333333333"),
      projectName: "Demo",
    });

    expect(result.spreadsheetId).toBe("sheet-created");
    expect(lastRefreshToken).toBe(
      readGoogleRefreshToken() ?? process.env.GOOGLE_REFRESH_TOKEN,
    );
    expect(createMock).toHaveBeenCalled();
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        spreadsheetId: "sheet-created",
        range: "A1:E1",
        requestBody: { values: [[...SHEET_HEADER_ROW]] },
      }),
    );
  });

  it("appendSessionRow sends presentation columns not raw duration ms", async () => {
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    await adapter.appendSessionRow({
      trackingId: asTrackingId("55555555-5555-4555-8555-555555555555"),
      projectId: asProjectId("33333333-3333-4333-8333-333333333333"),
      spreadsheetId: "sheet-1",
      projectName: "Demo",
      employerName: "Acme",
      startedAt: "2026-01-01T10:00:00.000Z",
      stoppedAt: "2026-01-01T11:00:00.000Z",
      workDurationMs: 3_600_000,
    });

    expect(appendMock).toHaveBeenCalled();
    const call = appendMock.mock.calls[0]?.[0] as {
      requestBody: { values: string[][] };
    };
    const row = call.requestBody.values[0]!;
    expect(row).toHaveLength(5);
    expect(row[0]).toBe("Demo");
    expect(row[1]).toBe("Acme");
    expect(row[4]).toBe("01:00:00");
    expect(row[4]).not.toBe("3600000");
  });

  it("deleteSpreadsheet calls drive.files.delete", async () => {
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    await adapter.deleteSpreadsheet({
      projectId: asProjectId("33333333-3333-4333-8333-333333333333"),
      spreadsheetId: "sheet-1",
    });
    expect(deleteMock).toHaveBeenCalledWith({ fileId: "sheet-1" });
  });

  it("deleteSpreadsheet treats Drive 404 as success", async () => {
    deleteMock.mockRejectedValueOnce(
      Object.assign(new Error("Not Found"), { code: 404 }),
    );
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    await expect(
      adapter.deleteSpreadsheet({ spreadsheetId: "already-gone" }),
    ).resolves.toBeUndefined();
  });
});
