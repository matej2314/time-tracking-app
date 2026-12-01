import { jest } from "@jest/globals";
import { DeleteSpreadsheetHandler } from "./delete-spreadsheet.handler";
import { MockSheetsAdapter } from "./mock-sheets.adapter";

describe("delete_spreadsheet_orphan_job_without_db_sheet", () => {
  it("calls adapter and skips db delete when sheet row is already gone", async () => {
    const projectId = "33333333-3333-4333-8333-333333333336";
    const deleteFn = jest.fn(async () => {
      throw new Error("should not delete missing sheet");
    });
    const prisma = {
      sheet: {
        findUnique: jest.fn(async () => null),
        delete: deleteFn,
      },
    };
    const mock = new MockSheetsAdapter();
    const handler = new DeleteSpreadsheetHandler(prisma as never, mock);

    await expect(
      handler.handle({
        projectId,
        spreadsheetId: "orphan-sheet",
      }),
    ).resolves.toBeUndefined();

    expect(mock.deleted).toEqual([
      { projectId, spreadsheetId: "orphan-sheet" },
    ]);
    expect(deleteFn).not.toHaveBeenCalled();
  });
});

describe("worker_delete_spreadsheet_is_idempotent", () => {
  it("second delete job does not throw", async () => {
    const projectId = "33333333-3333-4333-8333-333333333335";
    let sheet: { id: string; projectId: string; spreadsheetId: string } | null =
      {
        id: "sheet-1",
        projectId,
        spreadsheetId: "mock-sheet-x",
      };

    const prisma = {
      sheet: {
        findUnique: jest.fn(async () => sheet),
        delete: jest.fn(async () => {
          sheet = null;
          return { id: "sheet-1" };
        }),
      },
    };

    const mock = new MockSheetsAdapter();
    const handler = new DeleteSpreadsheetHandler(prisma as never, mock);

    await handler.handle({
      projectId,
      spreadsheetId: "mock-sheet-x",
    });
    await expect(
      handler.handle({
        projectId,
        spreadsheetId: "mock-sheet-x",
      }),
    ).resolves.toBeUndefined();

    expect(mock.deleted).toHaveLength(2);
  });
});
