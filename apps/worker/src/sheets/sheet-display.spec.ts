import {
  formatSheetsDateTime,
  formatWorkDuration,
  sessionRowValues,
} from "./sheet-display";

describe("sheet_display", () => {
  it("formats UTC ISO into Europe/Warsaw local datetime string", () => {
    const formatted = formatSheetsDateTime("2026-01-01T10:00:00.000Z");
    // Warsaw is UTC+1 in January
    expect(formatted).toContain("01");
    expect(formatted).toContain("2026");
    expect(formatted).toMatch(/11:00:00/);
  });

  it("formats work duration as HH:MM:SS", () => {
    expect(formatWorkDuration(3_661_000)).toBe("01:01:01");
  });

  it("builds five presentation columns", () => {
    const row = sessionRowValues({
      projectName: "Demo",
      employerName: "Acme",
      startedAt: "2026-01-01T10:00:00.000Z",
      stoppedAt: "2026-01-01T11:00:00.000Z",
      workDurationMs: 3_600_000,
    });
    expect(row).toHaveLength(5);
    expect(row[0]).toBe("Demo");
    expect(row[1]).toBe("Acme");
    expect(row[4]).toBe("01:00:00");
  });
});
