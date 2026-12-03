import { jest } from "@jest/globals";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { ProjectsService } from "./projects.service";

type SheetRow = {
  id: string;
  status: "active" | "archived";
  projectId: string | null;
  spreadsheetId: string;
};

type ProjectRow = {
  id: string;
  userId: string;
  employerId: string;
  name: string;
  stack: string | null;
  githubUrl: string | null;
  sheet: SheetRow | null;
};

function createHarness() {
  const projects: ProjectRow[] = [];
  const sheets: SheetRow[] = [];
  const employers = new Map<
    string,
    { id: string; userId: string; name: string }
  >([["emp-1", { id: "emp-1", userId: "user-1", name: "self" }]]);
  const activeByProject = new Map<string, boolean>();
  let idSeq = 1;
  const nextId = (): string =>
    `22222222-2222-4222-8222-${String(idSeq++).padStart(12, "0")}`;

  const createJobs: string[] = [];
  const deleteJobs: Array<{ projectId: string; spreadsheetId: string }> = [];

  const prisma = {
    employer: {
      findFirst: jest.fn(
        async ({ where }: { where: { id: string; userId: string } }) => {
          const row = employers.get(where.id);
          if (!row || row.userId !== where.userId) return null;
          return row;
        },
      ),
    },
    project: {
      findMany: jest.fn(async ({ where }: { where: { userId: string } }) =>
        projects
          .filter((p) => p.userId === where.userId)
          .map((p) => ({
            ...p,
            employer: { name: employers.get(p.employerId)?.name ?? "?" },
          })),
      ),
      findFirst: jest.fn(
        async ({
          where,
          include,
        }: {
          where: { id: string; userId: string };
          include?: { sheet?: boolean; employer?: boolean };
        }) => {
          const row = projects.find(
            (p) => p.id === where.id && p.userId === where.userId,
          );
          if (!row) return null;
          return {
            ...row,
            sheet: include?.sheet ? row.sheet : undefined,
            employer: include?.employer
              ? { name: employers.get(row.employerId)?.name ?? "?" }
              : undefined,
          };
        },
      ),
      create: jest.fn(
        async ({
          data,
        }: {
          data: {
            userId: string;
            employerId: string;
            name: string;
            stack: string | null;
            githubUrl: string | null;
          };
        }) => {
          const row: ProjectRow = {
            id: nextId(),
            userId: data.userId,
            employerId: data.employerId,
            name: data.name,
            stack: data.stack,
            githubUrl: data.githubUrl,
            sheet: null,
          };
          projects.push(row);
          return {
            ...row,
            employer: { name: employers.get(row.employerId)?.name ?? "?" },
          };
        },
      ),
      update: jest.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<{
            name: string;
            employerId: string;
            stack: string | null;
            githubUrl: string | null;
          }>;
        }) => {
          const row = projects.find((p) => p.id === where.id);
          if (!row) throw new Error("missing project");
          Object.assign(row, data);
          return {
            ...row,
            employer: { name: employers.get(row.employerId)?.name ?? "?" },
          };
        },
      ),
      delete: jest.fn(async ({ where }: { where: { id: string } }) => {
        const idx = projects.findIndex((p) => p.id === where.id);
        if (idx >= 0) projects.splice(idx, 1);
      }),
    },
    sheet: {
      update: jest.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: { status: "archived"; projectId: null };
        }) => {
          const row = sheets.find((s) => s.id === where.id);
          if (!row) throw new Error("missing sheet");
          row.status = data.status;
          row.projectId = data.projectId;
          const project = projects.find((p) => p.sheet?.id === row.id);
          if (project) {
            project.sheet = row;
          }
          return row;
        },
      ),
    },
    tracking: {
      findFirst: jest.fn(
        async ({ where }: { where: { projectId: string; stoppedAt: null } }) =>
          activeByProject.get(where.projectId) ? { id: "t-1" } : null,
      ),
    },
    $transaction: jest.fn(async (fn: (tx: typeof prisma) => Promise<void>) =>
      fn(prisma),
    ),
  };

  const queue = {
    enqueueSheetsCreate: jest.fn(async (projectId: string) => {
      createJobs.push(projectId);
      return `create-${createJobs.length}`;
    }),
    enqueueSheetsDelete: jest.fn(
      async (projectId: string, spreadsheetId: string) => {
        deleteJobs.push({ projectId, spreadsheetId });
        return `delete-${deleteJobs.length}`;
      },
    ),
  };

  const service = new ProjectsService(prisma as never, queue as never);
  return {
    service,
    projects,
    sheets,
    createJobs,
    deleteJobs,
    activeByProject,
    queue,
  };
}

describe("project_create_enqueues_sheets_create_job", () => {
  it("enqueues create-sheet job after create", async () => {
    const { service, createJobs } = createHarness();
    const created = await service.create("user-1", {
      name: "App",
      employerId: "emp-1",
    });
    expect(createJobs).toEqual([created.id]);
  });
});

describe("project_create_invalid_employer_returns_4xx", () => {
  it("rejects unknown employer", async () => {
    const { service, createJobs } = createHarness();
    await expect(
      service.create("user-1", {
        name: "App",
        employerId: "00000000-0000-4000-8000-000000000099",
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(createJobs).toHaveLength(0);
  });
});

describe("project_delete_archives_sheet_without_delete_job", () => {
  it("archives sheet and does not enqueue delete", async () => {
    const { service, projects, sheets, deleteJobs, queue } = createHarness();
    const created = await service.create("user-1", {
      name: "App",
      employerId: "emp-1",
    });
    const row = projects.find((p) => p.id === created.id);
    if (!row) throw new Error("missing project");
    const sheet: SheetRow = {
      id: "44444444-4444-4444-8444-444444444444",
      status: "active",
      projectId: created.id,
      spreadsheetId: "mock-sheet-1",
    };
    sheets.push(sheet);
    row.sheet = sheet;

    await service.remove("user-1", created.id);
    expect(deleteJobs).toEqual([]);
    expect(queue.enqueueSheetsDelete).not.toHaveBeenCalled();
    expect(projects).toHaveLength(0);
    expect(sheets).toHaveLength(1);
    expect(sheets[0]?.status).toBe("archived");
    expect(sheets[0]?.projectId).toBeNull();
  });
});

describe("project_delete_with_active_tracking_returns_409", () => {
  it("returns 409 and skips enqueue", async () => {
    const { service, projects, deleteJobs, activeByProject } = createHarness();
    const created = await service.create("user-1", {
      name: "App",
      employerId: "emp-1",
    });
    const row = projects.find((p) => p.id === created.id);
    if (!row) throw new Error("missing project");
    row.sheet = {
      id: "44444444-4444-4444-8444-444444444445",
      status: "active",
      projectId: created.id,
      spreadsheetId: "mock-sheet-1",
    };
    activeByProject.set(created.id, true);

    await expect(service.remove("user-1", created.id)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(deleteJobs).toHaveLength(0);
    expect(projects).toHaveLength(1);
  });
});

describe("project_update_foreign_employer_returns_404", () => {
  it("rejects employer not owned by user", async () => {
    const { service, projects } = createHarness();
    const created = await service.create("user-1", {
      name: "App",
      employerId: "emp-1",
    });
    await expect(
      service.update("user-1", created.id, {
        employerId: "00000000-0000-4000-8000-000000000099",
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(projects[0]?.employerId).toBe("emp-1");
  });
});
