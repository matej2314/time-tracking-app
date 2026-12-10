import { jest } from "@jest/globals";
import { asProjectId, asTrackingId } from "@time-tracking/shared";
import { SHEET_HEADER_ROW } from "./sheet-display";

const appendMock = jest.fn(async () => ({ data: {} }));
const createMock = jest.fn(async () => ({
  data: {
    spreadsheetId: "sheet-created",
    spreadsheetUrl: "https://example.invalid/s/sheet-created",
    sheets: [{ properties: { sheetId: 0 } }],
  },
}));
const updateMock = jest.fn(async () => ({ data: {} }));
const getValuesMock = jest.fn(async () => ({
  data: { values: [] as string[][] },
}));
const getSpreadsheetMock = jest.fn(async () => ({
  data: { sheets: [{ properties: { sheetId: 42 } }] },
}));
const batchUpdateMock = jest.fn(async () => ({ data: {} }));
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
        get: getSpreadsheetMock,
        batchUpdate: batchUpdateMock,
        values: {
          append: appendMock,
          update: updateMock,
          get: getValuesMock,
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
const trackingId = asTrackingId("55555555-5555-4555-8555-555555555555");
const projectId = asProjectId("33333333-3333-4333-8333-333333333333");

const sampleRow = {
  trackingId,
  projectId,
  spreadsheetId: "sheet-1",
  projectName: "Demo",
  employerName: "Acme",
  taskName: "Feature",
  startedAt: "2026-01-01T10:00:00.000Z",
  stoppedAt: "2026-01-01T11:00:00.000Z",
  workDurationMs: 3_600_000,
};

describe("google_sheets_adapter", () => {
  beforeEach(() => {
    appendMock.mockClear();
    createMock.mockClear();
    updateMock.mockClear();
    getValuesMock.mockClear();
    getSpreadsheetMock.mockClear();
    batchUpdateMock.mockClear();
    deleteMock.mockClear();
    process.env.GOOGLE_CLIENT_ID = "client";
    process.env.GOOGLE_CLIENT_SECRET = "secret";
    delete process.env.GOOGLE_REFRESH_TOKEN;
    lastRefreshToken = undefined;
  });

  it("createSpreadsheet uses A1:G1 header, hides column A, uses per-call auth", async () => {
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    const result = await adapter.createSpreadsheet(
      {
        projectId,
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
        range: "A1:G1",
        requestBody: { values: [[...SHEET_HEADER_ROW]] },
      }),
    );
    expect(batchUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        spreadsheetId: "sheet-created",
        requestBody: {
          requests: [
            {
              updateDimensionProperties: {
                range: {
                  sheetId: 0,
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
      }),
    );
  });

  it("throws when owner refresh token is missing", async () => {
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    await expect(
      adapter.createSpreadsheet({
        projectId,
        projectName: "Demo",
      }),
    ).rejects.toThrow(/owner googleRefreshToken/);
  });

  it("appendSessionRow writes via values.update on next A:G row (no append)", async () => {
    getValuesMock.mockResolvedValueOnce({
      data: { values: [["Tracking.id"]] },
    });
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    await adapter.appendSessionRow(sampleRow, ownerAuth);

    expect(appendMock).not.toHaveBeenCalled();
    expect(lastRefreshToken).toBe("refresh");
    expect(getValuesMock).toHaveBeenCalledWith(
      expect.objectContaining({
        spreadsheetId: "sheet-1",
        range: "A:A",
      }),
    );
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        spreadsheetId: "sheet-1",
        range: "A2:G2",
        valueInputOption: "USER_ENTERED",
      }),
    );
    const call = updateMock.mock.calls[0]?.[0] as {
      requestBody: { values: string[][] };
    };
    const row = call.requestBody.values[0]!;
    expect(row).toHaveLength(7);
    expect(row[0]).toBe(trackingId);
    expect(row[1]).toBe("Demo");
    expect(row[2]).toBe("Acme");
    expect(row[3]).toBe("Feature");
    expect(row[6]).toBe("01:00:00");
    expect(row[6]).not.toBe("3600000");
  });

  it("appendSessionRow targets row after last occupied A cell", async () => {
    getValuesMock.mockResolvedValueOnce({
      data: {
        values: [["Tracking.id"], ["id-1"], ["id-2"]],
      },
    });
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    await adapter.appendSessionRow(sampleRow, ownerAuth);

    expect(appendMock).not.toHaveBeenCalled();
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({ range: "A4:G4" }),
    );
  });

  it("updateSessionRow updates existing row by Tracking.id", async () => {
    getValuesMock.mockResolvedValueOnce({
      data: {
        values: [["Tracking.id"], [trackingId], ["other-id"]],
      },
    });
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    await adapter.updateSessionRow(sampleRow, ownerAuth);

    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        spreadsheetId: "sheet-1",
        range: "A2:G2",
      }),
    );
    expect(appendMock).not.toHaveBeenCalled();
  });

  it("updateSessionRow falls back to appendSessionRow without values.append", async () => {
    getValuesMock
      .mockResolvedValueOnce({ data: { values: [["Tracking.id"]] } })
      .mockResolvedValueOnce({ data: { values: [["Tracking.id"]] } });
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    await adapter.updateSessionRow(sampleRow, ownerAuth);

    expect(appendMock).not.toHaveBeenCalled();
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        spreadsheetId: "sheet-1",
        range: "A2:G2",
      }),
    );
  });

  it("deleteSessionRow deletes row by Tracking.id", async () => {
    getValuesMock.mockResolvedValueOnce({
      data: {
        values: [["Tracking.id"], ["other"], [trackingId]],
      },
    });
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    await adapter.deleteSessionRow(
      { trackingId, spreadsheetId: "sheet-1" },
      ownerAuth,
    );

    expect(getSpreadsheetMock).toHaveBeenCalledWith(
      expect.objectContaining({
        spreadsheetId: "sheet-1",
        fields: "sheets.properties.sheetId",
      }),
    );
    expect(batchUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        spreadsheetId: "sheet-1",
        requestBody: {
          requests: [
            {
              deleteDimension: {
                range: {
                  sheetId: 42,
                  dimension: "ROWS",
                  startIndex: 2,
                  endIndex: 3,
                },
              },
            },
          ],
        },
      }),
    );
  });

  it("deleteSessionRow is no-op when Tracking.id is missing", async () => {
    getValuesMock.mockResolvedValueOnce({
      data: { values: [["Tracking.id"]] },
    });
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    await adapter.deleteSessionRow(
      { trackingId, spreadsheetId: "sheet-1" },
      ownerAuth,
    );
    expect(batchUpdateMock).not.toHaveBeenCalled();
  });

  it("deleteSpreadsheet calls drive.files.delete", async () => {
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    await adapter.deleteSpreadsheet(
      {
        projectId,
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

  it("updateSpreadsheetTitle batchUpdates properties.title", async () => {
    const { GoogleSheetsAdapter } = await import("./google-sheets.adapter");
    const adapter = new GoogleSheetsAdapter();
    await adapter.updateSpreadsheetTitle(
      { spreadsheetId: "sheet-1", title: "Renamed" },
      ownerAuth,
    );
    expect(lastRefreshToken).toBe("refresh");
    expect(batchUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        spreadsheetId: "sheet-1",
        requestBody: {
          requests: [
            {
              updateSpreadsheetProperties: {
                properties: { title: "Renamed" },
                fields: "title",
              },
            },
          ],
        },
      }),
    );
  });
});
