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

  it("builds seven columns with Tracking.id first and Task column", () => {
    const row = sessionRowValues({
      trackingId: "55555555-5555-4555-8555-555555555555",
      projectName: "Demo",
      employerName: "Acme",
      taskName: "Feature",
      startedAt: "2026-01-01T10:00:00.000Z",
      stoppedAt: "2026-01-01T11:00:00.000Z",
      workDurationMs: 3_600_000,
    });
    expect(row).toHaveLength(7);
    expect(row[0]).toBe("55555555-5555-4555-8555-555555555555");
    expect(row[1]).toBe("Demo");
    expect(row[2]).toBe("Acme");
    expect(row[3]).toBe("Feature");
    expect(row[6]).toBe("01:00:00");
  });

  it("writes empty Task cell when taskName is empty", () => {
    const row = sessionRowValues({
      trackingId: "55555555-5555-4555-8555-555555555555",
      projectName: "Demo",
      employerName: "Acme",
      taskName: "",
      startedAt: "2026-01-01T10:00:00.000Z",
      stoppedAt: "2026-01-01T11:00:00.000Z",
      workDurationMs: 3_600_000,
    });
    expect(row[3]).toBe("");
  });
});
