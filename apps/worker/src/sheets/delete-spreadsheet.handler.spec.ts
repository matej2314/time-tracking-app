import { jest } from "@jest/globals";
import {
  encryptGoogleRefreshToken,
  ENV_GOOGLE_TOKEN_ENCRYPTION_KEY,
} from "@time-tracking/shared/crypto";
import { DeleteSpreadsheetHandler } from "./delete-spreadsheet.handler";
import { MockSheetsAdapter } from "./mock-sheets.adapter";

const ENC_KEY = Buffer.alloc(32, 9).toString("base64");
const OWNER_TOKEN = "owner-refresh";
const OWNER_CIPHER = encryptGoogleRefreshToken(OWNER_TOKEN, ENC_KEY);
const USER_ID = "11111111-1111-4111-8111-111111111111";

function prismaWithOwnerToken() {
  return {
    user: {
      findUnique: jest.fn(async () => ({
        googleRefreshToken: OWNER_CIPHER,
      })),
    },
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

describe("delete_spreadsheet_calls_adapter_without_db", () => {
  it("calls adapter without owner resolve on mock", async () => {
    const findUnique = jest.fn(async () => ({ googleRefreshToken: null }));
    const mock = new MockSheetsAdapter();
    const handler = new DeleteSpreadsheetHandler(
      { user: { findUnique } } as never,
      mock,
    );

    await expect(
      handler.handle({
        sheetId: "44444444-4444-4444-8444-444444444401",
        spreadsheetId: "orphan-sheet",
        userId: USER_ID,
        projectId: "33333333-3333-4333-8333-333333333336",
      }),
    ).resolves.toBeUndefined();

    expect(findUnique).not.toHaveBeenCalled();
    expect(mock.deleted).toEqual([
      {
        spreadsheetId: "orphan-sheet",
        projectId: "33333333-3333-4333-8333-333333333336",
      },
    ]);
  });

  it("passes owner auth when SHEETS_ADAPTER=google", async () => {
    await withGoogleAdapterEnv(async () => {
      const deleteSpreadsheet = jest.fn(async () => undefined);
      const handler = new DeleteSpreadsheetHandler(
        prismaWithOwnerToken() as never,
        {
          createSpreadsheet: jest.fn(),
          appendSessionRow: jest.fn(),
          updateSessionRow: jest.fn(),
          deleteSessionRow: jest.fn(),
          deleteSpreadsheet,
        } as never,
      );

      await expect(
        handler.handle({
          sheetId: "44444444-4444-4444-8444-444444444401",
          spreadsheetId: "orphan-sheet",
          userId: USER_ID,
          projectId: "33333333-3333-4333-8333-333333333336",
        }),
      ).resolves.toBeUndefined();

      expect(deleteSpreadsheet).toHaveBeenCalledWith(
        {
          spreadsheetId: "orphan-sheet",
          projectId: "33333333-3333-4333-8333-333333333336",
        },
        { refreshToken: OWNER_TOKEN },
      );
    });
  });

  it("throws when google adapter and owner has no googleRefreshToken", async () => {
    await withGoogleAdapterEnv(async () => {
      const mock = new MockSheetsAdapter();
      const handler = new DeleteSpreadsheetHandler(
        {
          user: {
            findUnique: jest.fn(async () => ({ googleRefreshToken: null })),
          },
        } as never,
        mock,
      );

      await expect(
        handler.handle({
          sheetId: "44444444-4444-4444-8444-444444444401",
          spreadsheetId: "orphan-sheet",
          userId: USER_ID,
        }),
      ).rejects.toThrow(/Sheets credentials missing/);
      expect(mock.deleted).toHaveLength(0);
    });
  });
});

describe("worker_delete_spreadsheet_is_idempotent", () => {
  it("second delete job with same spreadsheetId does not throw", async () => {
    const mock = new MockSheetsAdapter();
    const handler = new DeleteSpreadsheetHandler({} as never, mock);
    const payload = {
      sheetId: "44444444-4444-4444-8444-444444444402",
      spreadsheetId: "mock-sheet-x",
      userId: USER_ID,
    };

    await handler.handle(payload);
    await expect(handler.handle(payload)).resolves.toBeUndefined();

    expect(mock.deleted).toHaveLength(2);
    expect(mock.deleted.every((d) => d.spreadsheetId === "mock-sheet-x")).toBe(
      true,
    );
  });
});
