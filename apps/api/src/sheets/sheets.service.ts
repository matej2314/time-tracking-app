import { Injectable } from "@nestjs/common";
import { asSheetId, type SheetId, type UserId } from "@time-tracking/shared";
import type { Sheet } from "@time-tracking/db";
import { PrismaService } from "../prisma/prisma.service";

export type SheetStatus = "active" | "archived";

export type SheetView = {
  id: SheetId;
  status: SheetStatus;
  spreadsheetId: string;
  spreadsheetUrl: string;
  projectId: string | null;
  projectName: string | null;
  syncedAt: string | null;
  createdAt: string;
};

type SheetListRow = Sheet & {
  project: { name: string } | null;
};

@Injectable()
export class SheetsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: UserId): Promise<SheetView[]> {
    const rows = await this.prisma.sheet.findMany({
      where: { userId },
      include: { project: { select: { name: true } } },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    });
    return rows.map(toView);
  }

  // remove — FAZA 3 / KROK 2
}

function toView(row: SheetListRow): SheetView {
  return {
    id: asSheetId(row.id),
    status: row.status,
    spreadsheetId: row.spreadsheetId,
    spreadsheetUrl: row.spreadsheetUrl,
    projectId: row.projectId,
    projectName: row.project?.name ?? null,
    syncedAt: row.syncedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}
