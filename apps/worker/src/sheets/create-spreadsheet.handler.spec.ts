import { jest } from "@jest/globals";
import {
  encryptGoogleRefreshToken,
  ENV_GOOGLE_TOKEN_ENCRYPTION_KEY,
} from "@time-tracking/shared/crypto";
import { CreateSpreadsheetHandler } from "./create-spreadsheet.handler";
import { MockSheetsAdapter } from "./mock-sheets.adapter";

const ENC_KEY = Buffer.alloc(32, 9).toString("base64");
const OWNER_TOKEN = "owner-refresh";
const OWNER_CIPHER = encryptGoogleRefreshToken(OWNER_TOKEN, ENC_KEY);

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

describe("worker_create_spreadsheet_persists_sheet_via_mock", () => {
  it("persists sheet from mock result without owner token", async () => {
    const projectId = "33333333-3333-4333-8333-333333333333";
    const userId = "11111111-1111-4111-8111-111111111111";
    let sheet: {
      status: string;
      userId: string;
      projectId: string;
      spreadsheetId: string;
      spreadsheetUrl: string;
    } | null = null;

    const prisma = {
      project: {
        findFirst: jest.fn(async () => ({
          id: projectId,
          userId,
          name: "Demo",
          deletedAt: null,
          sheet: null,
        })),
      },
      user: {
        findUnique: jest.fn(async () => ({ googleRefreshToken: null })),
      },
      sheet: {
        upsert: jest.fn(
          async ({
            create,
          }: {
            create: {
              status: string;
              userId: string;
              projectId: string;
              spreadsheetId: string;
              spreadsheetUrl: string;
            };
          }) => {
            sheet = create;
            return create;
          },
        ),
      },
    };

    const mock = new MockSheetsAdapter();
    const handler = new CreateSpreadsheetHandler(prisma as never, mock);
    await handler.handle({ projectId });

    expect(mock.created).toHaveLength(1);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(sheet?.status).toBe("active");
    expect(sheet?.userId).toBe(userId);
    expect(sheet?.spreadsheetId).toBe(`mock-sheet-${projectId}`);
    expect(sheet?.spreadsheetUrl).toContain(sheet?.spreadsheetId ?? "");
  });

  it("passes owner auth to adapter when SHEETS_ADAPTER=google", async () => {
    await withGoogleAdapterEnv(async () => {
      const projectId = "33333333-3333-4333-8333-333333333333";
      const userId = "11111111-1111-4111-8111-111111111111";
      const createSpreadsheet = jest.fn(async () => ({
        spreadsheetId: "x",
        spreadsheetUrl: "https://example.invalid/x",
      }));
      const prisma = {
        project: {
          findFirst: jest.fn(async () => ({
            id: projectId,
            userId,
            name: "Demo",
            deletedAt: null,
            sheet: null,
          })),
        },
        user: userWithToken(),
        sheet: {
          upsert: jest.fn(async ({ create }: { create: unknown }) => create),
        },
      };
      const handler = new CreateSpreadsheetHandler(
        prisma as never,
        {
          createSpreadsheet,
          appendSessionRow: jest.fn(),
          updateSessionRow: jest.fn(),
          deleteSessionRow: jest.fn(),
          deleteSpreadsheet: jest.fn(),
        } as never,
      );

      await handler.handle({ projectId });
      expect(createSpreadsheet).toHaveBeenCalledWith(
        expect.objectContaining({ projectName: "Demo" }),
        { refreshToken: OWNER_TOKEN },
      );
    });
  });

  it("throws when google adapter and owner has no googleRefreshToken", async () => {
    await withGoogleAdapterEnv(async () => {
      const projectId = "33333333-3333-4333-8333-333333333333";
      const userId = "11111111-1111-4111-8111-111111111111";
      const createSpreadsheet = jest.fn(async () => ({
        spreadsheetId: "x",
        spreadsheetUrl: "https://example.invalid/x",
      }));
      const prisma = {
        project: {
          findFirst: jest.fn(async () => ({
            id: projectId,
            userId,
            name: "Demo",
            deletedAt: null,
            sheet: null,
          })),
        },
        user: {
          findUnique: jest.fn(async () => ({ googleRefreshToken: null })),
        },
        sheet: { upsert: jest.fn() },
      };
      const handler = new CreateSpreadsheetHandler(
        prisma as never,
        {
          createSpreadsheet,
          appendSessionRow: jest.fn(),
          updateSessionRow: jest.fn(),
          deleteSessionRow: jest.fn(),
          deleteSpreadsheet: jest.fn(),
        } as never,
      );

      await expect(handler.handle({ projectId })).rejects.toThrow(
        /Sheets credentials missing/,
      );
      expect(createSpreadsheet).not.toHaveBeenCalled();
    });
  });
});

