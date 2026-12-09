import { jest } from "@jest/globals";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { ProjectsService } from "./projects.service";

type SheetRow = {
  id: string;
  status: "active" | "archived";
  projectId: string | null;
  projectName: string | null;
  spreadsheetId: string;
};

type EmployerRow = {
  id: string;
  userId: string;
  name: string;
  isSystem: boolean;
};

type ProjectRow = {
  id: string;
  userId: string;
  employerId: string | null;
  name: string;
  stack: string | null;
  githubUrl: string | null;
  sheet: SheetRow | null;
};

function employerView(row: EmployerRow | undefined): {
  isSystem: boolean;
  name: string;
} | null {
  if (!row) return null;
  return { isSystem: row.isSystem, name: row.name };
}

function createHarness() {
  const projects: ProjectRow[] = [];
  const sheets: SheetRow[] = [];
  const employers = new Map<string, EmployerRow>([
    ["emp-1", { id: "emp-1", userId: "user-1", name: "Acme", isSystem: false }],
    [
      "emp-sys",
      {
        id: "emp-sys",
        userId: "user-1",
        name: "self",
        isSystem: true,
      },
    ],
  ]);
  const activeByProject = new Map<string, boolean>();
  let idSeq = 1;
  const nextId = (): string =>
    `22222222-2222-4222-8222-${String(idSeq++).padStart(12, "0")}`;

  const createJobs: string[] = [];
  const deleteJobs: Array<{ projectId: string; spreadsheetId: string }> = [];
  const titleJobs: string[] = [];

  const prisma = {
    employer: {
      findFirst: jest.fn(
        async ({
          where,
        }: {
          where: { id?: string; userId: string; isSystem?: boolean };
        }) => {
          if (where.id !== undefined) {
            const row = employers.get(where.id);
            if (!row || row.userId !== where.userId) return null;
            if (
              where.isSystem !== undefined &&
              row.isSystem !== where.isSystem
            ) {
              return null;
            }
            return row;
          }
          for (const row of employers.values()) {
            if (row.userId !== where.userId) continue;
            if (
              where.isSystem !== undefined &&
              row.isSystem !== where.isSystem
            ) {
              continue;
            }
            return row;
          }
          return null;
        },
      ),
      create: jest.fn(
        async ({
          data,
        }: {
          data: { userId: string; name: string; isSystem: boolean };
        }) => {
          const row: EmployerRow = {
            id: nextId(),
            userId: data.userId,
            name: data.name,
            isSystem: data.isSystem,
          };
          employers.set(row.id, row);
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
            employer: employerView(
              p.employerId ? employers.get(p.employerId) : undefined,
            ),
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
              ? employerView(
                  row.employerId ? employers.get(row.employerId) : undefined,
                )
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
            employerId: string | null;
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
            employer: employerView(
              row.employerId ? employers.get(row.employerId) : undefined,
            ),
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
            employerId: string | null;
            stack: string | null;
            githubUrl: string | null;
          }>;
        }) => {
          const row = projects.find((p) => p.id === where.id);
          if (!row) throw new Error("missing project");
          Object.assign(row, data);
          return {
            ...row,
            employer: employerView(
              row.employerId ? employers.get(row.employerId) : undefined,
            ),
          };
        },
      ),
      delete: jest.fn(async ({ where }: { where: { id: string } }) => {
        const idx = projects.findIndex((p) => p.id === where.id);
        if (idx >= 0) projects.splice(idx, 1);
      }),
    },
    sheet: {
      findFirst: jest.fn(
        async ({ where }: { where: { projectId: string; status: "active" } }) =>
          sheets.find(
            (s) => s.projectId === where.projectId && s.status === where.status,
          ) ?? null,
      ),
      update: jest.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: {
            status: "archived";
            projectId: null;
            projectName: string;
          };
        }) => {
          const row = sheets.find((s) => s.id === where.id);
          if (!row) throw new Error("missing sheet");
          row.status = data.status;
          row.projectId = data.projectId;
          row.projectName = data.projectName;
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
    enqueueSheetsUpdateSpreadsheetTitle: jest.fn(async (projectId: string) => {
      titleJobs.push(projectId);
      return `title-${titleJobs.length}`;
    }),
  };

  const service = new ProjectsService(prisma as never, queue as never);
  return {
    service,
    projects,
    sheets,
    employers,
    createJobs,
    deleteJobs,
    titleJobs,
    activeByProject,
    queue,
    prisma,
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
    expect(created.employerName).toBe("Acme");
  });
});

