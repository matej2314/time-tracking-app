import { Injectable, NotFoundException } from "@nestjs/common";
import { asSheetId, type SheetId, type UserId } from "@time-tracking/shared";
import type { Sheet } from "@time-tracking/db";
import { PrismaService } from "../prisma/prisma.service";
import { QueueService } from "../queue/queue.service";
import type { SheetPageSize } from "./dto/list-sheets-query.dto";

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

export type SheetsListResult = {
  items: SheetView[];
  meta: {
    page: number;
    pageSize: SheetPageSize;
    totalItems: number;
    totalPages: number;
  };
};

export type ListSheetsPagination = {
  page: number;
  pageSize: SheetPageSize;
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

  async list(userId: UserId): Promise<SheetView[]>;
  async list(
    userId: UserId,
    pagination: ListSheetsPagination,
  ): Promise<SheetsListResult>;
  async list(
    userId: UserId,
    pagination?: ListSheetsPagination,
  ): Promise<SheetView[] | SheetsListResult> {
    const where = { userId };
    const orderBy = [
      { status: "asc" as const },
      { createdAt: "desc" as const },
    ];
    const include = { project: { select: { name: true } } };

    if (pagination === undefined) {
      const rows = await this.prisma.sheet.findMany({
        where,
        include,
        orderBy,
      });
      return rows.map(toView);
    }

    const { page, pageSize } = pagination;
    const [totalItems, rows] = await this.prisma.$transaction([
      this.prisma.sheet.count({ where }),
      this.prisma.sheet.findMany({
        where,
        include,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);
    return {
      items: rows.map(toView),
      meta: { page, pageSize, totalItems, totalPages },
    };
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
