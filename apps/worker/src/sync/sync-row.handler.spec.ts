import { jest } from "@jest/globals";
import {
  encryptGoogleRefreshToken,
  ENV_GOOGLE_TOKEN_ENCRYPTION_KEY,
} from "@time-tracking/shared/crypto";
import { SyncRowHandler } from "./sync-row.handler";
import { MockSheetsAdapter } from "../sheets/mock-sheets.adapter";

const ENC_KEY = Buffer.alloc(32, 9).toString("base64");
const OWNER_TOKEN = "owner-refresh";
const OWNER_CIPHER = encryptGoogleRefreshToken(OWNER_TOKEN, ENC_KEY);
const USER_ID = "11111111-1111-4111-8111-111111111111";

function userWithToken() {
  return {
    findUnique: jest.fn(async () => ({
      googleRefreshToken: OWNER_CIPHER,
    })),
  };
}

function withGoogleAdapterEnv(run: () => Promise<void>): Promise<void> {
  const previousKey = process.env[ENV_GOOGLE_TOKEN_ENCRYPTION_KEY];
  const previousAdapter = process.env.SHEETS_ADAPTER;
  process.env.SHEETS_ADAPTER = "google";
  process.env[ENV_GOOGLE_TOKEN_ENCRYPTION_KEY] = ENC_KEY;
  return run().finally(() => {
    if (previousAdapter === undefined) {
      delete process.env.SHEETS_ADAPTER;
    } else {
      process.env.SHEETS_ADAPTER = previousAdapter;
    }
    if (previousKey === undefined) {
      delete process.env[ENV_GOOGLE_TOKEN_ENCRYPTION_KEY];
    } else {
      process.env[ENV_GOOGLE_TOKEN_ENCRYPTION_KEY] = previousKey;
    }
  });
}

