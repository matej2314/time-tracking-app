import { jest } from "@jest/globals";
import { NotFoundException } from "@nestjs/common";
import { SheetsService } from "./sheets.service";

type SheetRow = {
  id: string;
  userId: string;
  status: "active" | "archived";
  spreadsheetId: string;
  spreadsheetUrl: string;
  projectId: string | null;
  projectName: string | null;
  syncedAt: Date | null;
  createdAt: Date;
};

function createHarness() {
  const sheets: SheetRow[] = [];
  const deleteJobs: Array<{
    sheetId: string;
    spreadsheetId: string;
    userId: string;
    projectId?: string;
  }> = [];
  const projectFindCalls: unknown[] = [];

  function filteredSorted(where: { userId: string }) {
    const rows = sheets.filter((s) => s.userId === where.userId);
    const statusOrder = (s: SheetRow): number =>
      s.status === "active" ? 0 : 1;
    return [...rows].sort((a, b) => {
      const statusDiff = statusOrder(a) - statusOrder(b);
      if (statusDiff !== 0) return statusDiff;
      return b.createdAt.getTime() - a.createdAt.getTime();
    });
  }

  function withProject(s: SheetRow) {
    return {
      ...s,
      // active: name from live project; archived: orphan — only denormalized projectName
      project:
        s.status === "active" && s.projectName ? { name: s.projectName } : null,
    };
  }

  const trackings: Array<{
    userId: string;
    projectId: string;
    isSynced: boolean;
  }> = [];

  const prisma = {
    sheet: {
      findMany: jest.fn(
        async ({
          where,
          skip,
          take,
        }: {
          where: { userId: string };
          include?: { project?: { select: { name: true } } };
          orderBy: Array<Record<string, "asc" | "desc">>;
          skip?: number;
          take?: number;
        }) => {
          let rows = filteredSorted(where).map(withProject);
          if (skip !== undefined) rows = rows.slice(skip);
          if (take !== undefined) rows = rows.slice(0, take);
          return rows;
        },
      ),
      count: jest.fn(
        async ({
          where,
        }: {
          where: { userId: string; status?: "active" | "archived" };
        }) => {
          return sheets.filter((s) => {
            if (s.userId !== where.userId) return false;
            if (where.status !== undefined && s.status !== where.status) {
              return false;
            }
            return true;
          }).length;
        },
      ),
      findFirst: jest.fn(
        async ({ where }: { where: { id: string; userId: string } }) => {
          const row = sheets.find(
            (s) => s.id === where.id && s.userId === where.userId,
          );
          return row ?? null;
        },
      ),
      delete: jest.fn(async ({ where }: { where: { id: string } }) => {
        const idx = sheets.findIndex((s) => s.id === where.id);
        if (idx < 0) throw new Error("sheet missing");
        const [removed] = sheets.splice(idx, 1);
        return removed;
      }),
    },
    tracking: {
      groupBy: jest.fn(
        async ({
          where,
        }: {
          by: ["projectId"];
          where: {
            userId: string;
            isSynced: boolean;
            projectId: { in: string[] };
          };
          _count: { _all: true };
        }) => {
          const counts = new Map<string, number>();
          for (const t of trackings) {
            if (
              t.userId === where.userId &&
              t.isSynced === where.isSynced &&
              where.projectId.in.includes(t.projectId)
            ) {
              counts.set(t.projectId, (counts.get(t.projectId) ?? 0) + 1);
            }
          }
          return [...counts.entries()].map(([projectId, n]) => ({
            projectId,
            _count: { _all: n },
          }));
        },
      ),
    },
    project: {
      findUnique: jest.fn(async (args: unknown) => {
        projectFindCalls.push(args);
        return null;
      }),
      findFirst: jest.fn(async (args: unknown) => {
        projectFindCalls.push(args);
        return null;
      }),
    },
    $transaction: jest.fn(async (ops: Promise<unknown>[]) => {
      return Promise.all(ops);
    }),
  };

  const queue = {
    enqueueSheetsDelete: jest.fn(
      async (input: {
        sheetId: string;
        spreadsheetId: string;
        userId: string;
        projectId?: string;
      }) => {
        deleteJobs.push(input);
        return `delete-${deleteJobs.length}`;
      },
    ),
  };

  const service = new SheetsService(prisma as never, queue as never);
  return {
    service,
    sheets,
    trackings,
    deleteJobs,
    projectFindCalls,
    prisma,
    queue,
  };
}