describe("create_spreadsheet_missing_project_drops_job", () => {
  it("returns without create when project is gone", async () => {
    const createSpreadsheet = jest.fn(async () => ({
      spreadsheetId: "x",
      spreadsheetUrl: "https://example.invalid/x",
    }));
    const prisma = {
      project: {
        findFirst: jest.fn(async () => null),
      },
      sheet: { upsert: jest.fn() },
    };
    const handler = new CreateSpreadsheetHandler(
      prisma as never,
      {
        createSpreadsheet,
        appendSessionRow: jest.fn(),
        updateSessionRow: jest.fn(),
        deleteSessionRow: jest.fn(),
        deleteSpreadsheet: jest.fn(),
      } as never,
    );

    await expect(
      handler.handle({ projectId: "33333333-3333-4333-8333-333333333399" }),
    ).resolves.toBeUndefined();
    expect(createSpreadsheet).not.toHaveBeenCalled();
  });
});

describe("create_spreadsheet_soft_deleted_project_drops_job", () => {
  it("returns without create when project has deletedAt", async () => {
    const createSpreadsheet = jest.fn(async () => ({
      spreadsheetId: "x",
      spreadsheetUrl: "https://example.invalid/x",
    }));
    const prisma = {
      project: {
        findFirst: jest.fn(async () => null),
      },
      sheet: { upsert: jest.fn() },
    };
    const handler = new CreateSpreadsheetHandler(
      prisma as never,
      {
        createSpreadsheet,
        appendSessionRow: jest.fn(),
        updateSessionRow: jest.fn(),
        deleteSessionRow: jest.fn(),
        deleteSpreadsheet: jest.fn(),
      } as never,
    );

    await expect(
      handler.handle({ projectId: "33333333-3333-4333-8333-333333333398" }),
    ).resolves.toBeUndefined();
    expect(prisma.project.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "33333333-3333-4333-8333-333333333398",
          deletedAt: null,
        },
      }),
    );
    expect(createSpreadsheet).not.toHaveBeenCalled();
  });
});

describe("create_spreadsheet_existing_sheet_skips_create", () => {
  it("does not call adapter when sheet already exists", async () => {
    const projectId = "33333333-3333-4333-8333-333333333333";
    const createSpreadsheet = jest.fn(async () => ({
      spreadsheetId: "x",
      spreadsheetUrl: "https://example.invalid/x",
    }));
    const prisma = {
      project: {
        findFirst: jest.fn(async () => ({
          id: projectId,
          name: "Demo",
          deletedAt: null,
          sheet: {
            spreadsheetId: "existing-sheet",
            spreadsheetUrl: "https://example.invalid/existing",
          },
        })),
      },
      sheet: { upsert: jest.fn() },
    };
    const handler = new CreateSpreadsheetHandler(
      prisma as never,
      {
        createSpreadsheet,
        appendSessionRow: jest.fn(),
        updateSessionRow: jest.fn(),
        deleteSessionRow: jest.fn(),
        deleteSpreadsheet: jest.fn(),
      } as never,
    );

    await handler.handle({ projectId });
    expect(createSpreadsheet).not.toHaveBeenCalled();
    expect(prisma.sheet.upsert).not.toHaveBeenCalled();
  });
});

describe("sheets_create_job_retries_on_adapter_failure", () => {
  it("succeeds after mock fails once (retryLimit calls >= 2)", async () => {
    const projectId = "33333333-3333-4333-8333-333333333334";
    const prisma = {
      project: {
        findFirst: jest.fn(async () => ({
          id: projectId,
          userId: "11111111-1111-4111-8111-111111111111",
          name: "Retry",
          deletedAt: null,
          sheet: null,
        })),
      },
      sheet: {
        upsert: jest.fn(async ({ create }: { create: unknown }) => create),
      },
    };

    const mock = new MockSheetsAdapter();
    mock.failCreateTimes = 1;
    const handler = new CreateSpreadsheetHandler(prisma as never, mock);

    let attempts = 0;
    const maxAttempts = 3;
    for (let i = 0; i < maxAttempts; i += 1) {
      attempts += 1;
      try {
        await handler.handle({ projectId });
        break;
      } catch {
        // pg-boss would retry when handler throws
      }
    }

    expect(attempts).toBeGreaterThanOrEqual(2);
    expect(mock.created).toHaveLength(1);
  });
});
