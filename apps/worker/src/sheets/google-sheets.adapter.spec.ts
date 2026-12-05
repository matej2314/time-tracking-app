import { jest } from "@jest/globals";
import { asProjectId, asTrackingId } from "@time-tracking/shared";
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

const ownerAuth = { refreshToken: "refresh" };

describe("google_sheets_adapter", () => {
  beforeEach(() => {
    appendMock.mockClear();
    createMock.mockClear();
    updateMock.mockClear();
    deleteMock.mockClear();
    process.env.GOOGLE_CLIENT_ID = "client";
    process.env.GOOGLE_CLIENT_SECRET = "secret";
    delete process.env.GOOGLE_REFRESH_TOKEN;
    lastRefreshToken = undefined;
  });

  it("createSpreadsheet uses per-call auth refresh token", async () => {
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    const result = await adapter.createSpreadsheet(
      {
        projectId: asProjectId("33333333-3333-4333-8333-333333333333"),
        projectName: "Demo",
      },
      ownerAuth,
    );

    expect(result.spreadsheetId).toBe("sheet-created");
    expect(lastRefreshToken).toBe("refresh");
    expect(createMock).toHaveBeenCalled();
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        spreadsheetId: "sheet-created",
        range: "A1:E1",
        requestBody: { values: [[...SHEET_HEADER_ROW]] },
      }),
    );
  });

  it("throws when owner refresh token is missing", async () => {
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    await expect(
      adapter.createSpreadsheet({
        projectId: asProjectId("33333333-3333-4333-8333-333333333333"),
        projectName: "Demo",
      }),
    ).rejects.toThrow(/owner googleRefreshToken/);
  });

  it("appendSessionRow sends presentation columns not raw duration ms", async () => {
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    await adapter.appendSessionRow(
      {
        trackingId: asTrackingId("55555555-5555-4555-8555-555555555555"),
        projectId: asProjectId("33333333-3333-4333-8333-333333333333"),
        spreadsheetId: "sheet-1",
        projectName: "Demo",
        employerName: "Acme",
        startedAt: "2026-01-01T10:00:00.000Z",
        stoppedAt: "2026-01-01T11:00:00.000Z",
        workDurationMs: 3_600_000,
      },
      ownerAuth,
    );

    expect(appendMock).toHaveBeenCalled();
    expect(lastRefreshToken).toBe("refresh");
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
    await adapter.deleteSpreadsheet(
      {
        projectId: asProjectId("33333333-3333-4333-8333-333333333333"),
        spreadsheetId: "sheet-1",
      },
      ownerAuth,
    );
    expect(lastRefreshToken).toBe("refresh");
    expect(deleteMock).toHaveBeenCalledWith({ fileId: "sheet-1" });
  });

  it("deleteSpreadsheet treats Drive 404 as success", async () => {
    deleteMock.mockRejectedValueOnce(
      Object.assign(new Error("Not Found"), { code: 404 }),
    );
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    await expect(
      adapter.deleteSpreadsheet({ spreadsheetId: "already-gone" }, ownerAuth),
    ).resolves.toBeUndefined();
  });
});
