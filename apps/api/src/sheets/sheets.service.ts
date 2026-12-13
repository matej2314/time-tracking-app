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
  /** active: count Tracking isSynced; archived: null */
  syncedSessionCount: number | null;
};

export type SheetsListResult = {
  items: SheetView[];
  meta: {
    page: number;
    pageSize: SheetPageSize;
    totalItems: number;
    totalPages: number;
    totalActive: number;
  };
};

export type ListSheetsPagination = {
  page: number;
  pageSize: SheetPageSize;
};

type SheetListRow = Sheet & {
  project: { name: string } | null;
};

type SyncedCountOpts = {
  syncedSessionCount: number | null;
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
      const syncedByProject = await this.syncedCountsForRows(userId, rows);
      return rows.map((row) =>
        toView(row, {
          syncedSessionCount: syncedCountForRow(row, syncedByProject),
        }),
      );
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

    const totalActive = await this.prisma.sheet.count({
      where: { userId, status: "active" },
    });

    const syncedByProject = await this.syncedCountsForRows(userId, rows);
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);
    return {
      items: rows.map((row) =>
        toView(row, {
          syncedSessionCount: syncedCountForRow(row, syncedByProject),
        }),
      ),
      meta: { page, pageSize, totalItems, totalPages, totalActive },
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

  private async syncedCountsForRows(
    userId: UserId,
    rows: SheetListRow[],
  ): Promise<Map<string, number>> {
    const activeProjectIds = rows
      .filter((r) => r.status === "active" && r.projectId != null)
      .map((r) => r.projectId as string);

    const syncedByProject = new Map<string, number>();
    if (activeProjectIds.length === 0) {
      return syncedByProject;
    }

    const grouped = await this.prisma.tracking.groupBy({
      by: ["projectId"],
      where: {
        userId,
        isSynced: true,
        projectId: { in: activeProjectIds },
      },
      _count: { _all: true },
    });
    for (const g of grouped) {
      syncedByProject.set(g.projectId, g._count._all);
    }
    return syncedByProject;
  }
}

function syncedCountForRow(
  row: SheetListRow,
  syncedByProject: Map<string, number>,
): number | null {
  if (row.status === "archived" || row.projectId == null) {
    return null;
  }
  return syncedByProject.get(row.projectId) ?? 0;
}

function toView(row: SheetListRow, opts: SyncedCountOpts): SheetView {
  return {
    id: asSheetId(row.id),
    status: row.status,
    spreadsheetId: row.spreadsheetId,
    spreadsheetUrl: row.spreadsheetUrl,
    projectId: row.projectId,
    projectName: row.project?.name ?? row.projectName ?? null,
    syncedAt: row.syncedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    syncedSessionCount: opts.syncedSessionCount,
  };
}
