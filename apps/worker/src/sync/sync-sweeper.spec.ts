import { jest } from "@jest/globals";
import { Logger } from "@nestjs/common";
import { SyncSweeper } from "./sync-sweeper";
import { MockSheetsAdapter } from "../sheets/mock-sheets.adapter";
import { SyncRowHandler } from "./sync-row.handler";

const USER_ID = "11111111-1111-4111-8111-111111111111";

describe("sweeper_invokes_handler_for_unsynced_stopped", () => {
  it("calls handler for stopped unsynced tracking", async () => {
    const trackingId = "55555555-5555-4555-8555-555555555555";
    const projectId = "33333333-3333-4333-8333-333333333333";
    const sheetId = "44444444-4444-4444-8444-444444444444";
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const stoppedAt = new Date("2026-01-01T11:00:00.000Z");

    let isSynced = false;
    const prisma = {
      tracking: {
        findMany: jest.fn(async () => [{ id: trackingId }]),
        findUnique: jest.fn(async () => ({
          id: trackingId,
          userId: USER_ID,
          projectId,
          startedAt,
          stoppedAt,
          isSynced,
          intervals: [{ type: "work", startedAt, endedAt: stoppedAt }],
          project: {
            name: "Demo",
            employer: { name: "Acme" },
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
      sheet: {
        update: jest.fn(async ({ data }: { data: { syncedAt: Date } }) => ({
          id: sheetId,
          syncedAt: data.syncedAt,
        })),
      },
      $transaction: jest.fn(async (ops: Promise<unknown>[]) =>
        Promise.all(ops),
      ),
    };

    const mock = new MockSheetsAdapter();
    const handler = new SyncRowHandler(prisma as never, mock);
    const sweeper = new SyncSweeper(prisma as never, handler);

    const attempted = await sweeper.sweepUnsynced();

    expect(attempted).toBe(1);
    expect(mock.appended).toHaveLength(1);
    expect(mock.appended[0]?.projectName).toBe("Demo");
    expect(isSynced).toBe(true);
  });
});

describe("sweeper_continues_after_one_row_failure", () => {
  it("attempts both rows and syncs the second after first fails", async () => {
    const failId = "55555555-5555-4555-8555-555555555551";
    const okId = "55555555-5555-4555-8555-555555555552";
    const projectId = "33333333-3333-4333-8333-333333333333";
    const sheetId = "44444444-4444-4444-8444-444444444444";
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const stoppedAt = new Date("2026-01-01T11:00:00.000Z");
    let okSynced = false;

    const prisma = {
      tracking: {
        findMany: jest.fn(async () => [{ id: failId }, { id: okId }]),
        findUnique: jest.fn(async ({ where }: { where: { id: string } }) => {
          if (where.id === failId) {
            return {
              id: failId,
              userId: USER_ID,
              projectId,
              startedAt,
              stoppedAt,
              isSynced: false,
              intervals: [{ type: "work", startedAt, endedAt: stoppedAt }],
              project: {
                name: "Fail",
                employer: { name: "Acme" },
                sheet: null,
              },
            };
          }
          return {
            id: okId,
            userId: USER_ID,
            projectId,
            startedAt,
            stoppedAt,
            isSynced: okSynced,
            intervals: [{ type: "work", startedAt, endedAt: stoppedAt }],
            project: {
              name: "Ok",
              employer: { name: "Acme" },
              sheet: {
                id: sheetId,
                spreadsheetId: "mock-sheet",
                spreadsheetUrl: "https://example.invalid/s",
              },
            },
          };
        }),
        update: jest.fn(async ({ data }: { data: { isSynced: boolean } }) => {
          okSynced = data.isSynced;
          return { id: okId, isSynced: okSynced };
        }),
      },
      sheet: {
        update: jest.fn(async ({ data }: { data: { syncedAt: Date } }) => ({
          id: sheetId,
          syncedAt: data.syncedAt,
        })),
      },
      $transaction: jest.fn(async (ops: Promise<unknown>[]) =>
        Promise.all(ops),
      ),
    };

    const mock = new MockSheetsAdapter();
    const handler = new SyncRowHandler(prisma as never, mock);
    const sweeper = new SyncSweeper(prisma as never, handler);
    const errorSpy = jest
      .spyOn(Logger.prototype, "error")
      .mockImplementation(() => undefined);

    try {
      const attempted = await sweeper.sweepUnsynced();

      expect(attempted).toBe(2);
      expect(mock.appended).toHaveLength(1);
      expect(mock.appended[0]?.projectName).toBe("Ok");
      expect(okSynced).toBe(true);
      expect(errorSpy).toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });
});

describe("sweeper_skips_already_synced", () => {
  it("does not append when handler finds isSynced true", async () => {
    const trackingId = "55555555-5555-4555-8555-555555555555";
    const projectId = "33333333-3333-4333-8333-333333333333";
    const sheetId = "44444444-4444-4444-8444-444444444444";
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const stoppedAt = new Date("2026-01-01T11:00:00.000Z");

    const appendSessionRow = jest.fn(async () => undefined);
    const prisma = {
      tracking: {
        findMany: jest.fn(async () => [{ id: trackingId }]),
        findUnique: jest.fn(async () => ({
          id: trackingId,
          userId: USER_ID,
          projectId,
          startedAt,
          stoppedAt,
          isSynced: true,
          intervals: [{ type: "work", startedAt, endedAt: stoppedAt }],
          project: {
            name: "Demo",
            employer: { name: "Acme" },
            sheet: {
              id: sheetId,
              spreadsheetId: "mock-sheet",
              spreadsheetUrl: "https://example.invalid/s",
            },
          },
        })),
      },
    };

    const handler = new SyncRowHandler(
      prisma as never,
      {
        appendSessionRow,
        createSpreadsheet: jest.fn(),
        updateSessionRow: jest.fn(),
        deleteSessionRow: jest.fn(),
        deleteSpreadsheet: jest.fn(),
      } as never,
    );
    const sweeper = new SyncSweeper(prisma as never, handler);

    const attempted = await sweeper.sweepUnsynced();

    expect(attempted).toBe(1);
    expect(appendSessionRow).not.toHaveBeenCalled();
  });
});
