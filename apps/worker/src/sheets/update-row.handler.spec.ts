import { jest } from "@jest/globals";
import { UpdateRowHandler } from "./update-row.handler";
import { MockSheetsAdapter } from "./mock-sheets.adapter";

const USER_ID = "11111111-1111-4111-8111-111111111111";

describe("update_row_handler", () => {
  it("calls updateSessionRow and marks tracking synced", async () => {
    const trackingId = "55555555-5555-4555-8555-555555555555";
    const projectId = "33333333-3333-4333-8333-333333333333";
    const sheetId = "44444444-4444-4444-8444-444444444444";
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const stoppedAt = new Date("2026-01-01T11:00:00.000Z");
    let isSynced = false;
    let sheetSyncedAt: Date | null = null;

    const prisma = {
      tracking: {
        findUnique: jest.fn(async () => ({
          id: trackingId,
          userId: USER_ID,
          projectId,
          startedAt,
          stoppedAt,
          intervals: [{ type: "work", startedAt, endedAt: stoppedAt }],
          project: {
            name: "Demo",
            employer: { name: "Acme", isSystem: false },
            sheet: {
              id: sheetId,
              spreadsheetId: "mock-sheet",
              spreadsheetUrl: "https://example.invalid/s",
            },
          },
        })),
        update: jest.fn(async ({ data }: { data: { isSynced: boolean } }) => {
          isSynced = data.isSynced;
          return { id: trackingId, isSynced };
        }),
      },
      user: { findUnique: jest.fn(async () => ({ googleRefreshToken: null })) },
      sheet: {
        update: jest.fn(async ({ data }: { data: { syncedAt: Date } }) => {
          sheetSyncedAt = data.syncedAt;
          return { id: sheetId, syncedAt: sheetSyncedAt };
        }),
      },
      $transaction: jest.fn(async (ops: Promise<unknown>[]) =>
        Promise.all(ops),
      ),
    };

    const mock = new MockSheetsAdapter();
    const handler = new UpdateRowHandler(prisma as never, mock);
    await handler.handle({ trackingId });

    expect(mock.updated).toHaveLength(1);
    expect(mock.updated[0]?.trackingId).toBe(trackingId);
    expect(mock.updated[0]?.spreadsheetId).toBe("mock-sheet");
    expect(isSynced).toBe(true);
    expect(sheetSyncedAt).toBeInstanceOf(Date);
    expect(prisma.$transaction).toHaveBeenCalled();
  });

  it("drops job when tracking is missing", async () => {
    const updateSessionRow = jest.fn(async () => undefined);
    const prisma = {
      tracking: {
        findUnique: jest.fn(async () => null),
      },
    };
    const handler = new UpdateRowHandler(
      prisma as never,
      {
        updateSessionRow,
        appendSessionRow: jest.fn(),
        deleteSessionRow: jest.fn(),
        createSpreadsheet: jest.fn(),
        deleteSpreadsheet: jest.fn(),
      } as never,
    );

    await expect(
      handler.handle({ trackingId: "55555555-5555-4555-8555-555555555555" }),
    ).resolves.toBeUndefined();
    expect(updateSessionRow).not.toHaveBeenCalled();
  });
});
