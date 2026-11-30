import { jest } from "@jest/globals";
import { SyncSweeper } from "./sync-sweeper";
import { MockSheetsAdapter } from "../sheets/mock-sheets.adapter";
import { SyncRowHandler } from "./sync-row.handler";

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
      $transaction: jest.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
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

    const handler = new SyncRowHandler(prisma as never, {
      appendSessionRow,
      createSpreadsheet: jest.fn(),
      deleteSpreadsheet: jest.fn(),
    } as never);
    const sweeper = new SyncSweeper(prisma as never, handler);

    const attempted = await sweeper.sweepUnsynced();

    expect(attempted).toBe(1);
    expect(appendSessionRow).not.toHaveBeenCalled();
  });
});