describe("worker_sync_row_calls_mock_adapter_and_marks_synced", () => {
  it("calls mock adapter and marks synced without owner token", async () => {
    const trackingId = "55555555-5555-4555-8555-555555555555";
    const projectId = "33333333-3333-4333-8333-333333333333";
    const sheetId = "44444444-4444-4444-8444-444444444444";
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const stoppedAt = new Date("2026-01-01T11:00:00.000Z");

    let isSynced = false;
    let sheetSyncedAt: Date | null = null;
    const findUniqueUser = jest.fn(async () => ({ googleRefreshToken: null }));

    const prisma = {
      tracking: {
        findUnique: jest.fn(async () => ({
          id: trackingId,
          userId: USER_ID,
          projectId,
          startedAt,
          stoppedAt,
          isSynced,
          intervals: [
            { type: "work", startedAt, endedAt: stoppedAt, task: null },
          ],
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
      user: { findUnique: findUniqueUser },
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
    const handler = new SyncRowHandler(prisma as never, mock);
    await handler.handle({ trackingId });

    expect(findUniqueUser).not.toHaveBeenCalled();
    expect(mock.appended).toHaveLength(1);
    expect(mock.appended[0]?.spreadsheetId).toBe("mock-sheet");
    expect(mock.appended[0]?.projectName).toBe("Demo");
    expect(mock.appended[0]?.employerName).toBe("Acme");
    expect(mock.appended[0]?.taskName).toBe("");
    expect(isSynced).toBe(true);
    expect(sheetSyncedAt).toBeInstanceOf(Date);

    await handler.handle({ trackingId });
    expect(mock.appended).toHaveLength(1);
  });

  it("writes taskName from first work interval task", async () => {
    const trackingId = "55555555-5555-4555-8555-555555555560";
    const projectId = "33333333-3333-4333-8333-333333333340";
    const sheetId = "44444444-4444-4444-8444-444444444460";
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const stoppedAt = new Date("2026-01-01T11:00:00.000Z");
    const prisma = {
      tracking: {
        findUnique: jest.fn(async () => ({
          id: trackingId,
          userId: USER_ID,
          projectId,
          startedAt,
          stoppedAt,
          isSynced: false,
          intervals: [
            {
              type: "work",
              startedAt,
              endedAt: stoppedAt,
              task: { taskName: "Soft-deleted ok", deletedAt: new Date() },
            },
          ],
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
        update: jest.fn(async () => ({ id: trackingId, isSynced: true })),
      },
      user: { findUnique: jest.fn(async () => ({ googleRefreshToken: null })) },
      sheet: {
        update: jest.fn(async () => ({ id: sheetId, syncedAt: new Date() })),
      },
      $transaction: jest.fn(async (ops: Promise<unknown>[]) =>
        Promise.all(ops),
      ),
    };
    const mock = new MockSheetsAdapter();
    const handler = new SyncRowHandler(prisma as never, mock);
    await handler.handle({ trackingId });
    expect(mock.appended[0]?.taskName).toBe("Soft-deleted ok");
  });

  it("maps system self employer to presentation label", async () => {
    const trackingId = "55555555-5555-4555-8555-555555555556";
    const projectId = "33333333-3333-4333-8333-333333333334";
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const stoppedAt = new Date("2026-01-01T11:00:00.000Z");
    const prisma = {
      tracking: {
        findUnique: jest.fn(async () => ({
          id: trackingId,
          userId: USER_ID,
          projectId,
          startedAt,
          stoppedAt,
          isSynced: false,
          intervals: [{ type: "work", startedAt, endedAt: stoppedAt }],
          project: {
            name: "Own",
            employer: { name: "self", isSystem: true },
            sheet: {
              id: "44444444-4444-4444-8444-444444444445",
              spreadsheetId: "mock-sheet",
              spreadsheetUrl: "https://example.invalid/s",
            },
          },
        })),
        update: jest.fn(),
      },
      user: { findUnique: jest.fn(async () => ({ googleRefreshToken: null })) },
      sheet: { update: jest.fn() },
      $transaction: jest.fn(async (ops: Promise<unknown>[]) =>
        Promise.all(ops),
      ),
    };
    const mock = new MockSheetsAdapter();
    const handler = new SyncRowHandler(prisma as never, mock);
    await handler.handle({ trackingId });
    expect(mock.appended[0]?.employerName).toBe("projekt własny");
  });

  it("maps null employer to empty string", async () => {
    const trackingId = "55555555-5555-4555-8555-555555555557";
    const projectId = "33333333-3333-4333-8333-333333333335";
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const stoppedAt = new Date("2026-01-01T11:00:00.000Z");
    const prisma = {
      tracking: {
        findUnique: jest.fn(async () => ({
          id: trackingId,
          userId: USER_ID,
          projectId,
          startedAt,
          stoppedAt,
          isSynced: false,
          intervals: [{ type: "work", startedAt, endedAt: stoppedAt }],
          project: {
            name: "None",
            employer: null,
            sheet: {
              id: "44444444-4444-4444-8444-444444444446",
              spreadsheetId: "mock-sheet",
              spreadsheetUrl: "https://example.invalid/s",
            },
          },
        })),
        update: jest.fn(),
      },
      user: { findUnique: jest.fn(async () => ({ googleRefreshToken: null })) },
      sheet: { update: jest.fn() },
      $transaction: jest.fn(async (ops: Promise<unknown>[]) =>
        Promise.all(ops),
      ),
    };
    const mock = new MockSheetsAdapter();
    const handler = new SyncRowHandler(prisma as never, mock);
    await handler.handle({ trackingId });
    expect(mock.appended[0]?.employerName).toBe("");
  });

  it("passes owner auth to adapter when SHEETS_ADAPTER=google", async () => {
    await withGoogleAdapterEnv(async () => {
      const trackingId = "55555555-5555-4555-8555-555555555555";
      const projectId = "33333333-3333-4333-8333-333333333333";
      const startedAt = new Date("2026-01-01T10:00:00.000Z");
      const stoppedAt = new Date("2026-01-01T11:00:00.000Z");
      const appendSessionRow = jest.fn(async () => undefined);
      const prisma = {
        tracking: {
          findUnique: jest.fn(async () => ({
            id: trackingId,
            userId: USER_ID,
            projectId,
            startedAt,
            stoppedAt,
            isSynced: false,
            intervals: [{ type: "work", startedAt, endedAt: stoppedAt }],
            project: {
              name: "Demo",
              employer: { name: "Acme" },
              sheet: {
                id: "44444444-4444-4444-8444-444444444444",
                spreadsheetId: "mock-sheet",
                spreadsheetUrl: "https://example.invalid/s",
              },
            },
          })),
          update: jest.fn(),
        },
        user: userWithToken(),
        sheet: { update: jest.fn() },
        $transaction: jest.fn(async (ops: Promise<unknown>[]) =>
          Promise.all(ops),
        ),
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

      await handler.handle({ trackingId });
      expect(appendSessionRow).toHaveBeenCalledWith(
        expect.objectContaining({ spreadsheetId: "mock-sheet" }),
        { refreshToken: OWNER_TOKEN },
      );
    });
  });

  it("throws when google adapter and owner has no googleRefreshToken", async () => {
    await withGoogleAdapterEnv(async () => {
      const trackingId = "55555555-5555-4555-8555-555555555555";
      const projectId = "33333333-3333-4333-8333-333333333333";
      const startedAt = new Date("2026-01-01T10:00:00.000Z");
      const stoppedAt = new Date("2026-01-01T11:00:00.000Z");
      const appendSessionRow = jest.fn(async () => undefined);
      const prisma = {
        tracking: {
          findUnique: jest.fn(async () => ({
            id: trackingId,
            userId: USER_ID,
            projectId,
            startedAt,
            stoppedAt,
            isSynced: false,
            intervals: [{ type: "work", startedAt, endedAt: stoppedAt }],
            project: {
              name: "Demo",
              employer: { name: "Acme" },
              sheet: {
                id: "44444444-4444-4444-8444-444444444444",
                spreadsheetId: "mock-sheet",
                spreadsheetUrl: "https://example.invalid/s",
              },
            },
          })),
        },
        user: {
          findUnique: jest.fn(async () => ({ googleRefreshToken: null })),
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

      await expect(handler.handle({ trackingId })).rejects.toThrow(
        /Sheets credentials missing/,
      );
      expect(appendSessionRow).not.toHaveBeenCalled();
    });
  });
});

describe("sync_row_missing_tracking_drops_job", () => {
  it("returns without append when tracking is gone", async () => {
    const appendSessionRow = jest.fn(async () => undefined);
    const prisma = {
      tracking: {
        findUnique: jest.fn(async () => null),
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

    await expect(
      handler.handle({ trackingId: "55555555-5555-4555-8555-555555555555" }),
    ).resolves.toBeUndefined();
    expect(appendSessionRow).not.toHaveBeenCalled();
  });
});

describe("sync_row_not_stopped_throws", () => {
  it("throws when tracking has no stoppedAt", async () => {
    const trackingId = "55555555-5555-4555-8555-555555555555";
    const projectId = "33333333-3333-4333-8333-333333333333";
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const appendSessionRow = jest.fn(async () => undefined);
    const prisma = {
      tracking: {
        findUnique: jest.fn(async () => ({
          id: trackingId,
          userId: USER_ID,
          projectId,
          startedAt,
          stoppedAt: null,
          isSynced: false,
          intervals: [{ type: "work", startedAt, endedAt: null }],
          project: {
            name: "Demo",
            employer: { name: "Acme" },
            sheet: {
              id: "44444444-4444-4444-8444-444444444444",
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

    await expect(handler.handle({ trackingId })).rejects.toThrow(
      `Tracking ${trackingId} is not stopped`,
    );
    expect(appendSessionRow).not.toHaveBeenCalled();
  });
});

describe("sync_row_missing_sheet_throws", () => {
  it("throws when project has no sheet", async () => {
    const trackingId = "55555555-5555-4555-8555-555555555555";
    const projectId = "33333333-3333-4333-8333-333333333333";
    const startedAt = new Date("2026-01-01T10:00:00.000Z");
    const stoppedAt = new Date("2026-01-01T11:00:00.000Z");
    const appendSessionRow = jest.fn(async () => undefined);
    const prisma = {
      tracking: {
        findUnique: jest.fn(async () => ({
          id: trackingId,
          userId: USER_ID,
          projectId,
          startedAt,
          stoppedAt,
          isSynced: false,
          intervals: [{ type: "work", startedAt, endedAt: stoppedAt }],
          project: {
            name: "Demo",
            employer: { name: "Acme" },
            sheet: null,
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

    await expect(handler.handle({ trackingId })).rejects.toThrow(
      `Project ${projectId} has no sheet`,
    );
    expect(appendSessionRow).not.toHaveBeenCalled();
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
      $transaction: jest.fn(async (ops: Promise<unknown>[]) =>
        Promise.all(ops),
      ),
    };

    const handler = new SyncRowHandler(
      prisma as never,
      {
        appendSessionRow: jest.fn(async () => {
          throw new Error("Google unavailable");
        }),
        createSpreadsheet: jest.fn(),
        updateSessionRow: jest.fn(),
        deleteSessionRow: jest.fn(),
        deleteSpreadsheet: jest.fn(),
      } as never,
    );

    await expect(handler.handle({ trackingId })).rejects.toThrow(
      "Google unavailable",
    );
    expect(isSynced).toBe(false);
  });
});
