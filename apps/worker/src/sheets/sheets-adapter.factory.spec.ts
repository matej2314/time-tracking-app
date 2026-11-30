import { MockSheetsAdapter } from "./mock-sheets.adapter";
import { createSheetsAdapter } from "./sheets-adapter.factory";

describe("sheets_adapter_factory", () => {
  const previous = process.env.SHEETS_ADAPTER;

  afterEach(() => {
    if (previous === undefined) {
      delete process.env.SHEETS_ADAPTER;
    } else {
      process.env.SHEETS_ADAPTER = previous;
    }
  });

  it("defaults to MockSheetsAdapter", () => {
    delete process.env.SHEETS_ADAPTER;
    const adapter = createSheetsAdapter();
    expect(adapter).toBeInstanceOf(MockSheetsAdapter);
  });

  it("uses mock when SHEETS_ADAPTER=mock", () => {
    process.env.SHEETS_ADAPTER = "mock";
    expect(createSheetsAdapter()).toBeInstanceOf(MockSheetsAdapter);
  });

  it("uses GoogleSheetsAdapter when SHEETS_ADAPTER=google", () => {
    process.env.SHEETS_ADAPTER = "google";
    // Avoid static import of google-sheets.adapter here (googleapis + Jest CJS/ESM).
    expect(createSheetsAdapter().constructor.name).toBe("GoogleSheetsAdapter");
  });

  it("rejects unknown adapter mode", () => {
    process.env.SHEETS_ADAPTER = "potato";
    expect(() => createSheetsAdapter()).toThrow(/Invalid SHEETS_ADAPTER/);
  });
});