describe("sheets_list_returns_active_and_archived_for_owner", () => {
  it("lists only rows for userId with status field", async () => {
    const { service, sheets } = createHarness();
    const t1 = new Date("2026-01-02T00:00:00.000Z");
    const t2 = new Date("2026-01-01T00:00:00.000Z");
    sheets.push(
      {
        id: "44444444-4444-4444-8444-444444444401",
        userId: "user-1",
        status: "archived",
        spreadsheetId: "ss-archived",
        spreadsheetUrl: "https://example.test/archived",
        projectId: null,
        projectName: "Former App",
        syncedAt: null,
        createdAt: t1,
      },
      {
        id: "44444444-4444-4444-8444-444444444402",
        userId: "user-1",
        status: "active",
        spreadsheetId: "ss-active",
        spreadsheetUrl: "https://example.test/active",
        projectId: "33333333-3333-4333-8333-333333333333",
        projectName: "Demo App",
        syncedAt: new Date("2026-01-03T00:00:00.000Z"),
        createdAt: t2,
      },
      {
        id: "44444444-4444-4444-8444-444444444403",
        userId: "user-2",
        status: "active",
        spreadsheetId: "ss-other",
        spreadsheetUrl: "https://example.test/other",
        projectId: "33333333-3333-4333-8333-333333333399",
        projectName: "Other",
        syncedAt: null,
        createdAt: t1,
      },
    );

    const listed = await service.list("user-1");
    expect(listed).toHaveLength(2);
    expect(listed.map((s) => s.spreadsheetId)).toEqual([
      "ss-active",
      "ss-archived",
    ]);
    expect(
      listed.every((s) => s.status === "active" || s.status === "archived"),
    ).toBe(true);
    expect(listed[0]).toMatchObject({
      spreadsheetId: "ss-active",
      status: "active",
      projectName: "Demo App",
      syncedAt: "2026-01-03T00:00:00.000Z",
      createdAt: "2026-01-01T00:00:00.000Z",
      syncedSessionCount: 0,
    });
    expect(listed[1]).toMatchObject({
      status: "archived",
      projectName: "Former App",
      syncedSessionCount: null,
    });
  });
});

describe("sheets_list_paginated_returns_items_meta", () => {
  it("returns { items, meta } with skip/take", async () => {
    const { service, sheets, prisma } = createHarness();
    const base = new Date("2026-01-01T00:00:00.000Z");
    for (let i = 0; i < 3; i += 1) {
      sheets.push({
        id: `44444444-4444-4444-8444-4444444444${10 + i}`,
        userId: "user-1",
        status: "active",
        spreadsheetId: `ss-${i}`,
        spreadsheetUrl: `https://example.test/${i}`,
        projectId: "33333333-3333-4333-8333-333333333333",
        projectName: `P${i}`,
        syncedAt: null,
        createdAt: new Date(base.getTime() + i * 1000),
      });
    }

    const result = await service.list("user-1", { page: 1, pageSize: 10 });
    expect(result.items).toHaveLength(3);
    expect(result.meta).toEqual({
      page: 1,
      pageSize: 10,
      totalItems: 3,
      totalPages: 1,
      totalActive: 3,
    });
    expect(prisma.sheet.count).toHaveBeenCalled();
    expect(prisma.sheet.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, take: 10 }),
    );
  });
});

