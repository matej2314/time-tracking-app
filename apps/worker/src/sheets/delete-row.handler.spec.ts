import { jest } from "@jest/globals";
import { DeleteRowHandler } from "./delete-row.handler";
import { MockSheetsAdapter } from "./mock-sheets.adapter";

const USER_ID = "11111111-1111-4111-8111-111111111111";

describe("delete_row_handler", () => {
  it("calls deleteSessionRow for existing sheet", async () => {
    const trackingId = "55555555-5555-4555-8555-555555555555";
    const spreadsheetId = "mock-sheet";
    const prisma = {
      sheet: {
        findFirst: jest.fn(async () => ({
          id: "44444444-4444-4444-8444-444444444444",
          spreadsheetId,
          userId: USER_ID,
        })),
      },
      user: { findUnique: jest.fn(async () => ({ googleRefreshToken: null })) },
    };

    const mock = new MockSheetsAdapter();
    const handler = new DeleteRowHandler(prisma as never, mock);
    await handler.handle({ trackingId, spreadsheetId });

    expect(mock.deletedRows).toHaveLength(1);
    expect(mock.deletedRows[0]).toEqual({ trackingId, spreadsheetId });
  });

  it("drops job when sheet is missing", async () => {
    const deleteSessionRow = jest.fn(async () => undefined);
    const prisma = {
      sheet: {
        findFirst: jest.fn(async () => null),
      },
    };
    const handler = new DeleteRowHandler(
      prisma as never,
      {
        deleteSessionRow,
        appendSessionRow: jest.fn(),
        updateSessionRow: jest.fn(),
        createSpreadsheet: jest.fn(),
        deleteSpreadsheet: jest.fn(),
      } as never,
    );

    await expect(
      handler.handle({
        trackingId: "55555555-5555-4555-8555-555555555555",
        spreadsheetId: "gone",
      }),
    ).resolves.toBeUndefined();
    expect(deleteSessionRow).not.toHaveBeenCalled();
  });
});
