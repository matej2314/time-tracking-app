import { jest } from "@jest/globals";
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
              project: s.projectName ? { name: s.projectName } : null,
            }));
        },
      ),
    },
  };

  const service = new SheetsService(prisma as never);
  return { service, sheets, prisma };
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
        projectName: null,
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
      projectName: null,
    });
  });
});