describe("project_create_without_employer", () => {
  it("creates with null employerId and empty label", async () => {
    const { service } = createHarness();
    const created = await service.create("user-1", { name: "Solo" });
    expect(created.employerId).toBeNull();
    expect(created.employerName).toBe("");
  });
});

describe("project_create_self_true", () => {
  it("binds system employer and ignores provided employerId", async () => {
    const { service, employers } = createHarness();
    const created = await service.create("user-1", {
      name: "Own",
      self: true,
      employerId: "emp-1",
    });
    expect(created.employerId).toBe("emp-sys");
    expect(created.employerName).toBe("projekt własny");
    expect(employers.get("emp-sys")?.isSystem).toBe(true);
  });

  it("reuses the same system employer on second create", async () => {
    const { service, employers, prisma } = createHarness();
    employers.delete("emp-sys");
    const first = await service.create("user-1", { name: "A", self: true });
    const second = await service.create("user-1", { name: "B", self: true });
    expect(first.employerId).toBe(second.employerId);
    expect(prisma.employer.create).toHaveBeenCalledTimes(1);
  });
});

describe("project_create_system_employer_id_returns_404", () => {
  it("rejects system employer UUID when self is false", async () => {
    const { service, createJobs } = createHarness();
    await expect(
      service.create("user-1", {
        name: "App",
        employerId: "emp-sys",
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(createJobs).toHaveLength(0);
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
      projectName: "App",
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
    expect(sheets[0]?.projectName).toBe("App");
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
      projectName: "App",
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

describe("project_update_self_true", () => {
  it("binds system employer on patch", async () => {
    const { service } = createHarness();
    const created = await service.create("user-1", { name: "A" });
    const updated = await service.update("user-1", created.id, {
      self: true,
    });
    expect(updated.employerId).toBe("emp-sys");
    expect(updated.employerName).toBe("projekt własny");
  });
});

describe("project_update_clears_employer", () => {
  it("sets employerId null when self false without employerId", async () => {
    const { service } = createHarness();
    const created = await service.create("user-1", {
      name: "A",
      employerId: "emp-1",
    });
    const updated = await service.update("user-1", created.id, {
      self: false,
    });
    expect(updated.employerId).toBeNull();
    expect(updated.employerName).toBe("");
  });
});

describe("project_update_name", () => {
  it("renames owned project", async () => {
    const { service } = createHarness();
    const created = await service.create("user-1", { name: "Old" });
    const updated = await service.update("user-1", created.id, {
      name: "New",
    });
    expect(updated.name).toBe("New");
  });
});

describe("project_update_name_enqueues_spreadsheet_title", () => {
  it("enqueues title job when name changes and Sheet active", async () => {
    const { service, projects, sheets, titleJobs, queue } = createHarness();
    const created = await service.create("user-1", { name: "Old" });
    const row = projects.find((p) => p.id === created.id);
    if (!row) throw new Error("missing project");
    const sheet: SheetRow = {
      id: "44444444-4444-4444-8444-444444444450",
      status: "active",
      projectId: created.id,
      projectName: "Old",
      spreadsheetId: "ss-title-1",
    };
    sheets.push(sheet);
    row.sheet = sheet;

    await service.update("user-1", created.id, { name: "New" });
    expect(titleJobs).toEqual([created.id]);
    expect(queue.enqueueSheetsUpdateSpreadsheetTitle).toHaveBeenCalledWith(
      created.id,
    );
  });

  it("skips enqueue when name is unchanged", async () => {
    const { service, projects, sheets, titleJobs, queue } = createHarness();
    const created = await service.create("user-1", { name: "Same" });
    const row = projects.find((p) => p.id === created.id);
    if (!row) throw new Error("missing project");
    sheets.push({
      id: "44444444-4444-4444-8444-444444444451",
      status: "active",
      projectId: created.id,
      projectName: "Same",
      spreadsheetId: "ss-title-2",
    });
    row.sheet = sheets[0] ?? null;

    await service.update("user-1", created.id, { name: "Same" });
    expect(titleJobs).toEqual([]);
    expect(queue.enqueueSheetsUpdateSpreadsheetTitle).not.toHaveBeenCalled();
  });

  it("skips enqueue when no active Sheet", async () => {
    const { service, titleJobs, queue } = createHarness();
    const created = await service.create("user-1", { name: "Old" });
    await service.update("user-1", created.id, { name: "New" });
    expect(titleJobs).toEqual([]);
    expect(queue.enqueueSheetsUpdateSpreadsheetTitle).not.toHaveBeenCalled();
  });
});
