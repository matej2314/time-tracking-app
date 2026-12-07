import { Injectable, NotFoundException } from "@nestjs/common";
import { asSheetId, type SheetId, type UserId } from "@time-tracking/shared";
import type { Sheet } from "@time-tracking/db";
import { PrismaService } from "../prisma/prisma.service";
import { QueueService } from "../queue/queue.service";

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
  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: QueueService,
  ) {}

  async list(userId: UserId): Promise<SheetView[]> {
    const rows = await this.prisma.sheet.findMany({
      where: { userId },
      include: { project: { select: { name: true } } },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    });
    return rows.map(toView);
  }

  async remove(userId: UserId, sheetId: SheetId): Promise<void> {
    const sheet = await this.prisma.sheet.findFirst({
      where: { id: sheetId, userId },
    });
    if (!sheet) {
      throw new NotFoundException("Sheet not found");
    }

    const projectId =
      sheet.status === "active" ? (sheet.projectId ?? undefined) : undefined;

    // active: usunięcie wiersza = odpięcie od projektu; archived: bez lookupu projektu
    await this.prisma.sheet.delete({ where: { id: sheet.id } });

    await this.queue.enqueueSheetsDelete({
      sheetId: sheet.id,
      spreadsheetId: sheet.spreadsheetId,
      userId: sheet.userId,
      ...(projectId !== undefined ? { projectId } : {}),
    });
  }
}

function toView(row: SheetListRow): SheetView {
  return {
    id: asSheetId(row.id),
    status: row.status,
    spreadsheetId: row.spreadsheetId,
    spreadsheetUrl: row.spreadsheetUrl,
    projectId: row.projectId,
    projectName: row.project?.name ?? row.projectName ?? null,
    syncedAt: row.syncedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}
