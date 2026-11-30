import { jest } from "@jest/globals";
import { SyncRowHandler } from "./sync-row.handler";
import { MockSheetsAdapter } from "../sheets/mock-sheets.adapter";

describe("worker_sync_row_calls_mock_adapter_and_marks_synced", () => {
  it("calls mock adapter and marks synced", async () => {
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
        update: jest.fn(async ({ data }: { data: { syncedAt: Date } }) => {
          sheetSyncedAt = data.syncedAt;
          return { id: sheetId, syncedAt: sheetSyncedAt };
        }),
      },
      $transaction: jest.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    };

    const mock = new MockSheetsAdapter();
    const handler = new SyncRowHandler(prisma as never, mock);
    await handler.handle({ trackingId });

    expect(mock.appended).toHaveLength(1);
    expect(mock.appended[0]?.spreadsheetId).toBe("mock-sheet");
    expect(mock.appended[0]?.projectName).toBe("Demo");
    expect(mock.appended[0]?.employerName).toBe("Acme");
    expect(isSynced).toBe(true);
    expect(sheetSyncedAt).toBeInstanceOf(Date);

    await handler.handle({ trackingId });
    expect(mock.appended).toHaveLength(1);
  });
});

describe("sync_row_adapter_failure_leaves_isSynced_false", () => {
  it("does not mark synced when append throws", async () => {
    const trackingId = "55555555-5555-4555-8555-555555555555";
    const projectId = "33333333-3333-4333-8333-333333333333";
    const sheetId = "44444444-4444-4444-8444-444444444444";
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const stoppedAt = new Date("2026-01-01T11:00:00.000Z");
    let isSynced = false;

    const prisma = {
      tracking: {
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
              spreadsheetId: "sheet-1",
              spreadsheetUrl: "https://example.invalid/s",
            },
          },
        })),
        update: jest.fn(async ({ data }: { data: { isSynced: boolean } }) => {
          isSynced = data.isSynced;
          return { id: trackingId, isSynced };
        }),
      },
      sheet: { update: jest.fn() },
      $transaction: jest.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    };

    const handler = new SyncRowHandler(prisma as never, {
      appendSessionRow: jest.fn(async () => {
        throw new Error("Google unavailable");
      }),
      createSpreadsheet: jest.fn(),
      deleteSpreadsheet: jest.fn(),
    } as never);

    await expect(handler.handle({ trackingId })).rejects.toThrow(
      "Google unavailable",
    );
    expect(isSynced).toBe(false);
  });
});
