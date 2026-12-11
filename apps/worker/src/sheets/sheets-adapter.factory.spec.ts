import { MockSheetsAdapter } from "./mock-sheets.adapter";
import { createSheetsAdapter } from "./sheets-adapter.factory";

describe("sheets_adapter_factory", () => {
  it("defaults to MockSheetsAdapter", () => {
    const adapter = createSheetsAdapter(undefined);
    expect(adapter).toBeInstanceOf(MockSheetsAdapter);
  });

  it("uses mock when SHEETS_ADAPTER=mock", () => {
    expect(createSheetsAdapter("mock")).toBeInstanceOf(MockSheetsAdapter);
  });

  it("uses GoogleSheetsAdapter when SHEETS_ADAPTER=google", () => {
    // Avoid static import of google-sheets.adapter here (googleapis + Jest CJS/ESM).
    expect(createSheetsAdapter("google").constructor.name).toBe(
      "GoogleSheetsAdapter",
    );
  });

  it("rejects unknown adapter mode", () => {
    expect(() => createSheetsAdapter("potato")).toThrow(
      /Invalid SHEETS_ADAPTER/,
    );
  });
});
