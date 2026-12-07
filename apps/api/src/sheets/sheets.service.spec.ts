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

  const prisma = {
    sheet: {
      findMany: jest.fn(
        async ({
          where,
          orderBy,
        }: {
          where: { userId: string };
          include?: { project?: { select: { name: true } } };
          orderBy: Array<Record<string, "asc" | "desc">>;
        }) => {
          const rows = sheets.filter((s) => s.userId === where.userId);
          const statusOrder = (s: SheetRow): number =>
            s.status === "active" ? 0 : 1;
          return [...rows]
            .sort((a, b) => {
              for (const clause of orderBy) {
                if ("status" in clause) {
                  const diff = statusOrder(a) - statusOrder(b);
                  if (diff !== 0) return clause.status === "asc" ? diff : -diff;
                }
                if ("createdAt" in clause) {
                  const diff = a.createdAt.getTime() - b.createdAt.getTime();
                  if (diff !== 0)
                    return clause.createdAt === "asc" ? diff : -diff;
                }
              }
              return 0;
            })
            .map((s) => ({
              ...s,
              // active: name from live project; archived: orphan — only denormalized projectName
              project:
                s.status === "active" && s.projectName
                  ? { name: s.projectName }
                  : null,
            }));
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
  return { service, sheets, deleteJobs, projectFindCalls, prisma, queue };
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
    });
    expect(listed[1]).toMatchObject({
      status: "archived",
      projectName: "Former App",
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
