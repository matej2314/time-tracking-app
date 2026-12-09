import { jest } from "@jest/globals";
import {
  encryptGoogleRefreshToken,
  ENV_GOOGLE_TOKEN_ENCRYPTION_KEY,
} from "@time-tracking/shared/crypto";
import { MockSheetsAdapter } from "./mock-sheets.adapter";
import { UpdateSpreadsheetTitleHandler } from "./update-spreadsheet-title.handler";

const ENC_KEY = Buffer.alloc(32, 9).toString("base64");
const OWNER_TOKEN = "owner-refresh";
const OWNER_CIPHER = encryptGoogleRefreshToken(OWNER_TOKEN, ENC_KEY);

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

describe("worker_update_spreadsheet_title", () => {
  it("sets mock title from project name when Sheet active", async () => {
    const projectId = "33333333-3333-4333-8333-333333333333";
    const userId = "11111111-1111-4111-8111-111111111111";
    const spreadsheetId = "ss-1";
    const prisma = {
      project: {
        findUnique: jest.fn(async () => ({
          id: projectId,
          userId,
          name: "Renamed",
        })),
      },
      sheet: {
        findFirst: jest.fn(async () => ({
          spreadsheetId,
          status: "active",
          projectId,
        })),
      },
      user: {
        findUnique: jest.fn(async () => ({ googleRefreshToken: null })),
      },
    };
    const mock = new MockSheetsAdapter();
    const handler = new UpdateSpreadsheetTitleHandler(prisma as never, mock);
    await handler.handle({ projectId });
    expect(mock.titles.get(spreadsheetId)).toBe("Renamed");
  });

  it("no-ops when project has no active Sheet", async () => {
    const projectId = "33333333-3333-4333-8333-333333333334";
    const updateSpreadsheetTitle = jest.fn(async () => undefined);
    const prisma = {
      project: {
        findUnique: jest.fn(async () => ({
          id: projectId,
          userId: "11111111-1111-4111-8111-111111111111",
          name: "Solo",
        })),
      },
      sheet: {
        findFirst: jest.fn(async () => null),
      },
    };
    const handler = new UpdateSpreadsheetTitleHandler(
      prisma as never,
      {
        updateSpreadsheetTitle,
        appendSessionRow: jest.fn(),
        updateSessionRow: jest.fn(),
        deleteSessionRow: jest.fn(),
        createSpreadsheet: jest.fn(),
        deleteSpreadsheet: jest.fn(),
      } as never,
    );

    await expect(handler.handle({ projectId })).resolves.toBeUndefined();
    expect(updateSpreadsheetTitle).not.toHaveBeenCalled();
  });

  it("drops job when project is missing", async () => {
    const updateSpreadsheetTitle = jest.fn(async () => undefined);
    const prisma = {
      project: { findUnique: jest.fn(async () => null) },
      sheet: { findFirst: jest.fn() },
    };
    const handler = new UpdateSpreadsheetTitleHandler(
      prisma as never,
      {
        updateSpreadsheetTitle,
        appendSessionRow: jest.fn(),
        updateSessionRow: jest.fn(),
        deleteSessionRow: jest.fn(),
        createSpreadsheet: jest.fn(),
        deleteSpreadsheet: jest.fn(),
      } as never,
    );

    await expect(
      handler.handle({ projectId: "33333333-3333-4333-8333-333333333399" }),
    ).resolves.toBeUndefined();
    expect(updateSpreadsheetTitle).not.toHaveBeenCalled();
  });

  it("passes owner auth when SHEETS_ADAPTER=google", async () => {
    await withGoogleAdapterEnv(async () => {
      const projectId = "33333333-3333-4333-8333-333333333335";
      const userId = "11111111-1111-4111-8111-111111111111";
      const updateSpreadsheetTitle = jest.fn(async () => undefined);
      const prisma = {
        project: {
          findUnique: jest.fn(async () => ({
            id: projectId,
            userId,
            name: "Auth Title",
          })),
        },
        sheet: {
          findFirst: jest.fn(async () => ({
            spreadsheetId: "ss-auth",
            status: "active",
            projectId,
          })),
        },
        user: {
          findUnique: jest.fn(async () => ({
            googleRefreshToken: OWNER_CIPHER,
          })),
        },
      };
      const handler = new UpdateSpreadsheetTitleHandler(
        prisma as never,
        {
          updateSpreadsheetTitle,
          appendSessionRow: jest.fn(),
          updateSessionRow: jest.fn(),
          deleteSessionRow: jest.fn(),
          createSpreadsheet: jest.fn(),
          deleteSpreadsheet: jest.fn(),
        } as never,
      );

      await handler.handle({ projectId });
      expect(updateSpreadsheetTitle).toHaveBeenCalledWith(
        { spreadsheetId: "ss-auth", title: "Auth Title" },
        { refreshToken: OWNER_TOKEN },
      );
    });
  });
});
