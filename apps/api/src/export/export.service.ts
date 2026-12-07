import { Injectable } from "@nestjs/common";
import {
  employerPresentationLabel,
  type EmployerId,
  type ProjectId,
  type UserId,
} from "@time-tracking/shared";
import type { Prisma } from "@prisma/client";
import ExcelJS from "exceljs";
import { PrismaService } from "../prisma/prisma.service";

export type ExportFilters = {
  projectId?: ProjectId;
  employerId?: EmployerId;
  from?: Date;
  to?: Date;
};

const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

@Injectable()
export class ExportService {
  constructor(private readonly prisma: PrismaService) {}

  async buildXlsx(userId: UserId, filters: ExportFilters): Promise<Buffer> {
    const where: Prisma.TrackingIntervalWhereInput = {
      tracking: {
        userId,
        ...(filters.projectId !== undefined
          ? { projectId: filters.projectId }
          : {}),
        ...(filters.employerId !== undefined
          ? { project: { employerId: filters.employerId } }
          : {}),
      },
      ...(filters.from !== undefined || filters.to !== undefined
        ? {
            startedAt: {
              ...(filters.from !== undefined ? { gte: filters.from } : {}),
              ...(filters.to !== undefined ? { lte: filters.to } : {}),
            },
          }
        : {}),
    };

    const rows = await this.prisma.trackingInterval.findMany({
      where,
      include: {
        tracking: {
          include: {
            project: { include: { employer: true } },
          },
        },
      },
      orderBy: { startedAt: "desc" },
    });

    const now = Date.now();
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Intervals");
    sheet.columns = [
      { header: "employerName", key: "employerName", width: 24 },
      { header: "projectName", key: "projectName", width: 24 },
      { header: "type", key: "type", width: 10 },
      { header: "startedAt", key: "startedAt", width: 28 },
      { header: "endedAt", key: "endedAt", width: 28 },
      { header: "durationMs", key: "durationMs", width: 14 },
    ];

    for (const row of rows) {
      const endMs = row.endedAt?.getTime() ?? now;
      sheet.addRow({
        employerName: employerPresentationLabel(
          row.tracking.project.employer,
        ),
        projectName: row.tracking.project.name,
        type: row.type,
        startedAt: row.startedAt.toISOString(),
        endedAt: row.endedAt ? row.endedAt.toISOString() : "",
        durationMs: Math.max(0, endMs - row.startedAt.getTime()),
      });
    }

    const raw = await workbook.xlsx.writeBuffer();
    return Buffer.from(raw);
  }

  mimeType(): string {
    return XLSX_MIME;
  }
}
