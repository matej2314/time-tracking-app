import { jest } from "@jest/globals";
import { asUserId } from "@time-tracking/shared";
import { ExportService } from "./export.service";

const userId = asUserId("11111111-1111-4111-8111-111111111111");

describe("ExportService", () => {
  it("builds xlsx buffer with ZIP magic bytes for empty result", async () => {
    const findMany = jest.fn(async () => []);
    const prisma = {
      trackingInterval: { findMany },
    };
    const service = new ExportService(prisma as never);
    const buffer = await service.buildXlsx(userId, {});
    expect(buffer.byteLength).toBeGreaterThan(0);
    expect(buffer[0]).toBe(0x50); // P
    expect(buffer[1]).toBe(0x4b); // K
    expect(service.mimeType()).toContain("spreadsheetml");
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          tracking: expect.objectContaining({ userId }),
        }),
      }),
    );
  });

  it("maps interval row into workbook without throwing", async () => {
    const startedAt = new Date("2026-01-15T10:00:00.000Z");
    const endedAt = new Date("2026-01-15T11:00:00.000Z");
    const findMany = jest.fn(async () => [
      {
        type: "work",
        startedAt,
        endedAt,
        tracking: {
          project: {
            name: "P1",
            employer: { name: "E1" },
          },
        },
      },
    ]);
    const prisma = {
      trackingInterval: { findMany },
    };
    const service = new ExportService(prisma as never);
    const buffer = await service.buildXlsx(userId, {});
    expect(buffer[0]).toBe(0x50);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          tracking: expect.objectContaining({ userId }),
        }),
      }),
    );
  });
});