describe("sheets_list_synced_session_count_and_total_active", () => {
  it("counts synced trackings for active sheets; archived → null", async () => {
    const { service, sheets, trackings } = createHarness();
    const projectId = "33333333-3333-4333-8333-333333333333";
    sheets.push(
      {
        id: "44444444-4444-4444-8444-444444444430",
        userId: "user-1",
        status: "active",
        spreadsheetId: "ss-a",
        spreadsheetUrl: "https://example.test/a",
        projectId,
        projectName: "Active",
        syncedAt: null,
        createdAt: new Date("2026-01-02T00:00:00.000Z"),
      },
      {
        id: "44444444-4444-4444-8444-444444444431",
        userId: "user-1",
        status: "archived",
        spreadsheetId: "ss-b",
        spreadsheetUrl: "https://example.test/b",
        projectId: null,
        projectName: "Old",
        syncedAt: null,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    );
    trackings.push(
      { userId: "user-1", projectId, isSynced: true },
      { userId: "user-1", projectId, isSynced: true },
      { userId: "user-1", projectId, isSynced: false },
    );

    const result = await service.list("user-1", { page: 1, pageSize: 10 });
    expect(result.meta.totalActive).toBe(1);
    expect(result.meta.totalItems).toBe(2);
    expect(result.items[0]?.syncedSessionCount).toBe(2);
    expect(result.items[1]?.syncedSessionCount).toBeNull();
  });
});

describe("sheets_list_paginated_page_out_of_range", () => {
  it("returns empty items with coherent totalPages", async () => {
    const { service, sheets } = createHarness();
    sheets.push({
      id: "44444444-4444-4444-8444-444444444420",
      userId: "user-1",
      status: "active",
      spreadsheetId: "ss-one",
      spreadsheetUrl: "https://example.test/one",
      projectId: null,
      projectName: "One",
      syncedAt: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    });

    const result = await service.list("user-1", { page: 99, pageSize: 10 });
    expect(result.items).toEqual([]);
    expect(result.meta).toEqual({
      page: 99,
      pageSize: 10,
      totalItems: 1,
      totalPages: 1,
      totalActive: 1,
    });
  });
});

describe("sheets_delete_active_detaches_and_enqueues", () => {
  it("removes sheet metadata, keeps project, enqueues with projectId", async () => {
    const { service, sheets, deleteJobs, prisma } = createHarness();
    const sheetId = "44444444-4444-4444-8444-444444444410";
    const projectId = "33333333-3333-4333-8333-333333333310";
    sheets.push({
      id: sheetId,
      userId: "user-1",
      status: "active",
      spreadsheetId: "ss-active-del",
      spreadsheetUrl: "https://example.test/active-del",
      projectId,
      projectName: "Keep Me",
      syncedAt: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    });

    await service.remove("user-1", sheetId);

    expect(sheets).toHaveLength(0);
    expect(deleteJobs).toEqual([
      {
        sheetId,
        spreadsheetId: "ss-active-del",
        userId: "user-1",
        projectId,
      },
    ]);
    expect(prisma.project.findUnique).not.toHaveBeenCalled();
    expect(prisma.project.findFirst).not.toHaveBeenCalled();
  });
});

describe("sheets_delete_archived_skips_project_lookup", () => {
  it("enqueues without projectId and never looks up project", async () => {
    const { service, sheets, deleteJobs, prisma } = createHarness();
    const sheetId = "44444444-4444-4444-8444-444444444411";
    sheets.push({
      id: sheetId,
      userId: "user-1",
      status: "archived",
      spreadsheetId: "ss-archived-del",
      spreadsheetUrl: "https://example.test/archived-del",
      projectId: null,
      projectName: null,
      syncedAt: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    });

    await service.remove("user-1", sheetId);

    expect(sheets).toHaveLength(0);
    expect(deleteJobs).toEqual([
      {
        sheetId,
        spreadsheetId: "ss-archived-del",
        userId: "user-1",
      },
    ]);
    expect(prisma.project.findUnique).not.toHaveBeenCalled();
    expect(prisma.project.findFirst).not.toHaveBeenCalled();
  });
});

describe("sheets_delete_foreign_sheet_returns_404", () => {
  it("throws NotFoundException for another user's sheetId", async () => {
    const { service, sheets, deleteJobs } = createHarness();
    sheets.push({
      id: "44444444-4444-4444-8444-444444444412",
      userId: "user-2",
      status: "active",
      spreadsheetId: "ss-foreign",
      spreadsheetUrl: "https://example.test/foreign",
      projectId: "33333333-3333-4333-8333-333333333312",
      projectName: "Foreign",
      syncedAt: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    });

    await expect(
      service.remove("user-1", "44444444-4444-4444-8444-444444444412"),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(sheets).toHaveLength(1);
    expect(deleteJobs).toHaveLength(0);
  });
});
