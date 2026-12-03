import { DeleteSpreadsheetHandler } from "./delete-spreadsheet.handler";
import { MockSheetsAdapter } from "./mock-sheets.adapter";

describe("delete_spreadsheet_calls_adapter_without_db", () => {
  it("calls adapter and has no prisma.sheet.delete", async () => {
    const mock = new MockSheetsAdapter();
    const handler = new DeleteSpreadsheetHandler(mock);

    await expect(
      handler.handle({
        sheetId: "44444444-4444-4444-8444-444444444401",
        spreadsheetId: "orphan-sheet",
        projectId: "33333333-3333-4333-8333-333333333336",
      }),
    ).resolves.toBeUndefined();

    expect(mock.deleted).toEqual([
      {
        spreadsheetId: "orphan-sheet",
        projectId: "33333333-3333-4333-8333-333333333336",
      },
    ]);
  });
});

describe("worker_delete_spreadsheet_is_idempotent", () => {
  it("second delete job with same spreadsheetId does not throw", async () => {
    const mock = new MockSheetsAdapter();
    const handler = new DeleteSpreadsheetHandler(mock);
    const payload = {
      sheetId: "44444444-4444-4444-8444-444444444402",
      spreadsheetId: "mock-sheet-x",
    };

    await handler.handle(payload);
    await expect(handler.handle(payload)).resolves.toBeUndefined();

    expect(mock.deleted).toHaveLength(2);
    expect(mock.deleted.every((d) => d.spreadsheetId === "mock-sheet-x")).toBe(
      true,
    );
  });
});
